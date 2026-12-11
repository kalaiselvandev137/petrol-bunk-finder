import mongoose from 'mongoose';
import { Borrower } from '../../models/BorrowerModel.js';
import { Employee } from '../../models/EmployeeModel.js';
import SalesTarget from '../../models/v2/SalesTargetModel.js';
import Role from '../../models/v2/RoleModel.js';
import { Lead, CollectionAction, IncentiveRule, MessagingSettings, MessageLog } from '../../models/v2/SalesPlusModels.js';
import { peopleFilter } from '../../services/v2/peopleScope.js';
import { sendMessage, getMessaging } from '../../services/v2/messaging.js';
import { logActivity, actorOf } from '../../services/v2/activityService.js';
import { notify } from '../../socket/index.js';

const isId = (v) => mongoose.isValidObjectId(v);
const fail = (res, e, m) => { console.error(e); res.status(500).send({ message: m }); };
const EMP = 'First_Name Last_Name Image Designation';
const ymd = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });

// ═════════════════════════ LEADS ═════════════════════════
export const listLeads = async (req, res) => {
  const filter = await peopleFilter(req, 'leads', 'Owner');
  if (req.query.stage) filter.Stage = req.query.stage;
  if (req.query.owner && isId(req.query.owner)) filter.Owner = req.query.owner;
  if (req.query.q) filter.$or = ['Name', 'Business', 'Phone', 'City'].map((f) => ({ [f]: { $regex: req.query.q, $options: 'i' } }));
  if (req.query.due) filter.NextFollowUp = { $lte: new Date(`${ymd()}T23:59:59+05:30`) };
  const leads = await Lead.find(filter).populate('Owner', EMP).sort({ updatedAt: -1 }).limit(1000).lean();
  res.send({ leads });
};

export const saveLead = async (req, res) => {
  try {
    const { _id, Notes, ...body } = req.body;
    if (!body.Name) return res.status(400).send({ message: 'Name is required' });
    if (!body.Owner) body.Owner = isId(req.user.id) ? req.user.id : undefined;
    if (body.Owner && !req.can('leads', 'view_all') && String(body.Owner) !== String(req.user.id) && !(await peopleFilter(req, 'leads', 'Owner')).Owner?.$in.map(String).includes(String(body.Owner))) return res.status(403).send({ message: 'You can assign leads only to your team' });
    const before = _id ? await Lead.findById(_id).lean() : null;
    const lead = _id ? await Lead.findByIdAndUpdate(_id, { $set: { ...body, ...(body.NextFollowUp ? { FollowUpNotified: null } : {}) } }, { new: true }) : await Lead.create({ ...body, CreatedBy: actorOf(req) });
    if (body.Owner && String(body.Owner) !== String(req.user.id) && String(before?.Owner) !== String(body.Owner)) notify(body.Owner, { type: 'task', title: 'New lead assigned', body: lead.Name, link: '/dashboard/leads' });
    if (before && before.Stage !== lead.Stage) await Lead.updateOne({ _id: lead._id }, { $push: { Notes: { Body: `Stage → ${lead.Stage}`, By: actorOf(req) } } });
    res.send({ message: 'Lead saved', lead });
  } catch (e) { fail(res, e, 'Failed to save lead'); }
};

export const addLeadNote = async (req, res) => {
  const lead = await Lead.findByIdAndUpdate(req.params.id, { $push: { Notes: { Body: req.body.Body, By: actorOf(req) } }, ...(req.body.NextFollowUp ? { $set: { NextFollowUp: req.body.NextFollowUp, FollowUpNotified: null } } : {}) }, { new: true }).populate('Owner', EMP);
  res.send({ lead });
};
export const deleteLead = async (req, res) => { await Lead.findByIdAndDelete(req.params.id); res.send({ message: 'Lead deleted' }); };

// convert a won lead into a borrower record
export const convertLead = async (req, res) => {
  const lead = await Lead.findById(req.params.id).populate('Owner', 'First_Name');
  if (!lead) return res.status(404).send({ message: 'Lead not found' });
  const b = await Borrower.create({ Name: lead.Name, Business_Name: lead.Business, Primary_Mobile: lead.Phone, Sales_Man: lead.Owner?.First_Name, Status: 'Active', Current_Address_City: lead.City });
  lead.Stage = 'won'; lead.ConvertedAt = new Date(); lead.Notes.push({ Body: 'Converted to borrower', By: actorOf(req) });
  await lead.save();
  logActivity(req, { Module: 'leads', Action: 'converted', Entity: 'Lead', EntityId: lead._id, Message: `converted lead ${lead.Name} to borrower` });
  res.send({ message: 'Converted to borrower', borrowerId: b._id });
};

export const leadStats = async (req, res) => {
  const filter = await peopleFilter(req, 'leads', 'Owner');
  const match = filter.Owner ? { Owner: { $in: filter.Owner.$in.map((i) => new mongoose.Types.ObjectId(String(i))) } } : {};
  const [byStage, due] = await Promise.all([
    Lead.aggregate([{ $match: match }, { $group: { _id: '$Stage', n: { $sum: 1 }, value: { $sum: '$Value' } } }]),
    Lead.countDocuments({ ...filter, NextFollowUp: { $lte: new Date(`${ymd()}T23:59:59+05:30`) }, Stage: { $nin: ['won', 'lost'] } }),
  ]);
  res.send({ byStage, due });
};

// ═════════════════════════ COLLECTIONS ═════════════════════════
const borrowerScope = async (req) => {
  if (req.can('collections', 'view_all')) return {};
  const me = isId(req.user.id) ? await Employee.findById(req.user.id).select('First_Name').lean() : null;
  return { Sales_Man: me?.First_Name || req.user.Name };
};

export const collectionList = async (req, res) => {
  try {
    const scope = await borrowerScope(req);
    const minDpd = Number(req.query.minDpd || 1);
    const borrowers = await Borrower.find({ ...scope, DPD: { $gte: minDpd } }).select('Name Business_Name Primary_Mobile Sales_Man DPD Active_Line_Amount Approved_Line_Amount Status Lead_ID').sort({ DPD: -1 }).limit(500).lean();
    const ids = borrowers.map((b) => b._id);
    const last = await CollectionAction.aggregate([{ $match: { Borrower: { $in: ids } } }, { $sort: { createdAt: -1 } }, { $group: { _id: '$Borrower', a: { $first: '$$ROOT' } } }]);
    const L = Object.fromEntries(last.map((x) => [String(x._id), x.a]));
    const today = ymd();
    const rows = borrowers.map((b) => ({ ...b, last: L[String(b._id)] || null, promiseDue: L[String(b._id)]?.PromiseDate && ymd(new Date(L[String(b._id)].PromiseDate)) <= today && L[String(b._id)].PromiseKept == null }));
    res.send({
      rows,
      summary: { accounts: rows.length, promisesDue: rows.filter((r) => r.promiseDue).length, untouched7: rows.filter((r) => !r.last || new Date(r.last.createdAt) < new Date(Date.now() - 7 * 864e5)).length, buckets: { d30: rows.filter((r) => r.DPD <= 30).length, d60: rows.filter((r) => r.DPD > 30 && r.DPD <= 60).length, d90: rows.filter((r) => r.DPD > 60).length } },
    });
  } catch (e) { fail(res, e, 'Failed to load collections'); }
};

export const logCollection = async (req, res) => {
  const b = await Borrower.findById(req.params.borrowerId).lean();
  if (!b) return res.status(404).send({ message: 'Borrower not found' });
  const a = await CollectionAction.create({ Borrower: b._id, BorrowerName: b.Name || b.Business_Name, Employee: isId(req.user.id) ? req.user.id : undefined, By: actorOf(req), Outcome: req.body.Outcome, Notes: req.body.Notes, PromiseDate: req.body.PromiseDate || undefined, PromiseAmount: Number(req.body.PromiseAmount) || undefined, Channel: req.body.Channel || 'call' });
  res.send({ message: 'Saved', action: a });
};

export const borrowerHistory = async (req, res) => res.send({ actions: await CollectionAction.find({ Borrower: req.params.borrowerId }).sort({ createdAt: -1 }).limit(50).lean() });

export const markPromise = async (req, res) => {
  await CollectionAction.updateOne({ _id: req.params.actionId }, { $set: { PromiseKept: !!req.body.kept } });
  res.send({ message: 'Updated' });
};

export const sendReminder = async (req, res) => {
  try {
    const b = await Borrower.findById(req.params.borrowerId).lean();
    if (!b) return res.status(404).send({ message: 'Borrower not found' });
    await sendMessage({ to: b.Primary_Mobile, vars: { name: b.Name || b.Business_Name, amount: (req.body.amount || b.Active_Line_Amount || '').toLocaleString?.('en-IN') || req.body.amount, dpd: b.DPD }, body: req.body.text, by: actorOf(req), ref: String(b._id) });
    await CollectionAction.create({ Borrower: b._id, BorrowerName: b.Name, Employee: isId(req.user.id) ? req.user.id : undefined, By: actorOf(req), Outcome: 'reminder_sent', Channel: 'whatsapp' });
    res.send({ message: 'Reminder sent' });
  } catch (e) { res.status(400).send({ message: e.message }); }
};

// ═════════════════════════ INCENTIVES ═════════════════════════
export const listRules = async (req, res) => res.send({ rules: await IncentiveRule.find().sort({ createdAt: -1 }).lean() });
export const saveRule = async (req, res) => {
  const { _id, ...body } = req.body;
  const r = _id ? await IncentiveRule.findByIdAndUpdate(_id, { $set: body }, { new: true }) : await IncentiveRule.create(body);
  res.send({ message: 'Rule saved', rule: r });
};
export const deleteRule = async (req, res) => { await IncentiveRule.findByIdAndDelete(req.params.id); res.send({ message: 'Deleted' }); };

export const payouts = async (req, res) => {
  try {
    const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : ymd().slice(0, 7);
    const [y, m] = month.split('-').map(Number);
    const start = new Date(Date.UTC(y, m - 1, 1)), end = new Date(Date.UTC(y, m, 1));
    const rule = await IncentiveRule.findOne({ Status: 'Active' }).sort({ createdAt: -1 }).lean();
    const scope = req.can('incentives', 'view_all') ? {} : await borrowerScope(req);
    const targets = await SalesTarget.find({ Month: month, ...(scope.Sales_Man ? { SalesmanName: scope.Sales_Man } : {}) }).lean();
    const ach = await Borrower.aggregate([
      { $match: scope },
      { $addFields: { _d: { $ifNull: ['$Line_Activation_Date', '$createdAt'] } } },
      { $match: { _d: { $gte: start, $lt: end } } },
      { $group: { _id: '$Sales_Man', borrowers: { $sum: 1 }, approved: { $sum: { $ifNull: ['$Approved_Line_Amount', 0] } }, activeAmount: { $sum: { $ifNull: ['$Active_Line_Amount', 0] } } } },
    ]);
    const A = Object.fromEntries(ach.map((a) => [a._id, a]));
    const metricTarget = { approved: 'TargetApprovedAmount', activeAmount: 'TargetActiveAmount', borrowers: 'TargetBorrowers' };
    const rows = targets.map((t) => {
      const a = A[t.SalesmanName] || { borrowers: 0, approved: 0, activeAmount: 0 };
      const metric = rule?.Metric || 'approved';
      const target = t[metricTarget[metric]] || 0;
      const got = a[metric] || 0;
      const pct = target ? Math.round((got / target) * 100) : 0;
      const slab = rule?.Slabs?.find((s) => pct >= s.FromPct && pct < (s.ToPct ?? 1e9));
      const payout = !slab ? 0 : slab.Type === 'percent' ? Math.round((got * slab.Value) / 100) : slab.Value;
      return { SalesmanName: t.SalesmanName, metric, target, achieved: got, pct, slab, payout };
    });
    res.send({ month, rule, rows, total: rows.reduce((s, r) => s + r.payout, 0) });
  } catch (e) { fail(res, e, 'Failed to calculate incentives'); }
};

// ═════════════════════════ MESSAGING SETTINGS ═════════════════════════
export const getMessagingSettings = async (req, res) => {
  const s = await getMessaging();
  res.send({ settings: { ...s, ApiKey: s.ApiKey ? '••••••••' : '' }, logs: await MessageLog.find().sort({ createdAt: -1 }).limit(30).lean() });
};
export const saveMessagingSettings = async (req, res) => {
  const { _id, Key, ApiKey, ...body } = req.body;
  if (ApiKey && ApiKey !== '••••••••') body.ApiKey = ApiKey;
  await MessagingSettings.updateOne({ Key: 'default' }, { $set: body }, { upsert: true });
  res.send({ message: 'Messaging settings saved' });
};
export const testMessage = async (req, res) => {
  try { await sendMessage({ to: req.body.to, body: req.body.text || 'Test message from Petromoney dashboard ✅', by: actorOf(req), ref: 'test' }); res.send({ message: 'Test message sent' }); }
  catch (e) { res.status(400).send({ message: e.message }); }
};
