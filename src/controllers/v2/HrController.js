import mongoose from 'mongoose';
import { withRequestNo } from '../../services/v2/requestLimit.js';
import { Employee } from '../../models/EmployeeModel.js';
import { Attendance } from '../../models/AttendanceModel.js';
import Department from '../../models/v2/DepartmentModel.js';
import Leave from '../../models/v2/LeaveModel.js';
import Holiday from '../../models/v2/HolidayModel.js';
import Announcement from '../../models/v2/AnnouncementModel.js';
import { Lookup } from '../../models/v2/LookupModel.js';
import { logActivity, actorOf } from '../../services/v2/activityService.js';
import { notify, broadcast } from '../../socket/index.js';

const isId = (v) => mongoose.isValidObjectId(v);
const EMP = 'First_Name Last_Name Image Designation Department Reports_To Email';
const dayStart = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const ymd = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

// Working days between two dates (Mon–Sat, minus holidays). Sunday off.
const countDays = async (from, to, halfDay) => {
  if (halfDay) return 0.5;
  const holidays = new Set((await Holiday.find({ Date: { $gte: dayStart(from), $lte: to } }).lean()).map((h) => dayStart(h.Date).getTime()));
  let n = 0;
  for (let d = dayStart(from); d <= to; d = new Date(d.getTime() + 864e5)) {
    if (d.getDay() !== 0 && !holidays.has(d.getTime())) n++;
  }
  return n;
};

// ── HR dashboard ──
export const hrDashboard = async (req, res) => {
  try {
    const today = ymd();
    const t0 = dayStart();
    const monthStart = new Date(t0.getFullYear(), t0.getMonth(), 1);
    const in30 = new Date(t0.getTime() + 30 * 864e5);

    const [employees, depts, attendanceToday, onLeave, pending, holidays, announcements, leaveTypes, leaveTrend] = await Promise.all([
      Employee.find().select(`${EMP} Status Joining_Date Date_of_Birth Role Employment_Type`).populate('Department', 'Name Color').lean(),
      Department.find().lean(),
      Attendance.find({ date: today }).lean(),
      Leave.find({ Status: 'Approved', From: { $lte: new Date(t0.getTime() + 864e5 - 1) }, To: { $gte: t0 } }).populate('Employee', EMP).lean(),
      Leave.find({ Status: 'Pending' }).populate('Employee', EMP).sort({ createdAt: 1 }).limit(10).lean(),
      Holiday.find({ Date: { $gte: t0 } }).sort({ Date: 1 }).limit(5).lean(),
      Announcement.find({ $or: [{ ExpiresAt: null }, { ExpiresAt: { $gte: t0 } }] }).sort({ Pinned: -1, createdAt: -1 }).limit(5).lean(),
      Lookup.find({ Category: 'leave_type' }).lean(),
      Leave.aggregate([
        { $match: { Status: 'Approved', From: { $gte: new Date(t0.getFullYear(), t0.getMonth() - 5, 1) } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$From', timezone: 'Asia/Kolkata' } }, days: { $sum: '$Days' } } },
        { $sort: { _id: 1 } },
      ]),
    ]);

    const active = employees.filter((e) => e.Status === 'Active');

    // attendance today
    const status = {};
    attendanceToday.forEach((a) => (status[a.status] = (status[a.status] || 0) + 1));
    const present = attendanceToday.filter((a) => /present|half/i.test(a.status) || a.checkInAt).length;
    const notMarked = Math.max(0, active.length - attendanceToday.length - onLeave.length);

    // birthdays & anniversaries in next 30 days
    const upcoming = (field) =>
      active
        .filter((e) => e[field])
        .map((e) => {
          const d = new Date(e[field]);
          let next = new Date(t0.getFullYear(), d.getMonth(), d.getDate());
          if (next < t0) next = new Date(t0.getFullYear() + 1, d.getMonth(), d.getDate());
          return { ...e, next, years: next.getFullYear() - d.getFullYear() };
        })
        .filter((e) => e.next <= in30 && (field !== 'Joining_Date' || e.years > 0))
        .sort((a, b) => a.next - b.next)
        .slice(0, 8);

    const D = Object.fromEntries(depts.map((d) => [String(d._id), d]));
    const byDept = {};
    active.forEach((e) => {
      const k = e.Department?._id ? String(e.Department._id) : 'none';
      byDept[k] = (byDept[k] || 0) + 1;
    });
    const typeCount = {};
    active.forEach((e) => (typeCount[e.Employment_Type || 'Not set'] = (typeCount[e.Employment_Type || 'Not set'] || 0) + 1));

    res.send({
      summary: {
        headcount: active.length,
        inactive: employees.length - active.length,
        presentToday: present,
        onLeaveToday: onLeave.length,
        notMarked,
        pendingLeaves: await Leave.countDocuments({ Status: 'Pending' }),
        joinersThisMonth: active.filter((e) => e.Joining_Date && new Date(e.Joining_Date) >= monthStart).length,
      },
      attendance: [
        { name: 'Present', value: present, color: '#16a34a' },
        { name: 'On leave', value: onLeave.length, color: '#f59e0b' },
        { name: 'Absent', value: attendanceToday.filter((a) => /absent/i.test(a.status)).length, color: '#dc2626' },
        { name: 'Not marked', value: notMarked, color: '#cbd5e1' },
      ],
      attendanceStatus: status,
      byDepartment: Object.entries(byDept).map(([k, v]) => ({ name: D[k]?.Name || 'Not set', value: v, color: D[k]?.Color || '#94a3b8' })),
      byEmploymentType: Object.entries(typeCount).map(([name, value]) => ({ name, value })),
      leaveTrend: leaveTrend.map((l) => ({ month: l._id, days: l.days })),
      onLeave: onLeave.map((l) => ({ ...l, TypeLabel: leaveTypes.find((t) => t.Value === l.Type)?.Label || l.Type })),
      pending: pending.map((l) => ({ ...l, TypeLabel: leaveTypes.find((t) => t.Value === l.Type)?.Label || l.Type })),
      birthdays: upcoming('Date_of_Birth'),
      anniversaries: upcoming('Joining_Date'),
      newJoiners: active.filter((e) => e.Joining_Date && new Date(e.Joining_Date) >= monthStart),
      holidays,
      announcements,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load HR dashboard' });
  }
};

// ── Leaves ──
const canApproveFor = async (req, leave) => {
  if (req.can('leaves', 'approve')) return true;
  const emp = await Employee.findById(leave.Employee?._id || leave.Employee).select('Reports_To').lean();
  return emp && String(emp.Reports_To) === String(req.user.id);
};

// GET /v2/hr/leaves?scope=mine|approvals|all&status=&employee=&year=
export const listLeaves = async (req, res) => {
  try {
    const { scope = 'mine', status, employee, year } = req.query;
    const filter = {};
    if (scope === 'mine') filter.Employee = req.user.id;
    else if (scope === 'approvals') {
      filter.Status = 'Pending';
      if (!req.can('leaves', 'approve')) {
        const reports = await Employee.distinct('_id', { Reports_To: req.user.id });
        filter.Employee = { $in: reports };
      }
    } else if (scope === 'all') {
      if (!req.can('leaves', 'view_all')) return res.status(403).send({ message: 'No permission' });
      if (isId(employee)) filter.Employee = employee;
    }
    if (status && scope !== 'approvals') filter.Status = status;
    if (year) filter.From = { $gte: new Date(`${year}-01-01`), $lt: new Date(`${Number(year) + 1}-01-01`) };
    if (!isId(req.user.id) && scope === 'mine') return res.send({ leaves: [] });

    const leaves = await Leave.find(filter).populate('Employee', EMP).sort({ From: -1 }).limit(500).lean();
    res.send({ leaves: await withRequestNo(Leave, leaves) });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load leaves' });
  }
};

// Balance per leave type for a year: allowance (Meta.daysPerYear) − approved
export const leaveBalance = async (req, res) => {
  try {
    const empId = req.query.employee && req.can('leaves', 'view_all') ? req.query.employee : req.user.id;
    if (!isId(empId)) return res.send({ balances: [] });
    const year = Number(req.query.year) || new Date().getFullYear();
    const [types, used] = await Promise.all([
      Lookup.find({ Category: 'leave_type', Status: 'Active' }).sort({ Order: 1 }).lean(),
      Leave.aggregate([
        { $match: { Employee: new mongoose.Types.ObjectId(String(empId)), Status: { $in: ['Approved', 'Pending'] }, From: { $gte: new Date(`${year}-01-01`), $lt: new Date(`${year + 1}-01-01`) } } },
        { $group: { _id: { t: '$Type', s: '$Status' }, days: { $sum: '$Days' } } },
      ]),
    ]);
    const U = {};
    used.forEach((u) => { U[u._id.t] = U[u._id.t] || { Approved: 0, Pending: 0 }; U[u._id.t][u._id.s] = u.days; });
    res.send({
      year,
      balances: types.map((t) => {
        const allowance = Number(t.Meta?.daysPerYear) || 0;
        const approved = U[t.Value]?.Approved || 0;
        const pending = U[t.Value]?.Pending || 0;
        return { Type: t.Value, Label: t.Label, Color: t.Color, allowance, approved, pending, remaining: allowance ? allowance - approved : null };
      }),
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load balance' });
  }
};

export const applyLeave = async (req, res) => {
  try {
    const { Type, From, To, HalfDay, Reason } = req.body;
    // HR can apply on behalf of someone
    const empId = req.body.Employee && req.can('leaves', 'approve') ? req.body.Employee : req.user.id;
    if (!isId(empId)) return res.status(400).send({ message: 'Only employee logins can apply for leave' });
    if (!Type || !From) return res.status(400).send({ message: 'Leave type and date are required' });
    const from = dayStart(From);
    const to = dayStart(HalfDay ? From : To || From);
    if (to < from) return res.status(400).send({ message: '"To" date is before "From" date' });

    const clash = await Leave.exists({ Employee: empId, Status: { $in: ['Pending', 'Approved'] }, From: { $lte: to }, To: { $gte: from } });
    if (clash) return res.status(400).send({ message: 'There is already a leave on these dates' });

    const Days = await countDays(from, to, HalfDay);
    if (!Days) return res.status(400).send({ message: 'Those dates are all holidays / Sundays' });

    const leave = await Leave.create({ Employee: empId, Type, From: from, To: to, HalfDay: !!HalfDay, Days, Reason, AppliedBy: actorOf(req) });
    const emp = await Employee.findById(empId).select('First_Name Last_Name Reports_To').lean();
    const [{ RequestNo, OverLimit }] = await withRequestNo(Leave, [leave.toObject()]);
    const warning = OverLimit ? `Warning: this is leave request no. ${RequestNo} this month (limit 3).` : '';
    logActivity(req, { Module: 'leaves', Action: 'created', Entity: 'Leave', EntityId: leave._id, Message: `applied ${Days} day(s) ${Type} leave for ${emp?.First_Name}` });
    if (emp?.Reports_To) notify(emp.Reports_To, { type: 'leave', title: 'Leave request', body: `${emp.First_Name} requested ${Days} day(s) of leave${warning ? `. ${warning}` : ` (${RequestNo} of 3 this month)`}`, link: '/dashboard/hr/leaves?tab=approvals' });
    broadcast('hr:leave', { action: 'applied' });
    res.send({ message: warning ? `Leave request sent. ${warning}` : `Leave request sent (${RequestNo} of 3 used this month)`, warning, leave });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to apply leave' });
  }
};

// body: { decision: 'Approved' | 'Rejected', note }
export const decideLeave = async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id).populate('Employee', EMP);
    if (!leave) return res.status(404).send({ message: 'Leave not found' });
    if (leave.Status !== 'Pending') return res.status(400).send({ message: `Already ${leave.Status.toLowerCase()}` });
    if (String(leave.Employee?._id) === String(req.user.id)) return res.status(403).send({ message: "You can't approve your own leave" });
    if (!(await canApproveFor(req, leave))) return res.status(403).send({ message: 'Only HR or the reporting manager can decide' });
    const decision = req.body.decision === 'Approved' ? 'Approved' : 'Rejected';
    leave.Status = decision;
    leave.Approver = { id: String(req.user.id), Name: req.user.Name };
    leave.ApproverNote = req.body.note || '';
    leave.DecidedAt = new Date();
    await leave.save();
    notify(leave.Employee?._id, { type: decision === 'Approved' ? 'success' : 'warning', title: `Leave ${decision.toLowerCase()}`, body: `${req.user.Name} ${decision.toLowerCase()} your leave${leave.ApproverNote ? `: ${leave.ApproverNote}` : ''}`, link: '/dashboard/hr/leaves' });
    logActivity(req, { Module: 'leaves', Action: decision.toLowerCase(), Entity: 'Leave', EntityId: leave._id, Message: `${decision.toLowerCase()} leave of ${leave.Employee?.First_Name}` });
    broadcast('hr:leave', { action: 'decided' });
    res.send({ message: `Leave ${decision.toLowerCase()}`, leave });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to update leave' });
  }
};

export const cancelLeave = async (req, res) => {
  try {
    const leave = await Leave.findById(req.params.id);
    if (!leave) return res.status(404).send({ message: 'Leave not found' });
    const mine = String(leave.Employee) === String(req.user.id);
    if (!mine && !req.can('leaves', 'delete')) return res.status(403).send({ message: 'Not allowed' });
    if (mine && leave.Status === 'Approved' && leave.From < dayStart()) return res.status(400).send({ message: 'This leave has already started' });
    leave.Status = 'Cancelled';
    await leave.save();
    broadcast('hr:leave', { action: 'cancelled' });
    res.send({ message: 'Leave cancelled' });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to cancel leave' });
  }
};

// Team calendar: approved leaves in a month
export const leaveCalendar = async (req, res) => {
  const month = req.query.month || ymd().slice(0, 7);
  const [y, m] = month.split('-').map(Number);
  const start = new Date(y, m - 1, 1);
  const end = new Date(y, m, 0, 23, 59);
  const [leaves, holidays] = await Promise.all([
    Leave.find({ Status: 'Approved', From: { $lte: end }, To: { $gte: start } }).populate('Employee', 'First_Name Last_Name Image').lean(),
    Holiday.find({ Date: { $gte: start, $lte: end } }).lean(),
  ]);
  res.send({ month, leaves, holidays });
};

// ── Holidays ──
export const listHolidays = async (req, res) => {
  const year = Number(req.query.year) || new Date().getFullYear();
  const rows = await Holiday.find({ Date: { $gte: new Date(year, 0, 1), $lt: new Date(year + 1, 0, 1) } }).sort({ Date: 1 }).lean();
  res.send({ holidays: rows });
};

export const saveHoliday = async (req, res) => {
  try {
    const { _id, ...body } = req.body;
    if (!body.Name || !body.Date) return res.status(400).send({ message: 'Name and date are required' });
    const h = req.params.id ? await Holiday.findByIdAndUpdate(req.params.id, { $set: body }, { new: true }) : await Holiday.create(body);
    logActivity(req, { Module: 'holidays', Action: req.params.id ? 'updated' : 'created', Entity: 'Holiday', EntityId: h._id, Message: `${req.params.id ? 'updated' : 'added'} holiday ${h.Name}` });
    res.send({ message: 'Holiday saved', holiday: h });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to save holiday' });
  }
};

export const deleteHoliday = async (req, res) => {
  await Holiday.findByIdAndDelete(req.params.id);
  res.send({ message: 'Holiday removed' });
};

// ── Announcements ──
export const listAnnouncements = async (req, res) => {
  const all = req.query.all && req.can('announcements', 'edit');
  const filter = all ? {} : { $or: [{ ExpiresAt: null }, { ExpiresAt: { $gte: dayStart() } }] };
  let rows = await Announcement.find(filter).populate('Department', 'Name Color').sort({ Pinned: -1, createdAt: -1 }).limit(100).lean();
  if (!all && isId(req.user.id)) {
    const me = await Employee.findById(req.user.id).select('Department').lean();
    rows = rows.filter((a) => !a.Department || String(a.Department._id) === String(me?.Department));
  }
  res.send({ announcements: rows });
};

export const saveAnnouncement = async (req, res) => {
  try {
    const { _id, CreatedBy, ...body } = req.body;
    if (!body.Title) return res.status(400).send({ message: 'Title is required' });
    if (body.Department === '') body.Department = null;
    if (body.ExpiresAt === '') body.ExpiresAt = null;
    const a = req.params.id
      ? await Announcement.findByIdAndUpdate(req.params.id, { $set: body }, { new: true })
      : await Announcement.create({ ...body, CreatedBy: actorOf(req) });
    if (!req.params.id) broadcast('notify', { type: 'announcement', title: `📢 ${a.Title}`, body: (a.Body || '').slice(0, 120), link: '/dashboard/adminhome', at: new Date() });
    logActivity(req, { Module: 'announcements', Action: req.params.id ? 'updated' : 'created', Entity: 'Announcement', EntityId: a._id, Message: `posted "${a.Title}"` });
    res.send({ message: 'Announcement saved', announcement: a });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to save announcement' });
  }
};

export const deleteAnnouncement = async (req, res) => {
  await Announcement.findByIdAndDelete(req.params.id);
  res.send({ message: 'Announcement removed' });
};
