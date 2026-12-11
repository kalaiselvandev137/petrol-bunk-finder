import Admin from '../../models/AdminModel.js';
import { Employee } from '../../models/EmployeeModel.js';

// v2.5 — "log out from all devices" / password change invalidate old tokens.
// Each token carries tv (token version); it must match the account's TokenVersion.
const TTL = 30 * 1000;
const cache = new Map(); // id -> { tv, status, at }

export const currentSession = async (user) => {
  const id = String(user.id);
  const hit = cache.get(id);
  if (hit && Date.now() - hit.at < TTL) return hit;
  const Model = user.Source === 'admin' ? Admin : Employee;
  let doc = await Model.findById(id).select('TokenVersion Status').lean().catch(() => null);
  if (!doc && user.Source !== 'admin') doc = await Admin.findById(id).select('TokenVersion Status').lean().catch(() => null);
  const entry = { tv: doc?.TokenVersion || 0, status: doc?.Status, exists: !!doc, at: Date.now() };
  cache.set(id, entry);
  return entry;
};

export const forgetSession = (id) => cache.delete(String(id));

// returns an error string if the token is no longer valid
export const sessionProblem = async (user) => {
  const s = await currentSession(user);
  if (!s.exists) return null; // unknown source (e.g. old tokens) — let role checks decide
  if (s.status && s.status !== 'Active') return 'Your account is inactive';
  if ((user.tv || 0) !== s.tv) return 'You were logged out. Please log in again.';
  return null;
};
