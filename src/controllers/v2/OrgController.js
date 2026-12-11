import mongoose from 'mongoose';
import Department from '../../models/v2/DepartmentModel.js';
import Team from '../../models/v2/TeamModel.js';
import Role from '../../models/v2/RoleModel.js';
import { Employee } from '../../models/EmployeeModel.js';
import { logActivity } from '../../services/v2/activityService.js';

const EMP_LITE = 'First_Name Last_Name Email Image Role Designation Status Department Team Mobilenumber Reports_To Joining_Date';

// ── Departments ──
export const listDepartments = async (req, res) => {
  const depts = await Department.find().populate('Head', 'First_Name Last_Name Image').sort({ Name: 1 }).lean();
  const emp = await Employee.aggregate([{ $group: { _id: '$Department', n: { $sum: 1 } } }]);
  const tm = await Team.aggregate([{ $group: { _id: '$Department', n: { $sum: 1 } } }]);
  const e = Object.fromEntries(emp.map((x) => [String(x._id), x.n]));
  const t = Object.fromEntries(tm.map((x) => [String(x._id), x.n]));
  res.send({ departments: depts.map((d) => ({ ...d, EmployeeCount: e[String(d._id)] || 0, TeamCount: t[String(d._id)] || 0 })) });
};

export const saveDepartment = async (req, res) => {
  try {
    const { _id, ...body } = req.body;
    if (!body.Name) return res.status(400).send({ message: 'Name is required' });
    if (body.Head === '') body.Head = null;
    const dept = req.params.id
      ? await Department.findByIdAndUpdate(req.params.id, { $set: body }, { new: true })
      : await Department.create(body);
    logActivity(req, { Module: 'org_structure', Action: req.params.id ? 'updated' : 'created', Entity: 'Department', EntityId: dept._id, Message: `${req.params.id ? 'Updated' : 'Created'} department ${dept.Name}` });
    res.send({ message: 'Department saved', department: dept });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to save department' });
  }
};

export const deleteDepartment = async (req, res) => {
  try {
    const used = (await Employee.countDocuments({ Department: req.params.id })) + (await Team.countDocuments({ Department: req.params.id }));
    if (used) return res.status(400).send({ message: 'Department still has employees or teams' });
    await Department.findByIdAndDelete(req.params.id);
    res.send({ message: 'Department deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to delete department' });
  }
};

// ── Teams ──
export const listTeams = async (req, res) => {
  const filter = {};
  if (req.query.department) filter.Department = req.query.department;
  if (req.query.mine) filter.$or = [{ Lead: req.user.id }, { Members: req.user.id }];
  const teams = await Team.find(filter)
    .populate('Department', 'Name Color')
    .populate('Lead', EMP_LITE)
    .populate('Members', EMP_LITE)
    .sort({ Name: 1 })
    .lean();
  res.send({ teams });
};

export const saveTeam = async (req, res) => {
  try {
    const { _id, ...body } = req.body;
    if (!body.Name) return res.status(400).send({ message: 'Team name is required' });
    ['Lead', 'Department'].forEach((k) => body[k] === '' && (body[k] = null));
    body.Members = [...new Set((body.Members || []).map(String))];
    const team = req.params.id
      ? await Team.findByIdAndUpdate(req.params.id, { $set: body }, { new: true })
      : await Team.create(body);

    // keep Employee.Team in sync for members & lead
    const ids = [...body.Members, body.Lead].filter(Boolean);
    if (ids.length) await Employee.updateMany({ _id: { $in: ids } }, { $set: { Team: team._id, ...(team.Department ? { Department: team.Department } : {}) } });

    logActivity(req, { Module: 'org_structure', Action: req.params.id ? 'updated' : 'created', Entity: 'Team', EntityId: team._id, Message: `${req.params.id ? 'Updated' : 'Created'} team ${team.Name}` });
    res.send({ message: 'Team saved', team });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to save team' });
  }
};

export const deleteTeam = async (req, res) => {
  try {
    await Team.findByIdAndDelete(req.params.id);
    await Employee.updateMany({ Team: req.params.id }, { $unset: { Team: 1 } });
    res.send({ message: 'Team deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to delete team' });
  }
};

// ── People picker (any logged-in user — used by assignee / member dropdowns) ──
export const people = async (req, res) => {
  try {
    const filter = { Status: 'Active' };
    if (req.query.department && mongoose.isValidObjectId(req.query.department)) filter.Department = req.query.department;
    if (req.query.team && mongoose.isValidObjectId(req.query.team)) filter.Team = req.query.team;
    if (req.query.role) filter.Role = { $in: String(req.query.role).split(',') };
    if (req.query.q) filter.$or = ['First_Name', 'Last_Name', 'Email'].map((f) => ({ [f]: { $regex: req.query.q, $options: 'i' } }));
    const list = await Employee.find(filter).select(EMP_LITE).populate('Department', 'Name Color').populate('Team', 'Name Color').sort({ First_Name: 1 }).limit(500).lean();
    const roles = Object.fromEntries((await Role.find().select('Key Name Color').lean()).map((r) => [r.Key, r]));
    res.send({ people: list.map((p) => ({ ...p, RoleName: roles[p.Role]?.Name || p.Role, RoleColor: roles[p.Role]?.Color })) });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load people' });
  }
};

// Org overview: departments → teams → people
export const orgChart = async (req, res) => {
  const [departments, teams, employees] = await Promise.all([
    Department.find({ Status: 'Active' }).lean(),
    Team.find({ Status: 'Active' }).populate('Lead', EMP_LITE).populate('Members', EMP_LITE).lean(),
    Employee.find({ Status: 'Active' }).select(EMP_LITE).lean(),
  ]);
  res.send({ departments, teams, employees });
};
