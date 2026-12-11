// v2.12 — Audit reviews: expense, attendance, collections and access. All read-only; each returns the same shape:
// { periods?, period?, kpis:[{label,value,sub,tone}], checks:[{key,severity,title,hint,count,items}], register:{title,columns,rows} }
import { Employee } from '../../models/EmployeeModel.js';
import Admin from '../../models/AdminModel.js';
import { Attendance } from '../../models/AttendanceModel.js';
import { Borrower } from '../../models/BorrowerModel.js';
import { Fieldupdate } from '../../models/FieldupdateModel.js';
import Leave from '../../models/v2/LeaveModel.js';
import Role from '../../models/v2/RoleModel.js';
import Task from '../../models/v2/TaskModel.js';
import { Expense, Ptp } from '../../models/v2/WorkLifeModels.js';
import { Asset } from '../../models/v2/PeopleOpsModels.js';
import { AttendanceCorrection } from '../../models/v2/HrPlusModels.js';

const DAY = 864e5;
const EMP = 'First_Name Last_Name Employee_Code Status';
const nameOf = (e) => [e?.First_Name, e?.Last_Name].filter(Boolean).join(' ') || '—';
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const ymd = (d) => new Date(d).toLocaleDateString('en-CA');
const pct = (a, b) => (b ? Math.round((a / b) * 100) : 0);
const median = (a) => { const s = [...a].sort((x, y) => x - y); const m = Math.floor(s.length / 2); return s.length ? (s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2) : 0; };
const fail = (res, err, msg) => { console.error(err); res.status(500).send({ message: msg }); };
const safeRx = (s) => String(s).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const monthList = (n = 12) => Array.from({ length: n }, (_, i) => { const d = new Date(new Date().getFullYear(), new Date().getMonth() - i, 1); const v = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; return { value: v, label: d.toLocaleDateString('en-IN', { month: 'long', year: 'numeric' }) }; });
const monthBounds = (m) => { const s = new Date(`${m}-01T00:00:00`); return [s, new Date(s.getFullYear(), s.getMonth() + 1, 1)]; };
const pickMonth = (q) => (/^\d{4}-\d{2}$/.test(q || '') ? q : monthList(1)[0].value);

// builds the list of checks and the per-row flags in one place
const makeBoard = () => {
  const checks = []; const flags = new Map();
  const flag = (k, label) => { if (k == null) return; const a = flags.get(String(k)) || []; if (!a.includes(label)) a.push(label); flags.set(String(k), a); };
  const add = (key, severity, title, hint, list, info = false) => checks.push({ key, severity, title, hint, count: list.length, items: list.slice(0, 6), info });
  return { checks, flags, flag, add, of: (k) => flags.get(String(k)) || [] };
};

// ═════════════ EXPENSE AUDIT ═════════════
export const expenseAudit = async (req, res) => {
  try {
    const month = pickMonth(req.query.month); const [from, to] = monthBounds(month);
    const all = await Expense.find({ ExpenseDate: { $gte: from, $lt: to } }).populate('Employee', EMP).sort({ ExpenseDate: -1 }).lean();
    const claims = all.filter((c) => c.Status !== 'Cancelled');
    const B = makeBoard();
    const who = (c) => nameOf(c.Employee);
    const line = (c) => `${who(c)} · ${c.Title} · ${inr(c.Amount)}`;
    const decided = (c) => ['Approved', 'Paid'].includes(c.Status);

    const groups = {}; claims.forEach((c) => { (groups[`${c.Employee?._id}|${c.Amount}|${ymd(c.ExpenseDate)}`] ||= []).push(c); });
    const dups = Object.values(groups).filter((g) => g.length > 1); dups.forEach((g) => g.forEach((c) => B.flag(c._id, 'Possible duplicate')));
    B.add('duplicates', 'High', 'Possible duplicate claims', 'Same employee, same amount and same expense date claimed more than once.', dups.map((g) => `${line(g[0])} · claimed ${g.length} times`));

    const days = {}; claims.forEach((c) => { (days[`${c.Employee?._id}|${ymd(c.ExpenseDate)}`] ||= []).push(c); });
    const splits = Object.values(days).filter((g) => g.length >= 3 && g.reduce((t, c) => t + c.Amount, 0) >= 5000); splits.forEach((g) => g.forEach((c) => B.flag(c._id, 'Split claim')));
    B.add('split', 'Medium', 'Several claims on one day', 'Three or more claims by one person on the same day that together cross ₹5,000. Can be a bill split to stay under an approval limit.', splits.map((g) => `${who(g[0])} · ${g.length} claims on ${ymd(g[0].ExpenseDate)} · ${inr(g.reduce((t, c) => t + c.Amount, 0))}`));

    const late = claims.filter((c) => new Date(c.createdAt) - new Date(c.ExpenseDate) > 30 * DAY); late.forEach((c) => B.flag(c._id, 'Filed late'));
    B.add('late', 'Medium', 'Claims filed more than 30 days late', 'Claim was raised over a month after the expense date.', late.map((c) => `${line(c)} · ${Math.round((new Date(c.createdAt) - new Date(c.ExpenseDate)) / DAY)} days late`));

    const sun = claims.filter((c) => new Date(c.ExpenseDate).getDay() === 0); sun.forEach((c) => B.flag(c._id, 'Sunday'));
    B.add('sunday', 'Low', 'Expenses dated on a Sunday', 'Weekly off. Check that the work trip was authorised.', sun.map(line), true);

    const byEmp = {}; claims.forEach((c) => { (byEmp[c.Employee?._id] ||= []).push(c); });
    const roundy = Object.values(byEmp).filter((g) => g.length >= 5 && pct(g.filter((c) => c.Amount >= 1000 && c.Amount % 500 === 0).length, g.length) >= 60);
    roundy.forEach((g) => g.forEach((c) => B.flag(c._id, 'Round amounts')));
    B.add('round', 'Medium', 'Mostly round-number claims', 'Real bills rarely land on round figures. Over 60% of this person\'s claims are exact multiples of ₹500.', roundy.map((g) => `${who(g[0])} · ${g.length} claims`));

    const dec = claims.filter((c) => c.DecidedBy?.Name); const byAppr = {}; dec.forEach((c) => { byAppr[c.DecidedBy.Name] = (byAppr[c.DecidedBy.Name] || 0) + 1; });
    const conc = Object.entries(byAppr).filter(([, n]) => dec.length >= 5 && pct(n, dec.length) >= 80);
    B.add('concentration', 'Medium', 'One person makes almost every decision', 'A single approver decided 80% or more of the month\'s claims.', conc.map(([n, c]) => `${n} · ${c} of ${dec.length} decisions (${pct(c, dec.length)}%)`));

    const stamp = claims.filter((c) => decided(c) && c.DecidedAt && new Date(c.DecidedAt) - new Date(c.createdAt) < 60000); stamp.forEach((c) => B.flag(c._id, 'Approved in under a minute'));
    B.add('rubber_stamp', 'Medium', 'Approved within a minute', 'Too fast for the bill to have been looked at.', stamp.map(line));

    const nobill = claims.filter((c) => decided(c) && !c.BillNo); nobill.forEach((c) => B.flag(c._id, 'No bill number'));
    B.add('no_bill', 'High', 'Approved or paid with no bill number', 'No bill or receipt reference is recorded.', nobill.map(line));

    const totals = Object.values(byEmp).map((g) => ({ n: who(g[0]), t: g.reduce((a, c) => a + c.Amount, 0), id: g[0].Employee?._id }));
    const med = median(totals.map((x) => x.t));
    const outliers = totals.length >= 4 ? totals.filter((x) => x.t > 5000 && x.t > med * 3) : [];
    outliers.forEach((o) => (byEmp[o.id] || []).forEach((c) => B.flag(c._id, 'High spender')));
    B.add('outlier', 'Medium', 'Spending far above the team', 'Month total is more than 3 times the median person\'s total.', outliers.map((o) => `${o.n} · ${inr(o.t)} (median ${inr(med)})`));

    const rej = all.filter((c) => c.Status === 'Rejected'); const again = [];
    rej.forEach((r) => { const m = claims.find((c) => String(c.Employee?._id) === String(r.Employee?._id) && c._id !== r._id && c.Amount === r.Amount && new Date(c.createdAt) > new Date(r.createdAt) && new Date(c.createdAt) - new Date(r.createdAt) < 7 * DAY); if (m) { again.push(`${line(r)} · raised again`); B.flag(m._id, 'Resubmitted after rejection'); } });
    B.add('resubmitted', 'Medium', 'Rejected, then raised again', 'The same amount was claimed again within 7 days of a rejection.', again);

    const total = claims.reduce((t, c) => t + c.Amount, 0); const paid = claims.filter(decided).reduce((t, c) => t + (c.ApprovedAmount ?? c.Amount), 0);
    const speeds = claims.filter((c) => decided(c) && c.DecidedAt).map((c) => (new Date(c.DecidedAt) - new Date(c.createdAt)) / 36e5);
    const flaggedRows = claims.filter((c) => B.of(c._id).length).length;
    res.send({
      periods: monthList(), period: month,
      kpis: [
        { label: 'Claims', value: claims.length, sub: `${new Set(claims.map((c) => String(c.Employee?._id))).size} people`, tone: '#0b6477' },
        { label: 'Claimed', value: inr(total), tone: '#2563eb' }, { label: 'Approved or paid', value: inr(paid), tone: '#0f766e' },
        { label: 'Average decision time', value: speeds.length ? `${(speeds.reduce((a, b) => a + b, 0) / speeds.length).toFixed(1)} h` : '—', tone: '#7c3aed' },
        { label: 'Rejected', value: `${pct(claims.filter((c) => c.Status === 'Rejected').length, claims.length)}%`, tone: '#d97706' },
        { label: 'Claims flagged', value: flaggedRows, sub: `of ${claims.length}`, tone: flaggedRows ? '#b91c1c' : '#0f766e' },
      ],
      checks: B.checks,
      register: { title: 'Claim register', columns: [{ key: 'who', label: 'Employee' }, { key: 'title', label: 'Expense' }, { key: 'date', label: 'Date' }, { key: 'amount', label: 'Amount', align: 'right', kind: 'money' }, { key: 'status', label: 'Status', kind: 'chip' }, { key: 'by', label: 'Decided by' }, { key: 'flags', label: 'Flags', kind: 'flags' }],
        rows: claims.map((c) => ({ id: String(c._id), who: who(c), title: `${c.Title}${c.BillNo ? ` (${c.BillNo})` : ''}`, date: ymd(c.ExpenseDate), amount: c.Amount, status: c.Status, by: c.DecidedBy?.Name || '—', flags: B.of(c._id) })).sort((a, b) => b.flags.length - a.flags.length) },
    });
  } catch (err) { fail(res, err, 'Failed to run the expense audit'); }
};

// ═════════════ ATTENDANCE AUDIT ═════════════
export const attendanceAudit = async (req, res) => {
  try {
    const month = pickMonth(req.query.month); const [from, to] = monthBounds(month);
    const today = ymd(new Date());
    const [att, leaves, corr] = await Promise.all([
      Attendance.find({ date: { $regex: `^${month}` } }).lean(),
      Leave.find({ Status: 'Approved', From: { $lt: to }, To: { $gte: from } }).lean(),
      AttendanceCorrection.aggregate([{ $match: { Status: 'Approved', createdAt: { $gte: from, $lt: to } } }, { $group: { _id: '$Employee', n: { $sum: 1 } } }]),
    ]);
    const ids = [...new Set(att.map((a) => String(a.employeeId)))];
    const emps = await Employee.find({ _id: { $in: ids } }).select(EMP).lean(); const E = Object.fromEntries(emps.map((e) => [String(e._id), e]));
    const present = (a) => /present|late|half/i.test(a.status || '');
    const row = {}; const R = (id) => (row[id] ||= { id, present: 0, absent: 0, late: 0, outside: 0, manual: 0, noOut: 0, noFace: 0, odd: 0 });
    const B = makeBoard();
    const outsideRecs = [], noFaceRecs = [], oddRecs = [], noOutRecs = [], leaveRecs = [];
    const leaveDays = new Set(); leaves.forEach((l) => { for (let t = new Date(l.From).setHours(0, 0, 0, 0); t <= new Date(l.To).getTime(); t += DAY) leaveDays.add(`${l.Employee}|${ymd(t)}`); });
    att.forEach((a) => {
      const id = String(a.employeeId); const r = R(id);
      if (present(a)) r.present++; else if (/absent/i.test(a.status || '')) r.absent++;
      if (a.late) r.late++;
      if (a.geoStatus === 'outside') { r.outside++; outsideRecs.push(a); }
      if (a.source === 'admin' && present(a)) r.manual++;
      if (a.faceVerified === false) { r.noFace++; noFaceRecs.push(a); }
      if (a.checkInAt && !a.checkOutAt && a.date < today) { r.noOut++; noOutRecs.push(a); }
      if (present(a) && a.workMinutes > 0 && (a.workMinutes < 120 || a.workMinutes > 840)) { r.odd++; oddRecs.push(a); }
      if (present(a) && leaveDays.has(`${id}|${a.date}`)) leaveRecs.push(a);
    });
    const nm = (id) => nameOf(E[id]);
    const per = (recs) => { const g = {}; recs.forEach((a) => { g[a.employeeId] = (g[a.employeeId] || 0) + 1; }); return Object.entries(g).sort((x, y) => y[1] - x[1]); };
    per(outsideRecs).forEach(([id, n]) => n >= 3 && B.flag(id, 'Often outside the office'));
    B.add('outside', 'Medium', 'Check-ins outside the office area', 'Marked from outside the geo-fence. Field staff are expected, office staff are worth a look.', per(outsideRecs).map(([id, n]) => `${nm(id)} · ${n} check-in${n > 1 ? 's' : ''}`));
    per(noFaceRecs).forEach(([id]) => B.flag(id, 'Face not verified'));
    B.add('no_face', 'High', 'Check-ins without face verification', 'Attendance was marked but the face check failed or was skipped.', per(noFaceRecs).map(([id, n]) => `${nm(id)} · ${n} day${n > 1 ? 's' : ''}`));
    const manual = Object.values(row).filter((r) => r.manual >= 3); manual.forEach((r) => B.flag(r.id, 'Marked by an admin'));
    B.add('manual', 'Medium', 'Present marked by an admin, not by the person', 'Three or more days where an admin marked attendance instead of the employee checking in.', manual.map((r) => `${nm(r.id)} · ${r.manual} days`));
    per(noOutRecs).forEach(([id]) => B.flag(id, 'No check-out'));
    B.add('no_checkout', 'Low', 'Checked in but never checked out', 'Past days with a check-in and no check-out, so hours worked are unknown.', per(noOutRecs).map(([id, n]) => `${nm(id)} · ${n} day${n > 1 ? 's' : ''}`));
    per(oddRecs).forEach(([id]) => B.flag(id, 'Odd working hours'));
    B.add('odd_hours', 'Low', 'Very short or very long days', 'Marked present with under 2 hours or over 14 hours worked.', per(oddRecs).map(([id, n]) => `${nm(id)} · ${n} day${n > 1 ? 's' : ''}`));
    per(leaveRecs).forEach(([id]) => B.flag(id, 'Present on leave'));
    B.add('on_leave', 'High', 'Present on a day of approved leave', 'The person has both an approved leave and a present mark for the same day.', per(leaveRecs).map(([id, n]) => `${nm(id)} · ${n} day${n > 1 ? 's' : ''}`));
    const lates = Object.values(row).filter((r) => r.late >= 8); lates.forEach((r) => B.flag(r.id, 'Often late'));
    B.add('late', 'Low', 'Late 8 or more times', 'Repeated late arrivals in the month.', lates.map((r) => `${nm(r.id)} · ${r.late} late marks`), true);
    const cn = corr.filter((c) => c.n >= 3); cn.forEach((c) => B.flag(c._id, 'Many corrections'));
    const cnames = cn.length ? await Employee.find({ _id: { $in: cn.map((c) => c._id) } }).select(EMP).lean() : []; const CN = Object.fromEntries(cnames.map((e) => [String(e._id), e]));
    B.add('corrections', 'Medium', 'Frequent attendance corrections', 'Three or more approved corrections in the month.', cn.map((c) => `${nameOf(CN[String(c._id)])} · ${c.n} corrections`));

    const rows = Object.values(row).map((r) => ({ id: r.id, who: nm(r.id), code: E[r.id]?.Employee_Code || '', present: r.present, absent: r.absent, late: r.late, outside: r.outside, manual: r.manual, noOut: r.noOut, flags: B.of(r.id) })).sort((a, b) => b.flags.length - a.flags.length || a.who.localeCompare(b.who));
    res.send({
      periods: monthList(), period: month,
      kpis: [
        { label: 'People with attendance', value: rows.length, tone: '#0b6477' }, { label: 'Check-ins recorded', value: att.length, tone: '#2563eb' },
        { label: 'Outside the office', value: outsideRecs.length, sub: `${pct(outsideRecs.length, att.length)}% of check-ins`, tone: '#d97706' },
        { label: 'Face not verified', value: noFaceRecs.length, tone: noFaceRecs.length ? '#b91c1c' : '#0f766e' },
        { label: 'Marked by an admin', value: Object.values(row).reduce((t, r) => t + r.manual, 0), tone: '#7c3aed' },
        { label: 'People flagged', value: rows.filter((r) => r.flags.length).length, tone: '#ea580c' },
      ],
      checks: B.checks,
      register: { title: 'Attendance summary by person', columns: [{ key: 'who', label: 'Employee' }, { key: 'present', label: 'Present', align: 'right' }, { key: 'absent', label: 'Absent', align: 'right' }, { key: 'late', label: 'Late', align: 'right' }, { key: 'outside', label: 'Outside', align: 'right' }, { key: 'manual', label: 'By admin', align: 'right' }, { key: 'flags', label: 'Flags', kind: 'flags' }], rows },
    });
  } catch (err) { fail(res, err, 'Failed to run the attendance audit'); }
};

// ═════════════ COLLECTIONS AUDIT ═════════════
export const collectionsAudit = async (req, res) => {
  try {
    const days = [30, 60, 90].includes(Number(req.query.days)) ? Number(req.query.days) : 30;
    const since = new Date(Date.now() - days * DAY); const d7 = new Date(Date.now() - 7 * DAY); const d60 = new Date(Date.now() - 60 * DAY);
    const [ptps, pendingOld, b90, covered, stuckVisits, visits] = await Promise.all([
      Ptp.find({ createdAt: { $gte: since } }).lean(),
      Ptp.find({ Status: 'Pending', PromiseDate: { $lt: d7 } }).lean(),
      Borrower.find({ DPD: { $gt: 90 } }).select('Business_Name DPD Active_Line_Amount').sort({ DPD: -1 }).lean(),
      Ptp.distinct('Borrower', { createdAt: { $gte: d60 }, Borrower: { $ne: null } }),
      Fieldupdate.find({ Status: { $in: ['Submitted', 'In Review'] }, createdAt: { $lt: d7 } }).select('Employee_Name createdAt').lean(),
      Fieldupdate.find({ Visit_Date: { $gte: since } }).select('Employee_Name Visit_Date').lean(),
    ]);
    const B = makeBoard();
    const by = {}; const O = (n) => (by[n || 'Unassigned'] ||= { name: n || 'Unassigned', taken: 0, kept: 0, partial: 0, broken: 0, pending: 0, promised: 0, collected: 0, visits: 0 });
    ptps.forEach((p) => { const o = O(p.OwnerName); o.taken++; o.promised += p.Amount || 0; o.collected += p.CollectedAmount || 0; if (p.Status === 'Kept') o.kept++; else if (p.Status === 'Partial') o.partial++; else if (p.Status === 'Broken') o.broken++; else o.pending++; });
    visits.forEach((v) => { O(v.Employee_Name).visits++; });

    const instant = ptps.filter((p) => p.Status === 'Kept' && p.ClosedAt && new Date(p.ClosedAt) - new Date(p.createdAt) < 5 * 60000); instant.forEach((p) => B.flag(p.OwnerName || 'Unassigned', 'Promises closed instantly'));
    B.add('instant', 'Medium', 'Promises marked paid within 5 minutes of being logged', 'A promise to pay later was closed as kept almost immediately. Check there was a real receipt.', instant.map((p) => `${p.BorrowerName} · ${inr(p.Amount)} · ${p.OwnerName || 'no owner'}`));
    const noamt = ptps.filter((p) => ['Kept', 'Partial'].includes(p.Status) && !(p.CollectedAmount > 0)); noamt.forEach((p) => B.flag(p.OwnerName || 'Unassigned', 'Kept with no amount'));
    B.add('no_amount', 'High', 'Marked kept with no amount received', 'Status says paid but no collected amount is recorded.', noamt.map((p) => `${p.BorrowerName} · promised ${inr(p.Amount)} · ${p.OwnerName || 'no owner'}`));
    const over = ptps.filter((p) => (p.CollectedAmount || 0) > (p.Amount || 0) * 1.01); over.forEach((p) => B.flag(p.OwnerName || 'Unassigned', 'Collected above promise'));
    B.add('over_collected', 'Low', 'Collected more than promised', 'Amount received is higher than the promise. Fine if the borrower paid extra, worth a look if not.', over.map((p) => `${p.BorrowerName} · promised ${inr(p.Amount)}, got ${inr(p.CollectedAmount)}`), true);
    const rate = Object.values(by).filter((o) => { const closed = o.kept + o.partial + o.broken; return (closed >= 5 && pct(o.kept + o.partial, closed) < 30) || (closed >= 10 && o.broken === 0 && o.partial === 0); });
    rate.forEach((o) => B.flag(o.name, 'Unusual kept rate'));
    B.add('kept_rate', 'Medium', 'Unusual kept rate', 'Under 30% kept (collection quality) or every promise kept with at least 10 closed (too perfect).', rate.map((o) => { const c = o.kept + o.partial + o.broken; return `${o.name} · ${pct(o.kept + o.partial, c)}% kept of ${c} closed`; }));
    const resched = ptps.filter((p) => (p.Notes || []).filter((n) => /^Rescheduled/i.test(n.Text || '')).length >= 3); resched.forEach((p) => B.flag(p.OwnerName || 'Unassigned', 'Repeated postponing'));
    B.add('rescheduled', 'Medium', 'Promises pushed back three or more times', 'The date keeps moving. The borrower may not intend to pay.', resched.map((p) => `${p.BorrowerName} · ${inr(p.Amount)} · ${p.OwnerName || 'no owner'}`));
    pendingOld.forEach((p) => B.flag(p.OwnerName || 'Unassigned', 'Stale promises'));
    B.add('stale', 'Medium', 'Promises left pending over 7 days past the date', 'No outcome was recorded after the promised date.', pendingOld.map((p) => `${p.BorrowerName} · ${inr(p.Amount)} · ${p.OwnerName || 'no owner'}`));
    const set = new Set((covered || []).map(String)); const none = (b90 || []).filter((b) => !set.has(String(b._id)));
    B.add('dpd90', 'High', 'Accounts over 90 days overdue with no promise in 60 days', 'Hard accounts that nobody has logged a conversation about.', none.map((b) => `${b.Business_Name} · ${b.DPD} days · ${inr(b.Active_Line_Amount)}`));
    const stuckBy = {}; stuckVisits.forEach((v) => { stuckBy[v.Employee_Name || 'Unassigned'] = (stuckBy[v.Employee_Name || 'Unassigned'] || 0) + 1; });
    B.add('visits_unreviewed', 'Low', 'Field visits not reviewed after 7 days', 'Submitted visit reports nobody has approved or sent back.', Object.entries(stuckBy).map(([n, c]) => `${n} · ${c} report${c > 1 ? 's' : ''}`));
    const perDay = {}; visits.forEach((v) => { const k = `${v.Employee_Name}|${ymd(v.Visit_Date)}`; perDay[k] = (perDay[k] || 0) + 1; });
    const heavy = Object.entries(perDay).filter(([, n]) => n > 15);
    heavy.forEach(([k]) => B.flag(k.split('|')[0] || 'Unassigned', 'Too many visits in a day'));
    B.add('visit_volume', 'Medium', 'More than 15 visits logged in one day', 'Not realistic on the road. May be bulk entry after the fact.', heavy.map(([k, n]) => `${k.split('|')[0]} · ${n} visits on ${k.split('|')[1]}`));

    const rows = Object.values(by).map((o) => { const closed = o.kept + o.partial + o.broken; return { id: o.name, who: o.name, taken: o.taken, rate: closed ? `${pct(o.kept + o.partial, closed)}%` : '—', promised: o.promised, collected: o.collected, pending: o.pending, visits: o.visits, flags: B.of(o.name) }; }).sort((a, b) => b.flags.length - a.flags.length || b.taken - a.taken);
    const tp = ptps.reduce((t, p) => t + (p.Amount || 0), 0); const tc = ptps.reduce((t, p) => t + (p.CollectedAmount || 0), 0); const closedAll = ptps.filter((p) => p.Status !== 'Pending');
    res.send({
      periods: [30, 60, 90].map((d) => ({ value: String(d), label: `Last ${d} days` })), period: String(days),
      kpis: [
        { label: 'Promises taken', value: ptps.length, tone: '#0b6477' }, { label: 'Promised', value: inr(tp), tone: '#2563eb' }, { label: 'Collected', value: inr(tc), sub: `${pct(tc, tp)}% of promised`, tone: '#0f766e' },
        { label: 'Kept rate', value: closedAll.length ? `${pct(closedAll.filter((p) => ['Kept', 'Partial'].includes(p.Status)).length, closedAll.length)}%` : '—', tone: '#7c3aed' },
        { label: 'Stale promises', value: pendingOld.length, tone: pendingOld.length ? '#b91c1c' : '#0f766e' }, { label: '90+ days, no promise', value: none.length, tone: none.length ? '#b91c1c' : '#0f766e' },
      ],
      checks: B.checks,
      register: { title: 'Collections by executive', columns: [{ key: 'who', label: 'Executive' }, { key: 'taken', label: 'Promises', align: 'right' }, { key: 'rate', label: 'Kept rate', align: 'right' }, { key: 'promised', label: 'Promised', align: 'right', kind: 'money' }, { key: 'collected', label: 'Collected', align: 'right', kind: 'money' }, { key: 'pending', label: 'Pending', align: 'right' }, { key: 'visits', label: 'Visits', align: 'right' }, { key: 'flags', label: 'Flags', kind: 'flags' }], rows },
    });
  } catch (err) { fail(res, err, 'Failed to run the collections audit'); }
};

// ═════════════ ACCESS REVIEW ═════════════
const CONFLICTS = [
  { label: 'Can create and approve payroll', a: ['payroll', 'create'], b: ['payroll', 'approve'] },
  { label: 'Can edit payroll and manage employees', a: ['payroll', 'edit'], b: ['employees', 'delete'] },
  { label: 'Can raise and close audit findings and edit payroll', a: ['audit_findings', 'close'], b: ['payroll', 'edit'] },
];
export const accessReview = async (req, res) => {
  try {
    const [roles, emps, admins, assets, tasks, pend] = await Promise.all([
      Role.find().lean(),
      Employee.find().select(`${EMP} Role Email Reports_To`).lean(),
      Admin.find().select('User_Name Email Role Status').lean(),
      Asset.find({ AssignedTo: { $ne: null } }).select('Tag Name AssignedTo').lean(),
      Task.find({ Assignee: { $ne: null }, CompletedAt: { $exists: false }, Status: { $ne: 'done' } }).select('Assignee').lean(),
      Ptp.find({ Status: 'Pending' }).select('Owner').lean(),
    ]);
    const B = makeBoard();
    const has = (r, [m, a]) => (r.Permissions || []).some((p) => p.Module === m && (p.Actions || []).includes(a));
    const usersBy = {}; emps.filter((e) => e.Status === 'Active').forEach((e) => { usersBy[e.Role] = (usersBy[e.Role] || 0) + 1; });
    const sod = []; const rows = roles.map((r) => {
      const mods = (r.Permissions || []).filter((p) => (p.Actions || []).length).length;
      const bad = CONFLICTS.filter((c) => has(r, c.a) && has(r, c.b)).map((c) => c.label);
      bad.forEach((l) => { B.flag(r.Key, 'Conflicting duties'); if ((usersBy[r.Key] || 0) > 0) sod.push(`${r.Name} · ${l} · ${usersBy[r.Key] || 0} user${(usersBy[r.Key] || 0) === 1 ? '' : 's'}`); });
      if (mods >= 35 && r.Key !== 'Super_Admin') B.flag(r.Key, 'Very broad access');
      return { id: r.Key, who: r.Name, level: r.Level, users: usersBy[r.Key] || 0, modules: mods, approve: (r.Permissions || []).filter((p) => (p.Actions || []).includes('approve')).length, flags: B.of(r.Key) };
    }).sort((a, b) => b.flags.length - a.flags.length || b.users - a.users);
    B.add('sod', 'High', 'Roles with conflicting duties', 'One role can both create and approve the same thing. A second person should approve.', sod);
    const broad = rows.filter((r) => r.flags.includes('Very broad access') && r.users > 0);
    B.add('broad', 'Medium', 'Roles with very broad access', 'Roles with access to 35 or more modules and at least one active user.', broad.map((r) => `${r.who} · ${r.modules} modules · ${r.users} users`));
    B.add('admins', 'Medium', 'Number of admin logins', 'Admin accounts sit above every role. Keep them few and named.', admins.length > 2 ? admins.map((a) => `${a.User_Name} · ${a.Email} · ${a.Status || 'Active'}`) : [], false);

    const idleIds = new Set(emps.filter((e) => e.Status !== 'Active').map((e) => String(e._id)));
    const nameById = Object.fromEntries(emps.map((e) => [String(e._id), nameOf(e)]));
    const hold = {}; assets.forEach((a) => { if (idleIds.has(String(a.AssignedTo))) (hold[a.AssignedTo] ||= { a: 0, t: 0, p: 0 }).a++; });
    tasks.forEach((t) => { if (idleIds.has(String(t.Assignee))) (hold[t.Assignee] ||= { a: 0, t: 0, p: 0 }).t++; });
    pend.forEach((p) => { if (p.Owner && idleIds.has(String(p.Owner))) (hold[p.Owner] ||= { a: 0, t: 0, p: 0 }).p++; });
    B.add('left_holding', 'High', 'Inactive people who still hold assets or work', 'People marked inactive who still have equipment issued, open tasks or pending payment promises.', Object.entries(hold).map(([id, h]) => `${nameById[id]} · ${h.a} asset${h.a === 1 ? '' : 's'}, ${h.t} task${h.t === 1 ? '' : 's'}, ${h.p} promise${h.p === 1 ? '' : 's'}`));
    const known = new Set(roles.map((r) => r.Key)); const unknown = emps.filter((e) => e.Status === 'Active' && !known.has(e.Role));
    B.add('unknown_role', 'High', 'Active people with a role that does not exist', 'The role was deleted or mistyped, so their access is unpredictable.', unknown.map((e) => `${nameOf(e)} · role "${e.Role}"`));
    const nomgr = emps.filter((e) => e.Status === 'Active' && !e.Reports_To);
    B.add('no_manager', 'Low', 'Active people with no reporting manager', 'Leave and expense approvals follow the reporting line, so these have no approver.', nomgr.map((e) => nameOf(e)), true);
    const demo = emps.filter((e) => e.Status === 'Active' && /@demo\.petromoney\.in$/i.test(e.Email || ''));
    B.add('demo_accounts', 'High', 'Demo accounts are still active', 'Sample logins with a shared default password. Remove them before real use.', demo.map((e) => `${nameOf(e)} · ${e.Email}`));

    const active = emps.filter((e) => e.Status === 'Active').length;
    res.send({
      kpis: [
        { label: 'Roles', value: roles.length, tone: '#0b6477' }, { label: 'Active employees', value: active, sub: `${emps.length - active} inactive`, tone: '#2563eb' },
        { label: 'Admin logins', value: admins.length, tone: admins.length > 2 ? '#d97706' : '#0f766e' }, { label: 'Roles with conflicts', value: rows.filter((r) => r.flags.includes('Conflicting duties')).length, tone: '#b91c1c' },
        { label: 'Demo accounts', value: demo.length, tone: demo.length ? '#d97706' : '#0f766e' }, { label: 'No manager', value: nomgr.length, tone: '#7c3aed' },
      ],
      checks: B.checks,
      register: { title: 'Role register', columns: [{ key: 'who', label: 'Role' }, { key: 'level', label: 'Level', align: 'right' }, { key: 'users', label: 'Active users', align: 'right' }, { key: 'modules', label: 'Modules', align: 'right' }, { key: 'approve', label: 'Approval rights', align: 'right' }, { key: 'flags', label: 'Flags', kind: 'flags' }], rows },
    });
  } catch (err) { fail(res, err, 'Failed to run the access review'); }
};
