// v2.5 login — bcrypt passwords, lockout after repeated failures, expiring tokens
import Admin from "../../models/AdminModel.js"
import { Employee } from "../../models/EmployeeModel.js"
import { Createtoken, secondsUntilMidnightIST } from "../../services/tokenservice.js"
import { getRole, effectiveLegacyRole } from "../../services/v2/rbacService.js"
import { verifyPassword, hashPassword, isHashed, encryptPassword } from "../../services/v2/passwordService.js"

const MAX_FAILS = Number(process.env.LOGIN_MAX_FAILS || 5);
const LOCK_MINUTES = Number(process.env.LOGIN_LOCK_MINUTES || 15);
const SECRET_FIELDS = '+Password +FailedLogins +LockedUntil';
const escapeRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

export const findAccount = async (email) => {
  const q = { Email: new RegExp(`^${escapeRe(String(email || '').trim())}$`, 'i') };
  const admin = await Admin.findOne(q).select(SECRET_FIELDS);
  if (admin) return { user: admin, source: 'admin', Model: Admin };
  const emp = await Employee.findOne(q).select(SECRET_FIELDS);
  if (emp) return { user: emp, source: 'employee', Model: Employee };
  return null;
};

export const login = async (req, res) => {
  try {
    const { Email, Password } = req.body;
    if (!Email || !Password) return res.send({ message: "Enter email and password" });

    const found = await findAccount(Email);
    if (!found) return res.send({ message: "Invalid credentials" });
    const { user, source, Model } = found;

    if (user.LockedUntil && user.LockedUntil > new Date()) {
      const mins = Math.ceil((user.LockedUntil - new Date()) / 60000);
      return res.send({ message: `Too many wrong attempts. Try again in ${mins} minute${mins === 1 ? '' : 's'} or reset your password.` });
    }

    const ok = await verifyPassword(Password, user.Password);
    if (!ok) {
      const fails = (user.FailedLogins || 0) + 1;
      const lock = fails >= MAX_FAILS;
      await Model.updateOne({ _id: user._id }, { $set: { FailedLogins: lock ? 0 : fails, ...(lock ? { LockedUntil: new Date(Date.now() + LOCK_MINUTES * 60000) } : {}) } });
      return res.send({ message: lock ? `Account locked for ${LOCK_MINUTES} minutes after ${MAX_FAILS} wrong attempts.` : `Invalid credentials${MAX_FAILS - fails <= 2 ? ` · ${MAX_FAILS - fails} attempt${MAX_FAILS - fails === 1 ? '' : 's'} left` : ''}` });
    }
    if (user.Status !== "Active") return res.send({ message: "Your account is inactive. Contact the administrator." });

    // success: clear counters, upgrade an old plain-text password to a hash
    const $set = { FailedLogins: 0, LastLoginAt: new Date() };
    if (!isHashed(user.Password)) {
      $set.Password = await hashPassword(Password);
      // legacy plain-text employee password → also keep the Super-Admin view copy
      if (source === 'employee') { const enc = encryptPassword(Password); if (enc) $set.Password_Enc = enc; }
    }
    await Model.collection.updateOne({ _id: user._id }, { $set, $unset: { LockedUntil: 1 } });

    const roleKey = user.Role || (source === 'admin' ? 'Admin' : 'Sales_Man');
    const role = await getRole(roleKey);
    if (role && role.Status === "Inactive") return res.send({ message: "Your role is inactive. Contact the administrator." });

    const displayName = user.User_Name || `${user.First_Name}`;
    const legacyRole = effectiveLegacyRole(role, roleKey);
    // The mobile app sends Client: 'mobile' and logs itself out every night at 12 AM (IST),
    // so its token is only valid until then. Web logins keep the normal TOKEN_EXPIRES lifetime.
    const isMobile = req.body.Client === 'mobile';
    const token = Createtoken({
      id: user._id, Name: displayName, Email: user.Email, Role: legacyRole, RoleKey: roleKey,
      RoleName: role?.Name || roleKey, Source: source, tv: user.TokenVersion || 0,
    }, isMobile ? secondsUntilMidnightIST() : undefined);

    res.send({
      message: "Login successful",
      user: {
        _id: user._id, Name: displayName, Email: user.Email, Role: legacyRole, RoleKey: roleKey,
        RoleName: role?.Name || roleKey, HomePath: role?.HomePath || "/dashboard/adminhome", token,
      },
    });
  } catch (error) {
    console.error('Login Error:', error);
    res.send({ message: "Server error" });
  }
};
