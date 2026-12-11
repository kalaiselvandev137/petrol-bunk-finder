import mongoose from 'mongoose';
import Project from '../../models/v2/ProjectModel.js';
import Task from '../../models/v2/TaskModel.js';
import TaskComment from '../../models/v2/CommentModel.js';
import ChatMessage from '../../models/v2/ChatModel.js';
import Activity from '../../models/v2/ActivityModel.js';
import Team from '../../models/v2/TeamModel.js';
import { Lookup } from '../../models/v2/LookupModel.js';
import { Employee } from '../../models/EmployeeModel.js';
import { projectScope, canSeeProject, taskStatsByProject, doneStatuses, myTeams, myTeamMemberIds } from '../../services/v2/scopeService.js';
import { logActivity, actorOf } from '../../services/v2/activityService.js';

const EMP = 'First_Name Last_Name Image Role Designation Email';
const populateProject = (q) =>
  q.populate('Manager', EMP).populate('Members', EMP).populate('Team', 'Name Color Lead').populate('Department', 'Name Color');

const cleanBody = (b) => {
  const body = { ...b };
  delete body._id; delete body.TaskSeq; delete body.CreatedBy;
  ['Manager', 'Team', 'Department'].forEach((k) => (body[k] === '' ? (body[k] = null) : null));
  if (body.Members) body.Members = [...new Set(body.Members.map(String))].filter((id) => mongoose.isValidObjectId(id));
  if (body.Code) body.Code = String(body.Code).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  return body;
};

export const listProjects = async (req, res) => {
  try {
    const scope = await projectScope(req);
    const filter = { ...scope };
    const and = [];
    if (req.query.status) and.push({ Status: { $in: String(req.query.status).split(',') } });
    else and.push({ Status: { $ne: 'Archived' } });
    if (req.query.stage) and.push({ Stage: req.query.stage });
    if (req.query.team) and.push({ Team: req.query.team });
    if (req.query.q) and.push({ $or: ['Name', 'Code', 'Client'].map((f) => ({ [f]: { $regex: req.query.q, $options: 'i' } })) });
    if (and.length) filter.$and = and;

    const projects = await populateProject(Project.find(filter).sort({ updatedAt: -1 })).lean();
    const stats = await taskStatsByProject(projects.map((p) => p._id));
    res.send({ projects: projects.map((p) => ({ ...p, Stats: stats[String(p._id)] || { total: 0, done: 0, open: 0, overdue: 0, progress: 0 } })) });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load projects' });
  }
};

export const getProject = async (req, res) => {
  try {
    if (!(await canSeeProject(req, req.params.id))) return res.status(404).send({ message: 'Project not found' });
    const project = await populateProject(Project.findById(req.params.id)).lean();
    const stats = await taskStatsByProject([project._id]);
    res.send({ project: { ...project, Stats: stats[String(project._id)] || { total: 0, done: 0, open: 0, overdue: 0, progress: 0 } } });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load project' });
  }
};

export const createProject = async (req, res) => {
  try {
    const body = cleanBody(req.body);
    if (!body.Name) return res.status(400).send({ message: 'Project name is required' });
    if (!body.Code) body.Code = body.Name.replace(/[^A-Za-z0-9]/g, '').slice(0, 4).toUpperCase() || 'PRJ';
    let code = body.Code, n = 2;
    while (await Project.exists({ Code: code })) code = `${body.Code}${n++}`;
    body.Code = code;

    // creator becomes a member (if they are an employee)
    if (mongoose.isValidObjectId(req.user.id) && (await Employee.exists({ _id: req.user.id }))) {
      body.Members = [...new Set([...(body.Members || []), String(req.user.id)])];
    }
    if (body.Manager) body.Members = [...new Set([...(body.Members || []), String(body.Manager)])];

    const project = await Project.create({ ...body, CreatedBy: actorOf(req) });
    logActivity(req, { Module: 'projects', Action: 'created', Entity: 'Project', EntityId: project._id, Project: project._id, Message: `created project ${project.Name}` });
    res.send({ message: 'Project created', project });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to create project' });
  }
};

export const updateProject = async (req, res) => {
  try {
    if (!(await canSeeProject(req, req.params.id))) return res.status(404).send({ message: 'Project not found' });
    const before = await Project.findById(req.params.id).lean();
    const body = cleanBody(req.body);
    if (body.Code && body.Code !== before.Code && (await Project.exists({ Code: body.Code }))) {
      return res.status(400).send({ message: 'Project code already used' });
    }
    const project = await Project.findByIdAndUpdate(req.params.id, { $set: body }, { new: true });

    if (body.Stage && body.Stage !== before.Stage) {
      const st = await Lookup.findOne({ Category: 'project_stage', Value: body.Stage }).lean();
      logActivity(req, { Module: 'projects', Action: 'stage_changed', Entity: 'Project', EntityId: project._id, Project: project._id, Message: `moved ${project.Name} to ${st?.Label || body.Stage}` });
    } else {
      logActivity(req, { Module: 'projects', Action: 'updated', Entity: 'Project', EntityId: project._id, Project: project._id, Message: `updated project ${project.Name}` });
    }
    res.send({ message: 'Project updated', project });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to update project' });
  }
};

export const deleteProject = async (req, res) => {
  try {
    if (!(await canSeeProject(req, req.params.id))) return res.status(404).send({ message: 'Project not found' });
    const project = await Project.findByIdAndDelete(req.params.id);
    const taskIds = await Task.distinct('_id', { Project: req.params.id });
    await Promise.all([
      Task.deleteMany({ Project: req.params.id }),
      TaskComment.deleteMany({ Task: { $in: taskIds } }),
      ChatMessage.deleteMany({ Channel: `project:${req.params.id}` }),
    ]);
    logActivity(req, { Module: 'projects', Action: 'deleted', Entity: 'Project', EntityId: req.params.id, Message: `deleted project ${project?.Name}` });
    res.send({ message: 'Project deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to delete project' });
  }
};

export const projectActivity = async (req, res) => {
  if (!(await canSeeProject(req, req.params.id))) return res.status(404).send({ message: 'Project not found' });
  const rows = await Activity.find({ Project: req.params.id }).sort({ createdAt: -1 }).limit(100).lean();
  res.send({ activity: rows });
};

// ── Software team dashboard ──
// ?scope=me | team | all   → whose numbers to show
//   me   = only my tasks (default for engineers)
//   team = everyone in the teams I lead (default for team leads)
//   all  = every project I can see (default for people with projects.view_all)
export const softwareDashboard = async (req, res) => {
  try {
    const uid = String(req.user.id);
    const validUid = mongoose.isValidObjectId(uid);
    const scope = await projectScope(req);
    const projects = await Project.find({ ...scope, Status: { $ne: 'Archived' } }).populate('Team', 'Name Color').lean();
    const pids = projects.map((p) => p._id);
    const done = await doneStatuses();
    const now = new Date();
    const weekAhead = new Date(Date.now() + 7 * 864e5);
    const since14 = new Date(Date.now() - 13 * 864e5); since14.setHours(0, 0, 0, 0);

    // which scopes may this user use?
    const leadTeamIds = validUid ? await Team.distinct('_id', { Lead: uid }) : [];
    const teamMemberIds = validUid ? await myTeamMemberIds(uid) : [];
    const scopes = [...(validUid ? ['me'] : []), ...(leadTeamIds.length ? ['team'] : []), ...(req.can('projects', 'view_all') || req.can('tasks', 'view_all') || !validUid ? ['all'] : [])];
    const defaultScope = scopes.includes('team') ? 'team' : scopes.includes('me') ? 'me' : 'all';
    const view = scopes.includes(req.query.scope) ? req.query.scope : defaultScope;

    // task filter for the chosen scope
    const oid = (i) => new mongoose.Types.ObjectId(String(i));
    const taskMatch = { Project: { $in: pids } };
    if (view === 'me') taskMatch.Assignee = oid(uid);
    if (view === 'team') taskMatch.Assignee = { $in: teamMemberIds.map(oid) };

    // projects shown in pipeline: all visible ones for "all", otherwise those with my / team tasks or membership
    let scopedProjects = projects;
    if (view !== 'all') {
      const withTasks = new Set((await Task.distinct('Project', taskMatch)).map(String));
      const people = view === 'me' ? [uid] : teamMemberIds;
      scopedProjects = projects.filter((p) => withTasks.has(String(p._id)) || (p.Members || []).some((m) => people.includes(String(m))) || people.includes(String(p.Manager)));
    }
    const spids = scopedProjects.map((p) => p._id);

    const [stages, statuses, stats, byStatus, overdue, dueSoon, completedTrend, myReviews, byPriority, hours] = await Promise.all([
      Lookup.find({ Category: 'project_stage', Status: 'Active' }).sort({ Order: 1 }).lean(),
      Lookup.find({ Category: 'task_status', Status: 'Active' }).sort({ Order: 1 }).lean(),
      taskStatsByProject(spids),
      Task.aggregate([{ $match: taskMatch }, { $group: { _id: '$Status', n: { $sum: 1 } } }]),
      Task.countDocuments({ ...taskMatch, Status: { $nin: done }, DueDate: { $lt: now } }),
      Task.find({ ...taskMatch, Status: { $nin: done }, DueDate: { $gte: new Date(now.toDateString()), $lte: weekAhead } })
        .populate('Assignee', EMP).populate('Project', 'Name Code Color').sort({ DueDate: 1 }).limit(8).lean(),
      Task.aggregate([
        { $match: { ...taskMatch, CompletedAt: { $gte: since14 } } },
        { $group: { _id: { $dateToString: { format: '%Y-%m-%d', date: '$CompletedAt', timezone: 'Asia/Kolkata' } }, n: { $sum: 1 } } },
      ]),
      validUid ? Task.find({ Reviewer: uid, ReviewStatus: 'Pending' }).populate('Assignee', EMP).populate('Project', 'Name Code Color').limit(10).lean() : [],
      Task.aggregate([{ $match: { ...taskMatch, Status: { $nin: done } } }, { $group: { _id: '$Priority', n: { $sum: 1 } } }]),
      Task.aggregate([{ $match: taskMatch }, { $group: { _id: null, est: { $sum: '$EstimateHours' }, logged: { $sum: '$LoggedHours' } } }]),
    ]);

    // my personal focus list (always mine, whatever the scope)
    const myFocus = validUid
      ? await Task.find({ Assignee: uid, Status: { $nin: done } }).populate('Project', 'Name Code Color').sort({ DueDate: 1, Priority: -1 }).limit(6).lean()
      : [];

    const pipeline = stages.map((s) => ({
      ...s,
      projects: scopedProjects.filter((p) => p.Stage === s.Value).map((p) => ({ _id: p._id, Name: p.Name, Code: p.Code, Color: p.Color, Stats: stats[String(p._id)] })),
    }));

    const trendMap = Object.fromEntries(completedTrend.map((t) => [t._id, t.n]));
    const trend = [];
    for (let i = 0; i < 14; i++) {
      const d = new Date(since14.getTime() + i * 864e5);
      const key = d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
      trend.push({ date: key, label: d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short' }), completed: trendMap[key] || 0 });
    }

    // teams + workload (team / all views; "me" shows only my own row)
    let teams = [];
    if (validUid) {
      const filter = view === 'all' && req.can('projects', 'view_all') ? { Status: 'Active' } : { $or: [{ Lead: uid }, { Members: uid }], Status: 'Active' };
      const t = await Team.find(filter).populate('Lead', EMP).populate('Members', EMP).lean();
      const memberIds = [...new Set(t.flatMap((x) => [...x.Members, x.Lead].filter(Boolean).map((m) => String(m._id))))];
      const load = await Task.aggregate([
        { $match: { Assignee: { $in: memberIds.map(oid) } } },
        {
          $group: {
            _id: '$Assignee',
            open: { $sum: { $cond: [{ $in: ['$Status', done] }, 0, 1] } },
            review: { $sum: { $cond: [{ $eq: ['$ReviewStatus', 'Pending'] }, 1, 0] } },
            done30: { $sum: { $cond: [{ $and: [{ $in: ['$Status', done] }, { $gte: ['$CompletedAt', new Date(Date.now() - 30 * 864e5)] }] }, 1, 0] } },
            overdue: { $sum: { $cond: [{ $and: [{ $not: [{ $in: ['$Status', done] }] }, { $lt: ['$DueDate', now] }, { $ne: ['$DueDate', null] }] }, 1, 0] } },
            hours: { $sum: '$LoggedHours' },
          },
        },
      ]);
      const L = Object.fromEntries(load.map((l) => [String(l._id), l]));
      teams = t.map((team) => {
        let members = [team.Lead, ...team.Members.filter((m) => String(m._id) !== String(team.Lead?._id))].filter(Boolean);
        if (view === 'me' && String(team.Lead?._id) !== uid) members = members.filter((m) => String(m._id) === uid);
        return {
          _id: team._id, Name: team.Name, Color: team.Color, isLead: String(team.Lead?._id) === uid, Lead: team.Lead,
          members: members.map((m) => ({ ...m, isMe: String(m._id) === uid, load: L[String(m._id)] || { open: 0, review: 0, done30: 0, overdue: 0, hours: 0 } })),
        };
      });
    }

    const statusCount = Object.fromEntries(byStatus.map((s) => [s._id, s.n]));
    const totalTasks = byStatus.reduce((a, s) => a + s.n, 0);
    const doneTasks = byStatus.filter((s) => done.includes(s._id)).reduce((a, s) => a + s.n, 0);
    const pr = await Lookup.find({ Category: 'priority' }).sort({ Order: 1 }).lean();
    const P = Object.fromEntries(byPriority.map((x) => [x._id, x.n]));

    const recent = await Activity.find(view === 'me' ? { 'Actor.id': uid } : { Project: { $in: spids } }).sort({ createdAt: -1 }).limit(15).lean();

    res.send({
      view, scopes,
      summary: {
        projects: scopedProjects.length,
        activeProjects: scopedProjects.filter((p) => p.Status === 'Active').length,
        totalTasks, doneTasks, openTasks: totalTasks - doneTasks, overdue,
        completion: totalTasks ? Math.round((doneTasks / totalTasks) * 100) : 0,
        pendingReviews: myReviews.length,
        estimateHours: hours[0]?.est || 0, loggedHours: hours[0]?.logged || 0,
      },
      pipeline,
      tasksByStatus: statuses.map((s) => ({ name: s.Label, value: statusCount[s.Value] || 0, color: s.Color })),
      openByPriority: pr.map((x) => ({ name: x.Label, value: P[x.Value] || 0, color: x.Color })),
      projects: scopedProjects.map((p) => ({ _id: p._id, Name: p.Name, Code: p.Code, Color: p.Color, Stage: p.Stage, DueDate: p.DueDate, Team: p.Team, Stats: stats[String(p._id)] || { total: 0, done: 0, open: 0, overdue: 0, progress: 0 } })),
      trend, dueSoon, myReviews, myFocus, teams, recent,
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load dashboard' });
  }
};

// projects + teams for "my teams" quick pick
export const myContext = async (req, res) => {
  const teams = mongoose.isValidObjectId(req.user.id) ? await myTeams(req.user.id) : [];
  res.send({ teams });
};
