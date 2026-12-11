// v2.10 — Audit dashboard (automated checks), findings register, audit plan
import mongoose from 'mongoose';
import { Employee } from '../../models/EmployeeModel.js';
import { Borrower } from '../../models/BorrowerModel.js';
import { Dealer } from '../../models/DealerModel.js';
import Activity from '../../models/v2/ActivityModel.js';
import { Expense, Ptp } from '../../models/v2/WorkLifeModels.js';
import { Asset } from '../../models/v2/PeopleOpsModels.js';
import { PayrollRun, AttendanceCorrection } from '../../models/v2/HrPlusModels.js';
import { Finding, Engagement, nextRef, AUDIT_AREAS, SEVERITIES, FINDING_STATUS, ENGAGEMENT_STATUS } from '../../models/v2/AuditModels.js';
import { logActivity, actorOf } from '../../services/v2/activityService.js';
import { notify } from '../../socket/index.js';

const isId = (v) => mongoose.isValidObjectId(v);
const fail = (res, err, msg) => { console.error(err); res.status(500).send({ message: msg }); };
const EMP = 'First_Name Last_Name Image Designation';
const DAY = 864e5;
const nameOf = (e) => [e?.First_Name, e?.Last_Name].filter(Boolean).join(' ') || '—';
const inr = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const HIGH_VALUE_CLAIM = 5000; // claims at or above this are listed for review

// ═════════════════ AUTOMATED CHECKS ═════════════════
const runChecks = async () => {
  const now = Date.now();
  const d90 = new Date(now - 90 * DAY); const d60 = new Date(now - 60 * DAY); const d30 = new Date(now - 30 * DAY); const d7 = new Date(now - 7 * DAY);
  const thisMonth = new Date().toISOString().slice(0, 7);
  const safe = async (fn) => { try { return await fn(); } catch (e) { console.error('audit check failed', e.message); return null; } };

  const [noBill, highValue, assets, repair, stale, borrowers90, ptpIds, dealers, corrections, drafts] = await Promise.all([
    safe(() => Expense.find({ Status: { $in: ['Approved', 'Paid'] }, ExpenseDate: { $gte: d90 }, $or: [{ BillNo: { $exists: false } }, { BillNo: null }, { BillNo: '' }] }).populate('Employee', EMP).sort({ Amount: -1 }).lean()),
    safe(() => Expense.find({ Status: { $in: ['Approved', 'Paid'] }, ExpenseDate: { $gte: d90 }, Amount: { $gte: HIGH_VALUE_CLAIM } }).populate('Employee', EMP).sort({ Amount: -1 }).lean()),
    safe(() => Asset.find({ AssignedTo: { $ne: null } }).populate('AssignedTo', 'First_Name Last_Name Status').lean()),
    safe(() => Asset.find({ Status: 'In repair', updatedAt: { $lt: d60 } }).lean()),
    safe(() => Ptp.find({ Status: 'Pending', PromiseDate: { $lt: d7 } }).sort({ PromiseDate: 1 }).lean()),
    safe(() => Borrower.find({ DPD: { $gt: 90 } }).select('Business_Name DPD Active_Line_Amount').sort({ DPD: -1 }).lean()),
    safe(() => Ptp.distinct('Borrower', { createdAt: { $gte: d60 }, Borrower: { $ne: null } })),
    safe(() => Dealer.find({ Status: 'Active' }).select('Business_Name Last_Visit_Date').lean()),
    safe(() => AttendanceCorrection.aggregate([{ $match: { Status: 'Approved', createdAt: { $gte: d30 } } }, { $group: { _id: '$Employee', n: { $sum: 1 } } }, { $match: { n: { $gte: 3 } } }, { $sort: { n: -1 } }])),
    safe(() => PayrollRun.find({ Status: 'Draft', Month: { $lt: thisMonth } }).sort({ Month: 1 }).lean()),
  ]);

  const covered = new Set((ptpIds || []).map(String));
  const noPromise = (borrowers90 || []).filter((b) => !covered.has(String(b._id)));
  const inactiveHolders = (assets || []).filter((a) => a.AssignedTo && a.AssignedTo.Status && a.AssignedTo.Status !== 'Active');
  const unvisited = (dealers || []).filter((d) => !d.Last_Visit_Date || new Date(d.Last_Visit_Date) < d60);
  let corrPeople = [];
  if (corrections?.length) {
    const emps = await Employee.find({ _id: { $in: corrections.map((c) => c._id) } }).select(EMP).lean();
    const E = Object.fromEntries(emps.map((e) => [String(e._id), e]));
    corrPeople = corrections.map((c) => ({ name: nameOf(E[String(c._id)]), n: c.n }));
  }

  const mk = (key, area, severity, title, hint, link, list, sample) => ({ key, area, severity, title, hint, link, count: list ? list.length : null, items: (list || []).slice(0, 5).map(sample), error: list === null });
  return [
    mk('expense_no_bill', 'Finance', 'High', 'Approved claims with no bill number', 'Expense claims approved or paid in the last 90 days without a bill or receipt reference.', '/dashboard/hr/expenses', noBill, (e) => `${nameOf(e.Employee)} · ${e.Title} · ${inr(e.Amount)}`),
    mk('expense_high', 'Finance', 'Medium', `High-value claims (${inr(HIGH_VALUE_CLAIM)} and above)`, 'Large approved claims in the last 90 days, worth a sample check against bills.', '/dashboard/hr/expenses', highValue, (e) => `${nameOf(e.Employee)} · ${e.Title} · ${inr(e.Amount)}`),
    mk('asset_inactive_holder', 'People', 'High', 'Assets held by people who are no longer active', 'Laptops, phones or SIMs still issued to an inactive employee.', '/dashboard/people/assets', assets ? inactiveHolders : null, (a) => `${a.Tag} · ${a.Name} · with ${nameOf(a.AssignedTo)}`),
    mk('asset_repair_long', 'People', 'Low', 'Assets in repair for over 60 days', 'Equipment sent for repair and not back in stock or retired.', '/dashboard/people/assets', repair, (a) => `${a.Tag} · ${a.Name}`),
    mk('ptp_stale', 'Operations', 'Medium', 'Payment promises not followed up', 'Promises still pending more than 7 days after the promised date.', '/dashboard/ptp', stale, (p) => `${p.BorrowerName} · ${inr(p.Amount)} · ${p.OwnerName || 'no owner'}`),
    mk('dpd90_no_promise', 'Operations', 'High', 'Accounts 90+ days overdue with no promise on record', 'Borrowers over 90 days past due that have had no payment promise logged in 60 days.', '/dashboard/borrowers', borrowers90 ? noPromise : null, (b) => `${b.Business_Name} · ${b.DPD} days · ${inr(b.Active_Line_Amount)}`),
    mk('dealer_not_visited', 'Operations', 'Medium', 'Active dealers not visited in 60 days', 'Dealers marked active with no recorded visit for two months.', '/dashboard/dealers', dealers ? unvisited : null, (d) => d.Business_Name),
    mk('attendance_corrections', 'HR', 'Medium', 'Frequent attendance corrections', 'People with 3 or more approved attendance corrections in the last 30 days.', '/dashboard/attendance', corrections ? corrPeople : null, (c) => `${c.name} · ${c.n} corrections`),
    mk('payroll_draft', 'Finance', 'High', 'Past payroll months not finalised', 'Payroll runs from earlier months that are still in draft.', '/dashboard/audit/payroll', drafts, (r) => `Payroll ${r.Month} is still a draft`),
  ];
};

// ═════════════════ DASHBOARD ═════════════════
export const auditDashboard = async (req, res) => {
  try {
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const since90 = new Date(Date.now() - 90 * DAY);
    const open = { Status: { $ne: 'Closed' } };
    const [checks, bySev, byArea, overdue, awaiting, closed90, total, engagements, recent, activity] = await Promise.all([
      runChecks(),
      Finding.aggregate([{ $match: open }, { $group: { _id: '$Severity', n: { $sum: 1 } } }]),
      Finding.aggregate([{ $match: open }, { $group: { _id: '$Area', n: { $sum: 1 } } }, { $sort: { n: -1 } }]),
      Finding.countDocuments({ ...open, DueDate: { $lt: today } }),
      Finding.countDocuments({ Status: 'Fixed' }),
      Finding.countDocuments({ Status: 'Closed', ClosedAt: { $gte: since90 } }),
      Finding.countDocuments({}),
      Engagement.find({ Status: { $ne: 'Completed' } }).populate('Lead', EMP).sort({ StartDate: 1 }).limit(6).lean(),
      Finding.find().populate('Owner', EMP).sort({ createdAt: -1 }).limit(6).lean(),
      Activity.find().sort({ createdAt: -1 }).limit(8).lean(),
    ]);
    const sev = Object.fromEntries(SEVERITIES.map((s) => [s, 0])); bySev.forEach((x) => { sev[x._id] = x.n; });
    res.send({
      summary: {
        open: Object.values(sev).reduce((a, b) => a + b, 0), critical: sev.Critical, high: sev.High, overdue, awaitingVerification: awaiting, closed90, total,
        checksFlagged: checks.filter((c) => c.count > 0).length, checksTotal: checks.length,
      },
      bySeverity: sev, byArea: byArea.map((a) => ({ name: a._id, n: a.n })), checks, engagements, recent,
      activity: activity.map((a) => ({ _id: a._id, Message: a.Message, Actor: a.Actor?.Name, Module: a.Module, At: a.createdAt })),
    });
  } catch (err) { fail(res, err, 'Failed to load the audit dashboard'); }
};

// ═════════════════ FINDINGS ═════════════════
const populateF = (q) => q.populate('Owner', EMP).populate('Engagement', 'Title Status');

const listWith = (mine) => async (req, res) => {
  try {
    const f = {};
    if (mine) f.Owner = req.user.id;
    const { status, area, severity, engagement, q } = req.query;
    if (FINDING_STATUS.includes(status)) f.Status = status;
    if (AUDIT_AREAS.includes(area)) f.Area = area;
    if (SEVERITIES.includes(severity)) f.Severity = severity;
    if (isId(engagement)) f.Engagement = engagement;
    if (q) f.$or = [{ Title: { $regex: String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }, { Ref: { $regex: String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' } }];
    const findings = await populateF(Finding.find(f)).sort({ createdAt: -1 }).limit(1000).lean();
    const rank = { Critical: 0, High: 1, Medium: 2, Low: 3 };
    findings.sort((a, b) => (a.Status === 'Closed') - (b.Status === 'Closed') || rank[a.Severity] - rank[b.Severity]);
    res.send({ findings, canClose: req.can('audit_findings', 'close'), canEdit: req.can('audit_findings', 'edit'), canCreate: req.can('audit_findings', 'create'), canDelete: req.can('audit_findings', 'delete') });
  } catch (err) { fail(res, err, 'Failed to load findings'); }
};
export const listFindings = listWith(false);
export const myAuditActions = listWith(true);

export const saveFinding = async (req, res) => {
  try {
    const { _id, Ref, Status, Thread, ClosedAt, ClosedBy, CreatedBy, Source, createdAt, updatedAt, ...body } = req.body;
    if (!body.Title?.trim()) return res.status(400).send({ message: 'Give the finding a clear title' });
    if (!AUDIT_AREAS.includes(body.Area)) body.Area = 'Operations';
    if (!SEVERITIES.includes(body.Severity)) body.Severity = 'Medium';
    ['Owner', 'Engagement'].forEach((k) => { if (!isId(body[k])) delete body[k]; });
    if (!body.DueDate) delete body.DueDate;
    let doc; let isNew = false;
    if (_id && isId(_id)) {
      const cur = await Finding.findById(_id);
      if (!cur) return res.status(404).send({ message: 'Finding not found' });
      if (cur.Status === 'Closed') return res.status(400).send({ message: 'Closed findings cannot be edited. Reopen it first' });
      const ownerChanged = body.Owner && String(cur.Owner) !== String(body.Owner);
      doc = await Finding.findByIdAndUpdate(_id, { $set: body }, { new: true });
      if (ownerChanged) notify(doc.Owner, { type: 'warning', title: `Audit finding ${doc.Ref} assigned to you`, body: doc.Title, link: '/dashboard/audit/my-actions' });
    } else {
      isNew = true;
      doc = await Finding.create({ ...body, Ref: await nextRef(), Source: Source || 'Manual', CreatedBy: actorOf(req), Thread: [{ Kind: 'status', Text: 'Finding raised', By: actorOf(req) }] });
      if (doc.Owner) notify(doc.Owner, { type: 'warning', title: `Audit finding ${doc.Ref} assigned to you`, body: doc.Title, link: '/dashboard/audit/my-actions' });
    }
    logActivity(req, { Module: 'audit', Action: isNew ? 'created' : 'updated', Entity: 'Finding', EntityId: doc._id, Message: `${isNew ? 'raised' : 'updated'} audit finding ${doc.Ref}: ${doc.Title}` });
    res.send({ message: isNew ? `Finding ${doc.Ref} raised` : 'Finding updated', finding: doc });
  } catch (err) { fail(res, err, 'Failed to save the finding'); }
};

// the owner (or an auditor) adds a note, starts work or reports it fixed
export const respondFinding = async (req, res) => {
  try {
    const { Status, Text } = req.body;
    const f = await Finding.findById(req.params.id);
    if (!f) return res.status(404).send({ message: 'Finding not found' });
    const isOwner = String(f.Owner) === String(req.user.id);
    const isAuditor = req.can('audit_findings', 'edit');
    if (!isOwner && !isAuditor) return res.status(403).send({ message: 'Only the owner or an auditor can respond' });
    if (f.Status === 'Closed') return res.status(400).send({ message: 'This finding is closed' });
    const by = actorOf(req); const text = String(Text || '').trim();
    if (Status && !['In progress', 'Fixed'].includes(Status)) return res.status(400).send({ message: 'Choose In progress or Fixed' });
    if (Status === 'Fixed' && !text) return res.status(400).send({ message: 'Explain what was done before marking it fixed' });
    if (!Status && !text) return res.status(400).send({ message: 'Write a note first' });
    if (Status && Status !== f.Status) { f.Status = Status; f.Thread.push({ Kind: 'status', Text: `Marked as ${Status}`, By: by }); }
    if (text) f.Thread.push({ Kind: Status === 'Fixed' ? 'response' : 'note', Text: text, By: by });
    await f.save();
    if (f.CreatedBy?.id && String(f.CreatedBy.id) !== String(req.user.id)) notify(f.CreatedBy.id, { type: 'success', title: `${f.Ref}: ${Status ? `marked ${Status.toLowerCase()}` : 'new note'}`, body: f.Title, link: '/dashboard/audit/findings' });
    logActivity(req, { Module: 'audit', Action: 'responded', Entity: 'Finding', EntityId: f._id, Message: `${Status ? `marked ${f.Ref} as ${Status}` : `added a note on ${f.Ref}`}` });
    res.send({ message: 'Saved', finding: await populateF(Finding.findById(f._id)).lean() });
  } catch (err) { fail(res, err, 'Failed to save the response'); }
};

// the auditor verifies the fix and closes, or sends it back
export const verifyFinding = async (req, res) => {
  try {
    const { action, Text } = req.body; // close | reopen
    const f = await Finding.findById(req.params.id);
    if (!f) return res.status(404).send({ message: 'Finding not found' });
    const by = actorOf(req); const text = String(Text || '').trim();
    if (action === 'close') {
      if (f.Status !== 'Fixed') return res.status(400).send({ message: 'The owner has not marked this as fixed yet' });
      f.Status = 'Closed'; f.ClosedAt = new Date(); f.ClosedBy = by;
      f.Thread.push({ Kind: 'status', Text: `Verified and closed${text ? `: ${text}` : ''}`, By: by });
    } else if (action === 'reopen') {
      if (!['Fixed', 'Closed'].includes(f.Status)) return res.status(400).send({ message: 'Only fixed or closed findings can be reopened' });
      if (!text) return res.status(400).send({ message: 'Say why it is being reopened' });
      f.Status = 'Open'; f.ClosedAt = undefined; f.ClosedBy = undefined;
      f.Thread.push({ Kind: 'status', Text: `Reopened: ${text}`, By: by });
      if (f.Owner) notify(f.Owner, { type: 'warning', title: `${f.Ref} was reopened`, body: text.slice(0, 80), link: '/dashboard/audit/my-actions' });
    } else return res.status(400).send({ message: 'Unknown action' });
    await f.save();
    logActivity(req, { Module: 'audit', Action: action, Entity: 'Finding', EntityId: f._id, Message: `${action === 'close' ? 'closed' : 'reopened'} audit finding ${f.Ref}` });
    res.send({ message: action === 'close' ? 'Finding closed' : 'Finding reopened', finding: await populateF(Finding.findById(f._id)).lean() });
  } catch (err) { fail(res, err, 'Failed to update the finding'); }
};

export const deleteFinding = async (req, res) => {
  try { await Finding.findByIdAndDelete(req.params.id); res.send({ message: 'Finding deleted' }); } catch (err) { fail(res, err, 'Failed to delete'); }
};

// ═════════════════ AUDIT PLAN ═════════════════
export const listEngagements = async (req, res) => {
  try {
    const [rows, counts] = await Promise.all([
      Engagement.find().populate('Lead', EMP).sort({ StartDate: -1, createdAt: -1 }).lean(),
      Finding.aggregate([{ $group: { _id: { e: '$Engagement', open: { $ne: ['$Status', 'Closed'] } }, n: { $sum: 1 } } }]),
    ]);
    const by = {}; counts.forEach((c) => { const k = String(c._id.e); (by[k] ||= { open: 0, closed: 0 })[c._id.open ? 'open' : 'closed'] += c.n; });
    res.send({ engagements: rows.map((e) => ({ ...e, Findings: by[String(e._id)] || { open: 0, closed: 0 } })), areas: AUDIT_AREAS, statuses: ENGAGEMENT_STATUS });
  } catch (err) { fail(res, err, 'Failed to load the audit plan'); }
};

export const saveEngagement = async (req, res) => {
  try {
    const { _id, Findings, CreatedBy, createdAt, updatedAt, ...body } = req.body;
    if (!body.Title?.trim()) return res.status(400).send({ message: 'Give the audit a title' });
    if (!AUDIT_AREAS.includes(body.Area)) body.Area = 'Operations';
    if (!ENGAGEMENT_STATUS.includes(body.Status)) body.Status = 'Planned';
    if (!isId(body.Lead)) delete body.Lead;
    ['StartDate', 'EndDate'].forEach((k) => { if (!body[k]) delete body[k]; });
    if (body.StartDate && body.EndDate && new Date(body.EndDate) < new Date(body.StartDate)) return res.status(400).send({ message: 'End date is before the start date' });
    const doc = _id && isId(_id)
      ? await Engagement.findByIdAndUpdate(_id, { $set: body }, { new: true })
      : await Engagement.create({ ...body, CreatedBy: actorOf(req) });
    logActivity(req, { Module: 'audit', Action: _id ? 'updated' : 'created', Entity: 'Engagement', EntityId: doc._id, Message: `${_id ? 'updated' : 'planned'} the audit "${doc.Title}"` });
    res.send({ message: 'Audit saved', engagement: doc });
  } catch (err) { fail(res, err, 'Failed to save the audit'); }
};

export const deleteEngagement = async (req, res) => {
  try {
    await Finding.updateMany({ Engagement: req.params.id }, { $unset: { Engagement: 1 } });
    await Engagement.findByIdAndDelete(req.params.id);
    res.send({ message: 'Audit removed from the plan' });
  } catch (err) { fail(res, err, 'Failed to delete'); }
};
