import bcrypt from 'bcrypt';
import crypto from 'crypto';

// v2.5 — passwords are stored as bcrypt hashes.
// Old plain-text passwords keep working and are upgraded on the next login.
const ROUNDS = 10;
export const isHashed = (p) => typeof p === 'string' && /^\$2[aby]\$\d{2}\$/.test(p);
export const hashPassword = async (p) => (isHashed(p) ? p : bcrypt.hash(String(p), ROUNDS));
export const verifyPassword = async (plain, stored) => {
  if (!stored || plain == null) return false;
  if (isHashed(stored)) return bcrypt.compare(String(plain), stored);
  return String(plain) === String(stored); // legacy
};
export const passwordProblem = (p = '') => {
  if (String(p).length < 8) return 'Use at least 8 characters';
  if (!/[A-Za-z]/.test(p) || !/\d/.test(p)) return 'Use letters and at least one number';
  return null;
};

// ── Super-Admin password view (employees only) ─────────────────────────────
// Login ALWAYS uses the bcrypt hash above. Separately, the password an admin
// sets is kept AES-256-GCM encrypted in Password_Enc so the Super Admin can
// read it back. Needs PASSWORD_VIEW_KEY in .env — if it is missing this feature
// switches itself off (nothing is stored) and login is unaffected.
const viewKey = () => {
  const k = process.env.PASSWORD_VIEW_KEY;
  return k ? crypto.createHash('sha256').update(String(k)).digest() : null;
};
export const encryptPassword = (plain) => {
  const key = viewKey();
  if (!key || plain == null || plain === '') return null;
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', key, iv);
  const enc = Buffer.concat([c.update(String(plain), 'utf8'), c.final()]);
  return [iv, c.getAuthTag(), enc].map((b) => b.toString('base64')).join('.');
};
export const decryptPassword = (stored) => {
  const key = viewKey();
  if (!key || !stored) return null;
  try {
    const [iv, tag, enc] = String(stored).split('.').map((s) => Buffer.from(s, 'base64'));
    const d = crypto.createDecipheriv('aes-256-gcm', key, iv);
    d.setAuthTag(tag);
    return Buffer.concat([d.update(enc), d.final()]).toString('utf8');
  } catch {
    return null; // wrong key / tampered value
  }
};
// After an employee changes their OWN password (or resets it by OTP) the
// Super Admin no longer sees it, unless PASSWORD_VIEW_AFTER_SELF_CHANGE=true.
export const selfChangeViewOps = (plain) => {
  const enc = process.env.PASSWORD_VIEW_AFTER_SELF_CHANGE === 'true' ? encryptPassword(plain) : null;
  return enc ? { $set: { Password_Enc: enc } } : { $unset: { Password_Enc: 1 } };
};

// Mongoose plugin: hash Password on save, insertMany and update queries
export const passwordPlugin = (schema) => {
  schema.pre('save', async function () {
    if (this.isModified('Password') && this.Password) {
      const plain = this.Password;
      if (!isHashed(plain) && schema.path('Password_Enc')) this.Password_Enc = encryptPassword(plain);
      this.Password = await hashPassword(plain);
    }
  });
  schema.pre('insertMany', async function (next, docs) {
    for (const d of [].concat(docs)) {
      if (!d?.Password) continue;
      if (!isHashed(d.Password) && schema.path('Password_Enc')) d.Password_Enc = encryptPassword(d.Password);
      d.Password = await hashPassword(d.Password);
    }
  });
  const hashUpdate = async function () {
    const u = this.getUpdate() || {};
    const target = u.$set && 'Password' in u.$set ? u.$set : 'Password' in u ? u : null;
    if (!target) return;
    if (!target.Password || target.Password === 'undefined' || target.Password === 'null') delete target.Password;
    else {
      if (!isHashed(target.Password) && schema.path('Password_Enc')) target.Password_Enc = encryptPassword(target.Password);
      target.Password = await hashPassword(target.Password);
    }
  };
  schema.pre('findOneAndUpdate', hashUpdate);
  schema.pre('updateOne', hashUpdate);
  schema.pre('updateMany', hashUpdate);
};

// fields every login account gets
export const securityFields = {
  FailedLogins: { type: Number, default: 0, select: false },
  LockedUntil: { type: Date, select: false },
  TokenVersion: { type: Number, default: 0 },
  ResetOtp: { type: String, select: false },
  ResetOtpExpires: { type: Date, select: false },
  ResetOtpTries: { type: Number, default: 0, select: false },
  PasswordChangedAt: Date,
  LastLoginAt: Date,
};
