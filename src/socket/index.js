// ─────────────────────────────────────────────────────────────
// v2.1 — real-time layer (socket.io)
// Rooms:  user:<id>   → personal notifications, DMs
//         chat:<key>  → general / team:<id> / project:<id>
// ─────────────────────────────────────────────────────────────
import { Server } from 'socket.io';
import jwt from 'jsonwebtoken';
import { getRole, hasPermission, effectiveLegacyRole } from '../services/v2/rbacService.js';
import { canUseChannel, channelKeysFor } from '../services/v2/chatAccess.js';
import { sessionProblem } from '../services/v2/sessionGuard.js';
import UserNotification from '../models/v2/NotificationModel.js';

let io = null;
const online = new Map(); // userId -> open socket count
const lastSeen = {}; // userId -> ISO time they went offline

const onlineList = () => [...online.keys()];
const presence = () => ({ online: onlineList(), lastSeen });
export const presenceSnapshot = presence;

export const initSocket = (httpServer, origins = []) => {
  io = new Server(httpServer, { cors: { origin: origins, credentials: true } });

  // Same JWT as the REST API
  io.use(async (socket, next) => {
    let user;
    try {
      user = jwt.verify(socket.handshake.auth?.token, process.env.TOKENSECRET);
    } catch (e) {
      return next(new Error(e?.name === 'TokenExpiredError' ? 'Token expired' : 'Unauthorized'));
    }
    try {
      // "log out from all devices" / password change must also stop old tokens from going online
      if (await sessionProblem(user)) return next(new Error('Unauthorized'));
      const roleKey = user.RoleKey || user.Role;
      const role = await getRole(roleKey);
      if (role && role.Status === 'Inactive') return next(new Error('Role inactive'));
      socket.data.req = {
        user: { ...user, id: String(user.id), RoleKey: roleKey, Role: effectiveLegacyRole(role, user.Role) },
        can: (m, a = 'view') => hasPermission(role, m, a),
      };
      next();
    } catch (e) {
      // database hiccup etc. — not an auth failure, so the client just retries instead of logging out
      console.error('socket auth failed', e.message);
      next(new Error('Server error'));
    }
  });

  io.on('connection', async (socket) => {
    const req = socket.data.req;
    const uid = req.user.id;

    socket.join(`user:${uid}`);
    online.set(uid, (online.get(uid) || 0) + 1);
    io.emit('presence', presence());

    const syncRooms = async () => {
      try {
        if (!req.can('team_chat', 'view')) return;
        const keys = await channelKeysFor(req);
        keys.forEach((k) => (k.startsWith('dm:') ? null : socket.join(`chat:${k}`)));
      } catch (e) {
        console.error('socket room sync failed', e.message);
      }
    };
    await syncRooms();

    socket.on('chat:sync', syncRooms); // after joining a new team / project
    socket.on('chat:join', async (channel, ack) => {
      const ok = await canUseChannel(req, channel).catch(() => false);
      if (ok && !channel.startsWith('dm:')) socket.join(`chat:${channel}`);
      ack?.({ ok });
    });
    socket.on('chat:typing', async ({ channel } = {}) => {
      if (!channel) return;
      const payload = { channel, id: uid, Name: req.user.Name };
      if (channel.startsWith('dm:')) {
        channel.slice(3).split('_').filter((x) => x !== uid).forEach((id) => io.to(`user:${id}`).emit('chat:typing', payload));
      } else socket.to(`chat:${channel}`).emit('chat:typing', payload);
    });

    socket.on('disconnect', () => {
      const n = (online.get(uid) || 1) - 1;
      if (n <= 0) { online.delete(uid); lastSeen[uid] = new Date().toISOString(); } else online.set(uid, n);
      io.emit('presence', presence());
    });
  });

  console.log('✔ Socket.io ready');
  return io;
};

export const getIO = () => io;

export const emitToUser = (userId, event, payload) => {
  if (io && userId) io.to(`user:${String(userId)}`).emit(event, payload);
};

// Chat channels: DMs go to both people's personal rooms, others to the channel room
export const emitToChannel = (channel, event, payload) => {
  if (!io) return;
  if (channel.startsWith('dm:')) channel.slice(3).split('_').forEach((id) => io.to(`user:${id}`).emit(event, payload));
  else io.to(`chat:${channel}`).emit(event, payload);
};

// Toast-style notification: { title, body, link, type } — saved for the bell, then pushed live
export const notify = (userIds, n) => {
  [].concat(userIds).filter(Boolean).map(String).forEach(async (id) => {
    try {
      const doc = await UserNotification.create({ User: id, Type: n.type, Title: n.title, Body: n.body, Link: n.link });
      emitToUser(id, 'notify', { ...n, _id: String(doc._id), at: doc.createdAt });
    } catch {
      emitToUser(id, 'notify', { ...n, at: new Date() });
    }
  });
};


export const broadcast = (event, payload) => io?.emit(event, payload);
