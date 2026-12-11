import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import { Employee } from '../../models/EmployeeModel.js';
import { Attendance } from '../../models/AttendanceModel.js';
import Leave from '../../models/v2/LeaveModel.js';
import Holiday from '../../models/v2/HolidayModel.js';
import {
  PayrollSettings, SalaryStructure, PayrollRun, AttendanceCorrection, Shift, EmployeeDoc,
  ChecklistTemplate, EmployeeChecklist, Goal, Review, LocationPing, Visit,
} from '../../models/v2/HrPlusModels.js';
import { myReportIds, peopleFilter, isManagerOf } from '../../services/v2/peopleScope.js';
import { logActivity, actorOf } from '../../services/v2/activityService.js';
import { notify, broadcast } from '../../socket/index.js';
import { Saveimages } from '../../services/Imageservice.js';

const isId = (v) => mongoose.isValidObjectId(v);
const r2 = (n) => Math.round((n || 0) * 100) / 100;
const fail = (res, err, msg) => { console.error(err); res.status(500).send({ message: msg }); };
const EMP = 'First_Name Last_Name Image Designation Employee_Code Department Joining_Date Status';
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PRIVATE = path.join(__dirname, '../../../private_uploads');

// ═════════════════════════ PAYROLL ═════════════════════════
export const getPayrollSettings = async (req, res) =>
  res.send({ settings: await PayrollSettings.findOneAndUpdate({ Key: 'default' }, { $setOnInsert: { Key: 'default' } }, { new: true, upsert: true }).lean() });

export const savePayrollSettings = async (req, res) => {
  const { _id, Key, ...body } = req.body;
  const settings = await PayrollSettings.findOneAndUpdate({ Key: 'default' }, { $set: body }, { new: true, upsert: true });
  logActivity(req, { Module: 'payroll', Action: 'updated', Entity: 'PayrollSettings', Message: 'updated payroll rules' });
  res.send({ message: 'Payroll rules saved', settings });
};

export const listStructures = async (req, res) => {
  const [emps, structs] = await Promise.all([
    Employee.find({ Status: 'Active' }).select(EMP).populate('Department', 'Name').sort({ First_Name: 1 }).lean(),
    SalaryStructure.find().lean(),
  ]);
  const S = Object.fromEntries(structs.map((s) => [String(s.Employee), s]));
  res.send({ rows: emps.map((e) => ({ employee: e, structure: S[String(e._id)] || null })) });
};

export const saveStructure = async (req, res) => {
  try {
    const { Employee: emp, _id, ...body } = req.body;
    if (!isId(emp)) return res.status(400).send({ message: 'Choose an employee' });
    const s = await SalaryStructure.findOneAndUpdate({ Employee: emp }, { $set: { ...body, Employee: emp } }, { new: true, upsert: true });
    logActivity(req, { Module: 'payroll', Action: 'updated', Entity: 'SalaryStructure', EntityId: s._id, Message: 'updated a salary structure' });
    res.send({ message: 'Salary saved', structure: s });
  } catch (e) { fail(res, e, 'Failed to save salary'); }
};

const ymdList = (month) => {
  const [y, m] = month.split('-').map(Number);
  const n = new Date(y, m, 0).getDate();
  return Array.from({ length: n }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`);
};
const toMin = (s = '00:00') => { const [h, mm] = s.split(':').map(Number); return h * 60 + (mm || 0); };

// Calculate one employee's pay for a month
const computeOne = async (emp, s, cfg, month, holidaySet, todayYmd) => {
  const days = ymdList(month);
  const dim = days.length;
  const basis = cfg.DayBasis === '30' ? 30 : cfg.DayBasis === '26' ? 26 : dim;
  const [att, leaves, shift] = await Promise.all([
    Attendance.find({ employeeId: emp._id, date: { $regex: `^${month}` } }).lean(),
    Leave.find({ Employee: emp._id, Status: 'Approved', From: { $lte: new Date(`${days[dim - 1]}T23:59:59`) }, To: { $gte: new Date(`${days[0]}T00:00:00`) } }).lean(),
    emp.Shift ? Shift.findById(emp.Shift).lean() : null,
  ]);
  const weekOffs = shift?.WeekOffs?.length ? shift.WeekOffs : [0];
  const A = Object.fromEntries(att.map((a) => [a.date, a]));
  const leaveOn = (d) => leaves.find((l) => { const x = new Date(`${d}T12:00:00`); return x >= new Date(l.From) && x <= new Date(new Date(l.To).getTime() + 864e5 - 1); });
  const joined = emp.Joining_Date ? new Date(emp.Joining_Date).toLocaleDateString('en-CA') : '0000-00-00';

  let lop = 0, lates = 0, otMin = 0;
  for (const d of days) {
    if (d > todayYmd || d < joined) { if (d < joined) lop += 1; continue; }
    const wd = new Date(`${d}T12:00:00`).getDay();
    const a = A[d];
    const l = leaveOn(d);
    if (a?.late) lates++;
    if (a?.overtimeMinutes) otMin += a.overtimeMinutes;
    if (l) { if (l.Type === 'lop') lop += l.HalfDay ? 0.5 : 1; continue; }
    if (weekOffs.includes(wd) || holidaySet.has(d)) continue;
    if (!a) { if (cfg.CountAbsentAsLop) lop += 1; continue; }
    if (/absent/i.test(a.status)) lop += 1;
    else if (/half/i.test(a.status)) lop += 0.5;
  }
  lop += Math.floor(lates / (cfg.LatesPerHalfDay || 3)) * 0.5;
  const paidDays = Math.max(0, Math.min(basis, basis - lop));
  const f = basis ? paidDays / basis : 0;

  const gross = s.MonthlyGross * f;
  const basic = gross * (cfg.BasicPercent / 100);
  const hra = basic * (cfg.HraPercent / 100);
  const allowances = (s.Allowances || []).map((a) => ({ Name: a.Name, Amount: r2(a.Amount * f) }));
  const special = Math.max(0, gross - basic - hra - allowances.reduce((t, a) => t + a.Amount, 0));
  const earnings = [{ Name: 'Basic', Amount: r2(basic) }, { Name: 'HRA', Amount: r2(hra) }, ...allowances, { Name: 'Special allowance', Amount: r2(special) }];
  const otHours = r2(otMin / 60);
  if (cfg.OtEnabled && otHours > 0) earnings.push({ Name: `Overtime (${otHours} h)`, Amount: r2((s.MonthlyGross / basis / 8) * otHours * (cfg.OtMultiplier || 1.5)) });
  const earned = earnings.reduce((t, e) => t + e.Amount, 0);

  const ded = [];
  let employerPf = 0, employerEsi = 0;
  if (cfg.PfEnabled && s.PfApplicable) {
    const pf = Math.round(Math.min(basic, cfg.PfWageCap || 15000) * (cfg.PfPercent / 100));
    ded.push({ Name: 'PF (employee)', Amount: pf }); employerPf = pf;
  }
  if (cfg.EsiEnabled && s.EsiApplicable && s.MonthlyGross <= (cfg.EsiGrossLimit || 21000)) {
    ded.push({ Name: 'ESI (employee)', Amount: Math.ceil(earned * (cfg.EsiPercent / 100)) });
    employerEsi = Math.ceil(earned * 0.0325);
  }
  if (cfg.PtEnabled && s.PtApplicable) {
    const slab = (cfg.PtSlabs || []).find((x) => earned >= x.From && earned <= x.To);
    if (slab?.Amount) ded.push({ Name: 'Professional tax', Amount: slab.Amount });
  }
  (s.Deductions || []).forEach((d) => d.Amount && ded.push({ Name: d.Name, Amount: d.Amount }));
  const totalDed = ded.reduce((t, d) => t + d.Amount, 0);

  return {
    Employee: emp._id, Name: `${emp.First_Name} ${emp.Last_Name || ''}`.trim(), Code: emp.Employee_Code, Designation: emp.Designation,
    Department: emp.Department?.Name, DaysInMonth: basis, PaidDays: r2(paidDays), LopDays: r2(lop), Lates: lates, OtHours: otHours,
    Earnings: earnings, DeductionsList: ded, Gross: r2(earned), TotalDeductions: r2(totalDed), Net: Math.round(earned - totalDed),
    EmployerPf: employerPf, EmployerEsi: employerEsi,
  };
};

export const computePayroll = async (req, res) => {
  try {
    const month = req.body.month;
    if (!/^\d{4}-\d{2}$/.test(month || '')) return res.status(400).send({ message: 'Choose a month' });
    const existing = await PayrollRun.findOne({ Month: month });
    if (existing?.Status === 'Finalized') return res.status(400).send({ message: 'This month is already finalized' });
    const cfg = (await PayrollSettings.findOne({ Key: 'default' }).lean()) || (await new PayrollSettings().save()).toObject();
    const [structs, holidays] = await Promise.all([
      SalaryStructure.find({ MonthlyGross: { $gt: 0 } }).lean(),
      Holiday.find({ Date: { $gte: new Date(`${month}-01`), $lte: new Date(`${month}-31`) } }).lean(),
    ]);
    const holidaySet = new Set(holidays.map((h) => new Date(h.Date).toLocaleDateString('en-CA')));
    const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
    const emps = await Employee.find({ _id: { $in: structs.map((s) => s.Employee) }, Status: 'Active' }).select(`${EMP} Shift`).populate('Department', 'Name').lean();
    const S = Object.fromEntries(structs.map((s) => [String(s.Employee), s]));
    const items = [];
    for (const e of emps) items.push(await computeOne(e, S[String(e._id)], cfg, month, holidaySet, today));
    const Totals = { Gross: r2(items.reduce((t, i) => t + i.Gross, 0)), Deductions: r2(items.reduce((t, i) => t + i.TotalDeductions, 0)), Net: items.reduce((t, i) => t + i.Net, 0), Employees: items.length };
    const run = await PayrollRun.findOneAndUpdate({ Month: month }, { $set: { Items: items, Totals, Status: 'Draft' }, $setOnInsert: { CreatedBy: actorOf(req) } }, { new: true, upsert: true });
    res.send({ message: `Calculated pay for ${items.length} employee(s)`, run });
  } catch (e) { fail(res, e, 'Payroll calculation failed'); }
};

export const getRun = async (req, res) => res.send({ run: await PayrollRun.findOne({ Month: req.params.month }).lean() });
export const listRuns = async (req, res) => res.send({ runs: await PayrollRun.find().select('-Items').sort({ Month: -1 }).lean() });

export const finalizeRun = async (req, res) => {
  const run = await PayrollRun.findOne({ Month: req.params.month });
  if (!run) return res.status(404).send({ message: 'Calculate the payroll first' });
  run.Status = 'Finalized'; run.FinalizedBy = actorOf(req); run.FinalizedAt = new Date();
  await run.save();
  run.Items.forEach((i) => notify(i.Employee, { type: 'success', title: `Payslip for ${run.Month} is ready`, body: `Net pay ₹${i.Net.toLocaleString('en-IN')}`, link: '/dashboard/my-payslips' }));
  logActivity(req, { Module: 'payroll', Action: 'finalized', Entity: 'PayrollRun', EntityId: run._id, Message: `finalized payroll for ${run.Month}` });
  res.send({ message: 'Payroll finalized and payslips published' });
};

export const reopenRun = async (req, res) => {
  await PayrollRun.updateOne({ Month: req.params.month }, { $set: { Status: 'Draft' } });
  logActivity(req, { Module: 'payroll', Action: 'reopened', Entity: 'PayrollRun', Message: `reopened payroll for ${req.params.month}` });
  res.send({ message: 'Payroll reopened' });
};

export const myPayslips = async (req, res) => {
  if (!isId(req.user.id)) return res.send({ payslips: [] });
  const runs = await PayrollRun.find({ Status: 'Finalized', 'Items.Employee': req.user.id }).sort({ Month: -1 }).lean();
  const structure = await SalaryStructure.findOne({ Employee: req.user.id }).lean();
  res.send({ payslips: runs.map((r) => ({ Month: r.Month, ...r.Items.find((i) => String(i.Employee) === String(req.user.id)) })), bank: structure ? { BankName: structure.BankName, AccountLast4: structure.AccountLast4, UAN: structure.UAN, PAN: structure.PAN } : null });
};

// ═════════════════════════ ATTENDANCE CORRECTIONS ═════════════════════════
export const requestCorrection = async (req, res) => {
  const { Date: date, CheckIn, CheckOut, Reason } = req.body;
  if (!isId(req.user.id)) return res.status(400).send({ message: 'Only employees can request corrections' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date || '') || !Reason) return res.status(400).send({ message: 'Date and reason are required' });
  if (await AttendanceCorrection.exists({ Employee: req.user.id, Date: date, Status: 'Pending' })) return res.status(400).send({ message: 'A request for this date is already pending' });
  const c = await AttendanceCorrection.create({ Employee: req.user.id, Date: date, CheckIn, CheckOut, Reason });
  const me = await Employee.findById(req.user.id).select('Reports_To First_Name').lean();
  if (me?.Reports_To) notify(me.Reports_To, { type: 'leave', title: 'Attendance correction', body: `${me.First_Name} asked to fix ${date}`, link: '/dashboard/team-attendance?tab=corrections' });
  res.send({ message: 'Request sent to your manager', correction: c });
};

export const listCorrections = async (req, res) => {
  const scope = req.query.scope || 'mine';
  let filter = { Employee: req.user.id };
  if (scope === 'team') {
    filter = req.can('attendance', 'edit') || req.can('team_attendance', 'view_all') ? {} : { Employee: { $in: await myReportIds(req.user.id) } };
    if (req.query.status !== 'all') filter.Status = 'Pending';
  }
  res.send({ corrections: await AttendanceCorrection.find(filter).populate('Employee', EMP).sort({ createdAt: -1 }).limit(300).lean() });
};

export const decideCorrection = async (req, res) => {
  try {
    const c = await AttendanceCorrection.findById(req.params.id).populate('Employee', 'First_Name');
    if (!c || c.Status !== 'Pending') return res.status(400).send({ message: 'Request not found or already decided' });
    if (!(req.can('attendance', 'edit') || (await isManagerOf(req.user.id, c.Employee._id)))) return res.status(403).send({ message: 'Only the manager or HR can decide' });
    const approve = req.body.decision === 'Approved';
    c.Status = approve ? 'Approved' : 'Rejected'; c.Approver = actorOf(req); c.Note = req.body.note; c.DecidedAt = new Date();
    await c.save();
    if (approve) {
      const at = (t) => (t ? new Date(`${c.Date}T${t}:00+05:30`) : undefined);
      const inAt = at(c.CheckIn), outAt = at(c.CheckOut);
      const set = { source: 'correction', markedAt: new Date() };
      if (inAt) set.checkInAt = inAt;
      if (outAt) set.checkOutAt = outAt;
      if (inAt && outAt) { set.workMinutes = Math.round((outAt - inAt) / 60000); set.status = set.workMinutes < 240 ? 'half-day' : 'present'; }
      else set.status = 'present';
      await Attendance.findOneAndUpdate({ employeeId: c.Employee._id, date: c.Date }, { $set: set }, { upsert: true });
      broadcast('hr:attendance', { at: new Date() });
    }
    notify(c.Employee._id, { type: approve ? 'success' : 'warning', title: `Correction for ${c.Date} ${approve ? 'approved' : 'rejected'}`, body: req.body.note || '', link: '/dashboard/my-attendance' });
    res.send({ message: `Request ${approve ? 'approved' : 'rejected'}` });
  } catch (e) { fail(res, e, 'Failed to update request'); }
};

// ═════════════════════════ SHIFTS ═════════════════════════
export const listShifts = async (req, res) => {
  const [shifts, counts] = await Promise.all([Shift.find().sort({ Start: 1 }).lean(), Employee.aggregate([{ $match: { Shift: { $ne: null } } }, { $group: { _id: '$Shift', n: { $sum: 1 } } }])]);
  const C = Object.fromEntries(counts.map((c) => [String(c._id), c.n]));
  res.send({ shifts: shifts.map((s) => ({ ...s, People: C[String(s._id)] || 0 })) });
};
export const saveShift = async (req, res) => {
  const { _id, People, ...body } = req.body;
  const s = req.params.id ? await Shift.findByIdAndUpdate(req.params.id, { $set: body }, { new: true }) : await Shift.create(body);
  res.send({ message: 'Shift saved', shift: s });
};
export const deleteShift = async (req, res) => {
  await Employee.updateMany({ Shift: req.params.id }, { $unset: { Shift: 1 } });
  await Shift.findByIdAndDelete(req.params.id);
  res.send({ message: 'Shift removed' });
};
export const assignShift = async (req, res) => {
  const { employees = [], shift } = req.body;
  await Employee.updateMany({ _id: { $in: employees.filter(isId) } }, shift ? { $set: { Shift: shift } } : { $unset: { Shift: 1 } });
  res.send({ message: `Shift set for ${employees.length} employee(s)` });
};
export const shiftMembers = async (req, res) => res.send({ people: await Employee.find({ Status: 'Active' }).select('First_Name Last_Name Image Designation Shift').sort({ First_Name: 1 }).lean() });

// ═════════════════════════ EMPLOYEE DOCUMENTS ═════════════════════════
const canSeeDocsOf = async (req, empId) => String(empId) === String(req.user.id) || req.can('employee_docs', 'view_all') || (await isManagerOf(req.user.id, empId));

export const listEmpDocs = async (req, res) => {
  const emp = req.query.employee || req.user.id;
  if (req.query.expiring) {
    if (!req.can('employee_docs', 'view_all')) return res.status(403).send({ message: 'No permission' });
    const soon = new Date(Date.now() + (Number(req.query.expiring) || 30) * 864e5);
    return res.send({ docs: await EmployeeDoc.find({ Expiry: { $ne: null, $lte: soon } }).select('-StoredAs').populate('Employee', EMP).sort({ Expiry: 1 }).lean() });
  }
  if (!(await canSeeDocsOf(req, emp))) return res.status(403).send({ message: 'No permission' });
  res.send({ docs: await EmployeeDoc.find({ Employee: emp }).select('-StoredAs').sort({ createdAt: -1 }).lean() });
};

export const uploadEmpDoc = async (req, res) => {
  try {
    const emp = req.body.Employee && req.can('employee_docs', 'create') ? req.body.Employee : req.user.id;
    if (!isId(emp) || !req.file) return res.status(400).send({ message: 'Choose a file' });
    const dir = path.join(PRIVATE, 'employees', String(emp));
    fs.mkdirSync(dir, { recursive: true });
    const stored = `${Date.now()}_${req.file.originalname.replace(/[^\w.\- ]+/g, '_')}`;
    fs.writeFileSync(path.join(dir, stored), req.file.buffer);
    const doc = await EmployeeDoc.create({
      Employee: emp, Type: req.body.Type || 'other', Name: req.file.originalname, StoredAs: `employees/${emp}/${stored}`, Size: req.file.size, Mime: req.file.mimetype,
      Number: req.body.Number, Expiry: req.body.Expiry || undefined, UploadedBy: actorOf(req),
    });
    const { StoredAs, ...rest } = doc.toObject();
    res.send({ message: 'Document uploaded', doc: rest });
  } catch (e) { fail(res, e, 'Upload failed'); }
};

export const downloadEmpDoc = async (req, res) => {
  const doc = await EmployeeDoc.findById(req.params.id);
  if (!doc || !(await canSeeDocsOf(req, doc.Employee))) return res.status(404).send({ message: 'Not found' });
  const full = path.join(PRIVATE, doc.StoredAs);
  if (!full.startsWith(PRIVATE) || !fs.existsSync(full)) return res.status(404).send({ message: 'File missing' });
  res.setHeader('Content-Type', doc.Mime || 'application/octet-stream');
  res.setHeader('Content-Disposition', `${req.query.inline ? 'inline' : 'attachment'}; filename="${encodeURIComponent(doc.Name)}"`);
  fs.createReadStream(full).pipe(res);
};

export const updateEmpDoc = async (req, res) => {
  const doc = await EmployeeDoc.findById(req.params.id);
  if (!doc) return res.status(404).send({ message: 'Not found' });
  const own = String(doc.Employee) === String(req.user.id);
  if (!own && !req.can('employee_docs', 'create')) return res.status(403).send({ message: 'No permission' });
  ['Type', 'Number', 'Expiry'].forEach((k) => req.body[k] !== undefined && (doc[k] = req.body[k] || undefined));
  if (req.body.Verified !== undefined && req.can('employee_docs', 'create')) doc.Verified = !!req.body.Verified;
  if (req.body.Expiry !== undefined) doc.RemindersSent = [];
  await doc.save();
  res.send({ message: 'Saved' });
};

export const deleteEmpDoc = async (req, res) => {
  const doc = await EmployeeDoc.findById(req.params.id);
  if (!doc) return res.status(404).send({ message: 'Not found' });
  if (String(doc.Employee) !== String(req.user.id) && !req.can('employee_docs', 'delete')) return res.status(403).send({ message: 'No permission' });
  const full = path.join(PRIVATE, doc.StoredAs);
  if (full.startsWith(PRIVATE) && fs.existsSync(full)) fs.unlinkSync(full);
  await doc.deleteOne();
  res.send({ message: 'Deleted' });
};

// ═════════════════════════ ONBOARDING / EXIT CHECKLISTS ═════════════════════════
export const listTemplates = async (req, res) => res.send({ templates: await ChecklistTemplate.find().sort({ Kind: 1, Name: 1 }).lean() });
export const saveTemplate = async (req, res) => {
  const { _id, ...body } = req.body;
  const t = req.params.id ? await ChecklistTemplate.findByIdAndUpdate(req.params.id, { $set: body }, { new: true }) : await ChecklistTemplate.create(body);
  res.send({ message: 'Template saved', template: t });
};
export const deleteTemplate = async (req, res) => { await ChecklistTemplate.findByIdAndDelete(req.params.id); res.send({ message: 'Deleted' }); };

export const startChecklist = async (req, res) => {
  const t = await ChecklistTemplate.findById(req.body.template).lean();
  if (!t || !isId(req.body.employee)) return res.status(400).send({ message: 'Choose a template and an employee' });
  const c = await EmployeeChecklist.create({ Employee: req.body.employee, Kind: t.Kind, Name: t.Name, Items: t.Items.map((i) => ({ Title: i.Title, Owner: i.Owner })), DueDate: req.body.DueDate || undefined, CreatedBy: actorOf(req) });
  notify(req.body.employee, { type: 'task', title: t.Kind === 'exit' ? 'Exit checklist started' : 'Welcome! Your onboarding checklist', body: t.Name, link: '/dashboard/hr/checklists' });
  res.send({ message: 'Checklist started', checklist: c });
};

export const listChecklists = async (req, res) => {
  const filter = req.can('checklists', 'edit') ? {} : { Employee: req.user.id };
  if (req.query.status) filter.Status = req.query.status;
  res.send({ checklists: await EmployeeChecklist.find(filter).populate('Employee', EMP).sort({ createdAt: -1 }).limit(200).lean() });
};

export const toggleChecklistItem = async (req, res) => {
  const c = await EmployeeChecklist.findById(req.params.id);
  if (!c) return res.status(404).send({ message: 'Not found' });
  const item = c.Items.id(req.params.itemId);
  if (!item) return res.status(404).send({ message: 'Item not found' });
  const own = String(c.Employee) === String(req.user.id);
  if (!req.can('checklists', 'edit') && !(own && item.Owner === 'Employee')) return res.status(403).send({ message: 'Only HR can tick this item' });
  item.Done = !item.Done; item.DoneBy = item.Done ? actorOf(req) : undefined; item.DoneAt = item.Done ? new Date() : undefined; item.Note = req.body.note || item.Note;
  c.Status = c.Items.every((i) => i.Done) ? 'Completed' : 'Open';
  await c.save();
  res.send({ checklist: c });
};
export const deleteChecklist = async (req, res) => { await EmployeeChecklist.findByIdAndDelete(req.params.id); res.send({ message: 'Deleted' }); };

// ═════════════════════════ PERFORMANCE ═════════════════════════
const canManage = async (req, emp) => String(emp) === String(req.user.id) || req.can('performance', 'view_all') || (await isManagerOf(req.user.id, emp));

export const listGoals = async (req, res) => {
  const emp = req.query.employee;
  const filter = emp ? { Employee: emp } : req.query.scope === 'team' ? await peopleFilter(req, 'performance') : { Employee: req.user.id };
  if (emp && !(await canManage(req, emp))) return res.status(403).send({ message: 'No permission' });
  if (req.query.period) filter.Period = req.query.period;
  res.send({ goals: await Goal.find(filter).populate('Employee', EMP).sort({ createdAt: -1 }).lean() });
};
export const saveGoal = async (req, res) => {
  const { _id, ...body } = req.body;
  const emp = body.Employee || req.user.id;
  if (!(await canManage(req, emp))) return res.status(403).send({ message: 'No permission' });
  const g = req.params.id ? await Goal.findByIdAndUpdate(req.params.id, { $set: { ...body, Employee: emp } }, { new: true }) : await Goal.create({ ...body, Employee: emp, CreatedBy: actorOf(req) });
  if (String(emp) !== String(req.user.id) && !req.params.id) notify(emp, { type: 'task', title: 'New goal', body: g.Title, link: '/dashboard/performance' });
  res.send({ message: 'Goal saved', goal: g });
};
export const deleteGoal = async (req, res) => {
  const g = await Goal.findById(req.params.id);
  if (g && (await canManage(req, g.Employee))) await g.deleteOne();
  res.send({ message: 'Deleted' });
};

export const listReviews = async (req, res) => {
  let filter = { Employee: req.user.id };
  if (req.query.scope === 'team') {
    filter = req.can('performance', 'view_all') ? {} : { $or: [{ Reviewer: req.user.id }, { Employee: { $in: await myReportIds(req.user.id) } }] };
  }
  if (req.query.period) filter.Period = req.query.period;
  res.send({ reviews: await Review.find(filter).populate('Employee', EMP).populate('Reviewer', 'First_Name Last_Name').sort({ createdAt: -1 }).lean() });
};

// HR starts a cycle: one review per employee (reviewer = reporting manager)
export const startReviewCycle = async (req, res) => {
  const { period, employees } = req.body;
  if (!period) return res.status(400).send({ message: 'Period is required (e.g. 2026-Q4)' });
  const filter = { Status: 'Active', ...(employees?.length ? { _id: { $in: employees } } : {}) };
  const emps = await Employee.find(filter).select('Reports_To').lean();
  let n = 0;
  for (const e of emps) {
    const r = await Review.updateOne({ Employee: e._id, Period: period }, { $setOnInsert: { Reviewer: e.Reports_To, Status: 'Self review' } }, { upsert: true });
    if (r.upsertedCount) { n++; notify(e._id, { type: 'task', title: `Self review for ${period}`, body: 'Please complete your self review', link: '/dashboard/performance' }); }
  }
  res.send({ message: `${n} review(s) started for ${period}` });
};

export const updateReview = async (req, res) => {
  const r = await Review.findById(req.params.id);
  if (!r) return res.status(404).send({ message: 'Not found' });
  const own = String(r.Employee) === String(req.user.id);
  const mgr = String(r.Reviewer) === String(req.user.id) || req.can('performance', 'view_all') || (await isManagerOf(req.user.id, r.Employee));
  const b = req.body;
  if (own && r.Status === 'Self review') {
    Object.assign(r, { SelfRating: b.SelfRating, SelfComment: b.SelfComment });
    if (b.submit) { r.Status = 'Manager review'; if (r.Reviewer) notify(r.Reviewer, { type: 'review', title: `Review ${r.Period}`, body: 'Self review submitted — your turn', link: '/dashboard/performance?tab=team' }); }
  } else if (mgr && !own) {
    Object.assign(r, { ManagerRating: b.ManagerRating, ManagerComment: b.ManagerComment, Strengths: b.Strengths, Improve: b.Improve });
    if (b.submit) { r.Status = 'Completed'; notify(r.Employee, { type: 'success', title: `Your ${r.Period} review is complete`, link: '/dashboard/performance' }); }
  } else return res.status(403).send({ message: 'You cannot edit this review now' });
  await r.save();
  res.send({ message: b.submit ? 'Submitted' : 'Saved', review: r });
};

// ═════════════════════════ FIELD TRACKING ═════════════════════════
export const ping = async (req, res) => {
  const lat = Number(req.body.lat), lng = Number(req.body.lng);
  if (!isId(req.user.id) || !Number.isFinite(lat) || !Number.isFinite(lng)) return res.send({ ok: false });
  const today = new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const att = await Attendance.findOne({ employeeId: req.user.id, date: today }).select('checkInAt checkOutAt').lean();
  if (!att?.checkInAt || att.checkOutAt) return res.send({ ok: false, reason: 'not working' }); // track only during working hours
  await LocationPing.create({ Employee: req.user.id, Lat: lat, Lng: lng, Accuracy: Number(req.body.accuracy) || undefined, Battery: Number(req.body.battery) || undefined });
  broadcast('field:ping', { employee: String(req.user.id), lat, lng, at: new Date() });
  res.send({ ok: true });
};

export const live = async (req, res) => {
  const scope = await peopleFilter(req, 'field_tracking');
  const since = new Date(Date.now() - (Number(req.query.hours) || 12) * 3600e3);
  const match = { At: { $gte: since }, ...(scope.Employee ? { Employee: { $in: scope.Employee.$in.map((i) => new mongoose.Types.ObjectId(String(i))) } } : {}) };
  const latest = await LocationPing.aggregate([{ $match: match }, { $sort: { At: -1 } }, { $group: { _id: '$Employee', Lat: { $first: '$Lat' }, Lng: { $first: '$Lng' }, At: { $first: '$At' }, Accuracy: { $first: '$Accuracy' }, Pings: { $sum: 1 } } }]);
  const people = await Employee.find({ _id: { $in: latest.map((l) => l._id) } }).select(EMP).lean();
  const P = Object.fromEntries(people.map((p) => [String(p._id), p]));
  res.send({ people: latest.map((l) => ({ ...l, person: P[String(l._id)] })).filter((x) => x.person) });
};

export const route = async (req, res) => {
  const emp = req.query.employee || req.user.id;
  if (!(await canManage(req, emp)) && !req.can('field_tracking', 'view_all')) return res.status(403).send({ message: 'No permission' });
  const date = req.query.date || new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
  const from = new Date(`${date}T00:00:00+05:30`), to = new Date(`${date}T23:59:59+05:30`);
  const [pings, visits] = await Promise.all([
    LocationPing.find({ Employee: emp, At: { $gte: from, $lte: to } }).sort({ At: 1 }).lean(),
    Visit.find({ Employee: emp, At: { $gte: from, $lte: to } }).sort({ At: 1 }).lean(),
  ]);
  let km = 0;
  for (let i = 1; i < pings.length; i++) {
    const a = pings[i - 1], b = pings[i], R = 6371, rad = (x) => (x * Math.PI) / 180;
    const h = Math.sin(rad(b.Lat - a.Lat) / 2) ** 2 + Math.cos(rad(a.Lat)) * Math.cos(rad(b.Lat)) * Math.sin(rad(b.Lng - a.Lng) / 2) ** 2;
    km += 2 * R * Math.asin(Math.sqrt(h));
  }
  res.send({ date, pings, visits, distanceKm: Math.round(km * 10) / 10 });
};

export const logVisit = async (req, res) => {
  try {
    if (!isId(req.user.id)) return res.status(400).send({ message: 'Employees only' });
    const photo = req.file ? (await Saveimages([req.file], 'Visits'))[0] : undefined;
    const v = await Visit.create({ Employee: req.user.id, Place: req.body.Place, Purpose: req.body.Purpose, Notes: req.body.Notes, Outcome: req.body.Outcome, Lat: Number(req.body.lat) || undefined, Lng: Number(req.body.lng) || undefined, Photo: photo });
    broadcast('field:visit', { employee: String(req.user.id) });
    res.send({ message: 'Visit logged', visit: v });
  } catch (e) { fail(res, e, 'Failed to log visit'); }
};

export const listVisits = async (req, res) => {
  const scope = await peopleFilter(req, 'field_tracking');
  const filter = { ...scope };
  if (req.query.employee) filter.Employee = req.query.employee;
  if (req.query.from) filter.At = { $gte: new Date(req.query.from) };
  res.send({ visits: await Visit.find(filter).populate('Employee', EMP).sort({ At: -1 }).limit(300).lean() });
};
