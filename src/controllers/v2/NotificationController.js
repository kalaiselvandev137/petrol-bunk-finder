import UserNotification from '../../models/v2/NotificationModel.js';

export const list = async (req, res) => {
  const uid = String(req.user.id);
  const [items, unread] = await Promise.all([
    UserNotification.find({ User: uid }).sort({ createdAt: -1 }).limit(Math.min(Number(req.query.limit) || 30, 100)).lean(),
    UserNotification.countDocuments({ User: uid, Read: false }),
  ]);
  res.send({ items, unread });
};

export const markRead = async (req, res) => {
  const uid = String(req.user.id);
  const filter = req.params.id === 'all' ? { User: uid, Read: false } : { User: uid, _id: req.params.id };
  await UserNotification.updateMany(filter, { $set: { Read: true } });
  res.send({ ok: true });
};

export const clearAll = async (req, res) => {
  await UserNotification.deleteMany({ User: String(req.user.id), Read: true });
  res.send({ ok: true });
};
