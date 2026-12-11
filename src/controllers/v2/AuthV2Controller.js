import crypto from 'crypto';
import Admin from '../../models/AdminModel.js';
import { Employee } from '../../models/EmployeeModel.js';
import { findAccount } from '../authentication/loginController.js';
import { hashPassword, verifyPassword, passwordProblem, selfChangeViewOps } from '../../services/v2/passwordService.js';
import { sendPasswordResetEmail } from '../../services/emailService.js';
import { forgetSession } from '../../services/v2/sessionGuard.js';
import { logActivity } from '../../services/v2/activityService.js';
import bcrypt from 'bcrypt';

const GENERIC = 'If this email has an account, a 6-digit code has been sent to it.';

// POST /v2/auth/forgot { Email }
export const forgot = async (req, res) => {
  try {
    const found = await findAccount(req.body.Email);
    if (!found || found.user.Status !== 'Active') return res.send({ message: GENERIC });
    const otp = String(crypto.randomInt(100000, 1000000));
    await found.Model.collection.updateOne(
      { _id: found.user._id },
      { $set: { ResetOtp: await bcrypt.hash(otp, 8), ResetOtpExpires: new Date(Date.now() + 10 * 60000), ResetOtpTries: 0 } }
    );
    await sendPasswordResetEmail(found.user.Email, found.user.First_Name || found.user.User_Name, otp);
    res.send({ message: GENERIC });
  } catch (err) {
    console.error('forgot password:', err.message);
    res.status(500).send({ message: 'Could not send the email. Check EMAIL_USER / EMAIL_PASSWORD on the server.' });
  }
};

// POST /v2/auth/reset { Email, Otp, Password }
export const reset = async (req, res) => {
  try {
    const { Email, Otp, Password } = req.body;
    const problem = passwordProblem(Password);
    if (problem) return res.status(400).send({ message: problem });
    const found = await findAccount(Email);
    if (!found) return res.status(400).send({ message: 'Invalid or expired code' });
    const acc = await found.Model.findById(found.user._id).select('+ResetOtp +ResetOtpExpires +ResetOtpTries');
    if (!acc.ResetOtp || !acc.ResetOtpExpires || acc.ResetOtpExpires < new Date()) return res.status(400).send({ message: 'Code expired — request a new one' });
    if ((acc.ResetOtpTries || 0) >= 5) return res.status(400).send({ message: 'Too many wrong codes — request a new one' });
    if (!(await bcrypt.compare(String(Otp || ''), acc.ResetOtp))) {
      await found.Model.collection.updateOne({ _id: acc._id }, { $inc: { ResetOtpTries: 1 } });
      return res.status(400).send({ message: 'Wrong code' });
    }
    const viewOps = found.Model === Employee ? selfChangeViewOps(Password) : {};
    await found.Model.collection.updateOne(
      { _id: acc._id },
      { $set: { Password: await hashPassword(Password), PasswordChangedAt: new Date(), FailedLogins: 0, ...(viewOps.$set || {}) }, $inc: { TokenVersion: 1 }, $unset: { ResetOtp: 1, ResetOtpExpires: 1, ResetOtpTries: 1, LockedUntil: 1, ...(viewOps.$unset || {}) } }
    );
    forgetSession(acc._id);
    res.send({ message: 'Password changed. You can log in now.' });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Could not reset password' });
  }
};

const modelOf = (req) => (req.user.Source === 'admin' ? Admin : Employee);

// POST /v2/me/password { current, next }
export const changePassword = async (req, res) => {
  try {
    const { current, next } = req.body;
    const problem = passwordProblem(next);
    if (problem) return res.status(400).send({ message: problem });
    const Model = modelOf(req);
    const acc = await Model.findById(req.user.id).select('+Password');
    if (!acc) return res.status(404).send({ message: 'Account not found' });
    if (!(await verifyPassword(current, acc.Password))) return res.status(400).send({ message: 'Current password is wrong' });
    if (await verifyPassword(next, acc.Password)) return res.status(400).send({ message: 'New password must be different' });
    const viewOps = Model === Employee ? selfChangeViewOps(next) : {};
    await Model.collection.updateOne({ _id: acc._id }, { $set: { Password: await hashPassword(next), PasswordChangedAt: new Date(), ...(viewOps.$set || {}) }, $inc: { TokenVersion: 1 }, ...(viewOps.$unset ? { $unset: viewOps.$unset } : {}) });
    forgetSession(acc._id);
    logActivity(req, { Module: 'my_profile', Action: 'password_changed', Entity: 'Account', EntityId: acc._id, Message: 'changed their password' });
    res.send({ message: 'Password changed. Please log in again on your other devices.', relogin: true });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Could not change password' });
  }
};

// POST /v2/me/logout-all
export const logoutAll = async (req, res) => {
  await modelOf(req).collection.updateOne({ _id: (await modelOf(req).findById(req.user.id).select('_id'))?._id }, { $inc: { TokenVersion: 1 } });
  forgetSession(req.user.id);
  res.send({ message: 'Logged out from all devices' });
};

// GET /v2/me/security
export const security = async (req, res) => {
  const acc = await modelOf(req).findById(req.user.id).select('PasswordChangedAt LastLoginAt Email').lean();
  res.send({ passwordChangedAt: acc?.PasswordChangedAt, lastLoginAt: acc?.LastLoginAt, email: acc?.Email, tokenExpires: req.user.exp ? new Date(req.user.exp * 1000) : null });
};

// Admin: force logout for one person (e.g. lost phone)
export const forceLogout = async (req, res) => {
  const id = req.params.id;
  const r = await Employee.collection.updateOne({ _id: new (await import('mongoose')).default.Types.ObjectId(id) }, { $inc: { TokenVersion: 1 } });
  forgetSession(id);
  res.send({ message: r.modifiedCount ? 'User logged out everywhere' : 'User not found' });
};
