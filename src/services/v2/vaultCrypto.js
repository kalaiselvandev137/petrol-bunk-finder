// v2.14 — encryption for the Credentials Vault, project access keys and their files.
// AES-256-GCM with a key taken from VAULT_KEY in .env. Nothing secret is ever stored in
// plain text: if VAULT_KEY is missing, saving secrets is refused (reading lists still works).
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
// private folder (NOT /uploads, which is public)
export const VAULT_DIR = path.join(__dirname, '../../../private_uploads/vault');

const key = () => {
  const k = process.env.VAULT_KEY;
  return k && String(k).length >= 16 ? crypto.createHash('sha256').update(String(k)).digest() : null;
};
export const vaultReady = () => !!key();
export const VAULT_NOT_READY = 'The vault is not set up on the server yet: add VAULT_KEY (a long random text) to the backend .env and restart.';

export const encrypt = (plain) => {
  if (plain === undefined || plain === null || plain === '') return '';
  const k = key();
  if (!k) throw Object.assign(new Error(VAULT_NOT_READY), { status: 400 });
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', k, iv);
  const enc = Buffer.concat([c.update(String(plain), 'utf8'), c.final()]);
  return ['v1', iv.toString('base64'), c.getAuthTag().toString('base64'), enc.toString('base64')].join('.');
};

export const decrypt = (stored) => {
  if (!stored) return '';
  const k = key();
  if (!k) throw Object.assign(new Error(VAULT_NOT_READY), { status: 400 });
  const [, iv, tag, enc] = String(stored).split('.');
  const d = crypto.createDecipheriv('aes-256-gcm', k, Buffer.from(iv, 'base64'));
  d.setAuthTag(Buffer.from(tag, 'base64'));
  return Buffer.concat([d.update(Buffer.from(enc, 'base64')), d.final()]).toString('utf8');
};

// files: [12-byte iv][16-byte tag][cipher]
export const encryptBuffer = (buf) => {
  const k = key();
  if (!k) throw Object.assign(new Error(VAULT_NOT_READY), { status: 400 });
  const iv = crypto.randomBytes(12);
  const c = crypto.createCipheriv('aes-256-gcm', k, iv);
  const enc = Buffer.concat([c.update(buf), c.final()]);
  return Buffer.concat([iv, c.getAuthTag(), enc]);
};
export const decryptBuffer = (buf) => {
  const k = key();
  if (!k) throw Object.assign(new Error(VAULT_NOT_READY), { status: 400 });
  const d = crypto.createDecipheriv('aes-256-gcm', k, buf.subarray(0, 12));
  d.setAuthTag(buf.subarray(12, 28));
  return Buffer.concat([d.update(buf.subarray(28)), d.final()]);
};

export const saveSecretFile = (buf) => {
  fs.mkdirSync(VAULT_DIR, { recursive: true });
  const name = `${Date.now()}-${crypto.randomBytes(8).toString('hex')}.enc`;
  fs.writeFileSync(path.join(VAULT_DIR, name), encryptBuffer(buf));
  return name;
};
export const readSecretFile = (name) => decryptBuffer(fs.readFileSync(path.join(VAULT_DIR, path.basename(name))));
export const removeSecretFile = (name) => {
  try { if (name) fs.unlinkSync(path.join(VAULT_DIR, path.basename(name))); } catch { /* already gone */ }
};
