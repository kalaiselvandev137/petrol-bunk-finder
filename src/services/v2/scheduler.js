// v2.6 — background jobs (every 10 minutes): reminders, automation rules, scheduled reports
import nodemailer from 'nodemailer';
import { Employee } from '../../models/EmployeeModel.js';
import { Attendance } from '../../models/AttendanceModel.js';
import Role from '../../models/v2/RoleModel.js';
import Task from '../../models/v2/TaskModel.js';
import Leave from '../../models/v2/LeaveModel.js';
import { EmployeeDoc } from '../../models/v2/HrPlusModels.js';
import { Lead, CollectionAction } from '../../models/v2/SalesPlusModels.js';
import { Meeting, ReportSchedule, AutomationRule, RuleLog } from '../../models/v2/CollabModels.js';
import { getPolicy } from '../../controllers/v2/AttendanceV2Controller.js';
import { buildWorkbook, EXPORTS } from '../../controllers/v2/PlatformController.js';
import { doneStatuses } from './scopeService.js';
import { notify } from '../../socket/index.js';
import PushDevice from '../../models/PushDeviceModel.js';
import Holiday from '../../models/v2/HolidayModel.js';
import { getRole, effectiveLegacyRole } from './rbacService.js';
import { sendPush } from '../pushService.js';
import { reminderConfig, istNow, toMin, isLeaveStatus } from '../checkInPolicy.js';

const DAY = 864e5;
const today = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const istParts = () => { const s = new Date().toLocaleString('en-US', { timeZone: 'Asia/Kolkata', hour12: false }); const d = new Date(s); return { h: d.getHours(), m: d.getMinutes(), dow: d.getDay(), dom: d.getDate() }; };
const mailer = () => nodemailer.createTransport({ service: 'gmail', auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASSWORD } });

const roleHolders = async (module) => {
  const keys = (await Role.find({ $or: [{ 'Permissions.Module': module }, { Key: 'SuperAdmin' }] }).select('Key').lean()).map((r) => r.Key);
  return (await Employee.find({ Role: { $in: keys }, Status: 'Active' }).select('_id').lean()).map((e) => String(e._id));
};

// ── fixed reminders ──
const docExpiry = async () => {
  const docs = await EmployeeDoc.find({ Expiry: { $ne: null, $lte: new Date(Date.now() + 30 * DAY) } }).populate('Employee', 'First_Name Last_Name');
  if (!docs.length) return;
  const hr = await roleHolders('employee_docs');
  for (const d of docs) {
    const left = Math.ceil((new Date(d.Expiry) - Date.now()) / DAY);
    const mark = left <= 1 ? 1 : left <= 7 ? 7 : 30;
    if ((d.RemindersSent || []).includes(mark)) continue;
    const title = left < 0 ? `${d.Type} expired` : `${d.Type} expires in ${left} day${left === 1 ? '' : 's'}`;
    notify([d.Employee?._id, ...hr], { type: 'warning', title, body: `${d.Employee?.First_Name || ''} ${d.Employee?.Last_Name || ''} · ${d.Name}`, link: '/dashboard/hr/documents' });
    d.RemindersSent = [...(d.RemindersSent || []), mark];
    await d.save();
  }
};

const meetingReminders = async () => {
  const soon = await Meeting.find({ Reminded: false, Start: { $gte: new Date(), $lte: new Date(Date.now() + 15 * 60000) } });
  for (const m of soon) {
    notify(m.Attendees, { type: 'task', title: `Starting soon: ${m.Title}`, body: new Date(m.Start).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Kolkata' }), link: m.Link || '/dashboard/calendar' });
    m.Reminded = true; await m.save();
  }
};

const leadFollowUps = async () => {
  const due = await Lead.find({ NextFollowUp: { $lte: new Date() }, FollowUpNotified: null, Stage: { $nin: ['won', 'lost'] }, Owner: { $ne: null } });
  for (const l of due) {
    notify(l.Owner, { type: 'task', title: `Follow up: ${l.Name}`, body: l.Business || l.Phone || '', link: `/dashboard/leads?open=${l._id}` });
    l.FollowUpNotified = new Date(); await l.save();
  }
};

// ── scheduled reports ──
export const sendScheduledReport = async (s) => {
  if (!s?.Recipients?.length) throw new Error('No recipients');
  const def = EXPORTS[s.Entity];
  const { buffer, count } = await buildWorkbook(s.Entity, { month: new Date().toISOString().slice(0, 7) });
  await mailer().sendMail({
    from: process.env.EMAIL_USER, to: s.Recipients.join(','),
    subject: `${s.Name || def.label} — ${new Date().toLocaleDateString('en-IN')}`,
    html: `<p>Attached: <b>${def.label}</b> (${count} rows), generated ${new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata' })}.</p><p style="color:#64748b">Scheduled from ${process.env.SERVER_NAME || 'Petromoney'} → Reports.</p>`,
    attachments: [{ filename: `${s.Entity}-${today()}.xlsx`, content: buffer }],
  });
  s.LastSentAt = new Date(); await s.save();
};

const reports = async () => {
  const { h, dow, dom } = istParts();
  const list = await ReportSchedule.find({ Status: 'Active' });
  for (const s of list) {
    if (h !== s.Hour) continue;
    if (s.Frequency === 'weekly' && dow !== s.Day) continue;
    if (s.Frequency === 'monthly' && dom !== s.Day) continue;
    if (s.LastSentAt && new Date(s.LastSentAt).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }) === today()) continue;
    await sendScheduledReport(s).catch((e) => console.error('report failed', s.Name, e.message));
  }
};

// ── automation rules ──
const once = async (rule, ref) => {
  try { await RuleLog.create({ Rule: rule._id, Ref: ref, Day: today() }); return true; } catch { return false; } // unique per rule/ref/day
};

const recipients = async (rule, owner) => {
  if (rule.Action === 'notify_owner') return [owner].filter(Boolean);
  if (rule.Action === 'notify_lead') { const e = owner ? await Employee.findById(owner).select('Reports_To').lean() : null; return [e?.Reports_To].filter(Boolean); }
  if (rule.Action === 'notify_hr') return roleHolders('hr_dashboard');
  if (rule.Action === 'notify_role') return (await Employee.find({ Role: rule.Target, Status: 'Active' }).select('_id').lean()).map((e) => e._id);
  return [];
};

export const runAutomation = async (force = false) => {
  const rules = await AutomationRule.find({ Enabled: true });
  let sent = 0;
  const done = await doneStatuses();
  for (const rule of rules) {
    const n = Number(rule.Params?.days ?? rule.Params?.minutes ?? 1);
    let hits = []; // { ref, owner, title, body, link }
    if (rule.Trigger === 'task_overdue') {
      (await Task.find({ Status: { $nin: done }, DueDate: { $lt: new Date(Date.now() - n * DAY) } }).select('Key Title Assignee Project').lean())
        .forEach((t) => hits.push({ ref: String(t._id), owner: t.Assignee, title: `${t.Key} overdue ${n}+ day(s)`, body: t.Title, link: `/dashboard/projects/${t.Project}?task=${t._id}` }));
    } else if (rule.Trigger === 'review_pending') {
      (await Task.find({ ReviewStatus: 'Pending', updatedAt: { $lt: new Date(Date.now() - n * DAY) } }).select('Key Title Reviewer Project').lean())
        .forEach((t) => hits.push({ ref: String(t._id), owner: t.Reviewer, title: `Review waiting: ${t.Key}`, body: t.Title, link: `/dashboard/projects/${t.Project}?task=${t._id}` }));
    } else if (rule.Trigger === 'leave_pending') {
      (await Leave.find({ Status: 'Pending', createdAt: { $lt: new Date(Date.now() - n * DAY) } }).populate('Employee', 'First_Name Reports_To').lean())
        .forEach((l) => hits.push({ ref: String(l._id), owner: l.Employee?.Reports_To, title: 'Leave request waiting', body: `${l.Employee?.First_Name} · ${n}+ day(s)`, link: '/dashboard/hr/leaves?tab=approvals' }));
    } else if (rule.Trigger === 'doc_expiring') {
      (await EmployeeDoc.find({ Expiry: { $ne: null, $lte: new Date(Date.now() + n * DAY) } }).populate('Employee', 'First_Name').lean())
        .forEach((d) => hits.push({ ref: String(d._id), owner: d.Employee?._id, title: `${d.Type} expiring`, body: `${d.Employee?.First_Name} · ${new Date(d.Expiry).toLocaleDateString('en-IN')}`, link: '/dashboard/hr/documents' }));
    } else if (rule.Trigger === 'lead_followup') {
      (await Lead.find({ NextFollowUp: { $lte: new Date() }, Stage: { $nin: ['won', 'lost'] } }).lean())
        .forEach((l) => hits.push({ ref: String(l._id), owner: l.Owner, title: `Follow up: ${l.Name}`, body: l.Business || '', link: `/dashboard/leads?open=${l._id}` }));
    } else if (rule.Trigger === 'promise_due') {
      (await CollectionAction.find({ PromiseDate: { $lte: new Date() }, PromiseKept: null }).lean())
        .forEach((a) => hits.push({ ref: String(a._id), owner: a.Employee, title: `Payment promise due: ${a.BorrowerName}`, body: a.PromiseAmount ? `₹${a.PromiseAmount}` : '', link: '/dashboard/collections' }));
    } else if (rule.Trigger === 'not_checked_in') {
      const pol = await getPolicy();
      const [sh, sm] = (pol.ShiftStart || '09:30').split(':').map(Number);
      const { h, m, dow } = istParts();
      if (dow !== 0 && h * 60 + m >= sh * 60 + sm + n) {
        const marked = (await Attendance.distinct('employeeId', { date: today() })).map(String);
        const onLeave = (await Leave.distinct('Employee', { Status: 'Approved', From: { $lte: new Date() }, To: { $gte: new Date(Date.now() - DAY) } })).map(String);
        (await Employee.find({ Status: 'Active' }).select('First_Name Last_Name').lean())
          .filter((e) => !marked.includes(String(e._id)) && !onLeave.includes(String(e._id)))
          .forEach((e) => hits.push({ ref: String(e._id), owner: e._id, title: 'Not checked in yet', body: `${e.First_Name} ${e.Last_Name || ''}`, link: '/dashboard/team-attendance' }));
      }
    }
    for (const hit of hits) {
      if (!(await once(rule, hit.ref))) continue;
      if (rule.Action === 'email' && rule.Target) {
        await mailer().sendMail({ from: process.env.EMAIL_USER, to: rule.Target, subject: `[${rule.Name}] ${hit.title}`, html: `<p>${hit.body}</p>` }).catch(() => {});
      } else {
        const to = await recipients(rule, hit.owner);
        if (to.length) notify(to, { type: 'warning', title: hit.title, body: `${hit.body}${rule.Name ? ` · ${rule.Name}` : ''}`, link: hit.link });
      }
      sent++;
    }
    rule.LastRunAt = new Date(); rule.FiredCount = (rule.FiredCount || 0) + hits.length; await rule.save();
  }
  return sent;
};


// ── check-in reminders (push) ──
// Runs every minute. Between the start and end time set on the dashboard
// (Attendance Settings → Check-in rules) every field person who has not checked in
// gets a push, repeated every IntervalMinutes, until they check in or the window closes.
let reminding = false;
export const checkInReminders = async () => {
  if (reminding) return 0;
  reminding = true;
  try {
    const cfg = reminderConfig(await getPolicy());
    if (!cfg.Enabled) return 0;

    const { dow, minutes } = istNow();
    if (!cfg.Days.includes(dow)) return 0;
    if (minutes < toMin(cfg.StartTime) || minutes > toMin(cfg.EndTime)) return 0;

    const day = today();
    const dayStart = new Date(`${day}T00:00:00+05:30`);
    if (await Holiday.exists({ Date: { $gte: dayStart, $lt: new Date(+dayStart + DAY) } })) return 0;

    const devices = await PushDevice.find({}).lean();
    if (!devices.length) return 0;
    const ids = [...new Set(devices.map((d) => String(d.employeeId)))];

    const [emps, recs, leaves] = await Promise.all([
      Employee.find({ _id: { $in: ids }, Status: 'Active' }).select('Role').lean(),
      Attendance.find({ date: day, employeeId: { $in: ids } }).select('employeeId status checkInAt').lean(),
      Leave.find({ Employee: { $in: ids }, Status: 'Approved', From: { $lte: new Date() }, To: { $gte: dayStart } }).select('Employee').lean(),
    ]);

    // only people who behave as Sales_Man are held to the check-in rule
    const legacy = {};
    for (const key of new Set(emps.map((e) => e.Role))) legacy[key] = effectiveLegacyRole(await getRole(key), key);
    const field = new Set(emps.filter((e) => legacy[e.Role] === 'Sales_Man').map((e) => String(e._id)));
    const done = new Set(recs.filter((r) => r.checkInAt || isLeaveStatus(r.status)).map((r) => String(r.employeeId)));
    const away = new Set(leaves.map((l) => String(l.Employee)));

    const gap = cfg.IntervalMinutes * 60000 - 30000; // tolerance for the 1-minute tick
    const due = devices.filter((d) => {
      const id = String(d.employeeId);
      return field.has(id) && !done.has(id) && !away.has(id) && (!d.lastReminderAt || Date.now() - new Date(d.lastReminderAt).getTime() >= gap);
    });
    if (!due.length) return 0;

    const sent = await sendPush(due.map((d) => ({ to: d.token, title: cfg.Title, body: cfg.Body, data: { type: 'checkin-reminder' } })));
    await PushDevice.updateMany({ _id: { $in: due.map((d) => d._id) } }, { $set: { lastReminderAt: new Date() } });
    return sent;
  } finally {
    reminding = false;
  }
};

let started = false;
export const startScheduler = () => {
  if (started) return;
  started = true;
  const tick = async () => {
    for (const [name, job] of [['docs', docExpiry], ['meetings', meetingReminders], ['leads', leadFollowUps], ['reports', reports], ['automation', runAutomation]]) {
      await job().catch((e) => console.error(`scheduler ${name}:`, e.message));
    }
  };
  setTimeout(tick, 30 * 1000);
  setInterval(tick, 10 * 60 * 1000);
  // meetings need finer timing
  setInterval(() => meetingReminders().catch(() => {}), 60 * 1000);
  // check-in push reminders also need minute-level timing
  setInterval(() => checkInReminders().catch((e) => console.error('scheduler checkin reminders:', e.message)), 60 * 1000);
  console.log('✔ Scheduler running (reminders, automation, reports)');
};
