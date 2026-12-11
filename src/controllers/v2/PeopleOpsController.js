// v2.7 — Operations dashboard, HR recruitment, People asset register
import mongoose from 'mongoose';
import { Employee } from '../../models/EmployeeModel.js';
import { Borrower } from '../../models/BorrowerModel.js';
import { Dealer } from '../../models/DealerModel.js';
import { Fieldupdate } from '../../models/FieldupdateModel.js';
import { DPDCollection } from '../../models/DPDCollectionModel.js';
import { JobOpening, Candidate, Asset, JOB_STAGES } from '../../models/v2/PeopleOpsModels.js';
import { logActivity, actorOf } from '../../services/v2/activityService.js';
import { notify } from '../../socket/index.js';

const isId = (v) => mongoose.isValidObjectId(v);
const fail = (res, err, msg) => { console.error(err); res.status(500).send({ message: msg }); };
const EMP = 'First_Name Last_Name Image Designation Employee_Code Department';
const dayStart = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); return x; };
const ymd = (d) => new Date(d).toISOString().slice(0, 10);

// ═════════════════════ OPERATIONS DASHBOARD ═════════════════════
const BUCKETS = [
  ['Current', (v) => !v || v <= 0, '#0f766e'],
  ['1–30 days', (v) => v >= 1 && v <= 30, '#65a30d'],
  ['31–60 days', (v) => v >= 31 && v <= 60, '#d97706'],
  ['61–90 days', (v) => v >= 61 && v <= 90, '#ea580c'],
  ['90+ days', (v) => v > 90, '#b91c1c'],
];

export const operationsDashboard = async (req, res) => {
  try {
    const today = dayStart();
    const since14 = new Date(today.getTime() - 13 * 864e5);
    const since30 = new Date(today.getTime() - 30 * 864e5);

    const [borrowers, dealers, visits, dpdRecent] = await Promise.all([
      Borrower.find({}).select('DPD Active_Line_Amount Approved_Line_Amount Status Business_Name Name DPD Sales_Man').lean(),
      Dealer.find({}).select('Business_Name Status Last_Visit_Date Next_Follow_Up_Date Employee_Name Current_Address_Locality').lean(),
      Fieldupdate.find({ Visit_Date: { $gte: since30 } }).select('Visit_Date Status Employee_Name Employee_ID').lean(),
      DPDCollection.find({}).sort({ createdAt: -1 }).limit(6).select('Employee_Name Date Status Upload_Method Entries createdAt').lean(),
    ]);

    // portfolio quality by DPD bucket
    const buckets = BUCKETS.map(([name, test, color]) => ({ name, color, count: 0, amount: 0 }));
    let exposure = 0;
    borrowers.forEach((b) => {
      const i = BUCKETS.findIndex(([, test]) => test(b.DPD));
      buckets[i].count += 1;
      buckets[i].amount += b.Active_Line_Amount || 0;
      exposure += b.Active_Line_Amount || 0;
    });
    const overdueAmt = buckets.slice(1).reduce((n, b) => n + b.amount, 0);
    const par30 = exposure ? Math.round(((buckets[2].amount + buckets[3].amount + buckets[4].amount) / exposure) * 1000) / 10 : 0;

    // accounts that need a call first (highest DPD)
    const watchlist = borrowers.filter((b) => b.DPD > 30).sort((a, b) => b.DPD - a.DPD).slice(0, 8)
      .map((b) => ({ _id: b._id, Name: b.Business_Name || b.Name, DPD: b.DPD, Amount: b.Active_Line_Amount || 0, Owner: b.Sales_Man }));

    // dealers
    const todayKey = ymd(today);
    const dealerStats = {
      total: dealers.length,
      active: dealers.filter((d) => d.Status === 'Active').length,
      followUpsDue: dealers.filter((d) => d.Next_Follow_Up_Date && d.Next_Follow_Up_Date <= todayKey).length,
      notVisited30: dealers.filter((d) => d.Status === 'Active' && (!d.Last_Visit_Date || new Date(d.Last_Visit_Date) < since30)).length,
    };
    const followUps = dealers.filter((d) => d.Next_Follow_Up_Date && d.Next_Follow_Up_Date <= todayKey)
      .sort((a, b) => a.Next_Follow_Up_Date.localeCompare(b.Next_Follow_Up_Date)).slice(0, 6)
      .map((d) => ({ _id: d._id, Name: d.Business_Name, Locality: d.Current_Address_Locality, Due: d.Next_Follow_Up_Date, Owner: d.Employee_Name }));

    // field visits: 14-day trend, status mix, leaderboard
    const trend = Array.from({ length: 14 }, (_, i) => { const d = new Date(since14.getTime() + i * 864e5); return { key: ymd(d), day: d.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' }), visits: 0 }; });
    const tIndex = Object.fromEntries(trend.map((t, i) => [t.key, i]));
    const statusMix = {}; const byPerson = {};
    visits.forEach((v) => {
      const k = v.Visit_Date && ymd(v.Visit_Date);
      if (k in tIndex) trend[tIndex[k]].visits += 1;
      statusMix[v.Status || 'Submitted'] = (statusMix[v.Status || 'Submitted'] || 0) + 1;
      if (v.Employee_Name) byPerson[v.Employee_Name] = (byPerson[v.Employee_Name] || 0) + 1;
    });
    const leaderboard = Object.entries(byPerson).sort((a, b) => b[1] - a[1]).slice(0, 6).map(([name, visits]) => ({ name, visits }));

    res.send({
      summary: {
        borrowers: borrowers.length,
        activeBorrowers: borrowers.filter((b) => (b.Status || 'Active') === 'Active').length,
        exposure, overdueAmt, par30,
        visitsToday: visits.filter((v) => v.Visit_Date && ymd(v.Visit_Date) === todayKey).length,
        visits30: visits.length,
        pendingReview: visits.filter((v) => ['Submitted', 'In Review'].includes(v.Status || 'Submitted')).length,
      },
      buckets, watchlist, dealers: dealerStats, followUps, trend,
      statusMix: Object.entries(statusMix).map(([name, value]) => ({ name, value })),
      leaderboard,
      dpdRecent: dpdRecent.map((x) => ({ _id: x._id, Employee: x.Employee_Name, Date: x.Date || x.createdAt, Status: x.Status, Method: x.Upload_Method, Rows: (x.Entries || []).length })),
    });
  } catch (err) { fail(res, err, 'Failed to load operations dashboard'); }
};

// ═════════════════════ RECRUITMENT ═════════════════════
export const listJobs = async (req, res) => {
  try {
    const [jobs, counts] = await Promise.all([
      JobOpening.find().populate('Department', 'Name').populate('Owner', EMP).sort({ createdAt: -1 }).lean(),
      Candidate.aggregate([{ $group: { _id: { job: '$Job', stage: '$Stage' }, n: { $sum: 1 } } }]),
    ]);
    const by = {};
    counts.forEach((c) => { const k = String(c._id.job); (by[k] ||= {})[c._id.stage] = c.n; });
    res.send({ jobs: jobs.map((j) => ({ ...j, Pipeline: by[String(j._id)] || {} })), stages: JOB_STAGES });
  } catch (err) { fail(res, err, 'Failed to load openings'); }
};

export const saveJob = async (req, res) => {
  try {
    const { _id, Pipeline, createdAt, updatedAt, ...body } = req.body;
    ['Department', 'Owner'].forEach((k) => { if (!isId(body[k])) delete body[k]; });
    if (!body.Title?.trim()) return res.status(400).send({ message: 'Job title is required' });
    const job = _id && isId(_id)
      ? await JobOpening.findByIdAndUpdate(_id, { $set: body }, { new: true })
      : await JobOpening.create({ ...body, CreatedBy: actorOf(req) });
    logActivity(req, { Module: 'recruitment', Action: _id ? 'updated' : 'created', Entity: 'JobOpening', EntityId: job._id, Message: `${_id ? 'updated' : 'opened'} the position ${job.Title}` });
    res.send({ message: 'Position saved', job });
  } catch (err) { fail(res, err, 'Failed to save position'); }
};

export const deleteJob = async (req, res) => {
  try {
    await Candidate.deleteMany({ Job: req.params.id });
    await JobOpening.findByIdAndDelete(req.params.id);
    res.send({ message: 'Position and its candidates deleted' });
  } catch (err) { fail(res, err, 'Failed to delete'); }
};

export const listCandidates = async (req, res) => {
  try {
    const filter = {};
    if (isId(req.query.job)) filter.Job = req.query.job;
    if (req.query.q) filter.$or = [{ Name: { $regex: req.query.q, $options: 'i' } }, { Phone: { $regex: req.query.q } }, { Email: { $regex: req.query.q, $options: 'i' } }];
    res.send({ candidates: await Candidate.find(filter).populate('Job', 'Title Status').sort({ updatedAt: -1 }).limit(1000).lean(), stages: JOB_STAGES });
  } catch (err) { fail(res, err, 'Failed to load candidates'); }
};

export const saveCandidate = async (req, res) => {
  try {
    const { _id, Notes, StageHistory, Job, createdAt, updatedAt, ...body } = req.body;
    if (!body.Name?.trim()) return res.status(400).send({ message: 'Candidate name is required' });
    let c;
    if (_id && isId(_id)) {
      c = await Candidate.findByIdAndUpdate(_id, { $set: body }, { new: true });
    } else {
      if (!isId(Job?._id || Job)) return res.status(400).send({ message: 'Choose a position' });
      c = await Candidate.create({ ...body, Job: Job?._id || Job, StageHistory: [{ Stage: body.Stage || 'Applied', By: actorOf(req)?.Name }] });
    }
    res.send({ message: 'Candidate saved', candidate: c });
  } catch (err) { fail(res, err, 'Failed to save candidate'); }
};

export const moveCandidate = async (req, res) => {
  try {
    const { Stage, Note, InterviewAt } = req.body;
    if (!JOB_STAGES.includes(Stage)) return res.status(400).send({ message: 'Unknown stage' });
    const c = await Candidate.findById(req.params.id);
    if (!c) return res.status(404).send({ message: 'Candidate not found' });
    const by = actorOf(req)?.Name;
    if (c.Stage !== Stage) { c.Stage = Stage; c.StageHistory.push({ Stage, By: by }); }
    if (InterviewAt) c.InterviewAt = InterviewAt;
    if (Note?.trim()) c.Notes.push({ Text: Note.trim(), By: by });
    await c.save();
    if (Stage === 'Hired') {
      const job = await JobOpening.findById(c.Job);
      if (job) {
        const hired = await Candidate.countDocuments({ Job: job._id, Stage: 'Hired' });
        if (hired >= (job.Openings || 1) && job.Status === 'Open') { job.Status = 'Closed'; await job.save(); }
        if (job.Owner) notify(job.Owner, { type: 'task', title: `${c.Name} marked as hired`, body: job.Title, link: '/dashboard/hr/recruitment' });
      }
    }
    res.send({ message: `Moved to ${Stage}`, candidate: c });
  } catch (err) { fail(res, err, 'Failed to update candidate'); }
};

export const deleteCandidate = async (req, res) => {
  try { await Candidate.findByIdAndDelete(req.params.id); res.send({ message: 'Candidate removed' }); } catch (err) { fail(res, err, 'Failed to delete'); }
};

// ═════════════════════ ASSET REGISTER ═════════════════════
export const listAssets = async (req, res) => {
  try {
    if (!req.can('assets', 'edit') && !req.can('assets', 'view_all')) return res.status(403).send({ message: 'You do not have access to the full asset register' });
    const assets = await Asset.find().populate('AssignedTo', EMP).populate('History.Employee', 'First_Name Last_Name').sort({ Tag: 1 }).lean();
    res.send({ assets });
  } catch (err) { fail(res, err, 'Failed to load assets'); }
};

export const myAssets = async (req, res) => {
  try { res.send({ assets: await Asset.find({ AssignedTo: req.user.id }).sort({ AssignedOn: -1 }).lean() }); } catch (err) { fail(res, err, 'Failed to load your assets'); }
};

export const saveAsset = async (req, res) => {
  try {
    const { _id, AssignedTo, AssignedOn, History, Status, createdAt, updatedAt, ...body } = req.body;
    if (!body.Tag?.trim() || !body.Name?.trim()) return res.status(400).send({ message: 'Asset tag and name are required' });
    let asset;
    if (_id && isId(_id)) {
      const cur = await Asset.findById(_id);
      if (!cur) return res.status(404).send({ message: 'Asset not found' });
      // status can be changed by hand only while the asset is not with someone
      if (!cur.AssignedTo && Status) body.Status = Status;
      asset = await Asset.findByIdAndUpdate(_id, { $set: body }, { new: true });
    } else {
      asset = await Asset.create({ ...body, Status: ['In repair', 'Retired'].includes(Status) ? Status : 'Available' });
    }
    logActivity(req, { Module: 'assets', Action: _id ? 'updated' : 'created', Entity: 'Asset', EntityId: asset._id, Message: `${_id ? 'updated' : 'registered'} asset ${asset.Tag}` });
    res.send({ message: 'Asset saved', asset });
  } catch (err) {
    if (err?.code === 11000) return res.status(400).send({ message: 'That asset tag is already used' });
    fail(res, err, 'Failed to save asset');
  }
};

export const assignAsset = async (req, res) => {
  try {
    const { employee, Note } = req.body;
    if (!isId(employee)) return res.status(400).send({ message: 'Choose an employee' });
    const a = await Asset.findById(req.params.id);
    if (!a) return res.status(404).send({ message: 'Asset not found' });
    if (a.AssignedTo) return res.status(400).send({ message: 'Asset is already assigned — take it back first' });
    if (['In repair', 'Retired'].includes(a.Status)) return res.status(400).send({ message: `Asset is ${a.Status.toLowerCase()}` });
    a.AssignedTo = employee; a.AssignedOn = new Date(); a.Status = 'Assigned';
    a.History.push({ Employee: employee, From: a.AssignedOn, Note });
    await a.save();
    notify(employee, { type: 'task', title: `${a.Name} issued to you`, body: `Tag ${a.Tag}`, link: '/dashboard/people/assets' });
    logActivity(req, { Module: 'assets', Action: 'assigned', Entity: 'Asset', EntityId: a._id, Message: `issued ${a.Tag}` });
    res.send({ message: 'Asset issued' });
  } catch (err) { fail(res, err, 'Failed to issue asset'); }
};

export const returnAsset = async (req, res) => {
  try {
    const a = await Asset.findById(req.params.id);
    if (!a || !a.AssignedTo) return res.status(400).send({ message: 'Asset is not assigned' });
    const open = [...a.History].reverse().find((h) => !h.To);
    if (open) { open.To = new Date(); if (req.body.Note) open.Note = [open.Note, req.body.Note].filter(Boolean).join(' · '); }
    a.AssignedTo = undefined; a.AssignedOn = undefined;
    a.Status = ['In repair', 'Retired'].includes(req.body.Status) ? req.body.Status : 'Available';
    await a.save();
    logActivity(req, { Module: 'assets', Action: 'returned', Entity: 'Asset', EntityId: a._id, Message: `took back ${a.Tag}` });
    res.send({ message: 'Asset taken back' });
  } catch (err) { fail(res, err, 'Failed to take back asset'); }
};

export const deleteAsset = async (req, res) => {
  try {
    const a = await Asset.findById(req.params.id);
    if (a?.AssignedTo) return res.status(400).send({ message: 'Take the asset back before deleting it' });
    await Asset.findByIdAndDelete(req.params.id);
    res.send({ message: 'Asset deleted' });
  } catch (err) { fail(res, err, 'Failed to delete asset'); }
};
