import jwt from 'jsonwebtoken';
import { getRole, hasPermission, effectiveLegacyRole } from '../services/v2/rbacService.js';
import { sessionProblem } from '../services/v2/sessionGuard.js';

// v2 permission guard:  permit('projects', 'create')
// Pass an array to allow any of several: permit('tasks', ['edit','review'])
// permit() with no module = any logged-in user.
const permit = (module, action = 'view') => async (req, res, next) => {
  try {
    const header = req.headers.authorization;
    if (!header) return res.status(401).send({ message: 'Not logged in' });
    let user;
    try {
      user = jwt.verify(header.split(' ')[1], process.env.TOKENSECRET);
    } catch {
      return res.status(401).send({ message: 'Session expired, please log in again' });
    }

    const gone = await sessionProblem(user);
    if (gone) return res.status(401).send({ message: gone });

    const roleKey = user.RoleKey || user.Role;
    const role = await getRole(roleKey);
    if (role && role.Status === 'Inactive') return res.status(403).send({ message: 'Your role is inactive' });

    req.user = { ...user, RoleKey: roleKey, Role: effectiveLegacyRole(role, user.Role), RoleDoc: role };
    req.can = (m, a = 'view') => hasPermission(role, m, a);

    if (!module) return next();
    const actions = Array.isArray(action) ? action : [action];
    if (actions.some((a) => hasPermission(role, module, a))) return next();
    return res.status(403).send({ message: `No permission: ${module}.${actions.join('/')}` });
  } catch (err) {
    console.error('permit error:', err);
    return res.status(500).send({ message: 'Server error' });
  }
};

export default permit;
