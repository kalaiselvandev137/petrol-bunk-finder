import { Employee } from '../../models/EmployeeModel.js';
import { notify } from '../../socket/index.js';

// "@Kavi please check" → notify Kavi. Tokens are first names (or First.Last).
export const notifyMentions = async (text, { senderId, senderName, title, link }) => {
  const names = [...new Set([...String(text || '').matchAll(/@([A-Za-z][A-Za-z0-9._]{1,40})/g)].map((m) => m[1].split(/[._]/)[0].toLowerCase()))];
  if (!names.length) return [];
  const people = await Employee.find({ Status: 'Active', First_Name: { $in: names.map((n) => new RegExp(`^${n}$`, 'i')) } }).select('_id').lean();
  const ids = people.map((p) => String(p._id)).filter((id) => id !== String(senderId));
  if (ids.length) notify(ids, { type: 'comment', title: title || `${senderName} mentioned you`, body: String(text).slice(0, 120), link });
  return ids;
};
