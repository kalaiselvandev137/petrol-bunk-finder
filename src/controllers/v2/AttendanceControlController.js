// v2.15 — Attendance Control (HR / admin):
//  • month register for everyone: change any day (forgot to check in → Present with times, WFH, on duty,
//    half day, absent, any leave), bulk changes, lock a month, export
//  • leave rules: Casual Leave 1 per month (or any type), carry forward at year end, balance adjustments
//  • automatic absence: a working day with no check-in uses Casual Leave if the person has it, else LOP
import mongoose from 'mongoose';
import XLSX from 'xlsx';
import { Attendance } from '../../models/AttendanceModel.js';
import { Employee } from '../../models/EmployeeModel.js';
import Leave from '../../models/v2/LeaveModel.js';
import Holiday from '../../models/v2/HolidayModel.js';
import { Lookup } from '../../models/v2/LookupModel.js';
import { Shift, AttendanceCorrection } from '../../models/v2/HrPlusModels.js';
import { LeaveRules, LeaveLedger } from '../../models/v2/LeaveRulesModels.js';
import { getPolicy } from './AttendanceV2Controller.js';
import Department from '../../models/v2/DepartmentModel.js';
import { myReportIds } from '../../services/v2/peopleScope.js';
import { actorOf, logActivity } from '../../services/v2/activityService.js';
import { notify, broadcast } from '../../socket/index.js';
import { ymd, hhmm, toMin, at, HHMM } from '../../services/v2/attendanceCore.js';

const isId = (v) => mongoose.isValidObjectId(v);
const oid = (v) => new mongoose.Types.ObjectId(String(v));
const EMP = 'First_Name Last_Name Image Designation Employee_Code Department Team Joining_Date Shift Status Reports_To';
const fail = (res, err, msg) => { if (err?.status) return res.status(err.status).send({ message: err.message, ...(err.extra || {}) }); console.error(err); return res.status(500).send({ message: msg }); };
const bad = (status, message, extra) => Object.assign(new Error(message), { status, extra });
const monthDays = (month) => { const [y, m] = month.split('-').map(Number); return Array.from({ length: new Date(y, m, 0).getDate() }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`); };
const pretty = (d) => new Date(`${d}T12:00:00+05:30`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' });
const dow = (d) => new Date(`${d}T12:00:00+05:30`).getUTCDay();
const addDays = (d, n) => ymd(new Date(new Date(`${d}T12:00:00+05:30`).getTime() + n * 864e5));

// status codes used in the register (attendance.status values stay compatible with the old screens)
export const DAY_STATUSES = [
  { value: 'present', label: 'Present', code: 'P' },
  { value: 'wfh', label: 'Work from home', code: 'WFH' },
  { value: 'on-duty', label: 'On duty (field / client)', code: 'OD' },
  { value: 'half-day', label: 'Half day', code: 'HD' },
  { value: 'absent', label: 'Absent (LOP)', code: 'A' },
  { value: 'week-off', label: 'Week off', code: 'WO' },
  { value: 'holiday', label: 'Holiday', code: 'H' },
  { value: 'leave', label: 'Leave…', code: 'L' },
];

// ── rules ─────────────────────────────────────────────────────────────────
export const getRules = async () => {
  let r = await LeaveRules.findOne({ Key: 'default' });
  if (!r) r = await LeaveRules.create({ Key: 'default' });
  return r;
};
const ruleFor = (rules, type) => (rules.Types || []).find((t) => t.Type === type);
const isLocked = (rules, date) => (rules.LockedMonths || []).includes(String(date).slice(0, 7));

// ── leave year (Jan–Dec, Apr–Mar … set per company) ──
const pad2 = (n) => String(n).padStart(2, '0');
const ysOf = (rules) => Math.min(12, Math.max(1, Number(rules?.YearStartMonth) || 1));
export const leaveYearOf = (d, rules) => { const y = Number(String(d).slice(0, 4)); const m = Number(String(d).slice(5, 7)) || 1; return m >= ysOf(rules) ? y : y - 1; };
export const yearRange = (year, rules) => ({ from: `${year}-${pad2(ysOf(rules))}-01`, toExcl: `${year + 1}-${pad2(ysOf(rules))}-01` });
const yearMonths = (year, rules) => Array.from({ length: 12 }, (_, i) => { const m = ysOf(rules) - 1 + i; return `${year + Math.floor(m / 12)}-${pad2((m % 12) + 1)}`; });
export const yearLabel = (year, rules) => (ysOf(rules) === 1 ? String(year) : `${year}-${String(year + 1).slice(2)}`);
const inYear = (year, rules) => { const { from, toExcl } = yearRange(year, rules); return { $gte: new Date(`${from}T00:00:00+05:30`), $lt: new Date(`${toExcl}T00:00:00+05:30`) }; };
// register codes — every company can rename them in Settings
export const DEFAULT_CODES = { present: 'P', wfh: 'WFH', 'on-duty': 'OD', 'half-day': 'HD', absent: 'A', 'week-off': 'WO', holiday: 'H', lop: 'LOP', missing: '·', pending: '?' };
const codesOf = (rules) => ({ ...DEFAULT_CODES, ...(rules?.Codes || {}) });
// leave types used (in this order) for a day without check-in; LOP after them
export const useOrderOf = (rules) => {
  const A = rules?.AutoAbsence || {};
  const o = (A.UseOrder || []).filter(Boolean);
  return (o.length ? o : [A.UseType || 'casual']).filter((t) => t !== 'lop' && ruleFor(rules, t)?.Accrual !== 'disabled');
};
const appliesTo = (rule, dept) => !rule?.Departments?.length || rule.Departments.map(String).includes(String(dept || ''));

// ── who can this person manage? (HR with view_all → everyone; others → their team / reports) ──
const scopeIds = async (req) => {
  if (req.can('attendance_control', 'view_all')) return null; // everyone
  return isId(req.user.id) ? await myReportIds(req.user.id) : [];
};
const assertCanManage = async (req, empId) => {
  const ids = await scopeIds(req);
  if (ids && !ids.includes(String(empId))) throw bad(403, 'You can only change attendance for your own team');
};

// ── balances ──────────────────────────────────────────────────────────────
const leaveTypes = async () => Lookup.find({ Category: 'leave_type', Status: 'Active' }).sort({ Order: 1 }).lean();

// { empId: { type: { credit, used, pending, remaining, allowance } } }
export const balancesFor = async (empIds, year, { types, rules } = {}) => {
  types = types || (await leaveTypes());
  rules = rules || (await getRules());
  const ids = empIds.map(oid);
  const deptOf = {};
  if ((rules.Types || []).some((t) => t.Departments?.length)) (await Employee.find({ _id: { $in: ids } }).select('Department').lean()).forEach((e) => { deptOf[String(e._id)] = e.Department; });
  const [ledger, used] = await Promise.all([
    LeaveLedger.aggregate([{ $match: { Employee: { $in: ids }, Year: year, Kind: { $ne: 'lapse' } } }, { $group: {
      _id: { e: '$Employee', t: '$Type' },
      credit: { $sum: { $cond: [{ $gt: ['$Days', 0] }, '$Days', 0] } },
      debit: { $sum: { $cond: [{ $lt: ['$Days', 0] }, { $abs: '$Days' }, 0] } },
      carry: { $sum: { $cond: [{ $eq: ['$Kind', 'carry_forward'] }, '$Days', 0] } },
      opening: { $sum: { $cond: [{ $and: [{ $eq: ['$Kind', 'opening'] }, { $gt: ['$Days', 0] }] }, '$Days', 0] } },
    } }]),
    Leave.aggregate([
      { $match: { Employee: { $in: ids }, Status: { $in: ['Approved', 'Pending'] }, From: inYear(year, rules) } },
      { $group: { _id: { e: '$Employee', t: '$Type', s: '$Status' }, d: { $sum: '$Days' } } },
    ]),
  ]);
  const L = {}; ledger.forEach((x) => { L[`${x._id.e}|${x._id.t}`] = x; });
  const U = {}; used.forEach((x) => { const k = `${x._id.e}|${x._id.t}`; U[k] = U[k] || { Approved: 0, Pending: 0 }; U[k][x._id.s] = x.d; });
  const out = {};
  for (const e of empIds) {
    out[e] = {};
    for (const t of types) {
      if (t.Value === 'lop') continue;
      const rule = ruleFor(rules, t.Value);
      if (rule?.Accrual === 'disabled') continue; // leave type not given (e.g. no sick leave)
      if (!appliesTo(rule, deptOf[e])) continue; // only for some departments
      const k = `${e}|${t.Value}`;
      const base = rule && rule.Accrual !== 'none' ? 0 : Number(t.Meta?.daysPerYear) || 0; // accrual types: credits come from the ledger
      const r2 = (n) => Math.round(n * 100) / 100;
      const credit = base + (L[k]?.credit || 0);
      const before = L[k]?.debit || 0; // taken before the dashboard / deducted by HR
      const approved = U[k]?.Approved || 0;
      const pending = U[k]?.Pending || 0;
      out[e][t.Value] = { allowance: r2(credit), used: r2(approved + before), usedInApp: r2(approved), pending, carried: r2(L[k]?.carry || 0), opening: r2(L[k]?.opening || 0), remaining: r2(credit - approved - before), tracked: !!(credit || rule) };
    }
  }
  return out;
};

// ── accrual (e.g. 1 CL every month) ─────────────────────────────────────────
const joinedBy = (emp, month, cutoff) => {
  if (!emp.Joining_Date) return true;
  const j = ymd(new Date(emp.Joining_Date));
  return j <= `${month}-${String(Math.min(28, Math.max(1, cutoff || 15))).padStart(2, '0')}`;
};
export const runAccrual = async (months, { dry = false, by } = {}) => {
  const rules = await getRules();
  const ys = ysOf(rules);
  const active = (rules.Types || []).filter((t) => ['monthly', 'quarterly', 'yearly'].includes(t.Accrual));
  if (!active.length) return { created: 0, preview: [] };
  const emps = await Employee.find({ Status: 'Active' }).select('First_Name Last_Name Joining_Date Department').lean();
  let created = 0;
  const preview = [];
  for (const month of months) {
    const year = leaveYearOf(month, rules);
    const mIdx = (Number(month.slice(5, 7)) - ys + 12) % 12; // 0 = first month of the leave year
    const bal = active.some((t) => t.MaxBalance > 0) ? await balancesFor(emps.map((e) => String(e._id)), year, { rules }) : {};
    for (const e of emps) {
      const name = `${e.First_Name} ${e.Last_Name || ''}`.trim();
      for (const t of active) {
        let amount; let period; let note;
        if (t.Accrual === 'monthly') { amount = Number(t.PerMonth); period = month; note = `Monthly credit ${month}`; }
        else if (t.Accrual === 'quarterly') { if (mIdx % 3) continue; amount = Number(t.PerQuarter); period = month; note = `Quarterly credit from ${month}`; }
        else { amount = Number(t.PerYear); period = String(year); note = `Yearly grant ${yearLabel(year, rules)}`; }
        if (!(amount > 0)) continue;
        if (!appliesTo(t, e.Department)) continue;
        if (!joinedBy(e, month, t.Accrual === 'monthly' ? t.JoinCutoffDay : 28)) continue;
        if (t.ProbationMonths > 0 && e.Joining_Date) {
          const j = new Date(e.Joining_Date);
          if (ymd(new Date(j.getFullYear(), j.getMonth() + Number(t.ProbationMonths), j.getDate())) > `${month}-31`) continue; // still on probation
        }
        const left = bal[String(e._id)]?.[t.Type]?.remaining;
        if (t.MaxBalance > 0) { amount = Math.max(0, Math.min(amount, t.MaxBalance - (left || 0))); if (!amount) continue; }
        const key = { Employee: e._id, Type: t.Type, Kind: 'accrual', Period: period };
        if (dry) { if (!(await LeaveLedger.exists(key))) { created++; preview.push({ Employee: name, Type: t.Type, Period: period, Days: amount }); } continue; }
        const res = await LeaveLedger.updateOne(key, { $setOnInsert: { Year: year, Days: amount, Note: note, By: by } }, { upsert: true });
        if (res.upsertedCount) { created++; if (bal[String(e._id)]?.[t.Type]) bal[String(e._id)][t.Type].remaining += amount; }
      }
    }
  }
  if (!dry) await LeaveRules.updateOne({ Key: 'default' }, { $set: { LastAccrual: months[months.length - 1] } });
  return { created, preview: preview.slice(0, 500) };
};

// ── year end: carry the remaining balance forward ─────────────────────────────
export const yearEnd = async (year, { dry = false, by } = {}) => {
  const rules = await getRules();
  const carryTypes = (rules.Types || []).filter((t) => t.CarryForward);
  const emps = await Employee.find({ Status: 'Active' }).select('First_Name Last_Name').lean();
  const bal = await balancesFor(emps.map((e) => String(e._id)), year, { rules });
  const rows = [];
  for (const e of emps) {
    for (const t of carryTypes) {
      const left = Math.max(0, bal[String(e._id)]?.[t.Type]?.remaining || 0);
      if (!left) continue;
      const carry = t.MaxCarry > 0 ? Math.min(left, t.MaxCarry) : left;
      const lapse = Math.round((left - carry) * 100) / 100;
      rows.push({ Employee: `${e.First_Name} ${e.Last_Name || ''}`.trim(), id: e._id, Type: t.Type, Remaining: left, Carry: carry, Lapse: lapse });
      if (dry) continue;
      await LeaveLedger.updateOne({ Employee: e._id, Type: t.Type, Kind: 'carry_forward', Period: String(year + 1) }, { $setOnInsert: { Year: year + 1, Days: carry, Note: `Carried forward from ${yearLabel(year, rules)}`, By: by } }, { upsert: true });
      if (lapse > 0) await LeaveLedger.updateOne({ Employee: e._id, Type: t.Type, Kind: 'lapse', Period: String(year) }, { $setOnInsert: { Year: year, Days: -lapse, Note: `Lapsed at the end of ${yearLabel(year, rules)} (above the carry limit)`, By: by } }, { upsert: true });
    }
  }
  if (!dry) await LeaveRules.updateOne({ Key: 'default' }, { $set: { LastYearEnd: year } });
  return { rows };
};

// ── working day? ─────────────────────────────────────────────────────────────
const holidaySetFor = async (from, to) => new Set((await Holiday.find({ Date: { $gte: new Date(`${from}T00:00:00+05:30`), $lte: new Date(`${to}T23:59:59+05:30`) } }).lean()).map((h) => ymd(new Date(h.Date))));
const shiftCache = new Map();
const weekOffsOf = async (emp) => {
  if (!emp.Shift) return [0];
  const k = String(emp.Shift);
  if (!shiftCache.has(k)) { const s = await Shift.findById(emp.Shift).lean(); shiftCache.set(k, s?.WeekOffs?.length ? s.WeekOffs : [0]); setTimeout(() => shiftCache.delete(k), 60000); }
  return shiftCache.get(k);
};
const shortOf = (types, v, C = DEFAULT_CODES) => { if (v === 'lop') return C.lop; const t = types.find((x) => x.Value === v); return t?.Meta?.code || (t?.Label || v).split(/\s+/).map((w) => w[0]).join('').toUpperCase().slice(0, 3); };
const leaveCovering = (leaves, empId, d) => leaves.find((l) => String(l.Employee) === String(empId) && ymd(new Date(l.From)) <= d && ymd(new Date(l.To)) >= d);

// ── automatic absence: no check-in → Casual Leave if available, else LOP ─────
export const processAbsences = async (dates, { dry = false, by = { id: 'system', Name: 'Auto attendance' } } = {}) => {
  const rules = await getRules();
  const A = rules.AutoAbsence || {};
  const order = useOrderOf(rules);
  const types = await leaveTypes();
  const typeLabel = (v) => types.find((t) => t.Value === v)?.Label || v;
  const emps = await Employee.find({ Status: 'Active' }).select(EMP).lean();
  const from = dates[0]; const to = dates[dates.length - 1];
  const [holidays, atts, leaves, corrections] = await Promise.all([
    holidaySetFor(from, to),
    Attendance.find({ date: { $gte: from, $lte: to } }).lean(),
    Leave.find({ Status: { $in: ['Approved', 'Pending'] }, From: { $lte: new Date(`${to}T23:59:59+05:30`) }, To: { $gte: new Date(`${from}T00:00:00+05:30`) } }).lean(),
    AttendanceCorrection.find({ Status: 'Pending', Date: { $gte: from, $lte: to } }).select('Employee Date').lean(),
  ]);
  const AT = new Map(atts.map((a) => [`${a.employeeId}|${a.date}`, a]));
  const pendingCorr = new Set(corrections.map((c) => `${c.Employee}|${c.Date}`));
  const years = [...new Set(dates.map((d) => leaveYearOf(d, rules)))];
  const bal = {};
  for (const y of years) bal[y] = await balancesFor(emps.map((e) => String(e._id)), y, { types, rules });
  const result = [];
  for (const d of dates) {
    if (isLocked(rules, d)) continue;
    if (A.StartFrom && d < A.StartFrom) continue;
    const y = leaveYearOf(d, rules);
    for (const e of emps) {
      const id = String(e._id);
      if (e.Joining_Date && ymd(new Date(e.Joining_Date)) > d) continue;
      if (holidays.has(d) || (await weekOffsOf(e)).includes(dow(d))) continue;
      const lv = leaveCovering(leaves, id, d);
      if (lv) { if (lv.Status === 'Pending' && A.SkipIfRequestPending !== false) result.push({ id, name: `${e.First_Name} ${e.Last_Name || ''}`.trim(), date: d, action: 'skipped', why: 'leave request pending' }); continue; }
      const a = AT.get(`${id}|${d}`);
      const half = a && /half/i.test(a.status || '');
      if (a && !half && (a.checkInAt || !/not marked|absent/i.test(a.status || ''))) continue; // present / wfh / leave / week-off … already
      if (a?.autoAbsence) continue;
      if (half && !A.HalfDayUsesLeave) continue; // payroll already counts the other half as LOP
      if (A.SkipIfRequestPending !== false && pendingCorr.has(`${id}|${d}`)) { result.push({ id, name: `${e.First_Name} ${e.Last_Name || ''}`.trim(), date: d, action: 'skipped', why: 'correction request pending' }); continue; }
      const need = half ? 0.5 : 1;
      const name = `${e.First_Name} ${e.Last_Name || ''}`.trim();
      let short = need; const used = [];
      for (const t of order) { // e.g. Casual Leave first, then Earned Leave … then LOP
        if (short <= 0) break;
        const b = bal[y][id]?.[t];
        if (!b) continue;
        if (half && ruleFor(rules, t)?.AllowHalfDay === false) continue;
        const take = Math.min(short, Math.max(0, Math.floor(b.remaining * 2) / 2));
        if (take > 0) { used.push({ type: t, days: take }); short = Math.round((short - take) * 100) / 100; }
      }
      const fromLeave = used.reduce((n, u) => n + u.days, 0);
      const lop = Math.max(0, Math.round(short * 100) / 100);
      const main = used[0]?.type;
      const usedText = used.map((u) => `${u.days} ${typeLabel(u.type)}`).join(' + ');
      result.push({ id, name, date: d, action: half ? 'half-day' : 'absent', leave: fromLeave, lop, type: used.map((u) => u.type).join('+') || '—', balanceAfter: main ? Math.round((bal[y][id][main].remaining - used[0].days) * 100) / 100 : '' });
      for (const u of used) bal[y][id][u.type].remaining -= u.days;
      if (dry) continue;
      const base = { Employee: e._id, From: new Date(`${d}T00:00:00+05:30`), To: new Date(`${d}T00:00:00+05:30`), Status: 'Approved', Source: 'auto-absence', AttendanceDate: d, Approver: by, DecidedAt: new Date(), AppliedBy: by, Reason: half ? 'Auto: half day — no full attendance' : 'Auto: no check-in on a working day' };
      for (const u of used) await Leave.create({ ...base, Type: u.type, Days: u.days, HalfDay: u.days === 0.5 });
      if (lop > 0) await Leave.create({ ...base, Type: 'lop', Days: lop, HalfDay: lop === 0.5 });
      if (!half) {
        const st = fromLeave >= 1 ? `leave-${main}` : 'leave-lop';
        await Attendance.updateOne({ employeeId: e._id, date: d }, {
          $set: { status: st, autoAbsence: true, source: 'auto', markedAt: new Date(), notes: `No check-in — ${[usedText, lop ? `${lop} LOP` : ''].filter(Boolean).join(' + ')}` },
          $push: { overrides: { by, at: new Date(), from: a?.status || 'Not Marked', to: st, reason: 'Automatic: no check-in' } },
        }, { upsert: true });
      }
      if (A.Notify !== false) {
        notify([id], {
          type: lop ? 'warning' : 'info',
          title: `No check-in on ${pretty(d)}`,
          body: usedText && !lop ? `${usedText} used` : usedText ? `${usedText} + ${lop} day LOP` : `${lop} day marked as LOP (no leave left). Ask HR if you were working.`,
          link: '/dashboard/my-attendance',
        });
      }
    }
  }
  if (!dry && dates.length) broadcast('hr:attendance', { at: new Date() });
  return result;
};

// ── change one day (HR override) ──────────────────────────────────────────────
const removeSystemLeaves = (empId, date) => Leave.deleteMany({ Employee: empId, AttendanceDate: date, Source: { $in: ['auto-absence', 'hr-override'] } });

export const setDay = async (req, { employee, date, status, leaveType, half = false, checkIn, checkOut, note, workMode, force = false }) => {
  if (!isId(employee) || !/^\d{4}-\d{2}-\d{2}$/.test(date || '')) throw bad(400, 'Choose an employee and a date');
  const why = String(note || '').trim() || 'Updated by HR'; // reason is optional
  const rules = await getRules();
  if (isLocked(rules, date)) throw bad(423, `${date.slice(0, 7)} is locked. Unlock the month first.`);
  await assertCanManage(req, employee);
  const emp = await Employee.findById(employee).select(EMP).lean();
  if (!emp) throw bad(404, 'Employee not found');
  if (checkIn && !HHMM.test(checkIn)) throw bad(400, 'Check-in time must be HH:MM');
  if (checkOut && !HHMM.test(checkOut)) throw bad(400, 'Check-out time must be HH:MM');
  if (checkIn && checkOut && toMin(checkOut) <= toMin(checkIn)) throw bad(400, 'Check-out must be after check-in');

  // an approved leave the employee applied for themselves wins — cancel it in Leave first
  const own = await Leave.findOne({ Employee: employee, Status: 'Approved', Source: { $nin: ['auto-absence', 'hr-override'] }, From: { $lte: new Date(`${date}T23:59:59+05:30`) }, To: { $gte: new Date(`${date}T00:00:00+05:30`) } }).lean();
  if (own && status !== 'leave') throw bad(409, `${emp.First_Name} has an approved ${own.Type} leave on this day. Cancel it in Leave first.`);

  const prev = await Attendance.findOne({ employeeId: employee, date }).lean();
  await removeSystemLeaves(employee, date);
  const by = actorOf(req);
  let finalStatus = status;
  const set = { markedAt: new Date(), source: 'hr', autoAbsence: false, notes: why };
  const unset = {};
  if (['present', 'wfh', 'on-duty', 'half-day'].includes(status)) {
    finalStatus = status === 'half-day' ? 'half-day' : 'present';
    set.workMode = status === 'wfh' ? 'wfh' : status === 'on-duty' ? 'on-duty' : 'office';
    const policy = await getPolicy();
    if (checkIn) {
      set.checkInAt = at(date, checkIn);
      const start = toMin(policy.ShiftStart || '09:30') + (policy.GraceMinutes || 0);
      set.lateMinutes = Math.max(0, toMin(checkIn) - start) || 0;
      set.late = set.lateMinutes > 0;
    } else if (!prev?.checkInAt && status !== 'half-day') { set.late = false; }
    if (checkOut) set.checkOutAt = at(date, checkOut);
    const inAt = set.checkInAt || prev?.checkInAt;
    const outAt = set.checkOutAt || prev?.checkOutAt;
    if (inAt && outAt) set.workMinutes = Math.max(0, Math.round((new Date(outAt) - new Date(inAt)) / 60000));
  } else if (status === 'leave') {
    const type = String(leaveType || '');
    if (!type) throw bad(400, 'Choose the leave type');
    const days = half ? 0.5 : 1;
    if (type !== 'lop') {
      const rule = ruleFor(rules, type);
      if (half && rule?.AllowHalfDay === false) throw bad(400, 'Half day is not allowed for this leave type');
      const bal = (await balancesFor([String(employee)], leaveYearOf(date, rules), { rules }))[String(employee)]?.[type];
      if (bal?.tracked && bal.remaining < days && !force) throw bad(409, `Only ${bal.remaining} ${type} left for ${emp.First_Name}. Mark it as LOP, or save anyway.`, { balance: bal.remaining, needForce: true });
      void rule;
    }
    await Leave.create({ Employee: employee, Type: type, From: new Date(`${date}T00:00:00+05:30`), To: new Date(`${date}T00:00:00+05:30`), Days: days, HalfDay: half, Status: 'Approved', Source: 'hr-override', AttendanceDate: date, Approver: by, AppliedBy: by, DecidedAt: new Date(), Reason: why });
    finalStatus = half ? 'half-day' : `leave-${type}`;
  } else if (['absent', 'week-off', 'holiday'].includes(status)) {
    finalStatus = status;
    Object.assign(unset, { checkInAt: 1, checkOutAt: 1, workMinutes: 1, late: 1, lateMinutes: 1 });
  } else if (status === 'clear') {
    finalStatus = 'Not Marked';
    Object.assign(unset, { checkInAt: 1, checkOutAt: 1, workMinutes: 1, late: 1, lateMinutes: 1, workMode: 1 });
  } else throw bad(400, 'Unknown status');
  if (workMode && !set.workMode && finalStatus === 'present') set.workMode = workMode;
  set.status = finalStatus;
  const update = { $set: set, $push: { overrides: { by, at: new Date(), from: prev?.status || 'Not Marked', to: status === 'leave' ? `leave-${leaveType}${half ? ' (half)' : ''}` : status, reason: why } } };
  if (Object.keys(unset).length) update.$unset = unset;
  const doc = await Attendance.findOneAndUpdate({ employeeId: employee, date }, update, { upsert: true, new: true });
  return { doc, emp, prev };
};

// ═════════════════════════════ HTTP ═════════════════════════════
export const rules = async (req, res) => {
  try {
    const [r, types, allTypes, departments] = await Promise.all([getRules(), leaveTypes(), Lookup.find({ Category: 'leave_type' }).sort({ Order: 1 }).lean(), Department.find({}).select('Name Color').sort({ Name: 1 }).lean()]);
    res.send({ rules: r, types, allTypes, departments, statuses: DAY_STATUSES, codes: codesOf(r), defaultCodes: DEFAULT_CODES, useOrder: useOrderOf(r), currentYear: leaveYearOf(ymd(), r), canApprove: req.can('attendance_control', 'approve') });
  } catch (err) { fail(res, err, 'Failed to load the rules'); }
};

const num = (v, d = 0, min = 0, max = 1e6) => Math.min(max, Math.max(min, Number.isFinite(Number(v)) ? Number(v) : d));
export const saveRules = async (req, res) => {
  try {
    const b = req.body || {};
    const r = await getRules();
    if (Array.isArray(b.Types)) r.Types = b.Types.filter((t) => t?.Type).map((t) => ({
      Type: String(t.Type), Accrual: ['monthly', 'quarterly', 'yearly', 'none', 'disabled'].includes(t.Accrual) ? t.Accrual : 'none',
      PerMonth: num(t.PerMonth, 1), PerQuarter: num(t.PerQuarter, 3), PerYear: num(t.PerYear, 12), CarryForward: !!t.CarryForward,
      MaxCarry: num(t.MaxCarry), MaxBalance: num(t.MaxBalance), ProbationMonths: num(t.ProbationMonths, 0, 0, 36),
      JoinCutoffDay: num(t.JoinCutoffDay, 15, 1, 28), BlockOverBalance: !!t.BlockOverBalance, AllowHalfDay: t.AllowHalfDay !== false,
      Departments: [].concat(t.Departments || []).filter(isId),
    }));
    if (b.YearEndAuto !== undefined) r.YearEndAuto = !!b.YearEndAuto;
    if (b.YearStartMonth !== undefined) r.YearStartMonth = num(b.YearStartMonth, 1, 1, 12);
    if (b.Codes && typeof b.Codes === 'object') r.Codes = Object.fromEntries(Object.keys(DEFAULT_CODES).map((k) => [k, String(b.Codes[k] || DEFAULT_CODES[k]).trim().slice(0, 4) || DEFAULT_CODES[k]]));
    if (b.AutoAbsence) {
      const a = b.AutoAbsence;
      const order = [].concat(a.UseOrder || []).map(String).filter((x) => x && x !== 'lop');
      r.AutoAbsence = {
        ...r.AutoAbsence?.toObject?.() || r.AutoAbsence || {},
        Enabled: !!a.Enabled, RunAt: HHMM.test(a.RunAt || '') ? a.RunAt : '23:30', UseOrder: order, UseType: order[0] || String(a.UseType || 'casual'),
        HalfDayUsesLeave: !!a.HalfDayUsesLeave, SkipIfRequestPending: a.SkipIfRequestPending !== false, Notify: a.Notify !== false,
        StartFrom: /^\d{4}-\d{2}-\d{2}$/.test(a.StartFrom || '') ? a.StartFrom : r.AutoAbsence?.StartFrom || ymd(),
      };
    }
    // first time set up: automatic year end only from the next leave-year boundary (never re-carries old years)
    if (!r.Configured && !r.LastYearEnd) r.LastYearEnd = leaveYearOf(ymd(), r) - 1;
    r.Configured = true;
    r.UpdatedBy = actorOf(req);
    r.markModified('Codes');
    await r.save();
    logActivity(req, { Module: 'attendance_control', Action: 'rules', Entity: 'LeaveRules', Message: 'updated leave & attendance rules' });
    res.send({ message: 'Rules saved', rules: r });
  } catch (err) { fail(res, err, 'Could not save the rules'); }
};

// add / rename / switch off leave types (stored in Dropdown Masters → leave_type)
export const saveLeaveTypes = async (req, res) => {
  try {
    const list = [].concat(req.body?.types || []);
    const seen = new Set();
    for (const [i, t] of list.entries()) {
      const Label = String(t?.Label || '').trim().slice(0, 40);
      if (!Label) continue;
      let Value = t.Value ? String(t.Value) : Label.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 30) || `leave_${i}`;
      if (seen.has(Value)) Value = `${Value}_${i}`;
      seen.add(Value);
      const code = String(t.Code || '').trim().toUpperCase().slice(0, 4);
      const Status = t.Active === false && Value !== 'lop' ? 'Inactive' : 'Active';
      const ex = await Lookup.findOne({ Category: 'leave_type', Value });
      if (ex) {
        Object.assign(ex, { Label, Color: t.Color || ex.Color, Order: (i + 1) * 10, Status, Meta: { ...(ex.Meta || {}), code: code || undefined } });
        ex.markModified('Meta');
        await ex.save();
      } else await Lookup.create({ Category: 'leave_type', Value, Label, Color: t.Color || '#0ea5e9', Order: (i + 1) * 10, Status, Meta: { code: code || undefined } });
    }
    logActivity(req, { Module: 'attendance_control', Action: 'leave_types', Entity: 'Lookup', Message: `saved ${list.length} leave types` });
    res.send({ message: 'Leave types saved', types: await Lookup.find({ Category: 'leave_type' }).sort({ Order: 1 }).lean() });
  } catch (err) { fail(res, err, 'Could not save leave types'); }
};

// month register: people × days
export const month = async (req, res) => {
  try {
    const m = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : ymd().slice(0, 7);
    const days = monthDays(m);
    const filter = { Status: 'Active' };
    const ids = await scopeIds(req);
    if (ids) filter._id = { $in: ids.filter(isId) };
    if (isId(req.query.department)) filter.Department = req.query.department;
    if (isId(req.query.team)) filter.Team = req.query.team;
    if (isId(req.query.employee)) filter._id = ids ? { $in: ids.filter((x) => x === String(req.query.employee)) } : req.query.employee;
    if (req.query.q) filter.$or = ['First_Name', 'Last_Name', 'Employee_Code'].map((f) => ({ [f]: { $regex: String(req.query.q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }));
    const emps = await Employee.find(filter).select(EMP).populate('Department', 'Name Color').sort({ First_Name: 1 }).limit(500).lean();
    const empIds = emps.map((e) => e._id);
    const [atts, leaves, holidays, rules, types] = await Promise.all([
      Attendance.find({ employeeId: { $in: empIds }, date: { $gte: days[0], $lte: days[days.length - 1] } }).lean(),
      Leave.find({ Employee: { $in: empIds }, Status: { $in: ['Approved', 'Pending'] }, From: { $lte: new Date(`${days[days.length - 1]}T23:59:59+05:30`) }, To: { $gte: new Date(`${days[0]}T00:00:00+05:30`) } }).lean(),
      Holiday.find({ Date: { $gte: new Date(`${days[0]}T00:00:00+05:30`), $lte: new Date(`${days[days.length - 1]}T23:59:59+05:30`) } }).lean(),
      getRules(), leaveTypes(),
    ]);
    const hol = Object.fromEntries(holidays.map((h) => [ymd(new Date(h.Date)), h.Name]));
    const AT = new Map(atts.map((a) => [`${a.employeeId}|${a.date}`, a]));
    const today = ymd();
    const bal = await balancesFor(empIds.map(String), leaveYearOf(m, rules), { types, rules });
    const useType = useOrderOf(rules)[0] || 'casual';
    const C = codesOf(rules);
    const rows = [];
    for (const e of emps) {
      const wo = await weekOffsOf(e);
      const joined = e.Joining_Date ? ymd(new Date(e.Joining_Date)) : '0000-00-00';
      const cells = {};
      const t = { P: 0, HD: 0, A: 0, L: 0, LOP: 0, WO: 0, H: 0, late: 0, NM: 0 };
      for (const d of days) {
        const a = AT.get(`${e._id}|${d}`);
        const lv = leaveCovering(leaves, e._id, d);
        let code = ''; let kind = ''; let off = '';
        if (d < joined) { cells[d] = { c: '—', k: 'na' }; continue; }
        if (lv && lv.Status === 'Approved' && !(a && /half/i.test(a.status || '') && lv.HalfDay)) { code = shortOf(types, lv.Type, C); kind = lv.Type === 'lop' ? 'lop' : 'leave'; }
        else if (a) {
          const s = String(a.status || '').toLowerCase();
          if (s === 'present') { code = a.workMode === 'wfh' ? C.wfh : a.workMode === 'on-duty' ? C['on-duty'] : C.present; kind = 'present'; }
          else if (s.includes('half')) { code = C['half-day']; kind = 'half'; }
          else if (s === 'absent') { code = C.absent; kind = 'absent'; }
          else if (s === 'leave-lop') { code = C.lop; kind = 'lop'; }
          else if (s.startsWith('leave')) { code = s === 'leave' ? 'L' : shortOf(types, s.replace('leave-', ''), C); kind = 'leave'; }
          else if (s === 'week-off') { code = C['week-off']; kind = 'off'; off = 'WO'; }
          else if (s === 'holiday') { code = C.holiday; kind = 'off'; off = 'H'; }
          else if (a.checkInAt) { code = C.present; kind = 'present'; }
        }
        if (!code) {
          if (hol[d]) { code = C.holiday; kind = 'off'; off = 'H'; }
          else if (wo.includes(dow(d))) { code = C['week-off']; kind = 'off'; off = 'WO'; }
          else if (d > today) { code = ''; kind = 'future'; }
          else { code = lv?.Status === 'Pending' ? C.pending : C.missing; kind = 'missing'; }
        }
        if (kind === 'present') t.P++; else if (kind === 'half') t.HD++; else if (kind === 'absent') t.A++; else if (kind === 'lop') t.LOP += lv?.Days || 1; else if (kind === 'leave') t.L += lv?.Days || 1; else if (off === 'WO') t.WO++; else if (off === 'H') t.H++; else if (kind === 'missing') t.NM++;
        if (a?.late) t.late++;
        cells[d] = { c: code, k: kind, in: a?.checkInAt ? hhmm(new Date(a.checkInAt)) : undefined, out: a?.checkOutAt ? hhmm(new Date(a.checkOutAt)) : undefined, late: a?.late || undefined, auto: a?.autoAbsence || lv?.Source === 'auto-absence' || undefined, hr: a?.source === 'hr' || undefined, note: a?.notes || lv?.Reason || undefined, pend: lv?.Status === 'Pending' || undefined };
      }
      rows.push({ _id: e._id, Name: `${e.First_Name} ${e.Last_Name || ''}`.trim(), Image: e.Image, Designation: e.Designation, Code: e.Employee_Code, Department: e.Department, cells, totals: t, balance: bal[String(e._id)]?.[useType]?.remaining ?? null });
    }
    res.send({
      month: m, days: days.map((d) => ({ d, dow: dow(d), holiday: hol[d] || null })), rows, locked: (rules.LockedMonths || []).includes(m), useType,
      useTypeLabel: types.find((x) => x.Value === useType)?.Label || useType, types: types.filter((x) => ruleFor(rules, x.Value)?.Accrual !== 'disabled').map((x) => ({ Value: x.Value, Label: x.Label, Color: x.Color })),
      canEdit: req.can('attendance_control', 'edit'), canApprove: req.can('attendance_control', 'approve'), statuses: DAY_STATUSES, codes: C, configured: !!rules.Configured, yearLabel: yearLabel(leaveYearOf(m, rules), rules),
    });
  } catch (err) { fail(res, err, 'Failed to load the register'); }
};

export const dayHistory = async (req, res) => {
  try {
    const { employee, date } = req.query;
    if (!isId(employee)) return res.status(400).send({ message: 'Employee?' });
    await assertCanManage(req, employee);
    const [a, leaves] = await Promise.all([
      Attendance.findOne({ employeeId: employee, date }).lean(),
      Leave.find({ Employee: employee, From: { $lte: new Date(`${date}T23:59:59+05:30`) }, To: { $gte: new Date(`${date}T00:00:00+05:30`) } }).lean(),
    ]);
    res.send({ attendance: a, leaves });
  } catch (err) { fail(res, err, 'Failed to load'); }
};

export const updateDay = async (req, res) => {
  try {
    const { doc, emp, prev } = await setDay(req, req.body || {});
    const label = DAY_STATUSES.find((s) => s.value === req.body.status)?.label || req.body.status;
    notify([String(emp._id)], { type: 'info', title: `Attendance for ${pretty(req.body.date)} updated`, body: `${prev?.status || 'Not marked'} → ${req.body.status === 'leave' ? `${req.body.leaveType} leave` : label} · by ${req.user.Name || 'HR'}`, link: '/dashboard/my-attendance' });
    logActivity(req, { Module: 'attendance_control', Action: 'day', Entity: 'Attendance', EntityId: doc._id, Message: `${emp.First_Name} ${req.body.date}: ${prev?.status || 'Not marked'} → ${doc.status} (${req.body.note})` });
    broadcast('hr:attendance', { at: new Date() });
    res.send({ message: 'Saved', attendance: doc });
  } catch (err) { fail(res, err, 'Could not save'); }
};

// fill every day nobody marked (e.g. the days before the attendance system started) in one go
export const fillMissing = async (req, res) => {
  try {
    const b = req.body || {};
    const from = String(b.from || ''); const to = String(b.to || '');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from) || !/^\d{4}-\d{2}-\d{2}$/.test(to) || to < from) return res.status(400).send({ message: 'Choose the dates' });
    if (to >= ymd()) return res.status(400).send({ message: 'Only past days can be filled' });
    if (!['present', 'absent', 'wfh'].includes(b.status)) return res.status(400).send({ message: 'Choose Present, Work from home or Absent' });
    const dates = []; for (let d = from; d <= to && dates.length < 62; d = addDays(d, 1)) dates.push(d);
    const filter = { Status: 'Active' };
    const ids = await scopeIds(req);
    if (ids) filter._id = { $in: ids.filter(isId) };
    const pick = [].concat(b.employees || []).filter(isId);
    if (pick.length) filter._id = { $in: pick.filter((x) => !ids || ids.includes(x)) };
    const emps = await Employee.find(filter).select(EMP).lean();
    const [holidays, atts, leaves, rules] = await Promise.all([
      holidaySetFor(from, to),
      Attendance.find({ employeeId: { $in: emps.map((e) => e._id) }, date: { $gte: from, $lte: to } }).lean(),
      Leave.find({ Employee: { $in: emps.map((e) => e._id) }, Status: { $in: ['Approved', 'Pending'] }, From: { $lte: new Date(`${to}T23:59:59+05:30`) }, To: { $gte: new Date(`${from}T00:00:00+05:30`) } }).lean(),
      getRules(),
    ]);
    const AT = new Map(atts.map((a) => [`${a.employeeId}|${a.date}`, a]));
    const todo = [];
    for (const d of dates) {
      if (isLocked(rules, d) || holidays.has(d)) continue;
      for (const e of emps) {
        if (e.Joining_Date && ymd(new Date(e.Joining_Date)) > d) continue;
        if ((await weekOffsOf(e)).includes(dow(d))) continue;
        if (leaveCovering(leaves, e._id, d)) continue;
        const a = AT.get(`${e._id}|${d}`);
        if (a && (a.checkInAt || !/not marked/i.test(a.status || 'not marked'))) continue; // already has something
        todo.push({ id: String(e._id), name: `${e.First_Name} ${e.Last_Name || ''}`.trim(), date: d });
      }
    }
    if (b.dry) return res.send({ rows: todo.map(({ name, date }) => ({ Employee: name, Date: date, 'Will be': b.status })), message: `${todo.length} empty day(s) will be marked ${b.status === 'absent' ? 'Absent (LOP)' : b.status === 'wfh' ? 'Work from home' : 'Present'}` });
    let ok = 0; const errors = [];
    for (const t of todo) {
      try { await setDay(req, { employee: t.id, date: t.date, status: b.status, checkIn: b.checkIn || undefined, checkOut: b.checkOut || undefined, note: b.note || 'Filled by HR (before attendance tracking)' }); ok++; }
      catch (err) { errors.push({ date: t.date, message: `${t.name}: ${err.message}` }); }
    }
    logActivity(req, { Module: 'attendance_control', Action: 'fill', Entity: 'Attendance', Message: `filled ${ok} empty day(s) ${from} → ${to} as ${b.status}` });
    broadcast('hr:attendance', { at: new Date() });
    res.send({ message: `${ok} day(s) filled`, ok, errors: errors.slice(0, 50) });
  } catch (err) { fail(res, err, 'Could not fill the days'); }
};

// the employee's own month — same codes and colours as the HR register, plus leave balances
export const mine = async (req, res) => {
  try {
    if (!isId(req.user?.id)) return res.send({ notEmployee: true });
    const fakeReq = { ...req, query: { month: req.query.month, employee: req.user.id }, can: (m, a) => m === 'attendance_control' && a === 'view_all' };
    let payload;
    await month(fakeReq, { send: (p) => { payload = p; }, status: () => ({ send: (p) => { payload = p; } }) });
    if (!payload?.rows) return res.status(500).send({ message: 'Failed to load' });
    const rules = await getRules();
    const year = leaveYearOf(payload.month, rules);
    const types = (await leaveTypes()).filter((t) => t.Value !== 'lop' && ruleFor(rules, t.Value)?.Accrual !== 'disabled');
    const bal = (await balancesFor([String(req.user.id)], year, { types, rules }))[String(req.user.id)] || {};
    const row = payload.rows[0] || null;
    res.send({
      month: payload.month, days: payload.days, codes: payload.codes, row, yearLabel: yearLabel(year, rules),
      balances: types.filter((t) => bal[t.Value]).map((t) => ({ Type: t.Value, Label: t.Label, Color: t.Color, Code: t.Meta?.code || null, ...bal[t.Value] })),
    });
  } catch (err) { fail(res, err, 'Failed to load'); }
};

export const bulkDays = async (req, res) => {
  try {
    const b = req.body || {};
    const employees = [].concat(b.employees || []).filter(isId).slice(0, 500);
    const dates = [].concat(b.dates || []).filter((d) => /^\d{4}-\d{2}-\d{2}$/.test(d)).slice(0, 31);
    if (!employees.length || !dates.length) return res.status(400).send({ message: 'Pick people and days' });
    let ok = 0; const errors = [];
    for (const e of employees) for (const d of dates) {
      try { await setDay(req, { ...b, employee: e, date: d }); ok++; } catch (err) { errors.push({ employee: e, date: d, message: err.message }); }
    }
    logActivity(req, { Module: 'attendance_control', Action: 'bulk', Entity: 'Attendance', Message: `${ok} day(s) set to ${b.status}${b.leaveType ? ` (${b.leaveType})` : ''}: ${b.note}` });
    broadcast('hr:attendance', { at: new Date() });
    res.send({ message: `${ok} day${ok === 1 ? '' : 's'} updated${errors.length ? ` · ${errors.length} skipped` : ''}`, ok, errors: errors.slice(0, 50) });
  } catch (err) { fail(res, err, 'Bulk update failed'); }
};

export const lockMonth = async (req, res) => {
  try {
    const m = String(req.body?.month || '');
    if (!/^\d{4}-\d{2}$/.test(m)) return res.status(400).send({ message: 'Month?' });
    const lock = !!req.body?.locked;
    await LeaveRules.updateOne({ Key: 'default' }, lock ? { $addToSet: { LockedMonths: m } } : { $pull: { LockedMonths: m } }, { upsert: true });
    logActivity(req, { Module: 'attendance_control', Action: lock ? 'lock' : 'unlock', Entity: 'LeaveRules', Message: `${lock ? 'locked' : 'unlocked'} attendance for ${m}` });
    res.send({ message: lock ? `${m} locked — nobody can change it now` : `${m} unlocked` });
  } catch (err) { fail(res, err, 'Could not change the lock'); }
};

export const runAbsences = async (req, res) => {
  try {
    const from = req.body?.from; const to = req.body?.to || from;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(from || '') || !/^\d{4}-\d{2}-\d{2}$/.test(to || '') || to < from) return res.status(400).send({ message: 'Choose the dates' });
    if (to >= ymd() && !req.body?.includeToday && to === ymd()) { /* allowed: HR may process today early */ }
    const dates = []; for (let d = from; d <= to && dates.length < 62; d = addDays(d, 1)) dates.push(d);
    const dry = !!req.body?.dry;
    const rows = await processAbsences(dates, { dry, by: actorOf(req) });
    if (!dry) logActivity(req, { Module: 'attendance_control', Action: 'auto_absence', Entity: 'Attendance', Message: `processed no-check-in days ${from} → ${to}: ${rows.filter((r) => r.action !== 'skipped').length} day(s)` });
    res.send({ rows, message: dry ? `${rows.filter((r) => r.action !== 'skipped').length} day(s) would be processed` : `${rows.filter((r) => r.action !== 'skipped').length} day(s) processed` });
  } catch (err) { fail(res, err, 'Could not process absences'); }
};

// ── opening balances (e.g. the 2026 sheet: total / taken / pending per person) ──
// rows: [{ employee, total, taken }]. total replaces the monthly credits up to coverTo;
// taken counts leaves taken before the dashboard (leaves already in the dashboard are not counted twice).
export const importOpening = async (req, res) => {
  try {
    const b = req.body || {};
    const R = await getRules();
    const year = Number(b.year) || leaveYearOf(ymd(), R);
    const type = String(b.type || useOrderOf(R)[0] || 'casual');
    const allMonths = yearMonths(year, R);
    const coverTo = /^\d{4}-\d{2}$/.test(b.coverTo || '') ? b.coverTo : allMonths[11];
    const rows = [].concat(b.rows || []).filter((r) => isId(r?.employee));
    if (!rows.length) return res.status(400).send({ message: 'No people matched' });
    const ids = await scopeIds(req);
    if (ids) return res.status(403).send({ message: 'Only HR with "View all" can import opening balances' });
    const months = allMonths.filter((m) => m <= coverTo);
    const inApp = await Leave.aggregate([
      { $match: { Employee: { $in: rows.map((r) => oid(r.employee)) }, Type: type, Status: 'Approved', From: inYear(year, R) } },
      { $group: { _id: '$Employee', d: { $sum: '$Days' } } },
    ]);
    const IA = Object.fromEntries(inApp.map((x) => [String(x._id), x.d]));
    const by = actorOf(req);
    const out = [];
    for (const r of rows) {
      const total = Math.max(0, Number(r.total) || 0);
      const taken = Math.max(0, Number(r.taken) || 0);
      const already = IA[String(r.employee)] || 0;
      const before = Math.max(0, Math.round((taken - already) * 100) / 100);
      out.push({ employee: r.employee, total, taken, inDashboard: already, deductedBefore: before, pending: Math.round((total - taken) * 100) / 100 });
      if (b.dry) continue;
      await LeaveLedger.deleteMany({ Employee: r.employee, Type: type, Year: year, $or: [{ Kind: 'opening' }, { Kind: 'accrual', Period: { $in: [...months, String(year)] } }] });
      await LeaveLedger.create({ Employee: r.employee, Type: type, Year: year, Kind: 'opening', Period: `opening-${year}-credit`, Days: total, Note: `Total ${type} for ${yearLabel(year, R)} up to ${coverTo} (from the old records)`, By: by });
      if (before > 0) await LeaveLedger.create({ Employee: r.employee, Type: type, Year: year, Kind: 'opening', Period: `opening-${year}-taken`, Days: -before, Note: `Taken before the dashboard (${taken} in the sheet, ${already} already in the dashboard)`, By: by });
      // mark these months as credited so the monthly credit does not add them again
      if (ruleFor(R, type)?.Accrual === 'yearly') await LeaveLedger.updateOne({ Employee: r.employee, Type: type, Kind: 'accrual', Period: String(year) }, { $setOnInsert: { Year: year, Days: 0, Note: 'Included in the opening balance', By: by } }, { upsert: true });
      for (const m of months) await LeaveLedger.updateOne({ Employee: r.employee, Type: type, Kind: 'accrual', Period: m }, { $setOnInsert: { Year: year, Days: 0, Note: 'Included in the opening balance', By: by } }, { upsert: true });
    }
    if (!b.dry) logActivity(req, { Module: 'attendance_control', Action: 'opening', Entity: 'LeaveLedger', Message: `imported ${year} ${type} opening balances for ${rows.length} people (up to ${coverTo})` });
    res.send({ rows: out, message: b.dry ? `${out.length} people checked` : `Opening balances saved for ${out.length} people` });
  } catch (err) { fail(res, err, 'Could not import'); }
};

// ── today: who checked in, who did not ──
export const today = async (req, res) => {
  try {
    const d = /^\d{4}-\d{2}-\d{2}$/.test(req.query.date || '') ? req.query.date : ymd();
    const filter = { Status: 'Active' };
    const ids = await scopeIds(req);
    if (ids) filter._id = { $in: ids.filter(isId) };
    const emps = await Employee.find(filter).select(EMP).populate('Department', 'Name Color').sort({ First_Name: 1 }).lean();
    const [atts, leaves, holidays, rules, types] = await Promise.all([
      Attendance.find({ employeeId: { $in: emps.map((e) => e._id) }, date: d }).lean(),
      Leave.find({ Employee: { $in: emps.map((e) => e._id) }, Status: { $in: ['Approved', 'Pending'] }, From: { $lte: new Date(`${d}T23:59:59+05:30`) }, To: { $gte: new Date(`${d}T00:00:00+05:30`) } }).lean(),
      holidaySetFor(d, d), getRules(), leaveTypes(),
    ]);
    const useType = useOrderOf(rules)[0] || 'casual';
    const bal = await balancesFor(emps.map((e) => String(e._id)), leaveYearOf(d, rules), { types, rules });
    const AT = new Map(atts.map((a) => [String(a.employeeId), a]));
    const people = [];
    for (const e of emps) {
      const a = AT.get(String(e._id));
      const lv = leaveCovering(leaves, e._id, d);
      const off = holidays.has(d) || (await weekOffsOf(e)).includes(dow(d));
      const joined = !e.Joining_Date || ymd(new Date(e.Joining_Date)) <= d;
      let state = 'missing';
      if (!joined) state = 'na';
      else if (lv?.Status === 'Approved') state = lv.Type === 'lop' ? 'lop' : 'leave';
      else if (a?.checkInAt || /present|half/i.test(a?.status || '')) state = a?.checkOutAt ? 'done' : 'in';
      else if (/^leave-lop$|absent/i.test(a?.status || '')) state = 'lop';
      else if (/^leave/i.test(a?.status || '')) state = 'leave';
      else if (off || /week-off|holiday/i.test(a?.status || '')) state = 'off';
      people.push({
        _id: e._id, Name: `${e.First_Name} ${e.Last_Name || ''}`.trim(), Image: e.Image, Designation: e.Designation, Department: e.Department,
        state, in: a?.checkInAt ? hhmm(new Date(a.checkInAt)) : null, out: a?.checkOutAt ? hhmm(new Date(a.checkOutAt)) : null, late: !!a?.late, lateMinutes: a?.lateMinutes || 0,
        mode: a?.workMode || null, leaveType: lv?.Type || null, leavePending: lv?.Status === 'Pending', note: a?.notes || null, hr: a?.source === 'hr', auto: !!a?.autoAbsence,
        balance: bal[String(e._id)]?.[useType]?.remaining ?? null,
      });
    }
    const count = (s) => people.filter((p) => p.state === s).length;
    res.send({ date: d, holiday: holidays.has(d), people, counts: { in: count('in') + count('done'), late: people.filter((p) => p.late).length, missing: count('missing'), leave: count('leave'), lop: count('lop'), off: count('off'), total: people.filter((p) => p.state !== 'na').length }, useType, useTypeLabel: types.find((x) => x.Value === useType)?.Label || useType, useCode: shortOf(types, useType, codesOf(rules)), configured: !!rules.Configured, locked: isLocked(rules, d), canEdit: req.can('attendance_control', 'edit') });
  } catch (err) { fail(res, err, 'Failed to load today'); }
};

export const balances = async (req, res) => {
  try {
    const rules0 = await getRules();
    const year = Number(req.query.year) || leaveYearOf(ymd(), rules0);
    const filter = { Status: 'Active' };
    const ids = await scopeIds(req);
    if (ids) filter._id = { $in: ids.filter(isId) };
    const [emps, types, rules] = await Promise.all([Employee.find(filter).select('First_Name Last_Name Image Designation Employee_Code Joining_Date Department').sort({ First_Name: 1 }).lean(), leaveTypes(), getRules()]);
    const bal = await balancesFor(emps.map((e) => String(e._id)), year, { types, rules });
    res.send({ year, yearLabel: yearLabel(year, rules), currentYear: leaveYearOf(ymd(), rules), yearStartMonth: ysOf(rules), configured: !!rules.Configured, canApprove: req.can('attendance_control', 'approve'), types: types.filter((t) => t.Value !== 'lop' && ruleFor(rules, t.Value)?.Accrual !== 'disabled').map((t) => ({ Value: t.Value, Label: t.Label, Color: t.Color, Code: t.Meta?.code || null, rule: ruleFor(rules, t.Value) || null })), rows: emps.map((e) => ({ ...e, balances: bal[String(e._id)] })) });
  } catch (err) { fail(res, err, 'Failed to load balances'); }
};

export const ledger = async (req, res) => {
  try {
    const { employee } = req.query;
    if (!isId(employee)) return res.status(400).send({ message: 'Employee?' });
    await assertCanManage(req, employee);
    const R = await getRules();
    const year = Number(req.query.year) || leaveYearOf(ymd(), R);
    const [rows, leaves] = await Promise.all([
      LeaveLedger.find({ Employee: employee, Year: year }).sort({ createdAt: 1 }).lean(),
      Leave.find({ Employee: employee, Status: { $in: ['Approved', 'Pending'] }, From: inYear(year, R) }).sort({ From: 1 }).lean(),
    ]);
    res.send({ ledger: rows, leaves });
  } catch (err) { fail(res, err, 'Failed to load'); }
};

export const adjust = async (req, res) => {
  try {
    const { employee, type, days, note } = req.body || {};
    const year = Number(req.body?.year) || leaveYearOf(ymd(), await getRules());
    if (!isId(employee) || !type || !Number(days)) return res.status(400).send({ message: 'Employee, leave type and days are required' });
    const why = String(note || '').trim() || (Number(days) > 0 ? 'Added by HR' : 'Deducted by HR');
    await assertCanManage(req, employee);
    const kind = req.body?.opening ? 'opening' : 'adjust';
    const row = await LeaveLedger.create({ Employee: employee, Type: type, Year: year, Kind: kind, Period: `${kind}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`, Days: Number(days), Note: why, By: actorOf(req) });
    notify([String(employee)], { type: 'info', title: `Leave balance ${Number(days) > 0 ? 'added' : 'reduced'}`, body: `${Number(days) > 0 ? '+' : ''}${days} ${type} · ${why}`, link: '/dashboard/hr/leaves' });
    logActivity(req, { Module: 'attendance_control', Action: 'adjust', Entity: 'LeaveLedger', EntityId: row._id, Message: `${days} ${type} for ${employee} (${year}): ${why}` });
    res.send({ message: 'Balance updated', row });
  } catch (err) { fail(res, err, 'Could not adjust'); }
};

export const accrualRun = async (req, res) => {
  try {
    const from = String(req.body?.from || ''); const to = String(req.body?.to || from);
    if (!/^\d{4}-\d{2}$/.test(from) || !/^\d{4}-\d{2}$/.test(to) || to < from) return res.status(400).send({ message: 'Choose the months' });
    const months = []; for (let m = from; m <= to && months.length < 24;) { months.push(m); const [y, mm] = m.split('-').map(Number); m = mm === 12 ? `${y + 1}-01` : `${y}-${String(mm + 1).padStart(2, '0')}`; }
    const r = await runAccrual(months, { dry: !!req.body?.dry, by: actorOf(req) });
    if (!req.body?.dry) logActivity(req, { Module: 'attendance_control', Action: 'accrual', Entity: 'LeaveLedger', Message: `credited ${months[0]} → ${months[months.length - 1]}: ${r.created} entries` });
    res.send({ ...r, message: req.body?.dry ? `${r.created} credit(s) would be added` : `${r.created} credit(s) added` });
  } catch (err) { fail(res, err, 'Could not credit leave'); }
};

export const yearEndRun = async (req, res) => {
  try {
    const year = Number(req.body?.year);
    if (!year) return res.status(400).send({ message: 'Which year?' });
    const r = await yearEnd(year, { dry: !!req.body?.dry, by: actorOf(req) });
    if (!req.body?.dry) logActivity(req, { Module: 'attendance_control', Action: 'year_end', Entity: 'LeaveLedger', Message: `carried ${year} balances into ${year + 1}` });
    res.send({ ...r, message: req.body?.dry ? `${r.rows.length} balance(s) will be carried to the next leave year` : 'Balances carried forward to the next leave year' });
  } catch (err) { fail(res, err, 'Year-end failed'); }
};

export const exportMonth = async (req, res) => {
  try {
    const fake = { ...req, query: { ...req.query } };
    let payload;
    await month(fake, { send: (p) => { payload = p; }, status: () => ({ send: (p) => { payload = p; } }) });
    if (!payload?.rows) return res.status(500).send({ message: 'Export failed' });
    const head = ['Employee', 'Code', ...payload.days.map((d) => d.d.slice(8)), 'Present', 'Half', 'Leave', 'LOP', 'Absent', 'Late', `${payload.useTypeLabel} left`];
    const data = payload.rows.map((r) => [r.Name, r.Code || '', ...payload.days.map((d) => r.cells[d.d]?.c || ''), r.totals.P, r.totals.HD, r.totals.L, r.totals.LOP, r.totals.A, r.totals.late, r.balance ?? '']);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([head, ...data]), payload.month);
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="attendance-${payload.month}.xlsx"`);
    res.send(XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' }));
  } catch (err) { fail(res, err, 'Export failed'); }
};

// ═════════════════════════════ scheduler ═════════════════════════════
// every 10 minutes: monthly credit on/after the 1st, year-end on 1 January, and the nightly no-check-in job
export const attendanceControlJob = async () => {
  const rules = await getRules();
  const today = ymd();
  const month = today.slice(0, 7);
  if (!rules.Configured) return; // nothing automatic until the company has set its policy
  await runAccrual([month], { by: { id: 'system', Name: 'Auto leave credit' } });
  const ly = leaveYearOf(today, rules);
  if (rules.YearEndAuto && (rules.LastYearEnd || 0) < ly - 1) await yearEnd(ly - 1, { by: { id: 'system', Name: 'Year end' } });
  const A = rules.AutoAbsence || {};
  if (!A.Enabled) return;
  const runAt = A.RunAt || '23:30';
  const last = hhmm() >= runAt ? today : addDays(today, -1); // newest day that may be processed now
  let start = A.LastProcessed ? addDays(A.LastProcessed, 1) : last;
  if (A.StartFrom && start < A.StartFrom) start = A.StartFrom;
  if (start < addDays(last, -6)) start = addDays(last, -6); // never catch up more than a week by itself
  if (start > last) return;
  const dates = []; for (let d = start; d <= last; d = addDays(d, 1)) dates.push(d);
  await processAbsences(dates);
  await LeaveRules.updateOne({ Key: 'default' }, { $set: { 'AutoAbsence.LastProcessed': last } });
};
