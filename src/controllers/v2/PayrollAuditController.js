// v2.11 — Payroll audit: checks a month's payroll run and its payslips (read-only)
import { Employee } from '../../models/EmployeeModel.js';
import Activity from '../../models/v2/ActivityModel.js';
import { PayrollRun, SalaryStructure } from '../../models/v2/HrPlusModels.js';

const nameOf = (e) => [e?.First_Name, e?.Last_Name].filter(Boolean).join(' ') || e?.Name || '—';
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const sum = (a, f) => a.reduce((t, x) => t + (Number(f(x)) || 0), 0);
const prevMonth = (m) => { const [y, mo] = m.split('-').map(Number); const d = new Date(y, mo - 2, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`; };

export const payrollAudit = async (req, res) => {
  try {
    const runs = await PayrollRun.find().select('Month Status').sort({ Month: -1 }).limit(24).lean();
    const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : runs[0]?.Month;
    const months = runs.map((r) => ({ Month: r.Month, Status: r.Status }));
    if (!month) return res.send({ months, month: null, run: null });
    const run = await PayrollRun.findOne({ Month: month }).lean();
    if (!run) return res.send({ months, month, run: null });

    const items = run.Items || [];
    const ids = items.map((i) => String(i.Employee));
    const monthStart = new Date(`${month}-01T00:00:00`);
    const monthEnd = new Date(monthStart.getFullYear(), monthStart.getMonth() + 1, 1);
    const [emps, structs, prev, changes] = await Promise.all([
      Employee.find({ _id: { $in: ids } }).select('First_Name Last_Name Status').lean(),
      SalaryStructure.find({ MonthlyGross: { $gt: 0 } }).lean(),
      PayrollRun.findOne({ Month: prevMonth(month) }).lean(),
      Activity.find({ Module: 'payroll', Entity: 'SalaryStructure', createdAt: { $gte: monthStart, $lt: monthEnd } }).sort({ createdAt: -1 }).lean(),
    ]);
    const E = Object.fromEntries(emps.map((e) => [String(e._id), e]));
    const S = Object.fromEntries(structs.map((s) => [String(s.Employee), s]));
    const flags = {}; // employee id -> [short labels]
    const flag = (id, label) => { (flags[String(id)] ||= []).push(label); };
    const who = (i) => `${i.Name || nameOf(E[String(i.Employee)])}${i.Code ? ` (${i.Code})` : ''}`;
    const checks = [];
    const add = (key, severity, title, hint, list) => checks.push({ key, severity, title, hint, count: list.length, items: list.slice(0, 6) });

    // 1. run totals agree with the sum of payslips
    const t = run.Totals || {};
    const tot = { Gross: sum(items, (i) => i.Gross), Deductions: sum(items, (i) => i.TotalDeductions), Net: sum(items, (i) => i.Net) };
    const totalsBad = [];
    if (Math.abs(tot.Gross - (t.Gross || 0)) > 1) totalsBad.push(`Gross: payslips add up to ${inr(tot.Gross)}, run total says ${inr(t.Gross)}`);
    if (Math.abs(tot.Deductions - (t.Deductions || 0)) > 1) totalsBad.push(`Deductions: payslips add up to ${inr(tot.Deductions)}, run total says ${inr(t.Deductions)}`);
    if (Math.abs(tot.Net - (t.Net || 0)) > items.length) totalsBad.push(`Net pay: payslips add up to ${inr(tot.Net)}, run total says ${inr(t.Net)}`);
    add('run_totals', 'Critical', 'Run total does not match the payslips', 'The payroll run total should equal the sum of all payslips. A difference means figures were changed after calculation.', totalsBad);

    // 2. each payslip adds up
    const math = [];
    items.forEach((i) => {
      const g = sum(i.Earnings || [], (x) => x.Amount); const d = sum(i.DeductionsList || [], (x) => x.Amount);
      if (Math.abs(g - (i.Gross || 0)) > 1 || Math.abs(d - (i.TotalDeductions || 0)) > 1 || Math.abs((i.Gross || 0) - (i.TotalDeductions || 0) - (i.Net || 0)) > 1) { math.push(`${who(i)} · gross ${inr(i.Gross)}, deductions ${inr(i.TotalDeductions)}, net ${inr(i.Net)}`); flag(i.Employee, 'Payslip does not add up'); }
    });
    add('payslip_math', 'High', 'Payslips that do not add up', 'Earnings, deductions and net pay on the payslip do not agree with each other.', math);

    // 3. paid days + loss-of-pay days = days in the month
    const days = [];
    items.forEach((i) => { if (Math.abs((i.PaidDays || 0) + (i.LopDays || 0) - (i.DaysInMonth || 0)) > 0.01 && (i.LopDays || 0) <= (i.DaysInMonth || 0)) { days.push(`${who(i)} · ${i.PaidDays} paid + ${i.LopDays} unpaid, month has ${i.DaysInMonth}`); flag(i.Employee, 'Days do not add up'); } });
    add('days_integrity', 'Medium', 'Paid days do not add up', 'Paid days plus loss-of-pay days should equal the days in the month.', days);

    // 4. the same person paid twice
    const seen = {}; const dup = [];
    items.forEach((i) => { const k = String(i.Employee); if (seen[k]) { dup.push(`${who(i)} appears more than once`); flag(i.Employee, 'Paid twice'); } seen[k] = true; });
    add('duplicate', 'Critical', 'Same employee paid twice', 'An employee appears more than once in the same run.', dup);

    // 5. paid although no longer active
    const inactive = items.filter((i) => E[String(i.Employee)] && E[String(i.Employee)].Status !== 'Active').map((i) => { flag(i.Employee, 'Not active'); return `${who(i)} · status ${E[String(i.Employee)].Status}`; });
    add('inactive_paid', 'High', 'Salary for people who are not active', 'The run includes employees who have since been marked inactive.', inactive);

    // 6. active people with a salary but not on this run
    const onRun = new Set(ids);
    const owed = structs.filter((s) => !onRun.has(String(s.Employee)));
    const missingEmps = owed.length ? await Employee.find({ _id: { $in: owed.map((s) => s.Employee) }, Status: 'Active', $or: [{ Joining_Date: { $lt: monthEnd } }, { Joining_Date: null }] }).select('First_Name Last_Name Employee_Code').lean() : [];
    add('missing', 'Medium', 'Active employees missing from this run', 'Employees with a salary structure who are active but have no payslip for the month.', missingEmps.map((e) => `${nameOf(e)}${e.Employee_Code ? ` (${e.Employee_Code})` : ''}`));

    // 7. zero, negative or impossible net pay
    const net = items.filter((i) => (i.Net || 0) <= 0 || (i.Net || 0) > (i.Gross || 0) + 1).map((i) => { flag(i.Employee, 'Odd net pay'); return `${who(i)} · gross ${inr(i.Gross)}, net ${inr(i.Net)}`; });
    add('net_pay', 'High', 'Zero, negative or impossible net pay', 'Net pay is zero or below, or higher than gross pay.', net);

    // 8. paid more than the salary structure allows
    const over = [];
    items.forEach((i) => {
      const s = S[String(i.Employee)]; if (!s) return;
      const ot = sum((i.Earnings || []).filter((x) => /^overtime/i.test(x.Name)), (x) => x.Amount);
      if ((i.Gross || 0) - ot > s.MonthlyGross + 1) { over.push(`${who(i)} · paid ${inr(i.Gross - ot)}, structure ${inr(s.MonthlyGross)}`); flag(i.Employee, 'Above salary structure'); }
    });
    add('above_structure', 'High', 'Paid more than the salary structure', 'Gross pay (leaving out overtime) is higher than the monthly gross on the salary structure.', over);

    // 9. big swing against last month
    const swing = [];
    if (prev) {
      const P = Object.fromEntries((prev.Items || []).map((i) => [String(i.Employee), i]));
      items.forEach((i) => { const p = P[String(i.Employee)]; if (p && p.Net > 0 && Math.abs(i.Net - p.Net) / p.Net > 0.25) { swing.push(`${who(i)} · ${inr(p.Net)} to ${inr(i.Net)} (${i.Net > p.Net ? '+' : ''}${Math.round(((i.Net - p.Net) / p.Net) * 100)}%)`); flag(i.Employee, 'Big change from last month'); } });
    }
    add('mom_swing', 'Medium', 'Net pay changed by more than 25% from last month', prev ? `Compared with the ${prev.Month} run.` : 'There is no earlier run to compare with.', swing);

    // 10. one bank account used by more than one person
    const acct = {};
    items.forEach((i) => { const s = S[String(i.Employee)]; if (s?.AccountLast4) ((acct[`${s.BankName || 'Bank'} ····${s.AccountLast4}`] ||= {})[String(i.Employee)] = i); });
    const shared = Object.entries(acct).map(([k, o]) => [k, Object.values(o)]).filter(([, v]) => v.length > 1).map(([k, v]) => { v.forEach((i) => flag(i.Employee, 'Shared bank account')); return `${k} · ${v.map((i) => i.Name).join(', ')}`; });
    add('shared_bank', 'High', 'Same bank account for more than one employee', 'Two or more people on the run have the same bank and last four digits. A common sign of a ghost employee.', shared);

    // 11. payment details missing
    const nobank = items.filter((i) => !S[String(i.Employee)]?.AccountLast4).map((i) => { flag(i.Employee, 'No bank details'); return who(i); });
    add('no_bank', 'Medium', 'Employees with no bank details', 'No bank account is recorded on the salary structure, so the salary cannot be traced to an account.', nobank);
    const nouan = items.filter((i) => (i.DeductionsList || []).some((d) => /^PF/i.test(d.Name)) && !S[String(i.Employee)]?.UAN).map((i) => { flag(i.Employee, 'PF without UAN'); return who(i); });
    add('no_uan', 'Low', 'PF deducted but no UAN on record', 'Provident fund is deducted but the employee has no UAN recorded.', nouan);

    // 12. the same person calculated and finalised the run
    const same = run.Status === 'Finalized' && run.CreatedBy?.id && run.FinalizedBy?.id && String(run.CreatedBy.id) === String(run.FinalizedBy.id)
      ? [`${run.FinalizedBy.Name || 'One person'} calculated and finalised this run`] : [];
    add('segregation', 'High', 'No separation of duties', 'The person who calculated the payroll also finalised it. A second person should approve.', same);

    // 13. information: salary changes during the month
    add('salary_changes', 'Low', 'Salary structure changes in this month', 'Every edit to a salary structure, with who made it. Review them against approvals.', changes.map((c) => `${c.Actor?.Name || 'Unknown'} · ${new Date(c.createdAt).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}`));

    const payslips = items.map((i) => ({
      Employee: String(i.Employee), Name: i.Name, Code: i.Code, Designation: i.Designation, Department: i.Department,
      DaysInMonth: i.DaysInMonth, PaidDays: i.PaidDays, LopDays: i.LopDays, Lates: i.Lates, OtHours: i.OtHours,
      Earnings: i.Earnings, Deductions: i.DeductionsList, Gross: i.Gross, TotalDeductions: i.TotalDeductions, Net: i.Net,
      Flags: [...new Set(flags[String(i.Employee)] || [])],
    })).sort((a, b) => b.Flags.length - a.Flags.length || String(a.Name).localeCompare(String(b.Name)));

    res.send({
      months, month,
      run: { Status: run.Status, Totals: { ...t, Employees: items.length }, CreatedBy: run.CreatedBy, FinalizedBy: run.FinalizedBy, FinalizedAt: run.FinalizedAt, updatedAt: run.updatedAt },
      summary: { employees: items.length, gross: tot.Gross, deductions: tot.Deductions, net: tot.Net, flaggedChecks: checks.filter((c) => c.count > 0 && c.key !== 'salary_changes').length, flaggedPayslips: payslips.filter((p) => p.Flags.length).length },
      checks, payslips,
    });
  } catch (err) { console.error(err); res.status(500).send({ message: 'Failed to run the payroll audit' }); }
};
