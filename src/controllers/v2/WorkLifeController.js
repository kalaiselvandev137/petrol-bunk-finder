// v2.8 — Promise-to-pay tracker, expense claims, peer recognition
import mongoose from 'mongoose';
import { Employee } from '../../models/EmployeeModel.js';
import { Borrower } from '../../models/BorrowerModel.js';
import { Ptp, PTP_STATUS, Expense, EXPENSE_CATEGORIES, Kudo, KUDO_BADGES } from '../../models/v2/WorkLifeModels.js';
import { logActivity, actorOf } from '../../services/v2/activityService.js';
import { notify } from '../../socket/index.js';

const isId = (v) => mongoose.isValidObjectId(v);
const fail = (res, err, msg) => { console.error(err); res.status(500).send({ message: msg }); };
const EMP = 'First_Name Last_Name Image Designation';
const dayStart = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const nameOf = (e) => [e?.First_Name, e?.Last_Name].filter(Boolean).join(' ');

// ═════════════════ PROMISE TO PAY ═════════════════
export const searchBorrowers = async (req, res) => {
  try {
    const q = String(req.query.q || '').trim();
    if (q.length < 2) return res.send({ borrowers: [] });
    const rx = { $regex: q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' };
    const list = await Borrower.find({ $or: [{ Business_Name: rx }, { Primary_Mobile: rx }, { Lead_ID: rx }] })
      .select('Business_Name Primary_Mobile DPD Active_Line_Amount Sales_Man').limit(10).lean();
    res.send({ borrowers: list });
  } catch (err) { fail(res, err, 'Search failed'); }
};

export const listPtp = async (req, res) => {
  try {
    const filter = {};
    if (!req.can('ptp_tracker', 'view_all')) filter.Owner = req.user.id;
    else if (isId(req.query.owner)) filter.Owner = req.query.owner;
    const rows = await Ptp.find(filter).sort({ PromiseDate: 1 }).limit(1500).lean();
    const today = dayStart(); const tomorrow = new Date(today.getTime() + 864e5);
    const weekEnd = new Date(today.getTime() + 7 * 864e5); const since30 = new Date(today.getTime() - 30 * 864e5);
    const pending = rows.filter((r) => r.Status === 'Pending');
    const sum = (a) => a.reduce((n, r) => n + (r.Amount || 0), 0);
    const closed30 = rows.filter((r) => r.Status !== 'Pending' && r.ClosedAt && new Date(r.ClosedAt) >= since30);
    const kept30 = closed30.filter((r) => ['Kept', 'Partial'].includes(r.Status));
    res.send({
      ptps: rows,
      summary: {
        dueToday: pending.filter((r) => r.PromiseDate >= today && r.PromiseDate < tomorrow).length,
        dueTodayAmount: sum(pending.filter((r) => r.PromiseDate >= today && r.PromiseDate < tomorrow)),
        overdue: pending.filter((r) => r.PromiseDate < today).length,
        overdueAmount: sum(pending.filter((r) => r.PromiseDate < today)),
        thisWeekAmount: sum(pending.filter((r) => r.PromiseDate >= today && r.PromiseDate < weekEnd)),
        keptRate: closed30.length ? Math.round((kept30.length / closed30.length) * 100) : null,
        collected30: closed30.reduce((n, r) => n + (r.CollectedAmount || 0), 0),
        promised30: sum(closed30),
      },
      canSeeAll: req.can('ptp_tracker', 'view_all'),
    });
  } catch (err) { fail(res, err, 'Failed to load promises'); }
};

export const savePtp = async (req, res) => {
  try {
    const { _id, Notes, Status, CollectedAmount, ClosedAt, Owner, OwnerName, createdAt, updatedAt, ...body } = req.body;
    if (!body.BorrowerName?.trim()) return res.status(400).send({ message: 'Choose or type the borrower name' });
    if (!(Number(body.Amount) > 0)) return res.status(400).send({ message: 'Enter the promised amount' });
    if (!body.PromiseDate) return res.status(400).send({ message: 'Promise date is required' });
    if (!isId(body.Borrower)) delete body.Borrower;
    let doc;
    if (_id && isId(_id)) {
      const cur = await Ptp.findById(_id);
      if (!cur) return res.status(404).send({ message: 'Promise not found' });
      if (!req.can('ptp_tracker', 'view_all') && String(cur.Owner) !== String(req.user.id)) return res.status(403).send({ message: 'Not your promise' });
      doc = await Ptp.findByIdAndUpdate(_id, { $set: body }, { new: true });
    } else {
      const me = await Employee.findById(req.user.id).select('First_Name Last_Name').lean();
      doc = await Ptp.create({ ...body, Owner: req.user.id, OwnerName: nameOf(me) || actorOf(req)?.Name });
    }
    res.send({ message: 'Promise saved', ptp: doc });
  } catch (err) { fail(res, err, 'Failed to save promise'); }
};

export const closePtp = async (req, res) => {
  try {
    const { Status, CollectedAmount, Note, PromiseDate } = req.body;
    const p = await Ptp.findById(req.params.id);
    if (!p) return res.status(404).send({ message: 'Promise not found' });
    if (!req.can('ptp_tracker', 'view_all') && String(p.Owner) !== String(req.user.id)) return res.status(403).send({ message: 'Not your promise' });
    const by = actorOf(req)?.Name;
    if (Status === 'Reschedule') {
      if (!PromiseDate) return res.status(400).send({ message: 'Choose the new date' });
      p.Notes.push({ Text: `Rescheduled to ${new Date(PromiseDate).toLocaleDateString('en-IN')}${Note ? ` — ${Note}` : ''}`, By: by });
      p.PromiseDate = PromiseDate; p.Status = 'Pending';
    } else {
      if (!PTP_STATUS.includes(Status) || Status === 'Pending') return res.status(400).send({ message: 'Unknown status' });
      p.Status = Status;
      p.CollectedAmount = Status === 'Kept' ? (Number(CollectedAmount) > 0 ? Number(CollectedAmount) : p.Amount) : Status === 'Broken' ? 0 : Number(CollectedAmount) || 0;
      if (Status === 'Partial' && !(p.CollectedAmount > 0)) return res.status(400).send({ message: 'Enter the amount collected' });
      p.ClosedAt = new Date();
      if (Note?.trim()) p.Notes.push({ Text: Note.trim(), By: by });
    }
    await p.save();
    logActivity(req, { Module: 'ptp_tracker', Action: 'updated', Entity: 'Ptp', EntityId: p._id, Message: `marked the promise from ${p.BorrowerName} as ${Status}` });
    res.send({ message: 'Updated', ptp: p });
  } catch (err) { fail(res, err, 'Failed to update promise'); }
};

export const addPtpNote = async (req, res) => {
  try {
    if (!req.body.Text?.trim()) return res.status(400).send({ message: 'Write a note first' });
    const p = await Ptp.findByIdAndUpdate(req.params.id, { $push: { Notes: { Text: req.body.Text.trim(), By: actorOf(req)?.Name } } }, { new: true });
    res.send({ ptp: p });
  } catch (err) { fail(res, err, 'Failed to add note'); }
};

export const deletePtp = async (req, res) => {
  try { await Ptp.findByIdAndDelete(req.params.id); res.send({ message: 'Deleted' }); } catch (err) { fail(res, err, 'Failed to delete'); }
};

// ═════════════════ EXPENSE CLAIMS ═════════════════
export const listExpenses = async (req, res) => {
  try {
    const all = req.can('expenses', 'view_all') && req.query.scope === 'all';
    const filter = all ? {} : { Employee: req.user.id };
    if (req.query.status) filter.Status = req.query.status;
    if (all && isId(req.query.employee)) filter.Employee = req.query.employee;
    const claims = await Expense.find(filter).populate('Employee', EMP).sort({ createdAt: -1 }).limit(800).lean();

    // monthly summary for the same scope
    const mStart = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
    const scopeFilter = all ? {} : { Employee: new mongoose.Types.ObjectId(req.user.id) };
    const byCat = await Expense.aggregate([
      { $match: { ...scopeFilter, ExpenseDate: { $gte: mStart }, Status: { $in: ['Pending', 'Approved', 'Paid'] } } },
      { $group: { _id: '$Category', total: { $sum: { $ifNull: ['$ApprovedAmount', '$Amount'] } }, n: { $sum: 1 } } }, { $sort: { total: -1 } },
    ]);
    const tot = (st) => claims.filter((c) => st.includes(c.Status)).reduce((n, c) => n + (c.ApprovedAmount ?? c.Amount ?? 0), 0);
    res.send({
      claims, categories: EXPENSE_CATEGORIES,
      summary: {
        pendingCount: claims.filter((c) => c.Status === 'Pending').length, pendingAmount: tot(['Pending']),
        approvedAmount: tot(['Approved']), paidAmount: tot(['Paid']),
        monthTotal: byCat.reduce((n, c) => n + c.total, 0), byCategory: byCat.map((c) => ({ name: c._id, total: c.total, count: c.n })),
      },
      canApprove: req.can('expenses', 'approve'), canSeeAll: req.can('expenses', 'view_all'),
    });
  } catch (err) { fail(res, err, 'Failed to load expenses'); }
};

export const saveExpense = async (req, res) => {
  try {
    const { _id, Employee: _e, Status, ApprovedAmount, DecidedBy, DecidedAt, DecisionNote, PaidOn, createdAt, updatedAt, ...body } = req.body;
    if (!body.Title?.trim()) return res.status(400).send({ message: 'Give the claim a short title' });
    if (!(Number(body.Amount) > 0)) return res.status(400).send({ message: 'Enter a valid amount' });
    if (!body.ExpenseDate) return res.status(400).send({ message: 'Choose the expense date' });
    if (new Date(body.ExpenseDate) > new Date(Date.now() + 864e5)) return res.status(400).send({ message: 'Expense date cannot be in the future' });
    let c;
    if (_id && isId(_id)) {
      const cur = await Expense.findById(_id);
      if (!cur || String(cur.Employee) !== String(req.user.id)) return res.status(403).send({ message: 'You can only edit your own claims' });
      if (cur.Status !== 'Pending') return res.status(400).send({ message: 'Only pending claims can be edited' });
      c = await Expense.findByIdAndUpdate(_id, { $set: body }, { new: true });
    } else {
      c = await Expense.create({ ...body, Employee: req.user.id });
    }
    logActivity(req, { Module: 'expenses', Action: _id ? 'updated' : 'created', Entity: 'Expense', EntityId: c._id, Message: `${_id ? 'updated' : 'submitted'} an expense claim "${c.Title}"` });
    res.send({ message: 'Claim submitted', claim: c });
  } catch (err) { fail(res, err, 'Failed to save claim'); }
};

export const decideExpense = async (req, res) => {
  try {
    const { action, note, amount } = req.body; // approve | reject | paid
    const c = await Expense.findById(req.params.id).populate('Employee', 'First_Name');
    if (!c) return res.status(404).send({ message: 'Claim not found' });
    if (String(c.Employee?._id) === String(req.user.id)) return res.status(403).send({ message: 'You cannot approve your own claim' });
    const by = actorOf(req);
    if (action === 'approve' || action === 'reject') {
      if (c.Status !== 'Pending') return res.status(400).send({ message: `Claim is already ${c.Status.toLowerCase()}` });
      if (action === 'reject' && !note?.trim()) return res.status(400).send({ message: 'Tell the employee why it was rejected' });
      c.Status = action === 'approve' ? 'Approved' : 'Rejected';
      if (action === 'approve') c.ApprovedAmount = Number(amount) > 0 && Number(amount) <= c.Amount ? Number(amount) : c.Amount;
      c.DecidedBy = by; c.DecidedAt = new Date(); c.DecisionNote = note || undefined;
    } else if (action === 'paid') {
      if (c.Status !== 'Approved') return res.status(400).send({ message: 'Approve the claim before marking it paid' });
      c.Status = 'Paid'; c.PaidOn = new Date();
    } else return res.status(400).send({ message: 'Unknown action' });
    await c.save();
    notify(c.Employee._id, { type: c.Status === 'Rejected' ? 'warning' : 'success', title: `Expense claim ${c.Status.toLowerCase()}`, body: c.Title, link: '/dashboard/hr/expenses' });
    logActivity(req, { Module: 'expenses', Action: action, Entity: 'Expense', EntityId: c._id, Message: `${action === 'paid' ? 'marked paid' : action + 'd'} the claim "${c.Title}"` });
    res.send({ message: `Claim ${c.Status.toLowerCase()}`, claim: c });
  } catch (err) { fail(res, err, 'Failed to update claim'); }
};

export const cancelExpense = async (req, res) => {
  try {
    const c = await Expense.findById(req.params.id);
    if (!c || String(c.Employee) !== String(req.user.id)) return res.status(403).send({ message: 'You can only cancel your own claims' });
    if (c.Status !== 'Pending') return res.status(400).send({ message: 'Only pending claims can be cancelled' });
    c.Status = 'Cancelled'; await c.save();
    res.send({ message: 'Claim cancelled' });
  } catch (err) { fail(res, err, 'Failed to cancel'); }
};

// ═════════════════ RECOGNITION ═════════════════
export const listKudos = async (req, res) => {
  try {
    const kudos = await Kudo.find().populate('From', EMP).populate('To', EMP).sort({ createdAt: -1 }).limit(80).lean();
    const since = new Date(Date.now() - 30 * 864e5);
    const top = await Kudo.aggregate([{ $match: { createdAt: { $gte: since } } }, { $group: { _id: '$To', n: { $sum: 1 } } }, { $sort: { n: -1 } }, { $limit: 5 }]);
    const emps = await Employee.find({ _id: { $in: top.map((t) => t._id) } }).select(EMP).lean();
    const E = Object.fromEntries(emps.map((e) => [String(e._id), e]));
    res.send({
      kudos: kudos.map((k) => ({ ...k, LikeCount: (k.Likes || []).length, Liked: (k.Likes || []).some((l) => String(l) === String(req.user.id)), Likes: undefined })),
      top: top.map((t) => ({ person: E[String(t._id)], count: t.n })).filter((t) => t.person),
      badges: KUDO_BADGES, canModerate: req.can('kudos', 'delete'),
    });
  } catch (err) { fail(res, err, 'Failed to load recognition'); }
};

export const giveKudo = async (req, res) => {
  try {
    const { To, Badge, Message } = req.body;
    if (!isId(To)) return res.status(400).send({ message: 'Choose who you want to recognise' });
    if (String(To) === String(req.user.id)) return res.status(400).send({ message: 'You cannot recognise yourself' });
    if (!Message?.trim()) return res.status(400).send({ message: 'Say what they did — a line is enough' });
    const k = await Kudo.create({ From: req.user.id, To, Badge: KUDO_BADGES.includes(Badge) ? Badge : 'Thank you', Message });
    const me = await Employee.findById(req.user.id).select('First_Name Last_Name').lean();
    notify(To, { type: 'success', title: `${nameOf(me) || 'A colleague'} recognised you: ${k.Badge}`, body: Message.slice(0, 80), link: '/dashboard/recognition' });
    res.send({ message: 'Recognition sent', kudo: k });
  } catch (err) { fail(res, err, 'Failed to send recognition'); }
};

export const likeKudo = async (req, res) => {
  try {
    const k = await Kudo.findById(req.params.id);
    if (!k) return res.status(404).send({ message: 'Not found' });
    const has = k.Likes.some((l) => String(l) === String(req.user.id));
    k.Likes = has ? k.Likes.filter((l) => String(l) !== String(req.user.id)) : [...k.Likes, req.user.id];
    await k.save();
    res.send({ Liked: !has, LikeCount: k.Likes.length });
  } catch (err) { fail(res, err, 'Failed'); }
};

export const deleteKudo = async (req, res) => {
  try {
    const k = await Kudo.findById(req.params.id);
    if (!k) return res.status(404).send({ message: 'Not found' });
    if (String(k.From) !== String(req.user.id) && !req.can('kudos', 'delete')) return res.status(403).send({ message: 'Only the sender or HR can remove this' });
    await k.deleteOne(); res.send({ message: 'Removed' });
  } catch (err) { fail(res, err, 'Failed to remove'); }
};
