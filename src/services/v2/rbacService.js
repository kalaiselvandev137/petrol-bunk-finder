import Role from '../../models/v2/RoleModel.js';
import { SUPER_ADMIN } from '../../config/permissions.js';

// Small in-memory cache so every request doesn't hit Mongo for the role.
const TTL = 30 * 1000;
const cache = new Map(); // key -> { role, at }

export const getRole = async (key) => {
  if (!key) return null;
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL) return hit.role;
  const role = await Role.findOne({ Key: key }).lean();
  cache.set(key, { role, at: Date.now() });
  return role;
};

export const clearRoleCache = () => cache.clear();

export const isSuperAdmin = (roleKey) => roleKey === SUPER_ADMIN;

export const hasPermission = (role, module, action = 'view') => {
  if (!role) return false;
  if (role.Key === SUPER_ADMIN) return true;
  if (role.Status === 'Inactive') return false;
  const p = (role.Permissions || []).find((x) => x.Module === module);
  return !!p && p.Actions.includes(action);
};

// { borrowers: ['view','edit'], ... } — sent to the frontend
export const permissionMap = (role, modules) => {
  const map = {};
  if (!role) return map;
  if (role.Key === SUPER_ADMIN) {
    modules.forEach((m) => (map[m.key] = [...m.actions]));
    return map;
  }
  (role.Permissions || []).forEach((p) => (map[p.Module] = [...p.Actions]));
  return map;
};

// What legacy (v1) role name a v2 role behaves as
export const effectiveLegacyRole = (role, fallback) => {
  if (!role) return fallback;
  if (role.Key === SUPER_ADMIN) return 'Admin';
  if (role.BaseAccess && role.BaseAccess !== 'None') return role.BaseAccess;
  return role.Key;
};
