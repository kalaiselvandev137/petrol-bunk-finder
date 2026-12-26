// v2.14 — Purchases & subscriptions (AWS, MongoDB, Claude, domains …) with claim tracking.
// Replaces the "Purchase" sheet: who paid, how much, which month, claimed / reimbursed.
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import XLSX from 'xlsx';
import { Purchase } from '../../models/v2/VaultModels.js';
import { Employee } from '../../models/EmployeeModel.js';
import Role from '../../models/v2/RoleModel.js';
import { actorOf, logActivity } from '../../services/v2/activityService.js';
import { notify } from '../../socket/index.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIR = path.join(__dirname, '../../../private_uploads/purchases');
const isId = (v) => mongoose.isValidObjectId(v);
const EMP = 'First_Name Last_Name Image';
export const PURCHASE_CATEGORIES = ['Cloud & hosting', 'Database', 'AI & software', 'Domain & DNS', 'Email & SMS', 'Hardware', 'Marketing', 'Travel', 'Other'];
const STATUSES = ['Unclaimed', 'Claimed', 'Reimbursed', 'Company paid', 'Rejected'];
const monthOf = (d) => new Date(d).toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }).slice(0, 7);
const fail = (res, err, msg) => { console.error(err); res.status(500).send({ message: msg }); };

const scopeFilter = (req) => (req.can('purchases', 'view_all') && req.query.scope !== 'mine'
  ? {}
  : { $or: [...(isId(req.user.id) ? [{ PaidBy: req.user.id }] : []), { 'CreatedBy.id': String(req.user.id) }] });

const saveInvoice = (file) => {
  fs.mkdirSync(DIR, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(6).toString('hex')}${path.extname(file.originalname || '').slice(0, 10)}`;
  fs.writeFileSync(path.join(DIR, name), file.buffer);
  return { Name: file.originalname, Size: file.size, Mime: file.mimetype, StoredAs: name };
};

const parseBody = (req) => {
  if (typeof req.body?.data === 'string') { try { return JSON.parse(req.body.data); } catch { return {}; } }
  return req.body || {};
};

const applyBody = (doc, b) => {
  ['Name', 'Vendor', 'Category', 'Currency', 'PaymentMode', 'InvoiceNo', 'Notes', 'PaidByName'].forEach((k) => { if (b[k] !== undefined) doc[k] = String(b[k] ?? '').trim(); });
  if (b.Amount !== undefined) doc.Amount = Number(String(b.Amount).replace(/[^\d.-]/g, '')) || 0;
  if (b.PaidOn) { doc.PaidOn = new Date(b.PaidOn); doc.Month = monthOf(doc.PaidOn); }
  if (b.Billing && ['One-time', 'Monthly', 'Yearly'].includes(b.Billing)) doc.Billing = b.Billing;
  if (b.NextRenewal !== undefined) { doc.NextRenewal = b.NextRenewal ? new Date(b.NextRenewal) : null; doc.RenewalNotified = null; }
  if (b.PaidBy !== undefined) doc.PaidBy = isId(b.PaidBy) ? b.PaidBy : null;
  if (b.Project !== undefined) doc.Project = isId(b.Project) ? b.Project : null;
  if (b.VaultItem !== undefined) doc.VaultItem = isId(b.VaultItem) ? b.VaultItem : null;
};

export const listPurchases = async (req, res) => {
  try {
    const { month, year, status, category, q, vendor } = req.query;
    const filter = { ...scopeFilter(req) };
    if (month) filter.Month = month;
    else if (year) filter.Month = { $regex: `^${Number(year)}-` };
    if (status) filter.Status = { $in: String(status).split(',') };
    if (category) filter.Category = category;
    if (vendor) filter.Vendor = vendor;
    if (q) { const rx = { $regex: String(q).replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), $options: 'i' }; filter.$and = [{ $or: [{ Name: rx }, { Vendor: rx }, { InvoiceNo: rx }, { Notes: rx }] }]; }
    const purchases = await Purchase.find(filter).populate('PaidBy', EMP).populate('Project', 'Name Code Color').populate('VaultItem', 'Title').sort({ PaidOn: -1 }).limit(2000).lean();

    // summary over everything this user may see (not only the filtered rows)
    const base = scopeFilter(req);
    const thisMonth = monthOf(new Date());
    const yearStart = `${thisMonth.slice(0, 4)}-01`;
    const since12 = monthOf(new Date(new Date().setMonth(new Date().getMonth() - 11)));
    const [byMonth, byVendor, open, renewals, totals] = await Promise.all([
      Purchase.aggregate([{ $match: { ...base, Month: { $gte: since12 } } }, { $group: { _id: '$Month', total: { $sum: '$Amount' }, n: { $sum: 1 } } }, { $sort: { _id: 1 } }]),
      Purchase.aggregate([{ $match: { ...base, Month: { $gte: yearStart } } }, { $group: { _id: { $ifNull: ['$Vendor', '$Name'] }, total: { $sum: '$Amount' }, n: { $sum: 1 } } }, { $sort: { total: -1 } }, { $limit: 8 }]),
      Purchase.aggregate([{ $match: { ...base, Status: { $in: ['Unclaimed', 'Claimed'] } } }, { $group: { _id: '$Status', total: { $sum: '$Amount' }, n: { $sum: 1 } } }]),
      Purchase.find({ ...base, NextRenewal: { $ne: null, $gte: new Date(Date.now() - 864e5), $lte: new Date(Date.now() + 30 * 864e5) } }).select('Name Vendor Amount NextRenewal Billing').sort({ NextRenewal: 1 }).limit(10).lean(),
      Purchase.aggregate([{ $match: { ...base, Month: { $gte: yearStart } } }, { $group: { _id: { $cond: [{ $eq: ['$Month', thisMonth] }, 'month', 'year'] }, total: { $sum: '$Amount' } } }]),
    ]);
    const t = Object.fromEntries(totals.map((x) => [x._id, x.total]));
    const o = Object.fromEntries(open.map((x) => [x._id, x]));
    res.send({
      purchases,
      summary: {
        thisMonth: t.month || 0,
        thisYear: (t.month || 0) + (t.year || 0),
        unclaimed: o.Unclaimed?.total || 0, unclaimedCount: o.Unclaimed?.n || 0,
        claimed: o.Claimed?.total || 0, claimedCount: o.Claimed?.n || 0,
        byMonth, byVendor, renewals,
      },
      categories: PURCHASE_CATEGORIES,
      statuses: STATUSES,
      viewAll: req.can('purchases', 'view_all'),
      canApprove: req.can('purchases', 'approve'),
    });
  } catch (err) { fail(res, err, 'Failed to load purchases'); }
};

export const createPurchase = async (req, res) => {
  try {
    const b = parseBody(req);
    if (!String(b.Name || '').trim()) return res.status(400).send({ message: 'What was bought?' });
    if (!b.Amount) return res.status(400).send({ message: 'Enter the amount' });
    const doc = new Purchase({ PaidOn: new Date(), CreatedBy: actorOf(req), PaidBy: isId(req.user.id) ? req.user.id : null });
    applyBody(doc, b);
    if (!doc.Month) doc.Month = monthOf(doc.PaidOn);
    if (b.Status && STATUSES.includes(b.Status) && ['Unclaimed', 'Claimed', 'Company paid'].includes(b.Status)) doc.Status = b.Status;
    if (req.file) doc.Invoice = saveInvoice(req.file);
    await doc.save();
    logActivity(req, { Module: 'purchases', Action: 'create', Entity: 'purchase', EntityId: doc._id, Message: `${doc.Name} · ₹${doc.Amount}` });
    res.send({ message: 'Purchase added', purchase: doc });
  } catch (err) { fail(res, err, 'Could not save'); }
};

const loadOwn = async (req, res) => {
  const { id } = req.params;
  if (!isId(id)) { res.status(404).send({ message: 'Not found' }); return null; }
  const doc = await Purchase.findOne({ _id: id, ...scopeFilter({ ...req, query: {} }) }).select('+Invoice.StoredAs');
  if (!doc) { res.status(404).send({ message: 'Not found' }); return null; }
  return doc;
};

export const updatePurchase = async (req, res) => {
  try {
    const doc = await loadOwn(req, res);
    if (!doc) return;
    const mine = doc.CreatedBy?.id === String(req.user.id) || String(doc.PaidBy || '') === String(req.user.id);
    if (!req.can('purchases', 'edit') && !mine) return res.status(403).send({ message: 'No permission: purchases.edit' });
    if (['Reimbursed'].includes(doc.Status) && !req.can('purchases', 'approve')) return res.status(400).send({ message: 'Already reimbursed — ask an approver to change it' });
    applyBody(doc, parseBody(req));
    if (req.file) {
      if (doc.Invoice?.StoredAs) try { fs.unlinkSync(path.join(DIR, doc.Invoice.StoredAs)); } catch { /* gone */ }
      doc.Invoice = saveInvoice(req.file);
    }
    await doc.save();
    res.send({ message: 'Updated', purchase: doc });
  } catch (err) { fail(res, err, 'Could not update'); }
};

export const setStatus = async (req, res) => {
  try {
    const doc = await loadOwn(req, res);
    if (!doc) return;
    const next = String(req.body?.Status || '');
    if (!STATUSES.includes(next)) return res.status(400).send({ message: 'Unknown status' });
    const approver = req.can('purchases', 'approve');
    // anybody can mark their own purchase as claimed / unclaimed; only approvers settle it
    if (['Reimbursed', 'Rejected', 'Company paid'].includes(next) && !approver) return res.status(403).send({ message: 'Only an approver can mark this as reimbursed or rejected' });
    if (!approver && doc.Status === 'Reimbursed') return res.status(400).send({ message: 'Already reimbursed' });
    doc.Status = next;
    if (next === 'Claimed') doc.ClaimedOn = new Date();
    if (next === 'Reimbursed') doc.ReimbursedOn = new Date();
    if (['Reimbursed', 'Rejected', 'Company paid'].includes(next)) { doc.DecisionBy = actorOf(req); doc.DecisionNote = String(req.body?.Note || ''); }
    await doc.save();
    if (doc.PaidBy && String(doc.PaidBy) !== String(req.user.id) && ['Reimbursed', 'Rejected'].includes(next)) {
      notify([doc.PaidBy], { type: next === 'Reimbursed' ? 'success' : 'warning', title: `Purchase ${next.toLowerCase()}: ${doc.Name}`, body: `₹${doc.Amount.toLocaleString('en-IN')}${doc.DecisionNote ? ` · ${doc.DecisionNote}` : ''}`, link: '/dashboard/purchases' });
    }
    logActivity(req, { Module: 'purchases', Action: next, Entity: 'purchase', EntityId: doc._id, Message: `${doc.Name} → ${next}` });
    res.send({ message: `Marked as ${next}`, purchase: doc });
  } catch (err) { fail(res, err, 'Could not update'); }
};

export const deletePurchase = async (req, res) => {
  try {
    const doc = await loadOwn(req, res);
    if (!doc) return;
    if (doc.Status === 'Reimbursed' && !req.can('purchases', 'approve')) return res.status(400).send({ message: 'Reimbursed purchases can only be removed by an approver' });
    if (doc.Invoice?.StoredAs) try { fs.unlinkSync(path.join(DIR, doc.Invoice.StoredAs)); } catch { /* gone */ }
    await Purchase.deleteOne({ _id: doc._id });
    logActivity(req, { Module: 'purchases', Action: 'delete', Entity: 'purchase', EntityId: doc._id, Message: `${doc.Name} · ₹${doc.Amount}` });
    res.send({ message: 'Deleted' });
  } catch (err) { fail(res, err, 'Could not delete'); }
};

export const invoice = async (req, res) => {
  try {
    const doc = await loadOwn(req, res);
    if (!doc) return;
    if (!doc.Invoice?.StoredAs) return res.status(404).send({ message: 'No invoice attached' });
    res.download(path.join(DIR, path.basename(doc.Invoice.StoredAs)), doc.Invoice.Name || 'invoice');
  } catch (err) { fail(res, err, 'Could not download'); }
};

// ── import the old Google Sheet (Name | Price | Month | Status) ─────────────
const MONTHS = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const parseWhen = (v, year) => {
  if (v instanceof Date && !isNaN(v)) return v;
  if (typeof v === 'number' && v > 20000) return new Date(Math.round((v - 25569) * 864e5)); // Excel serial
  const s = String(v || '').trim().toLowerCase();
  if (!s) return null;
  const iso = Date.parse(s);
  if (/\d{4}/.test(s) && !isNaN(iso)) return new Date(iso);
  const m = MONTHS.findIndex((x) => s.startsWith(x) || s.includes(` ${x}`));
  if (m < 0) return null;
  const day = Number((s.match(/(\d{1,2})\s*$/) || s.match(/(\d{1,2})/) || [])[1]) || 1;
  return new Date(Date.UTC(year, m, Math.min(day, 28), 6, 30));
};
const pick = (row, ...names) => {
  const keys = Object.keys(row);
  for (const n of names) { const k = keys.find((x) => x.trim().toLowerCase() === n); if (k && row[k] !== '' && row[k] !== undefined) return row[k]; }
  return undefined;
};
const guessCategory = (name) => {
  const n = name.toLowerCase();
  if (/aws|azure|gcp|lightsail|hosting|server|cpanel|vercel|netlify/.test(n)) return 'Cloud & hosting';
  if (/mongo|database|db\b|atlas/.test(n)) return 'Database';
  if (/claude|chatgpt|openai|gpt|copilot|cursor|figma|notion|ai\b/.test(n)) return 'AI & software';
  if (/domain|dns|\.com|\.in\b|godaddy|renewal/.test(n)) return 'Domain & DNS';
  return 'Other';
};
const guessVendor = (name) => {
  const n = name.toLowerCase();
  for (const [rx, v] of [[/aws|amazon/, 'AWS'], [/mongo/, 'MongoDB'], [/claude|anthropic/, 'Anthropic'], [/chatgpt|openai/, 'OpenAI'], [/godaddy/, 'GoDaddy'], [/domain/, 'Domain registrar']]) if (rx.test(n)) return v;
  return '';
};

export const importPurchases = async (req, res) => {
  try {
    if (!req.file) return res.status(400).send({ message: 'Choose the .xlsx or .csv file' });
    const year = Number(req.body?.year) || new Date().getFullYear();
    const dryRun = req.body?.dryRun === 'true';
    const wb = XLSX.read(req.file.buffer, { type: 'buffer', cellDates: true });
    const sheetName = wb.SheetNames.find((n) => /purchase/i.test(n)) || wb.SheetNames[0];
    const rows = XLSX.utils.sheet_to_json(wb.Sheets[sheetName], { defval: '' });
    const out = [];
    const skipped = [];
    rows.forEach((row, i) => {
      const name = String(pick(row, 'name', 'item', 'description') || '').trim();
      const amount = Number(String(pick(row, 'price', 'amount', 'cost', 'total') ?? '').replace(/[^\d.-]/g, ''));
      const when = parseWhen(pick(row, 'date', 'paid on', 'month'), year);
      if (!name || !amount) { if (name || amount) skipped.push({ row: i + 2, reason: !name ? 'no name' : 'no amount' }); return; }
      const st = String(pick(row, 'status') || '').trim().toLowerCase();
      out.push({
        Name: name, Amount: amount, PaidOn: when || new Date(), Month: monthOf(when || new Date()),
        Status: st.startsWith('claim') ? 'Claimed' : st.startsWith('reimb') ? 'Reimbursed' : st.startsWith('company') ? 'Company paid' : 'Unclaimed',
        Vendor: String(pick(row, 'vendor', 'service') || guessVendor(name)), Category: String(pick(row, 'category') || guessCategory(name)),
        Billing: /year/i.test(name) ? 'Yearly' : 'One-time',
        PaidBy: isId(req.user.id) ? req.user.id : null, CreatedBy: actorOf(req), Notes: `Imported from ${req.file.originalname}${when ? '' : ' (no date in sheet)'}`,
      });
    });
    if (dryRun) return res.send({ preview: out.slice(0, 200), count: out.length, skipped, sheet: sheetName });
    if (out.length) await Purchase.insertMany(out);
    logActivity(req, { Module: 'purchases', Action: 'import', Entity: 'purchase', Message: `${out.length} purchases from ${req.file.originalname}` });
    res.send({ message: `${out.length} purchase${out.length === 1 ? '' : 's'} imported`, count: out.length, skipped });
  } catch (err) { fail(res, err, 'Could not read that file'); }
};

export const exportPurchases = async (req, res) => {
  try {
    const filter = { ...scopeFilter(req) };
    if (req.query.year) filter.Month = { $regex: `^${Number(req.query.year)}-` };
    const rows = await Purchase.find(filter).populate('PaidBy', EMP).sort({ PaidOn: 1 }).lean();
    const data = rows.map((p) => ({
      Name: p.Name, Vendor: p.Vendor || '', Category: p.Category, Amount: p.Amount, 'Paid on': new Date(p.PaidOn).toLocaleDateString('en-IN'), Month: p.Month,
      Billing: p.Billing, 'Next renewal': p.NextRenewal ? new Date(p.NextRenewal).toLocaleDateString('en-IN') : '',
      'Paid by': p.PaidBy ? `${p.PaidBy.First_Name || ''} ${p.PaidBy.Last_Name || ''}`.trim() : p.PaidByName || '', Mode: p.PaymentMode, 'Invoice no': p.InvoiceNo || '', Status: p.Status, Notes: p.Notes || '',
    }));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(data), 'Purchases');
    const buf = XLSX.write(wb, { type: 'buffer', bookType: 'xlsx' });
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename="purchases-${req.query.year || 'all'}.xlsx"`);
    res.send(buf);
  } catch (err) { fail(res, err, 'Export failed'); }
};

// renewal reminders (scheduler): 7 days before NextRenewal → payer + approvers
export const purchaseRenewalReminders = async () => {
  const due = await Purchase.find({ NextRenewal: { $ne: null, $lte: new Date(Date.now() + 7 * 864e5), $gte: new Date(Date.now() - 864e5) }, RenewalNotified: null }).lean();
  if (!due.length) return;
  const keys = (await Role.find({ 'Permissions': { $elemMatch: { Module: 'purchases', Actions: 'approve' } } }).select('Key').lean()).map((r) => r.Key);
  const approvers = (await Employee.find({ Role: { $in: keys }, Status: 'Active' }).select('_id').lean()).map((e) => String(e._id));
  for (const p of due) {
    const days = Math.max(0, Math.ceil((new Date(p.NextRenewal) - Date.now()) / 864e5));
    notify([...new Set([String(p.PaidBy || ''), ...approvers].filter(isId))], { type: 'warning', title: `${p.Vendor || p.Name} renews ${days ? `in ${days} day${days === 1 ? '' : 's'}` : 'today'}`, body: `${p.Name} · ₹${Number(p.Amount).toLocaleString('en-IN')} (${p.Billing})`, link: '/dashboard/purchases' });
    await Purchase.updateOne({ _id: p._id }, { $set: { RenewalNotified: new Date() } });
  }
};
