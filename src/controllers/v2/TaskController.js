import mongoose from 'mongoose';
import Task from '../../models/v2/TaskModel.js';
import Project from '../../models/v2/ProjectModel.js';
import TaskComment from '../../models/v2/CommentModel.js';
import { Lookup } from '../../models/v2/LookupModel.js';
import { Saveimages } from '../../services/Imageservice.js';
import { canSeeProject, visibleProjectIds, doneStatuses, myTeamMemberIds } from '../../services/v2/scopeService.js';
import { logActivity, actorOf } from '../../services/v2/activityService.js';
import { notify } from '../../socket/index.js';
import { notifyMentions } from '../../services/v2/mentions.js';

const taskLink = (t) => `/dashboard/projects/${t.Project?._id || t.Project}?task=${t._id}`;
const notMe = (req, id) => id && String(id) !== String(req.user.id);

const EMP = 'First_Name Last_Name Image Role Designation';
const isId = (v) => mongoose.isValidObjectId(v);
const populateTask = (q) =>
  q.populate('Assignee', EMP).populate('Reviewer', EMP).populate('Project', 'Name Code Color Team');

const nameOf = (e) => (e ? `${e.First_Name || ''} ${e.Last_Name || ''}`.trim() : 'nobody');
const labelOf = async (Category, Value) => (await Lookup.findOne({ Category, Value }).lean())?.Label || Value;

const systemNote = (req, task, Body) =>
  TaskComment.create({ Task: task._id, Project: task.Project?._id || task.Project, Author: actorOf(req), Body, Kind: 'system' }).catch(() => {});

const sanitize = (b) => {
  const body = { ...b };
  ['_id', 'Key', 'Project', 'Reporter', 'CompletedAt', 'Attachments', 'ReviewStatus'].forEach((k) => delete body[k]);
  ['Assignee', 'Reviewer'].forEach((k) => {
    if (body[k] === '' || body[k] === null) body[k] = null;
    else if (body[k] && typeof body[k] === 'object') body[k] = body[k]._id;
  });
  ['StartDate', 'DueDate'].forEach((k) => body[k] === '' && (body[k] = null));
  return body;
};

// GET /v2/tasks?project=&status=&assignee=&q=&type=&priority=
export const listTasks = async (req, res) => {
  try {
    const filter = {};
    if (req.query.project) {
      if (!(await canSeeProject(req, req.query.project))) return res.status(404).send({ message: 'Project not found' });
      filter.Project = req.query.project;
    } else {
      filter.Project = { $in: await visibleProjectIds(req) };
    }
    if (req.query.status) filter.Status = { $in: String(req.query.status).split(',') };
    if (req.query.assignee === 'me') filter.Assignee = req.user.id;
    else if (req.query.assignee === 'none') filter.Assignee = null;
    else if (isId(req.query.assignee)) filter.Assignee = req.query.assignee;
    if (req.query.type) filter.Type = req.query.type;
    if (req.query.priority) filter.Priority = req.query.priority;
    if (req.query.q) filter.$or = [{ Title: { $regex: req.query.q, $options: 'i' } }, { Key: { $regex: req.query.q, $options: 'i' } }];

    const tasks = await populateTask(Task.find(filter).sort({ Order: 1, createdAt: -1 })).limit(1000).lean();
    const counts = await TaskComment.aggregate([
      { $match: { Task: { $in: tasks.map((t) => t._id) }, Kind: { $ne: 'system' } } },
      { $group: { _id: '$Task', n: { $sum: 1 } } },
    ]);
    const c = Object.fromEntries(counts.map((x) => [String(x._id), x.n]));
    res.send({ tasks: tasks.map((t) => ({ ...t, CommentCount: c[String(t._id)] || 0 })) });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load tasks' });
  }
};

// My work: assigned to me, waiting for my review, and (for leads) my team's tasks
export const myTasks = async (req, res) => {
  try {
    const uid = req.user.id;
    if (!isId(uid)) return res.send({ assigned: [], reviews: [], team: [] });
    const done = await doneStatuses();
    const includeDone = req.query.includeDone === '1';
    const st = includeDone ? {} : { Status: { $nin: done } };

    const teamIds = (await myTeamMemberIds(uid)).filter((id) => id !== String(uid));
    const [assigned, reviews, team] = await Promise.all([
      populateTask(Task.find({ Assignee: uid, ...st }).sort({ DueDate: 1, Order: 1 })).lean(),
      populateTask(Task.find({ Reviewer: uid, ReviewStatus: 'Pending' }).sort({ updatedAt: -1 })).lean(),
      teamIds.length ? populateTask(Task.find({ Assignee: { $in: teamIds }, ...st }).sort({ DueDate: 1 })).limit(300).lean() : [],
    ]);
    res.send({ assigned, reviews, team, doneStatuses: done });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load your tasks' });
  }
};

export const getTask = async (req, res) => {
  try {
    const task = await populateTask(Task.findById(req.params.id)).lean();
    if (!task || !(await canSeeProject(req, task.Project._id))) return res.status(404).send({ message: 'Task not found' });
    const comments = await TaskComment.find({ Task: task._id }).sort({ createdAt: 1 }).lean();
    res.send({ task, comments });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load task' });
  }
};

export const createTask = async (req, res) => {
  try {
    const { Project: projectId } = req.body;
    if (!(await canSeeProject(req, projectId))) return res.status(404).send({ message: 'Project not found' });
    if (!req.body.Title) return res.status(400).send({ message: 'Title is required' });

    const project = await Project.findByIdAndUpdate(projectId, { $inc: { TaskSeq: 1 } }, { new: true });
    const body = sanitize(req.body);
    const Status = body.Status || 'todo';
    const last = await Task.findOne({ Project: projectId, Status }).sort({ Order: -1 }).lean();
    const done = await doneStatuses();

    const task = await Task.create({
      ...body,
      Status,
      Project: projectId,
      Key: `${project.Code}-${project.TaskSeq}`,
      Reporter: actorOf(req),
      Order: (last?.Order || 0) + 1,
      CompletedAt: done.includes(Status) ? new Date() : null,
    });
    const full = await populateTask(Task.findById(task._id)).lean();
    logActivity(req, { Module: 'tasks', Action: 'created', Entity: 'Task', EntityId: task._id, Project: projectId, Message: `created ${task.Key} "${task.Title}"${full.Assignee ? ` for ${nameOf(full.Assignee)}` : ''}` });
    if (notMe(req, full.Assignee?._id)) notify(full.Assignee._id, { type: 'task', title: `New task ${task.Key}`, body: `${req.user.Name} assigned you "${task.Title}"`, link: taskLink(full) });
    res.send({ message: 'Task created', task: full });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to create task' });
  }
};

export const updateTask = async (req, res) => {
  try {
    const before = await populateTask(Task.findById(req.params.id)).lean();
    if (!before || !(await canSeeProject(req, before.Project._id))) return res.status(404).send({ message: 'Task not found' });
    const body = sanitize(req.body);
    const done = await doneStatuses();

    if (body.Status && body.Status !== before.Status) {
      body.CompletedAt = done.includes(body.Status) ? new Date() : null;
    }
    const task = await populateTask(Task.findByIdAndUpdate(req.params.id, { $set: body }, { new: true })).lean();

    // human-readable trail
    const notes = [];
    if (body.Status && body.Status !== before.Status) notes.push(`changed status ${await labelOf('task_status', before.Status)} → ${await labelOf('task_status', body.Status)}`);
    if ('Assignee' in body && String(body.Assignee || '') !== String(before.Assignee?._id || '')) {
      notes.push(`assigned to ${nameOf(task.Assignee)}`);
      if (notMe(req, task.Assignee?._id)) notify(task.Assignee._id, { type: 'task', title: `Task ${task.Key} assigned to you`, body: `${req.user.Name}: "${task.Title}"`, link: taskLink(task) });
    }
    if (body.Priority && body.Priority !== before.Priority) notes.push(`set priority ${await labelOf('priority', body.Priority)}`);
    if (body.DueDate !== undefined && String(new Date(body.DueDate || 0)) !== String(new Date(before.DueDate || 0))) notes.push(`changed due date`);
    for (const n of notes) {
      systemNote(req, task, n);
      logActivity(req, { Module: 'tasks', Action: 'updated', Entity: 'Task', EntityId: task._id, Project: task.Project._id, Message: `${task.Key}: ${n}` });
    }
    res.send({ message: 'Task updated', task });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to update task' });
  }
};

// Kanban drag & drop. body: { Status, orderedIds: [ids of that column in new order] }
export const moveTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task || !(await canSeeProject(req, task.Project))) return res.status(404).send({ message: 'Task not found' });
    const { Status, orderedIds = [] } = req.body;
    const done = await doneStatuses();
    const from = task.Status;

    if (Status && Status !== from) {
      task.Status = Status;
      task.CompletedAt = done.includes(Status) ? new Date() : null;
      await task.save();
      const n = `moved ${await labelOf('task_status', from)} → ${await labelOf('task_status', Status)}`;
      systemNote(req, task, n);
      logActivity(req, { Module: 'tasks', Action: 'moved', Entity: 'Task', EntityId: task._id, Project: task.Project, Message: `${task.Key}: ${n}` });
    }
    const ops = orderedIds.filter(isId).map((id, i) => ({ updateOne: { filter: { _id: id, Project: task.Project }, update: { $set: { Order: i + 1 } } } }));
    if (ops.length) await Task.bulkWrite(ops);
    res.send({ message: 'Moved' });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to move task' });
  }
};

export const deleteTask = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task || !(await canSeeProject(req, task.Project))) return res.status(404).send({ message: 'Task not found' });
    await TaskComment.deleteMany({ Task: task._id });
    await task.deleteOne();
    logActivity(req, { Module: 'tasks', Action: 'deleted', Entity: 'Task', EntityId: task._id, Project: task.Project, Message: `deleted ${task.Key} "${task.Title}"` });
    res.send({ message: 'Task deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to delete task' });
  }
};

// ── Review workflow ──
// body: { decision: 'request' | 'approve' | 'changes', Reviewer?, Body? }
export const reviewTask = async (req, res) => {
  try {
    const task = await populateTask(Task.findById(req.params.id));
    if (!task || !(await canSeeProject(req, task.Project._id))) return res.status(404).send({ message: 'Task not found' });
    const { decision, Body = '' } = req.body;
    const uid = String(req.user.id);
    const statuses = (await Lookup.find({ Category: 'task_status' }).lean()).map((s) => s.Value);
    const done = await doneStatuses();

    if (decision === 'request') {
      const reviewerId = req.body.Reviewer || task.Reviewer?._id;
      if (!reviewerId) return res.status(400).send({ message: 'Choose a reviewer' });
      task.Reviewer = reviewerId;
      task.ReviewStatus = 'Pending';
      if (statuses.includes('in_review')) task.Status = 'in_review';
      await task.save();
      await task.populate('Reviewer', EMP);
      await TaskComment.create({ Task: task._id, Project: task.Project._id, Author: actorOf(req), Kind: 'review', Body: Body || `requested review from ${nameOf(task.Reviewer)}` });
      if (notMe(req, task.Reviewer?._id)) notify(task.Reviewer._id, { type: 'review', title: `Review requested · ${task.Key}`, body: `${req.user.Name} asked you to review "${task.Title}"`, link: taskLink(task) });
      logActivity(req, { Module: 'tasks', Action: 'review_requested', Entity: 'Task', EntityId: task._id, Project: task.Project._id, Message: `${task.Key}: review requested from ${nameOf(task.Reviewer)}` });
    } else if (decision === 'approve' || decision === 'changes') {
      const leadIds = await myTeamMemberIds(uid);
      const allowed = req.can('tasks', 'review') && (String(task.Reviewer?._id) === uid || req.can('tasks', 'view_all') || leadIds.includes(String(task.Assignee?._id)));
      if (!allowed) return res.status(403).send({ message: 'Only the reviewer or the team lead can review this task' });

      const approve = decision === 'approve';
      task.ReviewStatus = approve ? 'Approved' : 'Changes_Requested';
      const target = approve ? done[0] : statuses.includes('in_progress') ? 'in_progress' : task.Status;
      if (target && target !== task.Status) {
        task.Status = target;
        task.CompletedAt = done.includes(target) ? new Date() : null;
      }
      await task.save();
      await TaskComment.create({
        Task: task._id, Project: task.Project._id, Author: actorOf(req), Kind: 'review',
        ReviewDecision: approve ? 'Approved' : 'Changes_Requested',
        Body: Body || (approve ? 'Approved ✔' : 'Changes requested'),
      });
      if (notMe(req, task.Assignee?._id)) notify(task.Assignee._id, { type: approve ? 'success' : 'warning', title: `${task.Key} ${approve ? 'approved' : 'needs changes'}`, body: Body || `${req.user.Name} reviewed "${task.Title}"`, link: taskLink(task) });
      logActivity(req, { Module: 'tasks', Action: approve ? 'review_approved' : 'review_changes', Entity: 'Task', EntityId: task._id, Project: task.Project._id, Message: `${task.Key}: ${approve ? 'approved' : 'changes requested'}` });
    } else {
      return res.status(400).send({ message: 'Unknown review action' });
    }
    const full = await populateTask(Task.findById(task._id)).lean();
    res.send({ message: 'Review saved', task: full });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to save review' });
  }
};

// ── Comments ──
export const addComment = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id).lean();
    if (!task || !(await canSeeProject(req, task.Project))) return res.status(404).send({ message: 'Task not found' });
    if (!String(req.body.Body || '').trim()) return res.status(400).send({ message: 'Comment is empty' });
    const comment = await TaskComment.create({ Task: task._id, Project: task.Project, Author: actorOf(req), Body: req.body.Body.trim(), Kind: 'comment' });
    logActivity(req, { Module: 'tasks', Action: 'commented', Entity: 'Task', EntityId: task._id, Project: task.Project, Message: `commented on ${task.Key}` });
    notifyMentions(comment.Body, { senderId: req.user.id, senderName: req.user.Name, title: `${req.user.Name} mentioned you on ${task.Key}`, link: taskLink(task) }).catch(() => {});
    [task.Assignee, task.Reviewer].filter((id) => notMe(req, id)).forEach((id) => notify(id, { type: 'comment', title: `New comment on ${task.Key}`, body: `${req.user.Name}: ${comment.Body.slice(0, 80)}`, link: taskLink(task) }));
    res.send({ message: 'Comment added', comment });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to add comment' });
  }
};

export const deleteComment = async (req, res) => {
  try {
    const c = await TaskComment.findById(req.params.commentId);
    if (!c) return res.status(404).send({ message: 'Comment not found' });
    if (c.Author?.id !== String(req.user.id) && !req.can('tasks', 'delete')) return res.status(403).send({ message: 'You can delete only your own comments' });
    await c.deleteOne();
    res.send({ message: 'Comment deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to delete comment' });
  }
};

// ── Attachments ──
export const uploadAttachments = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task || !(await canSeeProject(req, task.Project))) return res.status(404).send({ message: 'Task not found' });
    if (!req.files?.length) return res.status(400).send({ message: 'No files' });
    const paths = await Saveimages(req.files, 'Tasks');
    task.Attachments.push(...paths);
    await task.save();
    systemNote(req, task, `attached ${paths.length} file(s)`);
    res.send({ message: 'Uploaded', Attachments: task.Attachments });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Upload failed' });
  }
};

export const removeAttachment = async (req, res) => {
  try {
    const task = await Task.findById(req.params.id);
    if (!task || !(await canSeeProject(req, task.Project))) return res.status(404).send({ message: 'Task not found' });
    task.Attachments = task.Attachments.filter((a) => a !== req.body.path);
    await task.save();
    res.send({ message: 'Removed', Attachments: task.Attachments });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed' });
  }
};
