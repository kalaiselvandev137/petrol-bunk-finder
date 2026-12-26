// v2.14 — Credentials Vault + project access keys (FTP / SFTP / SSH / AWS / PPK …)
//
// Who can see an item:
//   • its owner, people / teams / roles it is shared with
//   • project keys marked "share with project": the project's manager, members and team
//   • roles with vault.view_all (company items) or project_secrets.view_all (project keys)
// Secrets are only returned by /reveal after the user unlocks the vault with their
// login password (15 minute vault session), and every reveal / copy / download is logged.
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import { VaultItem, VaultLog } from '../../models/v2/VaultModels.js';
import Project from '../../models/v2/ProjectModel.js';
import Team from '../../models/v2/TeamModel.js';
import Role from '../../models/v2/RoleModel.js';
import Admin from '../../models/AdminModel.js';
import { Employee } from '../../models/EmployeeModel.js';
import { verifyPassword } from '../../services/v2/passwordService.js';
import { isSuperAdmin } from '../../services/v2/rbacService.js';
import { actorOf } from '../../services/v2/activityService.js';
import { canSeeProject } from '../../services/v2/scopeService.js';
import { notify } from '../../socket/index.js';
import { encrypt, decrypt, vaultReady, VAULT_NOT_READY, saveSecretFile, readSecretFile, removeSecretFile } from '../../services/v2/vaultCrypto.js';

const isId = (v) => mongoose.isValidObjectId(v);
const UNLOCK_MINUTES = Number(process.env.VAULT_UNLOCK_MINUTES || 15);
const EMP = 'First_Name Last_Name Image Designation';
export const VAULT_KINDS = ['login', 'ftp', 'sftp', 'ssh_key', 'aws', 'database', 'api_key', 'domain', 'email', 'other'];
export const VAULT_CATEGORIES = ['Hosting & Server', 'Cloud', 'Domain & DNS', 'Email', 'Database', 'AI & Software', 'Payment', 'Social & Marketing', 'App Store', 'Bank', 'Other'];

const fail = (res, err, msg) => {
  if (err?.status) return res.status(err.status).send({ message: err.message });
  console.error(err);
  return res.status(500).send({ message: msg });
};
const moduleOf = (item) => (item?.Project ? 'project_secrets' : 'vault');
const uidOf = (req) => String(req.user.id || '');

// ── unlock (re-enter login password) ──────────────────────────────────────
const signVault = (req) => jwt.sign({ id: uidOf(req), vault: true }, `${process.env.TOKENSECRET}:vault`, { expiresIn: `${UNLOCK_MINUTES}m` });
const vaultUnlocked = (req) => {
  const t = req.headers['x-vault-token'];
  if (!t) return false;
  try {
    const p = jwt.verify(String(t), `${process.env.TOKENSECRET}:vault`);
    return p.vault && String(p.id) === uidOf(req);
  } catch { return false; }
};

export const log = (req, item, Action, Field) =>
  VaultLog.create({
    Item: item?._id, ItemTitle: item?.Title, Project: item?.Project || undefined, Actor: actorOf(req), Action, Field,
    Ip: (req.headers['x-forwarded-for'] || req.socket?.remoteAddress || '').toString().split(',')[0].trim(), Agent: String(req.headers['user-agent'] || '').slice(0, 200),
  }).catch((e) => console.error('vault log:', e.message));

export const status = async (req, res) => {
  res.send({ ready: vaultReady(), unlocked: vaultUnlocked(req), unlockMinutes: UNLOCK_MINUTES, kinds: VAULT_KINDS, categories: VAULT_CATEGORIES });
};

export const unlock = async (req, res) => {
  try {
    if (!vaultReady()) return res.status(400).send({ message: VAULT_NOT_READY });
    const password = String(req.body?.password || '');
    if (!password) return res.status(400).send({ message: 'Enter your login password' });
    const uid = uidOf(req);
    if (!isId(uid)) return res.status(400).send({ message: 'Unknown account' });
    const acct = (await Employee.findById(uid).select('+Password').lean()) || (await Admin.findById(uid).select('+Password').lean());
    if (!acct || !(await verifyPassword(password, acct.Password))) {
      log(req, null, 'unlock_failed');
      return res.status(401).send({ message: 'Wrong password' });
    }
    log(req, null, 'unlock');
    res.send({ token: signVault(req), expiresAt: new Date(Date.now() + UNLOCK_MINUTES * 60000) });
  } catch (err) { fail(res, err, 'Could not unlock the vault'); }
};
const needUnlock = (req, res) => {
  if (vaultUnlocked(req)) return false;
  res.status(423).send({ message: 'Vault is locked. Enter your password to unlock it.', locked: true });
  return true;
};

// ── access helpers ────────────────────────────────────────────────────────
const myContext = async (req) => {
  const uid = uidOf(req);
  if (!isId(uid)) return { uid, teams: [], projects: [] };
  const teams = (await Team.find({ $or: [{ Lead: uid }, { Members: uid }] }).select('_id').lean()).map((t) => t._id);
  const leadTeams = (await Team.find({ Lead: uid }).select('_id').lean()).map((t) => t._id);
  const projects = await Project.distinct('_id', { $or: [{ Manager: uid }, { Members: uid }, { Team: { $in: teams } }] });
  const managed = await Project.distinct('_id', { $or: [{ Manager: uid }, { Team: { $in: leadTeams } }] });
  return { uid, teams, projects, managed: managed.map(String) };
};

// Mongo filter for the items this user may see
const visibleFilter = async (req, { projectId } = {}) => {
  const viewAll = projectId ? req.can('project_secrets', 'view_all') : req.can('vault', 'view_all');
  if (viewAll || isSuperAdmin(req.user.RoleKey)) return {};
  const ctx = await myContext(req);
  const or = [{ 'OwnerActor.id': ctx.uid }, { AccessRoles: req.user.RoleKey }];
  if (isId(ctx.uid)) or.push({ Owner: ctx.uid }, { 'Access.User': ctx.uid }, { AccessTeams: { $in: ctx.teams } }, { ShareWithProject: true, Project: { $in: ctx.projects } });
  return { $or: or };
};

const canSeeItem = async (req, item) => {
  if (!item) return false;
  return !!(await VaultItem.exists({ _id: item._id, ...(await visibleFilter(req, { projectId: item.Project })) }));
};

const canEditItem = async (req, item) => {
  const uid = uidOf(req);
  const mod = moduleOf(item);
  if (isSuperAdmin(req.user.RoleKey)) return true;
  if (req.can(mod, 'view_all') && req.can(mod, 'edit')) return true;
  if (String(item.Owner || '') === uid || item.OwnerActor?.id === uid) return true;
  if ((item.Access || []).some((a) => String(a.User) === uid && a.CanEdit)) return true;
  if (item.Project && req.can('project_secrets', 'edit')) {
    const ctx = await myContext(req);
    if (ctx.managed.includes(String(item.Project))) return true; // project manager / team lead
  }
  return false;
};

const loadItem = async (req, res, { edit = false } = {}) => {
  const { id } = req.params;
  if (!isId(id)) { res.status(404).send({ message: 'Not found' }); return null; }
  const item = await VaultItem.findById(id).select('+SecretEnc +NotesEnc +Fields.ValueEnc +File.StoredAs');
  const mod = moduleOf(item);
  if (!item || !req.can(mod, 'view') || !(await canSeeItem(req, item))) { res.status(404).send({ message: 'Not found' }); return null; }
  if (edit && !(await canEditItem(req, item))) { res.status(403).send({ message: 'Only the owner or people with edit access can change this' }); return null; }
  return item;
};

// safe shape for lists (no secret values at all)
const publicItem = (item, extra = {}) => {
  const o = item.toObject ? item.toObject() : item;
  return {
    _id: o._id, Title: o.Title, Kind: o.Kind, Category: o.Category, Project: o.Project, Url: o.Url, Port: o.Port, Username: o.Username,
    HasSecret: !!o.HasSecret, HasNotes: !!o.HasNotes, Tags: o.Tags || [], ExpiresAt: o.ExpiresAt, LastRotatedAt: o.LastRotatedAt,
    Fields: (o.Fields || []).map((f) => ({ _id: f._id, Label: f.Label, Secret: !!f.Secret, Value: f.Secret ? undefined : f.Value })),
    File: o.File?.Name ? { Name: o.File.Name, Size: o.File.Size, Mime: o.File.Mime } : null,
    Owner: o.Owner, OwnerActor: o.OwnerActor, Access: o.Access || [], AccessTeams: o.AccessTeams || [], AccessRoles: o.AccessRoles || [],
    ShareWithProject: !!o.ShareWithProject, NotifyOnAccess: !!o.NotifyOnAccess, Status: o.Status,
    LastAccessAt: o.LastAccessAt, LastAccessBy: o.LastAccessBy, AccessCount: o.AccessCount || 0,
    createdAt: o.createdAt, updatedAt: o.updatedAt, CreatedBy: o.CreatedBy, UpdatedBy: o.UpdatedBy,
    ...extra,
  };
};

// ── list ──────────────────────────────────────────────────────────────────
export const listItems = async (req, res) => {
  try {
    const { project, q, category, kind } = req.query;
    const filter = { Status: req.query.archived === 'true' ? 'Archived' : 'Active' };
    if (project) {
      if (!req.can('project_secrets', 'view')) return res.status(403).send({ message: 'No permission: project_secrets.view' });
      if (!(await canSeeProject(req, project))) return res.status(404).send({ message: 'Project not found' });
      filter.Project = project;
    } else {
      if (!req.can('vault', 'view')) return res.status(403).send({ message: 'No permission: vault.view' });
      filter.Project = null;
    }
    if (category) filter.Category = category;
    if (kind) filter.Kind = kind;
    if (q) {
      const rx = { $regex: String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
      filter.$and = [{ $or: [{ Title: rx }, { Url: rx }, { Username: rx }, { Tags: rx }, { Category: rx }] }];
    }
    const vis = await visibleFilter(req, { projectId: project });
    const items = await VaultItem.find({ ...filter, ...vis }).populate('Owner', EMP).populate('Access.User', EMP).populate('AccessTeams', 'Name Color').sort({ Title: 1 }).limit(1000);
    const out = [];
    for (const it of items) out.push(publicItem(it, { canEdit: await canEditItem(req, it) }));
    const mod = project ? 'project_secrets' : 'vault';
    res.send({
      items: out,
      ready: vaultReady(),
      unlocked: vaultUnlocked(req),
      canCreate: req.can(mod, 'create'),
      viewAll: req.can(mod, 'view_all') || isSuperAdmin(req.user.RoleKey),
      categories: VAULT_CATEGORIES,
      kinds: VAULT_KINDS,
    });
  } catch (err) { fail(res, err, 'Failed to load the vault'); }
};

// ── create / update ───────────────────────────────────────────────────────
const parseBody = (req) => {
  if (typeof req.body?.data === 'string') { try { return JSON.parse(req.body.data); } catch { return {}; } }
  return req.body || {};
};
const clean = (v) => (v === undefined || v === null ? undefined : String(v).trim());

const applyBody = (item, b, { isNew }) => {
  if (b.Title !== undefined) item.Title = clean(b.Title);
  ['Kind', 'Category', 'Url', 'Port', 'Username'].forEach((k) => { if (b[k] !== undefined) item[k] = clean(b[k]); });
  if (b.Tags !== undefined) item.Tags = [].concat(b.Tags || []).map((t) => String(t).trim()).filter(Boolean).slice(0, 20);
  if (b.ExpiresAt !== undefined) { item.ExpiresAt = b.ExpiresAt ? new Date(b.ExpiresAt) : null; item.ExpiryNotified = null; }
  if (b.NotifyOnAccess !== undefined) item.NotifyOnAccess = !!b.NotifyOnAccess;
  if (b.ShareWithProject !== undefined) item.ShareWithProject = !!b.ShareWithProject;
  // password: only replaced when a new value is typed; Clear=true removes it
  if (b.Secret !== undefined && b.Secret !== '') { item.SecretEnc = encrypt(b.Secret); item.HasSecret = true; item.LastRotatedAt = new Date(); }
  if (b.ClearSecret) { item.SecretEnc = ''; item.HasSecret = false; }
  // notes: a typed value replaces them, ClearNotes removes them, blank keeps what is there
  if (typeof b.Notes === 'string' && b.Notes.trim()) { item.NotesEnc = encrypt(b.Notes); item.HasNotes = true; }
  if (b.ClearNotes && !isNew) { item.NotesEnc = ''; item.HasNotes = false; }
  if (Array.isArray(b.Fields)) {
    const old = Object.fromEntries((item.Fields || []).map((f) => [String(f._id), f]));
    item.Fields = b.Fields.filter((f) => f && String(f.Label || '').trim()).slice(0, 30).map((f) => {
      const prev = f._id && old[String(f._id)];
      const secret = !!f.Secret;
      const row = { Label: String(f.Label).trim(), Secret: secret };
      if (prev) row._id = prev._id;
      if (secret) {
        if (f.Value !== undefined && f.Value !== '') row.ValueEnc = encrypt(f.Value);
        else if (prev?.Secret) row.ValueEnc = prev.ValueEnc;
        else if (prev && !prev.Secret && prev.Value) row.ValueEnc = encrypt(prev.Value);
      } else {
        row.Value = f.Value !== undefined ? String(f.Value) : prev && !prev.Secret ? prev.Value : '';
      }
      return row;
    });
  }
};

export const createItem = async (req, res) => {
  try {
    const b = parseBody(req);
    if (!vaultReady()) return res.status(400).send({ message: VAULT_NOT_READY });
    if (!String(b.Title || '').trim()) return res.status(400).send({ message: 'Give it a name' });
    let projectId = null;
    if (b.Project) {
      if (!req.can('project_secrets', 'create')) return res.status(403).send({ message: 'No permission: project_secrets.create' });
      if (!(await canSeeProject(req, b.Project))) return res.status(404).send({ message: 'Project not found' });
      projectId = b.Project;
    } else if (!req.can('vault', 'create')) return res.status(403).send({ message: 'No permission: vault.create' });

    const uid = uidOf(req);
    const item = new VaultItem({ Project: projectId, Owner: isId(uid) && !isSuperAdmin(req.user.RoleKey) ? uid : undefined, OwnerActor: actorOf(req), CreatedBy: actorOf(req) });
    applyBody(item, b, { isNew: true });
    if (Array.isArray(b.Access)) item.Access = b.Access.filter((a) => isId(a?.User)).map((a) => ({ User: a.User, CanEdit: !!a.CanEdit }));
    if (Array.isArray(b.AccessTeams)) item.AccessTeams = b.AccessTeams.filter(isId);
    if (Array.isArray(b.AccessRoles)) item.AccessRoles = b.AccessRoles.map(String);
    if (projectId && b.ShareWithProject === undefined) item.ShareWithProject = true;
    const f = req.file;
    if (f) item.File = { Name: f.originalname, Size: f.size, Mime: f.mimetype, StoredAs: saveSecretFile(f.buffer) };
    await item.save();
    log(req, item, 'create');
    res.send({ message: 'Saved to the vault', item: publicItem(item, { canEdit: true }) });
  } catch (err) { fail(res, err, 'Could not save'); }
};

export const updateItem = async (req, res) => {
  try {
    const item = await loadItem(req, res, { edit: true });
    if (!item) return;
    const b = parseBody(req);
    applyBody(item, b, { isNew: false });
    if (req.file) {
      removeSecretFile(item.File?.StoredAs);
      item.File = { Name: req.file.originalname, Size: req.file.size, Mime: req.file.mimetype, StoredAs: saveSecretFile(req.file.buffer) };
    } else if (b.RemoveFile) {
      removeSecretFile(item.File?.StoredAs);
      item.File = undefined;
    }
    if (b.Status === 'Archived' || b.Status === 'Active') item.Status = b.Status;
    item.UpdatedBy = actorOf(req);
    await item.save();
    log(req, item, b.Status === 'Archived' ? 'archive' : 'edit');
    res.send({ message: 'Updated', item: publicItem(item, { canEdit: true }) });
  } catch (err) { fail(res, err, 'Could not update'); }
};

export const deleteItem = async (req, res) => {
  try {
    const item = await loadItem(req, res, { edit: true });
    if (!item) return;
    if (!req.can(moduleOf(item), 'delete') && !isSuperAdmin(req.user.RoleKey)) return res.status(403).send({ message: `No permission: ${moduleOf(item)}.delete` });
    removeSecretFile(item.File?.StoredAs);
    await VaultItem.deleteOne({ _id: item._id });
    log(req, item, 'delete');
    res.send({ message: 'Deleted' });
  } catch (err) { fail(res, err, 'Could not delete'); }
};

// ── share ─────────────────────────────────────────────────────────────────
export const setAccess = async (req, res) => {
  try {
    const item = await loadItem(req, res, { edit: true });
    if (!item) return;
    const b = req.body || {};
    const before = new Set((item.Access || []).map((a) => String(a.User)));
    if (Array.isArray(b.Access)) item.Access = b.Access.filter((a) => isId(a?.User)).map((a) => ({ User: a.User, CanEdit: !!a.CanEdit }));
    if (Array.isArray(b.AccessTeams)) item.AccessTeams = b.AccessTeams.filter(isId);
    if (Array.isArray(b.AccessRoles)) item.AccessRoles = b.AccessRoles.map(String);
    if (b.ShareWithProject !== undefined) item.ShareWithProject = !!b.ShareWithProject;
    if (b.NotifyOnAccess !== undefined) item.NotifyOnAccess = !!b.NotifyOnAccess;
    item.UpdatedBy = actorOf(req);
    await item.save();
    log(req, item, 'share');
    const added = (item.Access || []).map((a) => String(a.User)).filter((u) => !before.has(u));
    if (added.length) notify(added, { type: 'info', title: 'A login was shared with you', body: `${item.Title} · by ${req.user.Name || 'someone'}`, link: item.Project ? `/dashboard/projects/${item.Project}?tab=access` : '/dashboard/vault' });
    const fresh = await VaultItem.findById(item._id).populate('Owner', EMP).populate('Access.User', EMP).populate('AccessTeams', 'Name Color');
    res.send({ message: 'Access updated', item: publicItem(fresh, { canEdit: true }) });
  } catch (err) { fail(res, err, 'Could not update access'); }
};

// ── reveal / copy / download (logged) ─────────────────────────────────────
const touch = async (req, item, action, field) => {
  log(req, item, action, field);
  await VaultItem.updateOne({ _id: item._id }, { $set: { LastAccessAt: new Date(), LastAccessBy: actorOf(req) }, $inc: { AccessCount: 1 } });
  const uid = uidOf(req);
  const owner = String(item.Owner || item.OwnerActor?.id || '');
  if (item.NotifyOnAccess && owner && owner !== uid) {
    notify([owner], { type: 'warning', title: `${req.user.Name || 'Someone'} opened "${item.Title}"`, body: `${action}${field ? ` · ${field}` : ''}`, link: item.Project ? `/dashboard/projects/${item.Project}?tab=access` : '/dashboard/vault' });
  }
};

export const reveal = async (req, res) => {
  try {
    const item = await loadItem(req, res);
    if (!item) return;
    if (needUnlock(req, res)) return;
    const field = String(req.body?.field || 'secret');
    let value = '';
    let label = field;
    if (field === 'secret') { value = decrypt(item.SecretEnc); label = 'password'; }
    else if (field === 'notes') { value = decrypt(item.NotesEnc); label = 'notes'; }
    else if (field === 'all') {
      const fields = (item.Fields || []).map((f) => ({ _id: f._id, Label: f.Label, Secret: f.Secret, Value: f.Secret ? decrypt(f.ValueEnc) : f.Value }));
      await touch(req, item, 'reveal', 'all fields');
      return res.send({ secret: decrypt(item.SecretEnc), notes: decrypt(item.NotesEnc), fields });
    } else {
      const f = (item.Fields || []).find((x) => String(x._id) === field);
      if (!f) return res.status(404).send({ message: 'Field not found' });
      value = f.Secret ? decrypt(f.ValueEnc) : f.Value;
      label = f.Label;
    }
    await touch(req, item, 'reveal', label);
    res.send({ value });
  } catch (err) { fail(res, err, 'Could not open this secret'); }
};

export const copied = async (req, res) => {
  try {
    const item = await loadItem(req, res);
    if (!item) return;
    log(req, item, 'copy', String(req.body?.field || ''));
    res.send({ ok: true });
  } catch (err) { fail(res, err, 'Could not log'); }
};

export const downloadFile = async (req, res) => {
  try {
    const item = await loadItem(req, res);
    if (!item) return;
    if (needUnlock(req, res)) return;
    if (!item.File?.StoredAs) return res.status(404).send({ message: 'No file attached' });
    const buf = readSecretFile(item.File.StoredAs);
    await touch(req, item, 'download', item.File.Name);
    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(item.File.Name || 'key-file')}"`);
    res.setHeader('Cache-Control', 'no-store');
    res.send(buf);
  } catch (err) { fail(res, err, 'Could not download the file'); }
};

// ── access log ────────────────────────────────────────────────────────────
export const itemLogs = async (req, res) => {
  try {
    const item = await loadItem(req, res);
    if (!item) return;
    if (!(await canEditItem(req, item)) && !req.can('vault_logs', 'view')) return res.status(403).send({ message: 'Only the owner can see who opened this' });
    const logs = await VaultLog.find({ Item: item._id }).sort({ createdAt: -1 }).limit(300).lean();
    res.send({ logs });
  } catch (err) { fail(res, err, 'Failed to load the log'); }
};

export const allLogs = async (req, res) => {
  try {
    const { q, action, user, from, to, project } = req.query;
    const filter = {};
    if (action) filter.Action = { $in: String(action).split(',') };
    if (user) filter['Actor.id'] = String(user);
    if (project && isId(project)) filter.Project = project;
    if (from || to) filter.createdAt = { ...(from ? { $gte: new Date(from) } : {}), ...(to ? { $lte: new Date(`${to}T23:59:59`) } : {}) };
    if (q) { const rx = { $regex: String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' }; filter.$or = [{ ItemTitle: rx }, { 'Actor.Name': rx }, { Field: rx }]; }
    const page = Math.max(0, Number(req.query.page) || 0);
    const [logs, total, byAction] = await Promise.all([
      VaultLog.find(filter).sort({ createdAt: -1 }).skip(page * 100).limit(100).lean(),
      VaultLog.countDocuments(filter),
      VaultLog.aggregate([{ $match: { createdAt: { $gte: new Date(Date.now() - 30 * 864e5) } } }, { $group: { _id: '$Action', n: { $sum: 1 } } }]),
    ]);
    res.send({ logs, total, page, last30: Object.fromEntries(byAction.map((x) => [x._id, x.n])) });
  } catch (err) { fail(res, err, 'Failed to load the log'); }
};

// people / teams / roles for the share dialog (names only)
export const shareOptions = async (req, res) => {
  try {
    const [people, teams, roles] = await Promise.all([
      Employee.find({ Status: 'Active' }).select(`${EMP} Role Team`).sort({ First_Name: 1 }).limit(1000).lean(),
      Team.find({ Status: 'Active' }).select('Name Color').lean(),
      Role.find({ Status: 'Active' }).select('Key Name Color').lean(),
    ]);
    res.send({ people, teams, roles });
  } catch (err) { fail(res, err, 'Failed to load people'); }
};

// expiry reminders (called by the scheduler)
export const vaultExpiryReminders = async () => {
  const soon = await VaultItem.find({ Status: 'Active', ExpiresAt: { $ne: null, $lte: new Date(Date.now() + 7 * 864e5) }, ExpiryNotified: null }).lean();
  for (const it of soon) {
    const owner = String(it.Owner || it.OwnerActor?.id || '');
    const to = [owner, ...(it.Access || []).filter((a) => a.CanEdit).map((a) => String(a.User))].filter(isId);
    const left = Math.ceil((new Date(it.ExpiresAt) - Date.now()) / 864e5);
    if (to.length) notify(to, { type: 'warning', title: left < 0 ? `${it.Title} has expired` : `${it.Title} expires in ${left} day${left === 1 ? '' : 's'}`, body: 'Renew it or change the password, then update the vault.', link: it.Project ? `/dashboard/projects/${it.Project}?tab=access` : '/dashboard/vault' });
    await VaultItem.updateOne({ _id: it._id }, { $set: { ExpiryNotified: new Date() } });
  }
};
