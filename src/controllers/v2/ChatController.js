import mongoose from 'mongoose';
import ChatMessage from '../../models/v2/ChatModel.js';
import Project from '../../models/v2/ProjectModel.js';
import Team from '../../models/v2/TeamModel.js';
import { Employee } from '../../models/EmployeeModel.js';
import { projectScope } from '../../services/v2/scopeService.js';
import { canUseChannel, dmChannel } from '../../services/v2/chatAccess.js';
import { emitToChannel, presenceSnapshot } from '../../socket/index.js';
import { actorOf } from '../../services/v2/activityService.js';
import { Saveimages } from '../../services/Imageservice.js';
import { notifyMentions } from '../../services/v2/mentions.js';

const isId = (v) => mongoose.isValidObjectId(v);

// Sidebar list of channels with unread counts + last message
export const channels = async (req, res) => {
  try {
    const uid = String(req.user.id);
    const scope = await projectScope(req);
    const [projects, teams] = await Promise.all([
      Project.find({ ...scope, Status: { $ne: 'Archived' } }).select('Name Code Color').lean(),
      isId(uid) ? Team.find({ $or: [{ Lead: uid }, { Members: uid }], Status: 'Active' }).select('Name Color').lean() : [],
    ]);

    const dmKeys = await ChatMessage.distinct('Channel', { Channel: { $regex: `^dm:.*${uid}` } });
    const dmPeerIds = dmKeys.map((k) => k.slice(3).split('_').find((x) => x !== uid)).filter(isId);
    const peers = await Employee.find({ _id: { $in: dmPeerIds } }).select('First_Name Last_Name Image').lean();
    const peerMap = Object.fromEntries(peers.map((p) => [String(p._id), p]));

    const list = [
      { key: 'general', name: 'General', type: 'general', color: '#00bbf9' },
      ...teams.map((t) => ({ key: `team:${t._id}`, name: t.Name, type: 'team', color: t.Color })),
      ...projects.map((p) => ({ key: `project:${p._id}`, name: `${p.Code} · ${p.Name}`, type: 'project', color: p.Color })),
      ...dmKeys.map((k) => {
        const peerId = k.slice(3).split('_').find((x) => x !== uid);
        const p = peerMap[peerId];
        return { key: k, name: p ? `${p.First_Name} ${p.Last_Name || ''}`.trim() : 'Direct message', type: 'dm', peerId, image: p?.Image?.[0] };
      }),
    ];

    const keys = list.map((c) => c.key);
    const [unread, last] = await Promise.all([
      ChatMessage.aggregate([
        { $match: { Channel: { $in: keys }, 'Sender.id': { $ne: uid }, ReadBy: { $ne: uid } } },
        { $group: { _id: '$Channel', n: { $sum: 1 } } },
      ]),
      ChatMessage.aggregate([
        { $match: { Channel: { $in: keys } } },
        { $sort: { createdAt: -1 } },
        { $group: { _id: '$Channel', Body: { $first: '$Body' }, Sender: { $first: '$Sender.Name' }, at: { $first: '$createdAt' } } },
      ]),
    ]);
    const U = Object.fromEntries(unread.map((u) => [u._id, u.n]));
    const LST = Object.fromEntries(last.map((l) => [l._id, l]));
    res.send({ channels: list.map((c) => ({ ...c, unread: U[c.key] || 0, last: LST[c.key] || null })) });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load channels' });
  }
};

// GET /v2/chat/messages?channel=..&after=ISO  (polling)  or  &before=ISO (older history)
export const messages = async (req, res) => {
  try {
    const { channel, after, before } = req.query;
    if (!channel || !(await canUseChannel(req, channel))) return res.status(403).send({ message: 'No access to this chat' });
    const filter = { Channel: channel };
    if (after) filter.createdAt = { $gt: new Date(after) };
    if (before) filter.createdAt = { $lt: new Date(before) };
    const rows = await ChatMessage.find(filter).sort({ createdAt: after ? 1 : -1 }).limit(after ? 200 : 50).lean();
    const list = after ? rows : rows.reverse();
    // mark as read + tell the others (read receipts)
    const r = await ChatMessage.updateMany({ Channel: channel, ReadBy: { $ne: String(req.user.id) } }, { $addToSet: { ReadBy: String(req.user.id) } });
    if (r.modifiedCount) emitToChannel(channel, 'chat:read', { channel, userId: String(req.user.id), at: new Date() });
    res.send({ messages: list });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load messages' });
  }
};

export const send = async (req, res) => {
  try {
    const { channel } = req.body;
    if (!channel || !(await canUseChannel(req, channel))) return res.status(403).send({ message: 'No access to this chat' });
    const Body = String(req.body.Body || '').trim();
    let Attachments = [];
    if (req.files?.length) Attachments = await Saveimages(req.files, 'Chat');
    if (!Body && !Attachments.length) return res.status(400).send({ message: 'Message is empty' });
    let ReplyTo;
    if (req.body.ReplyTo && isId(req.body.ReplyTo)) {
      const q = await ChatMessage.findOne({ _id: req.body.ReplyTo, Channel: channel }).lean();
      if (q) ReplyTo = { id: String(q._id), Name: q.Sender?.Name, Body: (q.Body || (q.Attachments?.length ? '📎 attachment' : '')).slice(0, 140) };
    }
    const msg = await ChatMessage.create({ Channel: channel, Sender: actorOf(req), Body, Attachments, ReplyTo, ReadBy: [String(req.user.id)] });
    emitToChannel(channel, 'chat:new', msg.toObject());
    notifyMentions(Body, { senderId: req.user.id, senderName: req.user.Name, title: `${req.user.Name} mentioned you in chat`, link: '/dashboard/team-chat' }).catch(() => {});
    res.send({ message: 'Sent', chat: msg });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to send' });
  }
};

export const startDm = async (req, res) => {
  const peer = req.body.peerId;
  if (!isId(peer) || String(peer) === String(req.user.id)) return res.status(400).send({ message: 'Choose someone else' });
  res.send({ channel: dmChannel(req.user.id, peer) });
};

export const editMessage = async (req, res) => {
  const msg = await ChatMessage.findById(req.params.id);
  if (!msg || msg.Sender.id !== String(req.user.id)) return res.status(403).send({ message: 'You can edit only your messages' });
  msg.Body = String(req.body.Body || '').trim();
  msg.Edited = true;
  await msg.save();
  emitToChannel(msg.Channel, 'chat:edit', msg.toObject());
  res.send({ message: 'Edited', chat: msg });
};

export const deleteMessage = async (req, res) => {
  const msg = await ChatMessage.findById(req.params.id);
  if (!msg) return res.status(404).send({ message: 'Not found' });
  if (msg.Sender.id !== String(req.user.id) && req.user.RoleKey !== 'SuperAdmin') return res.status(403).send({ message: 'You can delete only your messages' });
  await msg.deleteOne();
  emitToChannel(msg.Channel, 'chat:delete', { _id: String(msg._id), Channel: msg.Channel });
  res.send({ message: 'Deleted' });
};

export const unreadTotal = async (req, res) => {
  try {
    const uid = String(req.user.id);
    const scope = await projectScope(req);
    const projects = await Project.distinct('_id', scope);
    const teams = isId(uid) ? await Team.distinct('_id', { $or: [{ Lead: uid }, { Members: uid }] }) : [];
    const keys = ['general', ...projects.map((p) => `project:${p}`), ...teams.map((t) => `team:${t}`)];
    const n = await ChatMessage.countDocuments({
      $or: [{ Channel: { $in: keys } }, { Channel: { $regex: `^dm:.*${uid}` } }],
      'Sender.id': { $ne: uid },
      ReadBy: { $ne: uid },
    });
    res.send({ unread: n });
  } catch (err) {
    res.send({ unread: 0 });
  }
};

export const markRead = async (req, res) => {
  const { channel } = req.body;
  if (!channel || !(await canUseChannel(req, channel))) return res.status(403).send({ message: 'No access' });
  const r = await ChatMessage.updateMany({ Channel: channel, ReadBy: { $ne: String(req.user.id) } }, { $addToSet: { ReadBy: String(req.user.id) } });
  if (r.modifiedCount) emitToChannel(channel, 'chat:read', { channel, userId: String(req.user.id), at: new Date() });
  res.send({ ok: true });
};

// Toggle an emoji reaction
export const react = async (req, res) => {
  try {
    const msg = await ChatMessage.findById(req.params.id);
    if (!msg || !(await canUseChannel(req, msg.Channel))) return res.status(404).send({ message: 'Message not found' });
    const emoji = String(req.body.Emoji || '').slice(0, 8);
    if (!emoji) return res.status(400).send({ message: 'Emoji required' });
    const uid = String(req.user.id);
    const r = msg.Reactions.find((x) => x.Emoji === emoji);
    if (!r) msg.Reactions.push({ Emoji: emoji, By: [uid] });
    else if (r.By.includes(uid)) r.By = r.By.filter((x) => x !== uid);
    else r.By.push(uid);
    msg.Reactions = msg.Reactions.filter((x) => x.By.length);
    await msg.save();
    emitToChannel(msg.Channel, 'chat:edit', msg.toObject());
    res.send({ chat: msg });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to react' });
  }
};

// People you can message, with online / last-seen info and an existing DM key
export const directory = async (req, res) => {
  try {
    const uid = String(req.user.id);
    const people = await Employee.find(isId(uid) ? { Status: 'Active', _id: { $ne: uid } } : { Status: 'Active' })
      .select('First_Name Last_Name Image Designation Department Role').populate('Department', 'Name Color').sort({ First_Name: 1 }).lean();
    const { online, lastSeen } = presenceSnapshot();
    res.send({ people: people.map((p) => ({ ...p, channel: dmChannel(uid, p._id), online: online.includes(String(p._id)), lastSeen: lastSeen[String(p._id)] || null })) });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load people' });
  }
};
