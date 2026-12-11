import Role from '../../models/v2/RoleModel.js';
import Menu from '../../models/v2/MenuModel.js';
import Team from '../../models/v2/TeamModel.js';
import Admin from '../../models/AdminModel.js';
import { Employee } from '../../models/EmployeeModel.js';
import { MODULES, ACTION_LABELS, SUPER_ADMIN, MODULE_KEYS } from '../../config/permissions.js';
import { permissionMap, clearRoleCache, hasPermission } from '../../services/v2/rbacService.js';
import { logActivity } from '../../services/v2/activityService.js';

// ── Shape the sidebar for this person ──
// 1. One "Dashboard" item that opens the role's own home page
//    (Software Team Lead → Software Dashboard, HR → HR Dashboard, Sales Man → Sales Dashboard…)
// 2. Company items people can only read (Holidays, Announcements) move to a small "Company"
//    section instead of showing a whole "HR" section to non-HR staff.
const personaliseMenu = (items, role) => {
  let list = items.map((m) => ({ ...m }));
  const home = role?.HomePath;
  const generic = list.find((m) => m.Path === '/dashboard/adminhome');
  const homeItem = home && list.find((m) => m.Path === home);
  if (home && home !== '/dashboard/adminhome' && homeItem) {
    if (generic) {
      Object.assign(generic, { Path: home, Icon: homeItem.Icon, Label: 'Dashboard' });
      list = list.filter((m) => m !== homeItem);
    } else {
      Object.assign(homeItem, { Label: 'Dashboard', Section: list[0]?.Section || 'Overview', Order: -1 });
    }
  }
  const readOnly = [['holidays', '/dashboard/hr/holidays'], ['announcements', '/dashboard/hr/announcements']];
  readOnly.forEach(([mod, path], i) => {
    const it = list.find((m) => m.Path === path);
    if (it && !hasPermission(role, mod, 'create') && !hasPermission(role, mod, 'edit')) {
      it.Section = 'Company';
      it.Order = 55 + i; // just after "My Work"
    }
  });
  return list.sort((a, b) => a.Order - b.Order);
};

// ── Everything the frontend needs after login ──
export const me = async (req, res) => {
  try {
    const role = req.user.RoleDoc;
    const perms = permissionMap(role, MODULES);

    const menus = await Menu.find({ Status: 'Active' }).sort({ Section: 1, Order: 1 }).lean();
    let visible = menus
      .filter((m) => !m.Module || hasPermission(role, m.Module, 'view'))
      .sort((a, b) => a.Order - b.Order);
    visible = personaliseMenu(visible, role);

    let profile = null;
    if (req.user.Source === 'admin') {
      profile = await Admin.findById(req.user.id).select('User_Name Email Role Image').lean();
    } else {
      profile = await Employee.findById(req.user.id)
        .select('First_Name Last_Name Email Image Designation Department Team Reports_To Employee_Code Mobilenumber')
        .populate('Department', 'Name Color').populate('Team', 'Name Color').lean();
    }

    const teams = await Team.find({ $or: [{ Lead: req.user.id }, { Members: req.user.id }], Status: 'Active' })
      .select('Name Color Lead Members').lean();

    res.send({
      user: { id: req.user.id, Name: req.user.Name, Email: req.user.Email, Source: req.user.Source, ...profile },
      role: role ? { Key: role.Key, Name: role.Name, Level: role.Level, Color: role.Color, HomePath: role.HomePath, BaseAccess: role.BaseAccess } : { Key: req.user.RoleKey, Name: req.user.RoleKey },
      isSuperAdmin: req.user.RoleKey === SUPER_ADMIN,
      permissions: perms,
      menus: visible,
      teams: teams.map((t) => ({ ...t, isLead: String(t.Lead) === String(req.user.id) })),
      homePath: role?.HomePath || visible[0]?.Path || '/dashboard/my-profile',
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load access' });
  }
};

export const modules = async (req, res) => res.send({ modules: MODULES, actionLabels: ACTION_LABELS });

export const listRoles = async (req, res) => {
  try {
    const roles = await Role.find().populate('Department', 'Name Color').sort({ Level: 1, Name: 1 }).lean();
    const empCounts = await Employee.aggregate([{ $group: { _id: '$Role', n: { $sum: 1 } } }]);
    const admCounts = await Admin.aggregate([{ $group: { _id: '$Role', n: { $sum: 1 } } }]);
    const count = {};
    [...empCounts, ...admCounts].forEach((c) => (count[c._id] = (count[c._id] || 0) + c.n));
    res.send({ roles: roles.map((r) => ({ ...r, UserCount: count[r.Key] || 0 })) });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load roles' });
  }
};

// Only real modules / actions are stored
const cleanPermissions = (perms = []) =>
  perms
    .filter((p) => MODULE_KEYS.includes(p.Module))
    .map((p) => ({
      Module: p.Module,
      Actions: [...new Set(p.Actions || [])].filter((a) => MODULES.find((m) => m.key === p.Module).actions.includes(a)),
    }))
    .filter((p) => p.Actions.length);

const toKey = (s = '') => s.trim().replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_|_$/g, '');

export const createRole = async (req, res) => {
  try {
    const body = req.body;
    const Key = toKey(body.Key || body.Name);
    if (!Key || !body.Name) return res.status(400).send({ message: 'Role name is required' });
    if (await Role.exists({ Key })) return res.status(400).send({ message: 'A role with this key already exists' });

    const role = await Role.create({ ...body, Key, IsSystem: false, Permissions: cleanPermissions(body.Permissions) });
    clearRoleCache();
    logActivity(req, { Module: 'roles', Action: 'created', Entity: 'Role', EntityId: role._id, Message: `Created role ${role.Name}` });
    res.send({ message: 'Role created', role });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to create role' });
  }
};

export const updateRole = async (req, res) => {
  try {
    const role = await Role.findById(req.params.id);
    if (!role) return res.status(404).send({ message: 'Role not found' });
    const { Key, IsSystem, Permissions, ...rest } = req.body;

    Object.assign(role, rest);
    if (role.Key !== SUPER_ADMIN && Permissions) role.Permissions = cleanPermissions(Permissions);
    if (role.Key === SUPER_ADMIN) role.Status = 'Active'; // can never lock out the master controller
    await role.save();
    clearRoleCache();
    logActivity(req, { Module: 'roles', Action: 'updated', Entity: 'Role', EntityId: role._id, Message: `Updated role ${role.Name}` });
    res.send({ message: 'Role updated', role });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to update role' });
  }
};

export const cloneRole = async (req, res) => {
  try {
    const src = await Role.findById(req.params.id).lean();
    if (!src) return res.status(404).send({ message: 'Role not found' });
    const Name = req.body.Name || `${src.Name} Copy`;
    let Key = toKey(Name);
    let n = 2;
    while (await Role.exists({ Key })) Key = `${toKey(Name)}_${n++}`;
    const { _id, createdAt, updatedAt, __v, ...rest } = src;
    const role = await Role.create({ ...rest, Key, Name, IsSystem: false });
    clearRoleCache();
    res.send({ message: 'Role cloned', role });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to clone role' });
  }
};

export const deleteRole = async (req, res) => {
  try {
    const role = await Role.findById(req.params.id);
    if (!role) return res.status(404).send({ message: 'Role not found' });
    if (role.IsSystem) return res.status(400).send({ message: 'System roles cannot be deleted (you can edit them)' });
    const inUse = (await Employee.countDocuments({ Role: role.Key })) + (await Admin.countDocuments({ Role: role.Key }));
    if (inUse) return res.status(400).send({ message: `${inUse} user(s) still have this role. Move them first.` });
    await role.deleteOne();
    clearRoleCache();
    logActivity(req, { Module: 'roles', Action: 'deleted', Entity: 'Role', EntityId: role._id, Message: `Deleted role ${role.Name}` });
    res.send({ message: 'Role deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to delete role' });
  }
};

// Lightweight list for dropdowns (employee form etc.)
export const roleOptions = async (req, res) => {
  const roles = await Role.find({ Status: 'Active' }).select('Key Name Color Level Department Description').sort({ Level: 1, Name: 1 }).lean();
  res.send({ roles: req.user.RoleKey === SUPER_ADMIN ? roles : roles.filter((r) => r.Key !== SUPER_ADMIN) });
};
