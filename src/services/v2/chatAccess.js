import mongoose from 'mongoose';
import Project from '../../models/v2/ProjectModel.js';
import Team from '../../models/v2/TeamModel.js';
import ChatMessage from '../../models/v2/ChatModel.js';
import { projectScope, canSeeProject } from './scopeService.js';

const isId = (v) => mongoose.isValidObjectId(v);
export const dmChannel = (a, b) => `dm:${[String(a), String(b)].sort().join('_')}`;

// Can this user read/write the channel?  (req = { user, can })
export const canUseChannel = async (req, channel) => {
  const uid = String(req.user.id);
  if (!channel) return false;
  if (channel === 'general') return true;
  const [type, id] = channel.split(':');
  if (type === 'project') return canSeeProject(req, id);
  if (type === 'team') {
    if (!isId(id)) return false;
    if (req.user.RoleKey === 'SuperAdmin') return true;
    return !!(await Team.exists({ _id: id, $or: [{ Lead: uid }, { Members: uid }] }));
  }
  if (type === 'dm') return id.split('_').includes(uid);
  return false;
};

// Every channel key the user belongs to (used by sockets to join rooms)
export const channelKeysFor = async (req) => {
  const uid = String(req.user.id);
  const scope = await projectScope(req);
  const [projects, teams, dms] = await Promise.all([
    Project.distinct('_id', { ...scope, Status: { $ne: 'Archived' } }),
    isId(uid) ? Team.distinct('_id', { $or: [{ Lead: uid }, { Members: uid }] }) : [],
    ChatMessage.distinct('Channel', { Channel: { $regex: `^dm:.*${uid}` } }),
  ]);
  return ['general', ...teams.map((t) => `team:${t}`), ...projects.map((p) => `project:${p}`), ...dms];
};
