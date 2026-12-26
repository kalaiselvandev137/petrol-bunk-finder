// v2.14 — content-addressed file store for code backups (+ a tiny streaming ZIP writer).
// Each distinct file content is stored once (gzip) as private_uploads/code-store/ab/<sha256>.gz,
// so a daily copy of an unchanged project costs almost nothing.
import fs from 'fs';
import path from 'path';
import zlib from 'zlib';
import crypto from 'crypto';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
export const STORE_DIR = process.env.CODE_STORE_DIR || path.join(__dirname, '../../../private_uploads/code-store');

export const isHash = (h) => /^[a-f0-9]{64}$/.test(String(h || ''));
export const blobPath = (h) => path.join(STORE_DIR, h.slice(0, 2), `${h}.gz`);
export const hasBlob = (h) => fs.existsSync(blobPath(h));

// body = gzip bytes from the agent; verify the content really has this hash before keeping it
export const putBlob = (h, gzBody) => {
  if (!isHash(h)) throw Object.assign(new Error('Bad file id'), { status: 400 });
  const raw = zlib.gunzipSync(gzBody);
  const real = crypto.createHash('sha256').update(raw).digest('hex');
  if (real !== h) throw Object.assign(new Error('File content does not match its id'), { status: 400 });
  const p = blobPath(h);
  fs.mkdirSync(path.dirname(p), { recursive: true });
  const tmp = `${p}.${process.pid}.tmp`;
  fs.writeFileSync(tmp, gzBody);
  fs.renameSync(tmp, p);
  return { size: raw.length, stored: gzBody.length };
};

export const readBlob = (h) => zlib.gunzipSync(fs.readFileSync(blobPath(h)));
export const removeBlob = (h) => { try { fs.unlinkSync(blobPath(h)); } catch { /* gone */ } };

// manifest: [[path, hash, size], …] ⇄ gzip buffer
export const packManifest = (rows) => zlib.gzipSync(Buffer.from(JSON.stringify(rows)), { level: 9 });
export const unpackManifest = (buf) => (buf ? JSON.parse(zlib.gunzipSync(buf).toString('utf8')) : []);

// "src/app.js" style, never absolute, never ".."
export const safeRel = (p) => {
  const s = String(p || '').replace(/\\/g, '/').replace(/^\.\/+/, '');
  if (!s || s.startsWith('/') || /^[a-zA-Z]:/.test(s) || s.split('/').some((x) => x === '..' || x === '')) return null;
  return s.length > 500 ? null : s;
};

export const looksText = (buf) => {
  const n = Math.min(buf.length, 8000);
  for (let i = 0; i < n; i++) if (buf[i] === 0) return false;
  return true;
};

// ── minimal ZIP writer (deflate, no zip64: up to 65 535 files / 4 GB) ─────────
const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
  return t;
})();
const crc32 = (buf) => { let c = 0xffffffff; for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
const dosTime = (d) => ({
  time: ((d.getHours() << 11) | (d.getMinutes() << 5) | (d.getSeconds() >> 1)) & 0xffff,
  date: (((d.getFullYear() - 1980) << 9) | ((d.getMonth() + 1) << 5) | d.getDate()) & 0xffff,
});

// entries: [{ name, data: Buffer }] produced lazily by getData(i) to keep memory low
export const streamZip = async (res, names, getData, when = new Date()) => {
  const central = [];
  let offset = 0;
  const { time, date } = dosTime(when);
  const write = (b) => new Promise((ok) => (res.write(b) ? ok() : res.once('drain', ok)));
  for (let i = 0; i < names.length; i++) {
    const nameBuf = Buffer.from(names[i], 'utf8');
    const raw = await getData(i);
    const comp = zlib.deflateRawSync(raw, { level: 6 });
    const useStore = comp.length >= raw.length;
    const body = useStore ? raw : comp;
    const crc = crc32(raw);
    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0); local.writeUInt16LE(20, 4); local.writeUInt16LE(0x0800, 6);
    local.writeUInt16LE(useStore ? 0 : 8, 8); local.writeUInt16LE(time, 10); local.writeUInt16LE(date, 12);
    local.writeUInt32LE(crc, 14); local.writeUInt32LE(body.length, 18); local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuf.length, 26); local.writeUInt16LE(0, 28);
    await write(local); await write(nameBuf); await write(body);
    const cen = Buffer.alloc(46);
    cen.writeUInt32LE(0x02014b50, 0); cen.writeUInt16LE(20, 4); cen.writeUInt16LE(20, 6); cen.writeUInt16LE(0x0800, 8);
    cen.writeUInt16LE(useStore ? 0 : 8, 10); cen.writeUInt16LE(time, 12); cen.writeUInt16LE(date, 14);
    cen.writeUInt32LE(crc, 16); cen.writeUInt32LE(body.length, 20); cen.writeUInt32LE(raw.length, 24);
    cen.writeUInt16LE(nameBuf.length, 28); cen.writeUInt32LE(offset, 42);
    central.push(Buffer.concat([cen, nameBuf]));
    offset += 30 + nameBuf.length + body.length;
  }
  const cd = Buffer.concat(central);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0); end.writeUInt16LE(central.length, 8); end.writeUInt16LE(central.length, 10);
  end.writeUInt32LE(cd.length, 12); end.writeUInt32LE(offset, 16);
  await write(cd); await write(end);
  res.end();
};
