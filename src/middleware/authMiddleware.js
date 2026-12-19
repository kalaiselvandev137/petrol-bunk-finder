import jwt from 'jsonwebtoken'
import { getRole, effectiveLegacyRole, isSuperAdmin, hasPermission } from '../services/v2/rbacService.js'
import { sessionProblem } from '../services/v2/sessionGuard.js'

// v2.5 — older (v1) API areas → permission module, so custom roles are limited
// to what their permission matrix allows (view / create / edit / delete).
const LEGACY_MODULES = [
  ['/borrowers', 'borrowers'], ['/dpd-collection', 'dpd_collection'], ['/fieldupdates', 'field_updates'],
  ['/dealervisits', 'field_updates'], ['/dealers', 'dealers'], ['/attendance', 'attendance'],
  ['/dailyupdates', 'daily_updates'], ['/bookings', 'bookings'], ['/settings', 'settings'], ['/tracking', 'emp_tracking'],
]
const ORIGINAL_ROLES = ['Admin', 'Sales_Man', 'SuperAdmin'] // keep v1 behaviour for the original roles
const actionOf = (req) => {
  const p = req.path.toLowerCase()
  if (req.method === 'GET' || /get|list|filter|search|export|report|stat|count|view|fetch|download/.test(p)) return null
  if (req.method === 'DELETE' || /delete|remove/.test(p)) return 'delete'
  if (req.method === 'PUT' || req.method === 'PATCH' || /update|edit|status|approve/.test(p)) return 'edit'
  return 'create'
}

// v1 middleware, upgraded for v2 roles.
// Usage stays the same: authMiddleware(['Admin','Sales_Man'])
// • req.user.RoleKey  → the real v2 role (e.g. "Operation_Head")
// • req.user.Role     → the legacy role it behaves as ("Admin" / "Sales_Man"),
//                       so every existing controller keeps working untouched.
const authMiddleware = (roles = []) => async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization
    if (!authHeader) return res.sendStatus(401)
    const token = authHeader.split(' ')[1]

    let user
    try {
      user = jwt.verify(token, process.env.TOKENSECRET)
    } catch (e) {
      // An expired / invalid token is an authentication problem (401), not a permission one (403).
      // Clients (web + mobile) use 401 to send the user back to the login screen.
      const expired = e?.name === 'TokenExpiredError'
      return res.status(401).send({
        success: false,
        code: expired ? 'TOKEN_EXPIRED' : 'TOKEN_INVALID',
        message: expired ? 'Your session has expired. Please log in again.' : 'Invalid session. Please log in again.',
      })
    }

    const gone = await sessionProblem(user)
    if (gone) return res.status(401).send({ success: false, code: 'SESSION_ENDED', message: gone })

    const roleKey = user.RoleKey || user.Role
    const roleDoc = await getRole(roleKey)
    if (roleDoc && roleDoc.Status === 'Inactive') return res.status(403).send({ success: false, message: 'Your role is inactive' })

    const legacy = effectiveLegacyRole(roleDoc, user.Role)
    req.user = { ...user, RoleKey: roleKey, Role: legacy, RoleDoc: roleDoc }

    if (isSuperAdmin(roleKey)) return next()
    if (!(roles.includes(legacy) || roles.includes(roleKey))) {
      return res.status(403).send({ success: false, message: "You don't have access to this" })
    }

    // fine-grained check for custom roles on write actions
    if (roleDoc && !ORIGINAL_ROLES.includes(roleKey)) {
      const mod = LEGACY_MODULES.find(([prefix]) => req.baseUrl.toLowerCase().startsWith(prefix))?.[1]
      const action = actionOf(req)
      if (mod && action && !hasPermission(roleDoc, mod, action)) {
        return res.status(403).send({ message: `Your role can't ${action} ${mod.replace(/_/g, ' ')}` })
      }
    }
    return next()
  } catch (err) {
    console.log(err)
    return res.sendStatus(500)
  }
}
export default authMiddleware
