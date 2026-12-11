import mongoose from 'mongoose';
import Team from '../../models/v2/TeamModel.js';
import { Employee } from '../../models/EmployeeModel.js';

// ids of people I manage: everyone in teams I lead + people who report to me
export const myReportIds = async (uid) => {
  if (!mongoose.isValidObjectId(uid)) return [];
  const [teams, direct] = await Promise.all([Team.find({ Lead: uid }).lean(), Employee.distinct('_id', { Reports_To: uid })]);
  const ids = new Set([...teams.flatMap((t) => [...t.Members.map(String), String(t.Lead)]), ...direct.map(String)]);
  ids.delete(String(uid));
  return [...ids];
};

// employee filter for "mine / team / all" style lists
export const peopleFilter = async (req, module, field = 'Employee') => {
  if (req.can(module, 'view_all')) return {};
  const team = await myReportIds(req.user.id);
  return { [field]: { $in: [req.user.id, ...team].filter((x) => mongoose.isValidObjectId(x)) } };
};

export const isManagerOf = async (uid, empId) => (await myReportIds(uid)).includes(String(empId));
