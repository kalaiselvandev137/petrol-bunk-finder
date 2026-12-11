import mongoose from 'mongoose';
import Team from '../../models/v2/TeamModel.js';
import Project from '../../models/v2/ProjectModel.js';
import Task from '../../models/v2/TaskModel.js';
import { Lookup } from '../../models/v2/LookupModel.js';

const isId = (v) => mongoose.isValidObjectId(v);

export const myTeams = async (uid) =>
  Team.find({ $or: [{ Lead: uid }, { Members: uid }], Status: 'Active' }).lean();

// Teams I lead → ids of everybody in them (team-leader visibility)
export const myTeamMemberIds = async (uid) => {
  const teams = await Team.find({ Lead: uid }).lean();
  return [...new Set(teams.flatMap((t) => [...(t.Members || []), t.Lead].map(String)))];
};

// Which projects can this user see?
export const projectScope = async (req) => {
  if (req.can('projects', 'view_all')) return {};
  const uid = String(req.user.id);
  const or = [{ 'CreatedBy.id': uid }];
  if (isId(uid)) {
    const teams = await myTeams(uid);
    const assigned = await Task.distinct('Project', { $or: [{ Assignee: uid }, { Reviewer: uid }] });
    or.push({ Manager: uid }, { Members: uid }, { Team: { $in: teams.map((t) => t._id) } }, { _id: { $in: assigned } });
  }
  return { $or: or };
};

export const visibleProjectIds = async (req) => {
  const scope = await projectScope(req);
  return Project.distinct('_id', scope);
};

export const canSeeProject = async (req, projectId) => {
  if (!isId(projectId)) return false;
  const scope = await projectScope(req);
  return !!(await Project.exists({ _id: projectId, ...scope }));
};

// Status values flagged as "done" in the Task Status dropdown master
let doneCache = { at: 0, values: ['done'] };
export const doneStatuses = async () => {
  if (Date.now() - doneCache.at < 30000) return doneCache.values;
  const rows = await Lookup.find({ Category: 'task_status', 'Meta.isDone': true }).select('Value').lean();
  doneCache = { at: Date.now(), values: rows.length ? rows.map((r) => r.Value) : ['done'] };
  return doneCache.values;
};

// { projectId: { total, done, open, overdue, progress } }
export const taskStatsByProject = async (projectIds) => {
  const done = await doneStatuses();
  const now = new Date();
  const rows = await Task.aggregate([
    { $match: { Project: { $in: projectIds.map((i) => new mongoose.Types.ObjectId(String(i))) } } },
    {
      $group: {
        _id: '$Project',
        total: { $sum: 1 },
        done: { $sum: { $cond: [{ $in: ['$Status', done] }, 1, 0] } },
        overdue: { $sum: { $cond: [{ $and: [{ $not: [{ $in: ['$Status', done] }] }, { $lt: ['$DueDate', now] }, { $ne: ['$DueDate', null] }] }, 1, 0] } },
      },
    },
  ]);
  return Object.fromEntries(
    rows.map((r) => [String(r._id), { total: r.total, done: r.done, open: r.total - r.done, overdue: r.overdue, progress: r.total ? Math.round((r.done / r.total) * 100) : 0 }])
  );
};
