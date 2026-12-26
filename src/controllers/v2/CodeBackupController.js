// v2.14 — daily code backups
//  • /v2/code/*        screens (login + code_backups permission + project access)
//  • /v2/code-agent/*  the backup agent on the developer's PC (per-repo agent token)
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { CodeRepo, CodeSnapshot, CodeBlob } from '../../models/v2/CodeBackupModels.js';
import Project from '../../models/v2/ProjectModel.js';
import { canSeeProject, visibleProjectIds } from '../../services/v2/scopeService.js';
import { actorOf, logActivity } from '../../services/v2/activityService.js';
import { isSuperAdmin } from '../../services/v2/rbacService.js';
import { notify } from '../../socket/index.js';
import { isHash, hasBlob, putBlob, readBlob, removeBlob, packManifest, unpackManifest, safeRel, looksText, streamZip, STORE_DIR } from '../../services/v2/codeStore.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const AGENT_FILE = path.join(__dirname, '../../../tools/code-backup-agent/fuelpay-backup.mjs');
const isId = (v) => mongoose.isValidObjectId(v);
const istDay = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const istHM = () => new Date().toLocaleTimeString('en-GB', { timeZone: 'Asia/Kolkata', hour: '2-digit', minute: '2-digit', hour12: false });
const istDow = () => new Date(new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata' })).getDay();
const MAX_CHANGES = 3000;
const fail = (res, err, msg) => {
  if (err?.status) return res.status(err.status).send({ message: err.message });
  console.error(err);
  return res.status(500).send({ message: msg });
};
const hashToken = (t) => crypto.createHash('sha256').update(String(t)).digest('hex');
const newToken = () => `fpb_${crypto.randomBytes(24).toString('base64url')}`;
const cleanTime = (t) => (/^([01]\d|2[0-3]):[0-5]\d$/.test(String(t || '')) ? String(t) : '17:40');

// ── access ────────────────────────────────────────────────────────────────
// Each person's backups are private: only the owner, the people the owner shares them with
// (or every project member, if the owner turns that on) and roles with code_backups.view_all.
const repoFilter = async (req) => {
  if (req.can('code_backups', 'view_all') || isSuperAdmin(req.user.RoleKey)) return {};
  const uid = String(req.user.id);
  const or = [{ 'OwnerActor.id': uid }];
  if (isId(uid)) or.push({ Access: uid }, { ShareWithProject: true, Project: { $in: await visibleProjectIds(req) } });
  return { $or: or };
};
const loadRepo = async (req, res, { manage = false } = {}) => {
  const { id } = req.params;
  if (!isId(id)) { res.status(404).send({ message: 'Not found' }); return null; }
  const repo = await CodeRepo.findOne({ _id: id, ...(await repoFilter(req)) });
  if (!repo) { res.status(404).send({ message: 'Not found' }); return null; }
  if (manage && !(await canManage(req, repo))) { res.status(403).send({ message: 'Only the owner or an admin can change this' }); return null; }
  return repo;
};
const canManage = async (req, repo) => {
  const uid = String(req.user.id);
  if (isSuperAdmin(req.user.RoleKey) || (req.can('code_backups', 'view_all') && req.can('code_backups', 'edit'))) return true;
  return repo.OwnerActor?.id === uid;
};

// owner shares (or stops sharing) their backups
export const setRepoAccess = async (req, res) => {
  try {
    const repo = await loadRepo(req, res, { manage: true });
    if (!repo) return;
    const before = new Set((repo.Access || []).map(String));
    if (Array.isArray(req.body?.Access)) repo.Access = [...new Set(req.body.Access.filter(isId).map(String))].filter((u) => u !== repo.OwnerActor?.id);
    if (req.body?.ShareWithProject !== undefined) repo.ShareWithProject = !!req.body.ShareWithProject;
    await repo.save();
    const added = (repo.Access || []).map(String).filter((u) => !before.has(u));
    if (added.length) notify(added, { type: 'info', title: `${req.user.Name || 'Someone'} shared code backups with you`, body: repo.Name, link: `/dashboard/code-backups/${repo._id}` });
    logActivity(req, { Module: 'code_backups', Action: 'share', Entity: 'code_repo', EntityId: repo._id, Project: repo.Project, Message: `${repo.Name} · ${repo.Access.length} person(s)${repo.ShareWithProject ? ' + project members' : ''}` });
    const fresh = await CodeRepo.findById(repo._id).populate('Access', 'First_Name Last_Name Image Designation').populate('Owner', 'First_Name Last_Name Image').lean();
    res.send({ message: 'Sharing updated', repo: publicRepo(fresh, { canManage: true }) });
  } catch (err) { fail(res, err, 'Could not update sharing'); }
};

const status = (repo) => {
  const today = istDay();
  const due = (repo.Schedule?.Days || [1, 2, 3, 4, 5, 6]).includes(istDow()) && istHM() >= (repo.Schedule?.Time || '17:40');
  if (repo.Status === 'Paused') return 'paused';
  if (!repo.LastSnapshot?.Day) return 'never';
  if (repo.LastSnapshot.Day === today) return 'ok';
  return due ? 'missed' : 'waiting';
};
const publicRepo = (r, extra = {}) => {
  const o = r.toObject ? r.toObject() : r;
  const { TokenHash, ...rest } = o;
  return { ...rest, HasToken: !!TokenHash || !!o.TokenHint, State: status(o), ...extra };
};

// ── screens ───────────────────────────────────────────────────────────────
export const listRepos = async (req, res) => {
  try {
    const filter = await repoFilter(req);
    if (req.query.project) {
      if (!(await canSeeProject(req, req.query.project))) return res.status(404).send({ message: 'Project not found' });
      filter.Project = req.query.project;
    }
    if (req.query.owner) filter['OwnerActor.id'] = String(req.query.owner);
    const repos = await CodeRepo.find(filter).populate('Project', 'Name Code Color').populate('Owner', 'First_Name Last_Name Image Designation').populate('Access', 'First_Name Last_Name Image Designation').sort({ Name: 1 }).lean();
    const out = [];
    const me = String(req.user.id);
    for (const r of repos) out.push(publicRepo(r, { canManage: await canManage(req, r), mine: r.OwnerActor?.id === me }));
    const storeBytes = req.can('code_backups', 'view_all') ? (await CodeBlob.aggregate([{ $group: { _id: null, b: { $sum: '$Stored' }, n: { $sum: 1 } } }]))[0] : null;
    res.send({ repos: out, canCreate: req.can('code_backups', 'create'), store: storeBytes ? { bytes: storeBytes.b, files: storeBytes.n } : null, today: istDay() });
  } catch (err) { fail(res, err, 'Failed to load code backups'); }
};

export const createRepo = async (req, res) => {
  try {
    const b = req.body || {};
    if (!String(b.Name || '').trim()) return res.status(400).send({ message: 'Give it a name, e.g. "Employee Dashboard – Backend"' });
    if (b.Project && !(await canSeeProject(req, b.Project))) return res.status(404).send({ message: 'Project not found' });
    const token = newToken();
    const uid = String(req.user.id);
    const repo = await CodeRepo.create({
      Name: String(b.Name).trim(), Project: isId(b.Project) ? b.Project : undefined, PathHint: String(b.PathHint || '').trim(),
      Schedule: { Time: cleanTime(b.Time), Days: Array.isArray(b.Days) && b.Days.length ? b.Days.map(Number).filter((d) => d >= 0 && d <= 6) : [1, 2, 3, 4, 5, 6] },
      Excludes: [].concat(b.Excludes || []).map((x) => String(x).trim()).filter(Boolean).slice(0, 100),
      IncludeEnv: !!b.IncludeEnv, MaxFileMB: Math.min(50, Math.max(1, Number(b.MaxFileMB) || 10)), KeepDays: Math.min(3650, Math.max(14, Number(b.KeepDays) || 120)),
      Owner: isId(uid) && !isSuperAdmin(req.user.RoleKey) ? uid : undefined, OwnerActor: actorOf(req), CreatedBy: actorOf(req),
      Access: [].concat(b.Access || []).filter(isId).filter((u) => String(u) !== uid), ShareWithProject: !!b.ShareWithProject,
      TokenHash: hashToken(token), TokenHint: token.slice(-4), TokenCreatedAt: new Date(),
    });
    logActivity(req, { Module: 'code_backups', Action: 'create', Entity: 'code_repo', EntityId: repo._id, Project: repo.Project, Message: repo.Name });
    res.send({ message: 'Backup folder added', repo: publicRepo(repo, { canManage: true }), token });
  } catch (err) { fail(res, err, 'Could not add'); }
};

export const updateRepo = async (req, res) => {
  try {
    const repo = await loadRepo(req, res, { manage: true });
    if (!repo) return;
    const b = req.body || {};
    if (b.Name !== undefined) repo.Name = String(b.Name).trim() || repo.Name;
    if (b.PathHint !== undefined) repo.PathHint = String(b.PathHint).trim();
    if (b.Time !== undefined) repo.Schedule.Time = cleanTime(b.Time);
    if (Array.isArray(b.Days)) repo.Schedule.Days = b.Days.map(Number).filter((d) => d >= 0 && d <= 6);
    if (b.Excludes !== undefined) repo.Excludes = [].concat(b.Excludes || []).map((x) => String(x).trim()).filter(Boolean).slice(0, 100);
    if (b.IncludeEnv !== undefined) repo.IncludeEnv = !!b.IncludeEnv;
    if (b.MaxFileMB !== undefined) repo.MaxFileMB = Math.min(50, Math.max(1, Number(b.MaxFileMB) || 10));
    if (b.KeepDays !== undefined) repo.KeepDays = Math.min(3650, Math.max(14, Number(b.KeepDays) || 120));
    if (b.Status === 'Active' || b.Status === 'Paused') repo.Status = b.Status;
    if (b.Project !== undefined && (!b.Project || (await canSeeProject(req, b.Project)))) repo.Project = isId(b.Project) ? b.Project : undefined;
    await repo.save();
    res.send({ message: 'Saved', repo: publicRepo(repo, { canManage: true }) });
  } catch (err) { fail(res, err, 'Could not save'); }
};

export const rotateToken = async (req, res) => {
  try {
    const repo = await loadRepo(req, res, { manage: true });
    if (!repo) return;
    const token = newToken();
    repo.TokenHash = hashToken(token); repo.TokenHint = token.slice(-4); repo.TokenCreatedAt = new Date();
    await repo.save();
    logActivity(req, { Module: 'code_backups', Action: 'token', Entity: 'code_repo', EntityId: repo._id, Project: repo.Project, Message: `New agent key for ${repo.Name}` });
    res.send({ message: 'New agent key created — the old one stops working now', token });
  } catch (err) { fail(res, err, 'Could not create a key'); }
};

export const deleteRepo = async (req, res) => {
  try {
    const repo = await loadRepo(req, res, { manage: true });
    if (!repo) return;
    if (!req.can('code_backups', 'delete') && !isSuperAdmin(req.user.RoleKey)) return res.status(403).send({ message: 'No permission: code_backups.delete' });
    await CodeSnapshot.deleteMany({ Repo: repo._id });
    await CodeRepo.deleteOne({ _id: repo._id });
    logActivity(req, { Module: 'code_backups', Action: 'delete', Entity: 'code_repo', EntityId: repo._id, Project: repo.Project, Message: repo.Name });
    res.send({ message: 'Removed. Stored files no other backup uses are cleaned up tonight.' });
  } catch (err) { fail(res, err, 'Could not remove'); }
};

export const listSnapshots = async (req, res) => {
  try {
    const repo = await loadRepo(req, res);
    if (!repo) return;
    const snaps = await CodeSnapshot.find({ Repo: repo._id }).select('-Changes -ManifestGz').sort({ Day: -1 }).limit(Math.min(400, Number(req.query.limit) || 120)).lean();
    res.send({ repo: publicRepo(repo, { canManage: await canManage(req, repo) }), snapshots: snaps.map((s) => ({ ...s, CommitCount: (s.Commits || []).length, Commits: undefined })) });
  } catch (err) { fail(res, err, 'Failed to load'); }
};

const loadSnap = async (req, res, withManifest = false) => {
  const { id } = req.params;
  if (!isId(id)) { res.status(404).send({ message: 'Not found' }); return null; }
  const q = CodeSnapshot.findById(id);
  if (withManifest) q.select('+ManifestGz');
  const snap = await q.lean();
  if (!snap) { res.status(404).send({ message: 'Not found' }); return null; }
  const repo = await CodeRepo.findOne({ _id: snap.Repo, ...(await repoFilter(req)) }).lean();
  if (!repo) { res.status(404).send({ message: 'Not found' }); return null; }
  return { snap, repo };
};

export const getSnapshot = async (req, res) => {
  try {
    const x = await loadSnap(req, res);
    if (!x) return;
    const prev = await CodeSnapshot.findOne({ Repo: x.snap.Repo, Day: { $lt: x.snap.Day } }).select('Day _id').sort({ Day: -1 }).lean();
    res.send({ snapshot: x.snap, repo: publicRepo(x.repo), previous: prev });
  } catch (err) { fail(res, err, 'Failed to load'); }
};

export const tree = async (req, res) => {
  try {
    const x = await loadSnap(req, res, true);
    if (!x) return;
    res.send({ files: unpackManifest(x.snap.ManifestGz) });
  } catch (err) { fail(res, err, 'Failed to load files'); }
};

const findInManifest = (manifest, p) => manifest.find((r) => r[0] === p);

export const fileContent = async (req, res) => {
  try {
    const x = await loadSnap(req, res, true);
    if (!x) return;
    const p = safeRel(req.query.path);
    const row = p && findInManifest(unpackManifest(x.snap.ManifestGz), p);
    if (!row) return res.status(404).send({ message: 'File not in this copy' });
    const buf = readBlob(row[1]);
    if (req.query.download === '1' || !looksText(buf) || buf.length > 2 * 1024 * 1024) {
      res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(path.basename(p))}"`);
      res.setHeader('Content-Type', 'application/octet-stream');
      return res.send(buf);
    }
    res.send({ path: p, size: buf.length, text: buf.toString('utf8') });
  } catch (err) { fail(res, err, 'Could not open the file'); }
};

// the same file in the previous daily copy (for a side-by-side / line diff)
export const fileDiff = async (req, res) => {
  try {
    const x = await loadSnap(req, res, true);
    if (!x) return;
    const p = safeRel(req.query.path);
    if (!p) return res.status(400).send({ message: 'Which file?' });
    const prev = await CodeSnapshot.findOne({ Repo: x.snap.Repo, Day: { $lt: x.snap.Day } }).select('+ManifestGz Day').sort({ Day: -1 }).lean();
    const now = findInManifest(unpackManifest(x.snap.ManifestGz), p);
    const before = prev ? findInManifest(unpackManifest(prev.ManifestGz), p) : null;
    const text = (row) => {
      if (!row) return null;
      const b = readBlob(row[1]);
      return looksText(b) && b.length <= 1024 * 1024 ? b.toString('utf8') : `[binary or large file · ${b.length} bytes]`;
    };
    res.send({ path: p, before: text(before), after: text(now), previousDay: prev?.Day || null });
  } catch (err) { fail(res, err, 'Could not compare'); }
};

export const downloadZip = async (req, res) => {
  try {
    const x = await loadSnap(req, res, true);
    if (!x) return;
    const manifest = unpackManifest(x.snap.ManifestGz);
    const folder = String(req.query.folder || '').replace(/\\/g, '/').replace(/^\/+|\/+$/g, '');
    const rows = folder ? manifest.filter((r) => r[0] === folder || r[0].startsWith(`${folder}/`)) : manifest;
    if (!rows.length) return res.status(404).send({ message: 'Nothing to download' });
    if (rows.length > 65000) return res.status(400).send({ message: 'Too many files for one zip — download a folder instead' });
    const base = `${x.repo.Name}`.replace(/[^\w.\- ]+/g, '_').trim() || 'backup';
    logActivity(req, { Module: 'code_backups', Action: 'download', Entity: 'code_snapshot', EntityId: x.snap._id, Project: x.snap.Project, Message: `${x.repo.Name} · ${x.snap.Day}${folder ? ` · ${folder}` : ''}` });
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(`${base}-${x.snap.Day}.zip`)}"`);
    await streamZip(res, rows.map((r) => `${base}/${r[0]}`), async (i) => readBlob(rows[i][1]), new Date(x.snap.TakenAt || Date.now()));
  } catch (err) {
    if (res.headersSent) { console.error(err); res.end(); return; }
    fail(res, err, 'Could not build the zip');
  }
};

export const agentScript = async (req, res) => {
  try {
    if (!fs.existsSync(AGENT_FILE)) return res.status(404).send({ message: 'Agent file missing on the server (tools/code-backup-agent/fuelpay-backup.mjs)' });
    res.setHeader('Content-Type', 'text/javascript; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="fuelpay-backup.mjs"');
    res.send(fs.readFileSync(AGENT_FILE));
  } catch (err) { fail(res, err, 'Could not send the agent'); }
};

// ── agent API ─────────────────────────────────────────────────────────────
export const agentAuth = async (req, res, next) => {
  try {
    const t = req.headers['x-agent-token'] || String(req.headers.authorization || '').replace(/^Bearer\s+/i, '');
    if (!t || !String(t).startsWith('fpb_')) return res.status(401).send({ message: 'Missing agent key' });
    const repo = await CodeRepo.findOne({ TokenHash: hashToken(t) });
    if (!repo) return res.status(401).send({ message: 'This agent key is not valid any more. Create a new one from the dashboard.' });
    req.repo = repo;
    next();
  } catch (err) { fail(res, err, 'Auth failed'); }
};

export const agentConfig = async (req, res) => {
  const r = req.repo;
  const last = await CodeSnapshot.findOne({ Repo: r._id }).select('Day Head TakenAt').sort({ Day: -1 }).lean();
  await CodeRepo.updateOne({ _id: r._id }, { $set: { LastSeenAt: new Date(), LastMachine: String(req.headers['x-agent-machine'] || '').slice(0, 80) } });
  res.send({
    repo: { _id: r._id, Name: r.Name, Schedule: r.Schedule, Excludes: r.Excludes, IncludeEnv: r.IncludeEnv, MaxFileMB: r.MaxFileMB, Status: r.Status },
    last: last ? { Day: last.Day, Head: last.Head, At: last.TakenAt } : null,
    today: istDay(),
  });
};

export const agentMissing = async (req, res) => {
  try {
    const hashes = [...new Set([].concat(req.body?.hashes || []).filter(isHash))].slice(0, 20000);
    const known = new Set((await CodeBlob.find({ _id: { $in: hashes } }).select('_id').lean()).map((b) => b._id));
    // trust the database, but double-check the disk for anything it claims to have
    const missing = hashes.filter((h) => !known.has(h) || !hasBlob(h));
    res.send({ missing });
  } catch (err) { fail(res, err, 'Check failed'); }
};

export const agentBlob = async (req, res) => {
  try {
    const h = String(req.params.hash || '');
    if (!Buffer.isBuffer(req.body) || !req.body.length) return res.status(400).send({ message: 'Empty upload' });
    const { size, stored } = putBlob(h, req.body);
    await CodeBlob.updateOne({ _id: h }, { $setOnInsert: { Size: size, Stored: stored } }, { upsert: true });
    res.send({ ok: true });
  } catch (err) { fail(res, err, 'Upload failed'); }
};

export const agentSnapshot = async (req, res) => {
  try {
    const repo = req.repo;
    if (repo.Status === 'Paused') return res.status(409).send({ message: 'Backups for this folder are paused on the dashboard' });
    const b = req.body || {};
    const rows = [];
    const seen = new Set();
    for (const f of [].concat(b.files || [])) {
      const p = safeRel(f?.p);
      if (!p || !isHash(f?.h) || seen.has(p)) continue;
      seen.add(p);
      rows.push([p, f.h, Number(f.s) || 0]);
    }
    if (!rows.length) return res.status(400).send({ message: 'No files received' });
    const hashes = [...new Set(rows.map((r) => r[1]))];
    const have = new Set((await CodeBlob.find({ _id: { $in: hashes } }).select('_id').lean()).map((x) => x._id));
    const missing = hashes.filter((h) => !have.has(h));
    if (missing.length) return res.status(409).send({ message: `${missing.length} file(s) not uploaded yet`, missing: missing.slice(0, 500) });

    const day = istDay();
    const prev = await CodeSnapshot.findOne({ Repo: repo._id, Day: { $lt: day } }).select('+ManifestGz').sort({ Day: -1 }).lean();
    const sameDay = await CodeSnapshot.findOne({ Repo: repo._id, Day: day }).select('Commits Runs').lean();
    const before = new Map(unpackManifest(prev?.ManifestGz).map((r) => [r[0], r[1]]));
    const changes = [];
    let added = 0; let modified = 0; let deleted = 0;
    for (const [p, h, s] of rows) {
      if (!before.has(p)) { added++; changes.push({ p, t: 'A', s }); }
      else if (before.get(p) !== h) { modified++; changes.push({ p, t: 'M', s }); }
      before.delete(p);
    }
    for (const p of before.keys()) { deleted++; changes.push({ p, t: 'D', s: 0 }); }

    // bytes this copy really added = blobs not referenced by the previous copy
    const prevHashes = new Set(unpackManifest(prev?.ManifestGz).map((r) => r[1]));
    const fresh = hashes.filter((h) => !prevHashes.has(h));
    const freshStored = fresh.length ? (await CodeBlob.aggregate([{ $match: { _id: { $in: fresh } } }, { $group: { _id: null, b: { $sum: '$Stored' } } }]))[0]?.b || 0 : 0;

    const commitsIn = [].concat(b.commits || []).slice(0, 500).map((c) => ({
      h: String(c.h || '').slice(0, 40), a: String(c.a || '').slice(0, 80), e: String(c.e || '').slice(0, 120), d: c.d ? new Date(c.d) : undefined,
      m: String(c.m || '').slice(0, 500), f: Number(c.f) || 0, ins: Number(c.ins) || 0, del: Number(c.del) || 0,
    })).filter((c) => c.h);
    const commitMap = new Map([...(sameDay?.Commits || []), ...commitsIn].map((c) => [c.h, c]));
    const commits = [...commitMap.values()].sort((x, y) => new Date(y.d || 0) - new Date(x.d || 0));

    const doc = {
      Repo: repo._id, Project: repo.Project, Day: day, TakenAt: new Date(), Runs: (sameDay?.Runs || 0) + 1,
      Trigger: b.trigger === 'manual' ? 'manual' : 'schedule', Machine: String(b.machine || '').slice(0, 80),
      Branch: String(b.branch || '').slice(0, 120), Head: String(b.head || '').slice(0, 40), Uncommitted: Number(b.uncommitted) || 0,
      Files: rows.length, TotalBytes: rows.reduce((s, r) => s + r[2], 0), NewBlobs: fresh.length, NewBytes: freshStored,
      Added: added, Modified: modified, Deleted: deleted,
      Changes: changes.sort((x, y) => x.p.localeCompare(y.p)).slice(0, MAX_CHANGES), ChangesTruncated: changes.length > MAX_CHANGES,
      Commits: commits, ManifestGz: packManifest(rows.sort((x, y) => x[0].localeCompare(y[0]))),
    };
    await CodeSnapshot.updateOne({ Repo: repo._id, Day: day }, { $set: doc }, { upsert: true });
    await CodeRepo.updateOne({ _id: repo._id }, {
      $set: {
        LastSeenAt: new Date(), LastMachine: doc.Machine,
        LastSnapshot: { Day: day, At: doc.TakenAt, Files: rows.length, Added: added, Modified: modified, Deleted: deleted, Commits: commits.length, Head: doc.Head, Branch: doc.Branch },
      },
      $inc: { StoredBytes: sameDay ? 0 : freshStored },
    });
    res.send({ message: 'Backup saved', day, files: rows.length, added, modified, deleted, commits: commits.length, newBytes: freshStored });
  } catch (err) { fail(res, err, 'Could not save the backup'); }
};

// ── scheduler jobs ────────────────────────────────────────────────────────
// tell the owner (and project manager) when today's copy did not arrive 1 hour after its time
export const missedBackupAlerts = async () => {
  const today = istDay();
  const hm = istHM();
  const dow = istDow();
  const repos = await CodeRepo.find({ Status: 'Active', MissedNotified: { $ne: today }, 'LastSnapshot.Day': { $ne: today } }).lean();
  for (const r of repos) {
    if (!(r.Schedule?.Days || [1, 2, 3, 4, 5, 6]).includes(dow)) continue;
    const [h, m] = (r.Schedule?.Time || '17:40').split(':').map(Number);
    const late = `${String(Math.min(23, h + 1)).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
    if (hm < late) continue;
    const to = [r.OwnerActor?.id];
    notify([...new Set(to.filter(isId))], { type: 'warning', title: `Code backup missed: ${r.Name}`, body: `No copy arrived today (scheduled ${r.Schedule?.Time || '17:40'}). Is the PC on and the agent installed?`, link: `/dashboard/code-backups/${r._id}` });
    await CodeRepo.updateOne({ _id: r._id }, { $set: { MissedNotified: today } });
  }
};

// keep every daily copy for KeepDays, then one per month; then drop file contents nothing uses
let lastCleanup = '';
export const cleanupBackups = async (force = false) => {
  const today = istDay();
  if (!force && (lastCleanup === today || istHM() < '02:00' || istHM() > '05:00')) return;
  lastCleanup = today;
  for (const r of await CodeRepo.find().select('KeepDays').lean()) {
    const cut = istDay(new Date(Date.now() - (r.KeepDays || 120) * 864e5));
    const old = await CodeSnapshot.find({ Repo: r._id, Day: { $lt: cut } }).select('Day').sort({ Day: 1 }).lean();
    const keepMonth = new Set();
    const drop = [];
    for (const s of old) { const m = s.Day.slice(0, 7); if (keepMonth.has(m)) drop.push(s._id); else keepMonth.add(m); }
    if (drop.length) await CodeSnapshot.deleteMany({ _id: { $in: drop } });
  }
  // garbage-collect blobs no snapshot references (older than a day, so a running upload is safe)
  const used = new Set();
  const cursor = CodeSnapshot.find().select('+ManifestGz').lean().cursor();
  for await (const s of cursor) for (const r of unpackManifest(s.ManifestGz)) used.add(r[1]);
  const orphans = await CodeBlob.find({ createdAt: { $lt: new Date(Date.now() - 864e5) } }).select('_id').lean();
  const gone = orphans.map((b) => b._id).filter((h) => !used.has(h));
  for (const h of gone) removeBlob(h);
  if (gone.length) await CodeBlob.deleteMany({ _id: { $in: gone } });
  if (gone.length) console.log(`code backups: removed ${gone.length} unused stored files from ${STORE_DIR}`);
};
