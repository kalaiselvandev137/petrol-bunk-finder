import crypto from 'crypto';
import mongoose from 'mongoose';
import XLSX from 'xlsx';
import { Employee } from '../../models/EmployeeModel.js';
import { Attendance } from '../../models/AttendanceModel.js';
import { Borrower } from '../../models/BorrowerModel.js';
import Project from '../../models/v2/ProjectModel.js';
import Task from '../../models/v2/TaskModel.js';
import Leave from '../../models/v2/LeaveModel.js';
import Holiday from '../../models/v2/HolidayModel.js';
import ProjectDoc from '../../models/v2/ProjectDocModel.js';
import ChatMessage from '../../models/v2/ChatModel.js';
import { Meeting, Article, ReportSchedule, AutomationRule } from '../../models/v2/CollabModels.js';
import { Lead } from '../../models/v2/SalesPlusModels.js';
import { PayrollRun } from '../../models/v2/HrPlusModels.js';
import { TimeLog } from '../../models/v2/WorkModels.js';
import { projectScope } from '../../services/v2/scopeService.js';
import { peopleFilter } from '../../services/v2/peopleScope.js';
import { dmChannel } from '../../services/v2/chatAccess.js';
import { actorOf, logActivity } from '../../services/v2/activityService.js';
import { notify, emitToChannel } from '../../socket/index.js';

const isId = (v) => mongoose.isValidObjectId(v);
const fail = (res, e, m) => { console.error(e); res.status(500).send({ message: m }); };
const EMP = 'First_Name Last_Name Image Designation';
const jitsi = (room) => `https://meet.jit.si/${room}`;
const roomName = (seed) => `pm-${crypto.createHash('sha1').update(seed + Date.now()).digest('hex').slice(0, 12)}`;

// ═════════════════════════ MEETINGS & CALENDAR ═════════════════════════
export const saveMeeting = async (req, res) => {
  try {
    const { _id, ...body } = req.body;
    if (!body.Title || !body.Start) return res.status(400).send({ message: 'Title and start time are required' });
    if (!body.End) body.End = new Date(new Date(body.Start).getTime() + 30 * 60000);
    if (!body.Link && body.Online !== false) { body.Room = roomName(body.Title); body.Link = jitsi(body.Room); }
    const me = isId(req.user.id) ? [String(req.user.id)] : [];
    body.Attendees = [...new Set([...(body.Attendees || []).map(String), ...me])].filter(isId);
    const m = _id ? await Meeting.findByIdAndUpdate(_id, { $set: { ...body, Reminded: false } }, { new: true }) : await Meeting.create({ ...body, CreatedBy: actorOf(req) });
    const when = new Date(m.Start).toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Asia/Kolkata' });
    notify(m.Attendees.filter((a) => String(a) !== String(req.user.id)), { type: 'task', title: `${_id ? 'Meeting updated' : 'Meeting invite'}: ${m.Title}`, body: `${when} · ${req.user.Name}`, link: '/dashboard/calendar' });
    res.send({ message: 'Meeting saved', meeting: m });
  } catch (e) { fail(res, e, 'Failed to save meeting'); }
};

export const deleteMeeting = async (req, res) => {
  const m = await Meeting.findById(req.params.id);
  if (m) {
    notify(m.Attendees.filter((a) => String(a) !== String(req.user.id)), { type: 'warning', title: `Meeting cancelled: ${m.Title}`, link: '/dashboard/calendar' });
    await m.deleteOne();
  }
  res.send({ message: 'Meeting cancelled' });
};

// everything for a month view: my meetings, approved leave, holidays, my task due dates
export const calendar = async (req, res) => {
  const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : new Date().toISOString().slice(0, 7);
  const [y, m] = month.split('-').map(Number);
  const from = new Date(y, m - 1, 1), to = new Date(y, m, 0, 23, 59, 59);
  const uid = req.user.id;
  const all = req.can('meetings', 'view_all');
  const [meetings, leaves, holidays, tasks] = await Promise.all([
    Meeting.find({ Start: { $gte: from, $lte: to }, ...(all ? {} : { $or: [{ Attendees: isId(uid) ? uid : null }, { 'CreatedBy.id': String(uid) }] }) }).populate('Attendees', EMP).lean(),
    Leave.find({ Status: 'Approved', From: { $lte: to }, To: { $gte: from } }).populate('Employee', 'First_Name Last_Name').lean(),
    Holiday.find({ Date: { $gte: from, $lte: to } }).lean(),
    isId(uid) ? Task.find({ Assignee: uid, DueDate: { $gte: from, $lte: to } }).select('Key Title DueDate Project Status').populate('Project', 'Name Color').lean() : [],
  ]);
  res.send({ month, meetings, leaves, holidays, tasks });
};

// one-click audio / video call in a DM or group → Jitsi room, invite posted in the chat
export const startCall = async (req, res) => {
  const { channel, video = true } = req.body;
  if (!channel) return res.status(400).send({ message: 'Channel required' });
  const room = roomName(channel);
  const link = jitsi(room) + (video ? '' : '#config.startWithVideoMuted=true');
  const msg = await ChatMessage.create({ Channel: channel, Sender: actorOf(req), Body: `📞 ${req.user.Name} started a ${video ? 'video' : 'voice'} call — join: ${link}`, ReadBy: [String(req.user.id)] });
  emitToChannel(channel, 'chat:new', msg.toObject());
  emitToChannel(channel, 'call:ring', { channel, link, from: { id: String(req.user.id), Name: req.user.Name }, video });
  res.send({ link, room });
};

// ═════════════════════════ KNOWLEDGE BASE ═════════════════════════
export const listArticles = async (req, res) => {
  const filter = {};
  if (req.query.q) filter.$or = [{ Title: { $regex: req.query.q, $options: 'i' } }, { Body: { $regex: req.query.q, $options: 'i' } }, { Tags: { $regex: req.query.q, $options: 'i' } }];
  if (req.query.category) filter.Category = req.query.category;
  if (!req.can('knowledge_base', 'edit') && isId(req.user.id)) {
    const me = await Employee.findById(req.user.id).select('Department').lean();
    filter.$and = [{ $or: [{ Department: null }, { Department: me?.Department }] }];
  }
  const articles = await Article.find(filter).select(req.query.full ? '' : '-Body').populate('Department', 'Name').sort({ Pinned: -1, updatedAt: -1 }).limit(300).lean();
  const categories = await Article.distinct('Category');
  res.send({ articles, categories: categories.filter(Boolean) });
};
export const getArticle = async (req, res) => {
  const a = await Article.findByIdAndUpdate(req.params.id, { $inc: { Views: 1 } }, { new: true }).populate('Department', 'Name').lean();
  res.send({ article: a });
};
export const saveArticle = async (req, res) => {
  const { _id, Views, ...body } = req.body;
  if (!body.Title) return res.status(400).send({ message: 'Title is required' });
  if (body.Department === '') body.Department = null;
  if (typeof body.Tags === 'string') body.Tags = body.Tags.split(',').map((t) => t.trim()).filter(Boolean);
  const a = _id ? await Article.findByIdAndUpdate(_id, { $set: { ...body, UpdatedBy: actorOf(req) } }, { new: true }) : await Article.create({ ...body, Author: actorOf(req) });
  res.send({ message: 'Article saved', article: a });
};
export const deleteArticle = async (req, res) => { await Article.findByIdAndDelete(req.params.id); res.send({ message: 'Deleted' }); };

// ═════════════════════════ GLOBAL SEARCH ═════════════════════════
export const search = async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) return res.send({ results: [] });
    const re = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    const out = [];
    const jobs = [];
    jobs.push(Employee.find({ Status: 'Active', $or: [{ First_Name: re }, { Last_Name: re }, { Email: re }, { Designation: re }] }).select(EMP).limit(6).lean()
      .then((r) => r.forEach((e) => out.push({ type: 'Person', title: `${e.First_Name} ${e.Last_Name || ''}`.trim(), sub: e.Designation, link: `/dashboard/team-chat?dm=${e._id}`, image: e.Image?.[0] }))));
    if (req.can('projects', 'view')) {
      const scope = await projectScope(req);
      jobs.push(Project.find({ ...scope, $or: [{ Name: re }, { Code: re }, { Client: re }] }).limit(5).lean().then((r) => r.forEach((p) => out.push({ type: 'Project', title: p.Name, sub: p.Code, link: `/dashboard/projects/${p._id}`, color: p.Color }))));
      const pids = await Project.distinct('_id', scope);
      jobs.push(Task.find({ Project: { $in: pids }, $or: [{ Title: re }, { Key: re }] }).limit(8).lean().then((r) => r.forEach((t) => out.push({ type: 'Task', title: t.Title, sub: t.Key, link: `/dashboard/projects/${t.Project}?task=${t._id}` }))));
      jobs.push(ProjectDoc.find({ Project: { $in: pids }, Name: re, Confidential: { $ne: true } }).limit(5).lean().then((r) => r.forEach((d) => out.push({ type: 'File', title: d.Name, sub: 'Project file', link: `/dashboard/projects/${d.Project}?tab=files` }))));
    }
    if (req.can('borrowers', 'view')) {
      const bf = req.user.Role === 'Sales_Man' ? { Sales_Man: req.user.Name } : {};
      jobs.push(Borrower.find({ ...bf, $or: [{ Name: re }, { Business_Name: re }, { Lead_ID: re }, { Primary_Mobile: re }] }).limit(6).lean().then((r) => r.forEach((b) => out.push({ type: 'Borrower', title: b.Business_Name || b.Name, sub: `${b.Name || ''} · DPD ${b.DPD ?? 0}`, link: `/dashboard/borrowers?q=${encodeURIComponent(b.Lead_ID || b.Name)}` }))));
    }
    if (req.can('leads', 'view')) {
      const lf = await peopleFilter(req, 'leads', 'Owner');
      jobs.push(Lead.find({ ...lf, $or: [{ Name: re }, { Business: re }, { Phone: re }] }).limit(5).lean().then((r) => r.forEach((l) => out.push({ type: 'Lead', title: l.Name, sub: l.Business || l.Stage, link: `/dashboard/leads?open=${l._id}` }))));
    }
    if (req.can('knowledge_base', 'view')) jobs.push(Article.find({ $or: [{ Title: re }, { Tags: re }] }).limit(5).lean().then((r) => r.forEach((a) => out.push({ type: 'Article', title: a.Title, sub: a.Category, link: `/dashboard/knowledge?open=${a._id}` }))));
    await Promise.all(jobs);
    res.send({ results: out });
  } catch (e) { fail(res, e, 'Search failed'); }
};

// ═════════════════════════ EXPORTS & SCHEDULED REPORTS ═════════════════════════
const name = (e) => (e ? `${e.First_Name || ''} ${e.Last_Name || ''}`.trim() : '');
const d = (x) => (x ? new Date(x).toLocaleDateString('en-IN') : '');
const t = (x) => (x ? new Date(x).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }) : '');

// entity → { label, permission, rows(req, params) }
export const EXPORTS = {
  employees: { label: 'Employees', perm: ['employees', 'view'], rows: async () => (await Employee.find().populate('Department', 'Name').populate('Team', 'Name').lean()).map((e) => ({ Code: e.Employee_Code, Name: name(e), Email: e.Email, Mobile: e.Mobilenumber, Role: e.Role, Designation: e.Designation, Department: e.Department?.Name, Team: e.Team?.Name, Joined: d(e.Joining_Date), Status: e.Status })) },
  attendance: { label: 'Attendance (month)', perm: ['attendance', 'view'], rows: async (p) => { const month = p.month || new Date().toISOString().slice(0, 7); const recs = await Attendance.find({ date: { $regex: `^${month}` } }).populate('employeeId', 'First_Name Last_Name Employee_Code').sort({ date: 1 }).lean(); return recs.map((r) => ({ Date: r.date, Code: r.employeeId?.Employee_Code, Name: name(r.employeeId), Status: r.status, In: t(r.checkInAt), Out: t(r.checkOutAt), Hours: r.workMinutes ? (r.workMinutes / 60).toFixed(2) : '', Late: r.late ? `${r.lateMinutes} min` : '', Location: r.officeName || r.geoStatus || '', Face: r.faceVerified ? 'Yes' : '' })); } },
  leaves: { label: 'Leave', perm: ['leaves', 'view_all'], rows: async () => (await Leave.find().populate('Employee', 'First_Name Last_Name').sort({ From: -1 }).limit(5000).lean()).map((l) => ({ Employee: name(l.Employee), Type: l.Type, From: d(l.From), To: d(l.To), Days: l.Days, Status: l.Status, Reason: l.Reason, Approver: l.Approver?.Name })) },
  tasks: { label: 'Tasks', perm: ['tasks', 'view_all'], rows: async () => (await Task.find().populate('Assignee', 'First_Name Last_Name').populate('Project', 'Name').lean()).map((x) => ({ Key: x.Key, Title: x.Title, Project: x.Project?.Name, Status: x.Status, Priority: x.Priority, Type: x.Type, Assignee: name(x.Assignee), Due: d(x.DueDate), Estimate: x.EstimateHours, Logged: x.LoggedHours, Completed: d(x.CompletedAt) })) },
  borrowers: { label: 'Borrowers', perm: ['borrowers', 'export'], rows: async () => (await Borrower.find().lean()).map((b) => ({ LeadID: b.Lead_ID, Business: b.Business_Name, Name: b.Name, Mobile: b.Primary_Mobile, Salesman: b.Sales_Man, Approved: b.Approved_Line_Amount, Active: b.Active_Line_Amount, DPD: b.DPD, ROI: b.ROI_Value, Status: b.Status, Activated: d(b.Line_Activation_Date) })) },
  leads: { label: 'Leads', perm: ['leads', 'view_all'], rows: async () => (await Lead.find().populate('Owner', 'First_Name Last_Name').lean()).map((l) => ({ Name: l.Name, Business: l.Business, Phone: l.Phone, City: l.City, Source: l.Source, Stage: l.Stage, Value: l.Value, Owner: name(l.Owner), FollowUp: d(l.NextFollowUp), Created: d(l.createdAt) })) },
  payroll: { label: 'Payroll (month)', perm: ['payroll', 'view'], rows: async (p) => { const run = await PayrollRun.findOne({ Month: p.month || new Date().toISOString().slice(0, 7) }).lean(); return (run?.Items || []).map((i) => ({ Code: i.Code, Name: i.Name, Department: i.Department, PaidDays: i.PaidDays, LOP: i.LopDays, Gross: i.Gross, Deductions: i.TotalDeductions, Net: i.Net, ...Object.fromEntries((i.Earnings || []).map((e) => [e.Name, e.Amount])), ...Object.fromEntries((i.DeductionsList || []).map((x) => [x.Name, x.Amount])) })); } },
  timesheets: { label: 'Timesheets', perm: ['timesheets', 'view_all'], rows: async (p) => { const from = new Date(Date.now() - (Number(p.days) || 30) * 864e5); return (await TimeLog.find({ Start: { $gte: from } }).populate('Employee', 'First_Name Last_Name').populate('Task', 'Key Title').populate('Project', 'Name').lean()).map((l) => ({ Date: d(l.Start), Employee: name(l.Employee), Project: l.Project?.Name, Task: `${l.Task?.Key || ''} ${l.Task?.Title || ''}`, Hours: (l.Minutes / 60).toFixed(2), Note: l.Note })); } },
};

export const buildWorkbook = async (entity, params = {}) => {
  const def = EXPORTS[entity];
  const rows = await def.rows(params);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows.length ? rows : [{ Info: 'No data' }]), def.label.slice(0, 30));
  return { buffer: XLSX.write(wb, { type: 'buffer', bookType: params.format === 'csv' ? 'csv' : 'xlsx' }), count: rows.length };
};

export const exportList = (req, res) => res.send({ entities: Object.entries(EXPORTS).filter(([, v]) => req.can(...v.perm)).map(([k, v]) => ({ key: k, label: v.label })) });

export const exportData = async (req, res) => {
  try {
    const def = EXPORTS[req.params.entity];
    if (!def) return res.status(404).send({ message: 'Unknown export' });
    if (!req.can(...def.perm)) return res.status(403).send({ message: 'No permission to export this' });
    const { buffer } = await buildWorkbook(req.params.entity, req.query);
    const ext = req.query.format === 'csv' ? 'csv' : 'xlsx';
    logActivity(req, { Module: 'reports', Action: 'exported', Entity: req.params.entity, Message: `exported ${def.label}` });
    res.setHeader('Content-Type', ext === 'csv' ? 'text/csv' : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="${req.params.entity}-${new Date().toISOString().slice(0, 10)}.${ext}"`);
    res.send(buffer);
  } catch (e) { fail(res, e, 'Export failed'); }
};

export const listSchedules = async (req, res) => res.send({ schedules: await ReportSchedule.find().sort({ createdAt: -1 }).lean() });
export const saveSchedule = async (req, res) => {
  const { _id, ...body } = req.body;
  if (!EXPORTS[body.Entity]) return res.status(400).send({ message: 'Choose a report' });
  if (typeof body.Recipients === 'string') body.Recipients = body.Recipients.split(/[,\s]+/).filter((x) => /\S+@\S+/.test(x));
  const s = _id ? await ReportSchedule.findByIdAndUpdate(_id, { $set: body }, { new: true }) : await ReportSchedule.create({ ...body, CreatedBy: actorOf(req) });
  res.send({ message: 'Schedule saved', schedule: s });
};
export const deleteSchedule = async (req, res) => { await ReportSchedule.findByIdAndDelete(req.params.id); res.send({ message: 'Deleted' }); };
export const runScheduleNow = async (req, res) => {
  try {
    const { sendScheduledReport } = await import('../../services/v2/scheduler.js');
    const s = await ReportSchedule.findById(req.params.id);
    await sendScheduledReport(s);
    res.send({ message: `Sent to ${s.Recipients.join(', ')}` });
  } catch (e) { res.status(400).send({ message: e.message }); }
};

// ═════════════════════════ AUTOMATION RULES ═════════════════════════
export const TRIGGERS = {
  task_overdue: 'Task overdue for N days',
  review_pending: 'Review waiting for N days',
  leave_pending: 'Leave request waiting for N days',
  doc_expiring: 'Employee document expiring within N days',
  lead_followup: 'Lead follow-up due',
  not_checked_in: 'Employee not checked in N minutes after shift start',
  promise_due: 'Payment promise due today',
};
export const listRules = async (req, res) => res.send({ rules: await AutomationRule.find().sort({ createdAt: -1 }).lean(), triggers: TRIGGERS });
export const saveRule = async (req, res) => {
  const { _id, ...body } = req.body;
  if (!TRIGGERS[body.Trigger]) return res.status(400).send({ message: 'Choose a trigger' });
  const r = _id ? await AutomationRule.findByIdAndUpdate(_id, { $set: body }, { new: true }) : await AutomationRule.create({ ...body, CreatedBy: actorOf(req) });
  res.send({ message: 'Rule saved', rule: r });
};
export const deleteRule = async (req, res) => { await AutomationRule.findByIdAndDelete(req.params.id); res.send({ message: 'Deleted' }); };
export const runRulesNow = async (req, res) => {
  const { runAutomation } = await import('../../services/v2/scheduler.js');
  const n = await runAutomation(true);
  res.send({ message: `Rules checked · ${n} notification(s) sent` });
};
