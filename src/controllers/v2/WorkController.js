import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { fileURLToPath } from 'url';
import Project from '../../models/v2/ProjectModel.js';
import Task from '../../models/v2/TaskModel.js';
import TaskComment from '../../models/v2/CommentModel.js';
import ProjectDoc from '../../models/v2/ProjectDocModel.js';
import { Lookup } from '../../models/v2/LookupModel.js';
import { Sprint, TimeLog, Release, ClientUser } from '../../models/v2/WorkModels.js';
import { canSeeProject, doneStatuses } from '../../services/v2/scopeService.js';
import { myReportIds } from '../../services/v2/peopleScope.js';
import { verifyPassword, passwordProblem } from '../../services/v2/passwordService.js';
import { logActivity, actorOf } from '../../services/v2/activityService.js';
import { notify, emitToChannel } from '../../socket/index.js';

const isId = (v) => mongoose.isValidObjectId(v);
const oid = (v) => new mongoose.Types.ObjectId(String(v));
const fail = (res, e, m) => { console.error(e); res.status(500).send({ message: m }); };
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DOC_ROOT = path.join(__dirname, '../../../private_uploads/projects');

// ═════════════════════════ SPRINTS ═════════════════════════
export const listSprints = async (req, res) => {
  if (!(await canSeeProject(req, req.params.id))) return res.status(404).send({ message: 'Project not found' });
  const [sprints, counts, done] = await Promise.all([
    Sprint.find({ Project: req.params.id }).sort({ Start: -1 }).lean(),
    Task.aggregate([{ $match: { Project: oid(req.params.id), Sprint: { $ne: null } } }, { $group: { _id: '$Sprint', total: { $sum: 1 }, est: { $sum: '$EstimateHours' }, doneList: { $push: '$Status' } } }]),
    doneStatuses(),
  ]);
  const C = Object.fromEntries(counts.map((c) => [String(c._id), { total: c.total, est: c.est, done: c.doneList.filter((s) => done.includes(s)).length }]));
  res.send({ sprints: sprints.map((s) => ({ ...s, Stats: C[String(s._id)] || { total: 0, done: 0, est: 0 } })) });
};

export const saveSprint = async (req, res) => {
  if (!(await canSeeProject(req, req.params.id))) return res.status(404).send({ message: 'Project not found' });
  const { _id, Stats, ...body } = req.body;
  if (body.Status === 'Active') await Sprint.updateMany({ Project: req.params.id, Status: 'Active', _id: { $ne: _id } }, { $set: { Status: 'Completed' } });
  const s = _id ? await Sprint.findByIdAndUpdate(_id, { $set: body }, { new: true }) : await Sprint.create({ ...body, Project: req.params.id });
  logActivity(req, { Module: 'projects', Action: _id ? 'updated' : 'created', Entity: 'Sprint', EntityId: s._id, Project: req.params.id, Message: `${_id ? 'updated' : 'created'} sprint ${s.Name}` });
  res.send({ message: 'Sprint saved', sprint: s });
};

// close sprint → unfinished tasks move to the next planned sprint (or backlog)
export const completeSprint = async (req, res) => {
  const s = await Sprint.findById(req.params.sprintId);
  if (!s || !(await canSeeProject(req, s.Project))) return res.status(404).send({ message: 'Sprint not found' });
  const done = await doneStatuses();
  const next = await Sprint.findOne({ Project: s.Project, Status: 'Planned', _id: { $ne: s._id } }).sort({ Start: 1 });
  const r = await Task.updateMany({ Sprint: s._id, Status: { $nin: done } }, next ? { $set: { Sprint: next._id } } : { $unset: { Sprint: 1 } });
  s.Status = 'Completed'; await s.save();
  if (next) { next.Status = 'Active'; await next.save(); }
  res.send({ message: `Sprint closed · ${r.modifiedCount} unfinished task(s) moved to ${next ? next.Name : 'the backlog'}` });
};

export const deleteSprint = async (req, res) => {
  await Task.updateMany({ Sprint: req.params.sprintId }, { $unset: { Sprint: 1 } });
  await Sprint.findByIdAndDelete(req.params.sprintId);
  res.send({ message: 'Sprint deleted' });
};

export const setTaskSprint = async (req, res) => {
  const { tasks = [], sprint } = req.body;
  await Task.updateMany({ _id: { $in: tasks.filter(isId) } }, sprint ? { $set: { Sprint: sprint } } : { $unset: { Sprint: 1 } });
  res.send({ message: 'Updated' });
};

// remaining estimate per day → burndown chart
export const burndown = async (req, res) => {
  const s = await Sprint.findById(req.params.sprintId).lean();
  if (!s) return res.status(404).send({ message: 'Sprint not found' });
  const done = await doneStatuses();
  const tasks = await Task.find({ Sprint: s._id }).select('EstimateHours Status CompletedAt').lean();
  const total = tasks.reduce((t, x) => t + (x.EstimateHours || 1), 0);
  const days = [];
  const start = new Date(s.Start), end = new Date(s.End);
  const span = Math.max(1, Math.round((end - start) / 864e5));
  for (let i = 0; i <= span; i++) {
    const d = new Date(start.getTime() + i * 864e5);
    const dayEnd = new Date(d); dayEnd.setHours(23, 59, 59);
    const burned = tasks.filter((t) => done.includes(t.Status) && t.CompletedAt && new Date(t.CompletedAt) <= dayEnd).reduce((a, t) => a + (t.EstimateHours || 1), 0);
    days.push({ label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), ideal: Math.round((total - (total * i) / span) * 10) / 10, remaining: d <= new Date() ? Math.round((total - burned) * 10) / 10 : null });
  }
  res.send({ total, days });
};

// ═════════════════════════ TIME TRACKING ═════════════════════════
const syncLogged = async (taskId) => {
  const [agg] = await TimeLog.aggregate([{ $match: { Task: oid(taskId) } }, { $group: { _id: null, m: { $sum: '$Minutes' } } }]);
  await Task.updateOne({ _id: taskId }, { $set: { LoggedHours: Math.round(((agg?.m || 0) / 60) * 10) / 10 } });
};

export const runningTimer = async (req, res) => {
  const t = isId(req.user.id) ? await TimeLog.findOne({ Employee: req.user.id, End: null }).populate('Task', 'Key Title Project').lean() : null;
  res.send({ timer: t });
};

export const startTimer = async (req, res) => {
  const task = await Task.findById(req.params.taskId).lean();
  if (!task || !(await canSeeProject(req, task.Project))) return res.status(404).send({ message: 'Task not found' });
  const running = await TimeLog.findOne({ Employee: req.user.id, End: null });
  if (running) { running.End = new Date(); running.Minutes = Math.max(1, Math.round((running.End - running.Start) / 60000)); await running.save(); await syncLogged(running.Task); }
  const log = await TimeLog.create({ Task: task._id, Project: task.Project, Employee: req.user.id, Start: new Date(), End: null });
  res.send({ message: `Timer started on ${task.Key}`, timer: log });
};

export const stopTimer = async (req, res) => {
  const log = await TimeLog.findOne({ Employee: req.user.id, End: null });
  if (!log) return res.status(400).send({ message: 'No timer running' });
  log.End = new Date(); log.Minutes = Math.max(1, Math.round((log.End - log.Start) / 60000)); log.Note = req.body.note || log.Note;
  await log.save(); await syncLogged(log.Task);
  res.send({ message: `Logged ${Math.floor(log.Minutes / 60)}h ${log.Minutes % 60}m`, log });
};

export const addManualTime = async (req, res) => {
  const task = await Task.findById(req.params.taskId).lean();
  if (!task || !(await canSeeProject(req, task.Project))) return res.status(404).send({ message: 'Task not found' });
  const minutes = Math.round(Number(req.body.hours || 0) * 60);
  if (minutes <= 0) return res.status(400).send({ message: 'Enter hours' });
  const day = req.body.date ? new Date(`${req.body.date}T10:00:00+05:30`) : new Date();
  await TimeLog.create({ Task: task._id, Project: task.Project, Employee: req.user.id, Start: day, End: new Date(day.getTime() + minutes * 60000), Minutes: minutes, Note: req.body.note, Manual: true });
  await syncLogged(task._id);
  res.send({ message: 'Time added' });
};

export const taskLogs = async (req, res) => res.send({ logs: await TimeLog.find({ Task: req.params.taskId }).populate('Employee', 'First_Name Last_Name Image').sort({ Start: -1 }).lean() });

export const deleteLog = async (req, res) => {
  const log = await TimeLog.findById(req.params.logId);
  if (log && (String(log.Employee) === String(req.user.id) || req.can('timesheets', 'view_all'))) { await log.deleteOne(); await syncLogged(log.Task); }
  res.send({ message: 'Removed' });
};

// weekly timesheet: rows = tasks, columns = days
export const timesheet = async (req, res) => {
  const emp = req.query.employee || req.user.id;
  if (String(emp) !== String(req.user.id) && !req.can('timesheets', 'view_all') && !(await myReportIds(req.user.id)).includes(String(emp))) return res.status(403).send({ message: 'No permission' });
  const start = req.query.week ? new Date(`${req.query.week}T00:00:00+05:30`) : (() => { const d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; })();
  const end = new Date(start.getTime() + 7 * 864e5);
  const logs = await TimeLog.find({ Employee: emp, Start: { $gte: start, $lt: end } }).populate('Task', 'Key Title').populate('Project', 'Name Code Color').lean();
  const rows = {};
  logs.forEach((l) => {
    const k = String(l.Task?._id);
    rows[k] = rows[k] || { task: l.Task, project: l.Project, days: Array(7).fill(0), total: 0 };
    const di = Math.floor((new Date(l.Start) - start) / 864e5);
    const m = l.End ? l.Minutes : Math.round((Date.now() - new Date(l.Start)) / 60000);
    if (di >= 0 && di < 7) { rows[k].days[di] += m; rows[k].total += m; }
  });
  const list = Object.values(rows);
  const daily = Array.from({ length: 7 }, (_, i) => list.reduce((t, r) => t + r.days[i], 0));
  res.send({ weekStart: start, rows: list, daily, total: daily.reduce((a, b) => a + b, 0) });
};

// ═════════════════════════ RELEASES ═════════════════════════
export const listReleases = async (req, res) => {
  if (!(await canSeeProject(req, req.params.id))) return res.status(404).send({ message: 'Project not found' });
  res.send({ releases: await Release.find({ Project: req.params.id }).populate('Tasks', 'Key Title Type').sort({ createdAt: -1 }).lean() });
};

// draft notes from tasks finished since the last release
export const draftRelease = async (req, res) => {
  if (!(await canSeeProject(req, req.params.id))) return res.status(404).send({ message: 'Project not found' });
  const last = await Release.findOne({ Project: req.params.id, Status: 'Released' }).sort({ Date: -1 }).lean();
  const done = await doneStatuses();
  const released = new Set((await Release.distinct('Tasks', { Project: req.params.id })).map(String));
  const tasks = (await Task.find({ Project: req.params.id, Status: { $in: done }, ...(last?.Date ? { CompletedAt: { $gt: last.Date } } : {}) }).sort({ CompletedAt: 1 }).lean()).filter((t) => !released.has(String(t._id)));
  const types = Object.fromEntries((await Lookup.find({ Category: 'task_type' }).lean()).map((t) => [t.Value, t.Label]));
  const groups = {};
  tasks.forEach((t) => (groups[types[t.Type] || t.Type] = groups[types[t.Type] || t.Type] || []).push(`- ${t.Title} (${t.Key})`));
  const order = ['Feature', 'Improvement', 'Bug'];
  const notes = Object.keys(groups).sort((a, b) => (order.indexOf(a) + 9) % 9 - (order.indexOf(b) + 9) % 9).map((g) => `### ${g === 'Bug' ? 'Fixes' : g + 's'}\n${groups[g].join('\n')}`).join('\n\n');
  const v = last?.Version?.match(/^(\d+)\.(\d+)(?:\.(\d+))?/);
  res.send({ draft: { Version: v ? `${v[1]}.${Number(v[2]) + 1}.0` : '1.0.0', Title: '', Notes: notes || '_No finished tasks since the last release._', Tasks: tasks.map((t) => t._id) } });
};

export const saveRelease = async (req, res) => {
  if (!(await canSeeProject(req, req.params.id))) return res.status(404).send({ message: 'Project not found' });
  const { _id, ...body } = req.body;
  if (body.Status === 'Released' && !body.Date) body.Date = new Date();
  const r = _id ? await Release.findByIdAndUpdate(_id, { $set: body }, { new: true }) : await Release.create({ ...body, Project: req.params.id, CreatedBy: actorOf(req) });
  if (body.Status === 'Released') {
    const p = await Project.findById(req.params.id).lean();
    emitToChannel(`project:${p._id}`, 'chat:new', { _id: `rel-${r._id}`, Channel: `project:${p._id}`, Sender: actorOf(req), Body: `🚀 Released ${p.Code} v${r.Version}${r.Title ? ` — ${r.Title}` : ''}`, createdAt: new Date(), ReadBy: [] });
    logActivity(req, { Module: 'projects', Action: 'released', Entity: 'Release', EntityId: r._id, Project: p._id, Message: `released v${r.Version}` });
  }
  res.send({ message: 'Release saved', release: r });
};
export const deleteRelease = async (req, res) => { await Release.findByIdAndDelete(req.params.relId); res.send({ message: 'Deleted' }); };

// ═════════════════════════ GITHUB / GITLAB ═════════════════════════
export const gitSecret = async (req, res) => {
  if (!(await canSeeProject(req, req.params.id))) return res.status(404).send({ message: 'Project not found' });
  let p = await Project.findById(req.params.id).select('+GitSecret');
  if (!p.GitSecret || req.body?.regenerate) { p.GitSecret = crypto.randomBytes(18).toString('hex'); await p.save(); }
  res.send({ path: `/v2/integrations/git/${p._id}?token=${p.GitSecret}` });
};

// public webhook — commit messages / PR titles mentioning task keys (e.g. EMPD-12) are linked
export const gitWebhook = async (req, res) => {
  try {
    const p = await Project.findById(req.params.projectId).select('+GitSecret').lean();
    if (!p || !p.GitSecret || req.query.token !== p.GitSecret) return res.status(401).send({ message: 'Bad token' });
    const b = req.body || {};
    const gh = req.headers['x-github-event'], gl = req.headers['x-gitlab-event'];
    const events = [];
    if (gh === 'push' || gl === 'Push Hook') {
      (b.commits || []).forEach((c) => events.push({ text: c.message, kind: 'commit', who: c.author?.name || b.user_name, url: c.url, ref: (c.id || '').slice(0, 7) }));
    } else if (gh === 'pull_request' || gl === 'Merge Request Hook') {
      const pr = b.pull_request || b.object_attributes || {};
      const merged = gh ? b.action === 'closed' && pr.merged : pr.action === 'merge' || pr.state === 'merged';
      const opened = gh ? b.action === 'opened' : pr.action === 'open';
      events.push({ text: `${pr.title || ''} ${pr.body || pr.description || ''} ${pr.head?.ref || pr.source_branch || ''}`, kind: merged ? 'merged' : opened ? 'opened' : 'updated', who: pr.user?.login || b.user?.name, url: pr.html_url || pr.url, ref: `#${pr.number || pr.iid}` });
    }
    const re = new RegExp(`\\b${p.Code}-(\\d+)\\b`, 'gi');
    const done = await doneStatuses();
    let linked = 0;
    for (const ev of events) {
      const keys = [...new Set([...String(ev.text).matchAll(re)].map((m) => `${p.Code}-${m[1]}`.toUpperCase()))];
      for (const key of keys) {
        const task = await Task.findOne({ Project: p._id, Key: key });
        if (!task) continue;
        linked++;
        const label = ev.kind === 'commit' ? `commit ${ev.ref}` : `PR ${ev.ref} ${ev.kind}`;
        await TaskComment.create({ Task: task._id, Project: p._id, Author: { id: 'git', Name: ev.who || 'Git' }, Kind: 'system', Body: `🔗 ${label}: ${String(ev.text).split('\n')[0].slice(0, 160)}${ev.url ? ` — ${ev.url}` : ''}` });
        if (ev.kind === 'opened' && !done.includes(task.Status)) { task.Status = 'in_review'; task.ReviewStatus = task.ReviewStatus === 'None' ? 'Pending' : task.ReviewStatus; }
        if (ev.kind === 'merged') { task.Status = done[0] || 'done'; task.CompletedAt = new Date(); }
        await task.save();
      }
    }
    res.send({ ok: true, linked });
  } catch (e) { fail(res, e, 'Webhook failed'); }
};

// ═════════════════════════ CLIENT PORTAL ═════════════════════════
export const listClients = async (req, res) => res.send({ clients: await ClientUser.find().populate('Projects', 'Name Code Color').sort({ createdAt: -1 }).lean() });

export const saveClient = async (req, res) => {
  try {
    const { _id, ...body } = req.body;
    if (!body.Email || !body.Name) return res.status(400).send({ message: 'Name and email are required' });
    if (!_id && passwordProblem(body.Password || '')) return res.status(400).send({ message: `Password: ${passwordProblem(body.Password || '')}` });
    if (_id && !body.Password) delete body.Password;
    const c = _id ? await ClientUser.findByIdAndUpdate(_id, { $set: body }, { new: true }) : await ClientUser.create(body);
    if (body.Projects?.length) await Project.updateMany({ _id: { $in: body.Projects } }, { $set: { ClientVisible: true } });
    res.send({ message: 'Client saved', client: c });
  } catch (e) { fail(res, e, e.code === 11000 ? 'Email already used' : 'Failed to save client'); }
};
export const deleteClient = async (req, res) => { await ClientUser.findByIdAndDelete(req.params.id); res.send({ message: 'Client removed' }); };

export const shareDoc = async (req, res) => {
  await ProjectDoc.updateOne({ _id: req.params.docId, Project: req.params.id }, { $set: { SharedWithClient: !!req.body.shared } });
  res.send({ message: req.body.shared ? 'Shared with client' : 'No longer shared' });
};

export const clientLogin = async (req, res) => {
  const c = await ClientUser.findOne({ Email: new RegExp(`^${String(req.body.Email || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }).select('+Password');
  if (!c || c.Status !== 'Active' || !(await verifyPassword(req.body.Password, c.Password))) return res.status(401).send({ message: 'Invalid credentials' });
  c.LastLoginAt = new Date(); await c.save();
  const token = jwt.sign({ id: c._id, Name: c.Name, Source: 'client', tv: c.TokenVersion || 0 }, process.env.TOKENSECRET, { expiresIn: '7d' });
  res.send({ token, client: { Name: c.Name, Company: c.Company, Email: c.Email } });
};

export const clientAuth = async (req, res, next) => {
  try {
    const u = jwt.verify((req.headers.authorization || '').split(' ')[1], process.env.TOKENSECRET);
    if (u.Source !== 'client') return res.status(401).send({ message: 'Client login required' });
    const c = await ClientUser.findById(u.id).lean();
    if (!c || c.Status !== 'Active' || (c.TokenVersion || 0) !== (u.tv || 0)) return res.status(401).send({ message: 'Session ended' });
    req.client = c; next();
  } catch { res.status(401).send({ message: 'Please log in' }); }
};

export const clientPortal = async (req, res) => {
  const done = await doneStatuses();
  const projects = await Project.find({ _id: { $in: req.client.Projects } }).select('Name Code Color Stage Status StartDate DueDate Description').lean();
  const stages = await Lookup.find({ Category: 'project_stage' }).sort({ Order: 1 }).lean();
  const out = [];
  for (const p of projects) {
    const [tasks, docs, releases] = await Promise.all([
      Task.find({ Project: p._id }).select('Title Key Status Type CompletedAt DueDate').lean(),
      ProjectDoc.find({ Project: p._id, SharedWithClient: true, Confidential: { $ne: true } }).select('Name Size Category createdAt').lean(),
      Release.find({ Project: p._id, Status: 'Released' }).select('Version Title Date Notes').sort({ Date: -1 }).limit(10).lean(),
    ]);
    const finished = tasks.filter((t) => done.includes(t.Status));
    out.push({
      ...p, StageLabel: stages.find((s) => s.Value === p.Stage)?.Label || p.Stage, stages: stages.map((s) => ({ Label: s.Label, Value: s.Value })),
      progress: tasks.length ? Math.round((finished.length / tasks.length) * 100) : 0, total: tasks.length, done: finished.length,
      recent: finished.sort((a, b) => new Date(b.CompletedAt) - new Date(a.CompletedAt)).slice(0, 8).map((t) => ({ Title: t.Title, Key: t.Key, CompletedAt: t.CompletedAt })),
      docs, releases,
    });
  }
  res.send({ client: { Name: req.client.Name, Company: req.client.Company }, projects: out });
};

export const clientDownload = async (req, res) => {
  const doc = await ProjectDoc.findOne({ _id: req.params.docId, SharedWithClient: true, Confidential: { $ne: true } });
  if (!doc || !req.client.Projects.map(String).includes(String(doc.Project))) return res.status(404).send({ message: 'Not found' });
  const full = path.join(DOC_ROOT, doc.StoredAs);
  if (!full.startsWith(DOC_ROOT) || !fs.existsSync(full)) return res.status(404).send({ message: 'File missing' });
  res.setHeader('Content-Type', doc.Mime || 'application/octet-stream');
  res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(doc.Name)}"`);
  fs.createReadStream(full).pipe(res);
};
