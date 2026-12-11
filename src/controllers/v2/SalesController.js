import { Borrower } from '../../models/BorrowerModel.js';
import { Employee } from '../../models/EmployeeModel.js';
import Role from '../../models/v2/RoleModel.js';
import SalesTarget from '../../models/v2/SalesTargetModel.js';
import { logActivity, actorOf } from '../../services/v2/activityService.js';

const monthKey = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }).slice(0, 7);
const monthRange = (ym) => {
  const [y, m] = ym.split('-').map(Number);
  return { start: new Date(Date.UTC(y, m - 1, 1)), end: new Date(Date.UTC(y, m, 1)) };
};
// Date a borrower "counts" for: activation date, else created date
const ACT_DATE = { $ifNull: ['$Line_Activation_Date', '$createdAt'] };

// Salesmen = employees whose role behaves as Sales_Man (+ names already on borrowers)
export const salesmen = async (req, res) => {
  try {
    const roleKeys = (await Role.find({ BaseAccess: 'Sales_Man' }).select('Key').lean()).map((r) => r.Key);
    const emps = await Employee.find({ Role: { $in: roleKeys.length ? roleKeys : ['Sales_Man'] } })
      .select('First_Name Last_Name Image Status Role').sort({ First_Name: 1 }).lean();
    const names = await Borrower.distinct('Sales_Man');
    const known = new Set(emps.map((e) => e.First_Name));
    const extra = names.filter((n) => n && !known.has(n)).map((n) => ({ _id: null, First_Name: n, Last_Name: '', Status: 'Unlinked' }));
    res.send({ salesmen: [...emps, ...extra] });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load salesmen' });
  }
};

export const overview = async (req, res) => {
  try {
    const viewAll = req.can('sales_dashboard', 'view_all');
    const match = {};
    if (!viewAll) match.Sales_Man = req.user.Name;
    else if (req.query.salesman) match.Sales_Man = req.query.salesman;
    if (req.query.status) match.Status = req.query.status;

    const month = req.query.month || monthKey();
    const { start, end } = monthRange(month);
    const twelveAgo = new Date(start); twelveAgo.setUTCMonth(twelveAgo.getUTCMonth() - 11);

    const [perSalesman, trend, businessTypes, totalsArr, achieved, targets] = await Promise.all([
      Borrower.aggregate([
        { $match: match },
        {
          $group: {
            _id: '$Sales_Man',
            borrowers: { $sum: 1 },
            active: { $sum: { $cond: [{ $eq: ['$Status', 'Active'] }, 1, 0] } },
            approved: { $sum: { $ifNull: ['$Approved_Line_Amount', 0] } },
            activeAmount: { $sum: { $ifNull: ['$Active_Line_Amount', 0] } },
            avgRoi: { $avg: '$ROI_Value' },
            dpd0: { $sum: { $cond: [{ $lte: [{ $ifNull: ['$DPD', 0] }, 0] }, 1, 0] } },
            dpd30: { $sum: { $cond: [{ $and: [{ $gt: ['$DPD', 0] }, { $lte: ['$DPD', 30] }] }, 1, 0] } },
            dpd60: { $sum: { $cond: [{ $and: [{ $gt: ['$DPD', 30] }, { $lte: ['$DPD', 60] }] }, 1, 0] } },
            dpd60p: { $sum: { $cond: [{ $gt: ['$DPD', 60] }, 1, 0] } },
          },
        },
        { $sort: { approved: -1 } },
      ]),
      Borrower.aggregate([
        { $match: match },
        { $addFields: { _d: ACT_DATE } },
        { $match: { _d: { $gte: twelveAgo, $lt: end } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m', date: '$_d', timezone: 'Asia/Kolkata' } }, borrowers: { $sum: 1 }, approved: { $sum: { $ifNull: ['$Approved_Line_Amount', 0] } }, activeAmount: { $sum: { $ifNull: ['$Active_Line_Amount', 0] } } } },
        { $sort: { _id: 1 } },
      ]),
      Borrower.aggregate([{ $match: match }, { $group: { _id: { $ifNull: ['$Business_Type', 'Unknown'] }, n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 8 }]),
      Borrower.aggregate([
        { $match: match },
        { $group: { _id: null, borrowers: { $sum: 1 }, active: { $sum: { $cond: [{ $eq: ['$Status', 'Active'] }, 1, 0] } }, approved: { $sum: { $ifNull: ['$Approved_Line_Amount', 0] } }, activeAmount: { $sum: { $ifNull: ['$Active_Line_Amount', 0] } }, atRisk: { $sum: { $cond: [{ $gt: ['$DPD', 0] }, 1, 0] } } } },
      ]),
      Borrower.aggregate([
        { $match: match },
        { $addFields: { _d: ACT_DATE } },
        { $match: { _d: { $gte: start, $lt: end } } },
        { $group: { _id: '$Sales_Man', borrowers: { $sum: 1 }, approved: { $sum: { $ifNull: ['$Approved_Line_Amount', 0] } }, activeAmount: { $sum: { $ifNull: ['$Active_Line_Amount', 0] } } } },
      ]),
      SalesTarget.find({ Month: month, ...(match.Sales_Man ? { SalesmanName: match.Sales_Man } : {}) }).lean(),
    ]);

    // fill 12 months
    const T = Object.fromEntries(trend.map((t) => [t._id, t]));
    const months = [];
    for (let i = 0; i < 12; i++) {
      const d = new Date(twelveAgo); d.setUTCMonth(d.getUTCMonth() + i);
      const k = d.toISOString().slice(0, 7);
      months.push({ month: k, label: d.toLocaleDateString('en-IN', { month: 'short', year: '2-digit', timeZone: 'UTC' }), borrowers: T[k]?.borrowers || 0, approved: T[k]?.approved || 0, activeAmount: T[k]?.activeAmount || 0 });
    }

    const A = Object.fromEntries(achieved.map((a) => [a._id, a]));
    const names = new Set([...targets.map((t) => t.SalesmanName), ...achieved.map((a) => a._id)].filter(Boolean));
    const targetRows = [...names].map((name) => {
      const t = targets.find((x) => x.SalesmanName === name) || null;
      const a = A[name] || { borrowers: 0, approved: 0, activeAmount: 0 };
      const pct = (got, want) => (want ? Math.round((got / want) * 100) : null);
      return {
        SalesmanName: name, target: t,
        achieved: { borrowers: a.borrowers, approved: a.approved, activeAmount: a.activeAmount },
        progress: { borrowers: pct(a.borrowers, t?.TargetBorrowers), approved: pct(a.approved, t?.TargetApprovedAmount), activeAmount: pct(a.activeAmount, t?.TargetActiveAmount) },
      };
    }).sort((x, y) => (y.achieved.approved || 0) - (x.achieved.approved || 0));

    const totals = totalsArr[0] || { borrowers: 0, active: 0, approved: 0, activeAmount: 0, atRisk: 0 };
    const dpd = perSalesman.reduce((acc, s) => ({ onTime: acc.onTime + s.dpd0, d30: acc.d30 + s.dpd30, d60: acc.d60 + s.dpd60, d60p: acc.d60p + s.dpd60p }), { onTime: 0, d30: 0, d60: 0, d60p: 0 });

    res.send({
      viewAll, month,
      totals: { ...totals, utilization: totals.approved ? Math.round((totals.activeAmount / totals.approved) * 1000) / 10 : 0 },
      perSalesman: perSalesman.map((s) => ({ ...s, name: s._id || 'Unassigned' })),
      trend: months,
      businessTypes: businessTypes.map((b) => ({ name: b._id, value: b.n })),
      dpd: [
        { name: 'On time', value: dpd.onTime, color: '#16a34a' },
        { name: '1–30 days', value: dpd.d30, color: '#f59e0b' },
        { name: '31–60 days', value: dpd.d60, color: '#f97316' },
        { name: '60+ days', value: dpd.d60p, color: '#dc2626' },
      ],
      targets: targetRows,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load sales overview' });
  }
};

// ── Targets (add / modify) ──
export const listTargets = async (req, res) => {
  const filter = {};
  if (req.query.month) filter.Month = req.query.month;
  if (!req.can('sales_dashboard', 'view_all')) filter.SalesmanName = req.user.Name;
  const rows = await SalesTarget.find(filter).sort({ Month: -1, SalesmanName: 1 }).lean();
  res.send({ targets: rows });
};

export const saveTarget = async (req, res) => {
  try {
    const { SalesmanName, Month } = req.body;
    if (!SalesmanName || !/^\d{4}-\d{2}$/.test(Month || '')) return res.status(400).send({ message: 'Salesman and month (YYYY-MM) are required' });
    const body = {
      Employee: req.body.Employee || undefined,
      TargetBorrowers: Number(req.body.TargetBorrowers) || 0,
      TargetApprovedAmount: Number(req.body.TargetApprovedAmount) || 0,
      TargetActiveAmount: Number(req.body.TargetActiveAmount) || 0,
      Notes: req.body.Notes || '',
    };
    const target = await SalesTarget.findOneAndUpdate(
      { SalesmanName, Month },
      { $set: body, $setOnInsert: { CreatedBy: actorOf(req) } },
      { new: true, upsert: true }
    );
    logActivity(req, { Module: 'sales_targets', Action: 'saved', Entity: 'SalesTarget', EntityId: target._id, Message: `Set ${Month} target for ${SalesmanName}` });
    res.send({ message: 'Target saved', target });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to save target' });
  }
};

// Copy every target of one month to another (quick monthly planning)
export const copyTargets = async (req, res) => {
  try {
    const { from, to } = req.body;
    const src = await SalesTarget.find({ Month: from }).lean();
    let n = 0;
    for (const t of src) {
      const r = await SalesTarget.updateOne(
        { SalesmanName: t.SalesmanName, Month: to },
        { $setOnInsert: { Employee: t.Employee, TargetBorrowers: t.TargetBorrowers, TargetApprovedAmount: t.TargetApprovedAmount, TargetActiveAmount: t.TargetActiveAmount, Notes: t.Notes, CreatedBy: actorOf(req) } },
        { upsert: true }
      );
      n += r.upsertedCount || 0;
    }
    res.send({ message: `${n} target(s) copied` });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to copy targets' });
  }
};

export const deleteTarget = async (req, res) => {
  await SalesTarget.findByIdAndDelete(req.params.id);
  res.send({ message: 'Target removed' });
};
