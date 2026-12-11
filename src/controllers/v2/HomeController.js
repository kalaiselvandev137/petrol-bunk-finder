import { Employee } from '../../models/EmployeeModel.js';
import { Borrower } from '../../models/BorrowerModel.js';
import Department from '../../models/v2/DepartmentModel.js';
import Team from '../../models/v2/TeamModel.js';
import Project from '../../models/v2/ProjectModel.js';
import Task from '../../models/v2/TaskModel.js';
import Role from '../../models/v2/RoleModel.js';
import Activity from '../../models/v2/ActivityModel.js';
import { projectScope, doneStatuses } from '../../services/v2/scopeService.js';
import Announcement from '../../models/v2/AnnouncementModel.js';
import Holiday from '../../models/v2/HolidayModel.js';
import Leave from '../../models/v2/LeaveModel.js';
import mongoose from 'mongoose';
import { Attendance } from '../../models/AttendanceModel.js';

// One call, widgets depend on what the role may see.
export const home = async (req, res) => {
  try {
    const out = { widgets: {} };
    const W = out.widgets;

    // company-wide people numbers only for HR / admins — everyone else sees their own data
    if (req.can('employees', 'create') || req.can('hr_dashboard', 'view')) {
      const [total, active, byDept, byRole, depts, roles, teams] = await Promise.all([
        Employee.countDocuments(),
        Employee.countDocuments({ Status: 'Active' }),
        Employee.aggregate([{ $group: { _id: '$Department', n: { $sum: 1 } } }]),
        Employee.aggregate([{ $group: { _id: '$Role', n: { $sum: 1 } } }]),
        Department.find().lean(),
        Role.find().select('Key Name Color').lean(),
        Team.countDocuments({ Status: 'Active' }),
      ]);
      const D = Object.fromEntries(depts.map((d) => [String(d._id), d]));
      const R = Object.fromEntries(roles.map((r) => [r.Key, r]));
      W.people = {
        total, active, teams,
        byDepartment: byDept.map((x) => ({ name: D[String(x._id)]?.Name || 'Not set', value: x.n, color: D[String(x._id)]?.Color || '#94a3b8' })),
        byRole: byRole.map((x) => ({ name: R[x._id]?.Name || x._id || 'Not set', value: x.n, color: R[x._id]?.Color || '#94a3b8' })).sort((a, b) => b.value - a.value),
      };
    }

    if (req.can('borrowers', 'view') || req.can('sales_dashboard', 'view')) {
      const match = req.user.Role === 'Sales_Man' ? { Sales_Man: req.user.Name } : {};
      const [t] = await Borrower.aggregate([
        { $match: match },
        { $group: { _id: null, total: { $sum: 1 }, active: { $sum: { $cond: [{ $eq: ['$Status', 'Active'] }, 1, 0] } }, approved: { $sum: { $ifNull: ['$Approved_Line_Amount', 0] } }, activeAmount: { $sum: { $ifNull: ['$Active_Line_Amount', 0] } }, atRisk: { $sum: { $cond: [{ $gt: ['$DPD', 0] }, 1, 0] } } } },
      ]);
      W.borrowers = t || { total: 0, active: 0, approved: 0, activeAmount: 0, atRisk: 0 };
    }

    if (req.can('projects', 'view') || req.can('software_dashboard', 'view')) {
      const scope = await projectScope(req);
      const pids = await Project.distinct('_id', { ...scope, Status: { $ne: 'Archived' } });
      const done = await doneStatuses();
      const [open, overdue, mine] = await Promise.all([
        Task.countDocuments({ Project: { $in: pids }, Status: { $nin: done } }),
        Task.countDocuments({ Project: { $in: pids }, Status: { $nin: done }, DueDate: { $lt: new Date() } }),
        Task.countDocuments({ Assignee: req.user.id, Status: { $nin: done } }).catch(() => 0),
      ]);
      W.software = { projects: pids.length, openTasks: open, overdue, myOpen: mine };
    }

    const today = new Date(); today.setHours(0, 0, 0, 0);

    // ── "me" block: personal numbers for every employee ──
    if (mongoose.isValidObjectId(req.user.id)) {
      const uid = req.user.id;
      const done = await doneStatuses();
      const ymdToday = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
      const [att, myOpen, myOverdue, myDueToday, reviews, pendingLeave, teams] = await Promise.all([
        Attendance.findOne({ employeeId: uid, date: ymdToday }).lean(),
        Task.countDocuments({ Assignee: uid, Status: { $nin: done } }),
        Task.countDocuments({ Assignee: uid, Status: { $nin: done }, DueDate: { $lt: today } }),
        Task.find({ Assignee: uid, Status: { $nin: done }, DueDate: { $lte: new Date(today.getTime() + 2 * 864e5) } }).populate('Project', 'Name Code Color').sort({ DueDate: 1 }).limit(6).lean(),
        Task.countDocuments({ Reviewer: uid, ReviewStatus: 'Pending' }),
        Leave.countDocuments({ Employee: uid, Status: 'Pending' }),
        Team.find({ $or: [{ Lead: uid }, { Members: uid }], Status: 'Active' }).populate('Lead', 'First_Name Last_Name Image Designation').populate('Members', 'First_Name Last_Name Image Designation').lean(),
      ]);
      W.me = { attendance: att, myOpen, myOverdue, dueSoon: myDueToday, reviews, pendingLeave, teams };
    }
    if (req.can('announcements', 'view')) {
      const me = await Employee.findById(req.user.id).select('Department').lean().catch(() => null);
      const rows = await Announcement.find({ $or: [{ ExpiresAt: null }, { ExpiresAt: { $gte: today } }] }).sort({ Pinned: -1, createdAt: -1 }).limit(10).lean();
      W.announcements = rows.filter((a) => !a.Department || String(a.Department) === String(me?.Department)).slice(0, 4);
    }
    if (req.can('holidays', 'view')) {
      W.holidays = await Holiday.find({ Date: { $gte: today } }).sort({ Date: 1 }).limit(4).lean();
    }
    if (req.can('leaves', 'view')) {
      W.myLeaves = await Leave.find({ Employee: req.user.id, To: { $gte: today }, Status: { $in: ['Pending', 'Approved'] } }).sort({ From: 1 }).limit(3).lean().catch(() => []);
    }

    if (req.can('activity_logs', 'view')) {
      W.activity = await Activity.find().sort({ createdAt: -1 }).limit(12).lean();
    }

    res.send(out);
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load dashboard' });
  }
};

export const activityLog = async (req, res) => {
  try {
    const { module, q, first = 0, rows = 30 } = req.query;
    const filter = {};
    if (module) filter.Module = module;
    if (q) filter.$or = [{ Message: { $regex: q, $options: 'i' } }, { 'Actor.Name': { $regex: q, $options: 'i' } }];
    const [items, total] = await Promise.all([
      Activity.find(filter).sort({ createdAt: -1 }).skip(Number(first)).limit(Math.min(Number(rows), 200)).lean(),
      Activity.countDocuments(filter),
    ]);
    res.send({ items, total });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load activity' });
  }
};
