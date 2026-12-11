// v2.9 — Settings: company branding (sidebar name / tagline / logo) and "my profile" (name, phone, photo)
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import db from '../../config/db.js';
import { Saveimages } from '../../services/Imageservice.js';
import { Employee } from '../../models/EmployeeModel.js';
import Admin from '../../models/AdminModel.js';
import { logActivity } from '../../services/v2/activityService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const UPLOADS = path.join(__dirname, '../../../uploads');

const Brand = db.models.company_brand || db.model('company_brand', new mongoose.Schema({
  Key: { type: String, unique: true },
  Name: String,
  Tagline: String,
  Logo: String,
}, { timestamps: true }));

const IMAGE_TYPES = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/webp': '.webp', 'image/gif': '.gif' };
const fail = (res, err, msg) => { console.error(err); res.status(500).send({ message: msg }); };

// only accept real raster images; the file name is rebuilt so nothing the client sends reaches the disk path
const cleanImage = (file, base) => {
  if (!file) return null;
  const ext = IMAGE_TYPES[file.mimetype];
  if (!ext) throw Object.assign(new Error('Use a PNG, JPG, WebP or GIF image'), { status: 400 });
  file.originalname = `${base}${ext}`;
  return file;
};

// remove an old upload, but only from inside our own uploads folder
const dropFile = (rel) => {
  try {
    if (!rel || typeof rel !== 'string' || rel.includes('..')) return;
    const full = path.resolve(UPLOADS, '..', rel);
    if (full.startsWith(UPLOADS + path.sep) && fs.existsSync(full)) fs.unlinkSync(full);
  } catch { /* an old file we cannot remove is not worth failing the save */ }
};

const brandOut = (b) => ({ Name: b?.Name || '', Tagline: b?.Tagline || '', Logo: b?.Logo || '', updatedAt: b?.updatedAt || null });

// ═════════════ COMPANY BRANDING ═════════════
export const getBrand = async (req, res) => {
  try { res.send({ brand: brandOut(await Brand.findOne({ Key: 'default' }).lean()) }); } catch (err) { fail(res, err, 'Failed to load branding'); }
};

export const saveBrand = async (req, res) => {
  try {
    const Name = String(req.body.Name ?? '').trim();
    const Tagline = String(req.body.Tagline ?? '').trim();
    if (!Name) return res.status(400).send({ message: 'Company name cannot be empty' });
    if (Name.length > 40) return res.status(400).send({ message: 'Company name can be at most 40 characters' });
    if (Tagline.length > 60) return res.status(400).send({ message: 'Tagline can be at most 60 characters' });

    const cur = await Brand.findOne({ Key: 'default' }).lean();
    const set = { Name, Tagline };
    const file = cleanImage(req.file, 'logo');
    if (file) set.Logo = await Saveimages(file, 'Branding');
    else if (req.body.RemoveLogo === 'true') set.Logo = '';
    if ('Logo' in set) dropFile(cur?.Logo);

    const saved = await Brand.findOneAndUpdate({ Key: 'default' }, { $set: set }, { upsert: true, new: true }).lean();
    logActivity(req, { Module: 'settings', Action: 'updated', Entity: 'Brand', EntityId: saved._id, Message: `changed the company branding to "${Name}"` });
    res.send({ message: 'Branding saved', brand: brandOut(saved) });
  } catch (err) {
    if (err.status) return res.status(err.status).send({ message: err.message });
    fail(res, err, 'Failed to save branding');
  }
};

export const resetBrand = async (req, res) => {
  try {
    const cur = await Brand.findOne({ Key: 'default' }).lean();
    dropFile(cur?.Logo);
    await Brand.deleteOne({ Key: 'default' });
    res.send({ message: 'Branding reset to default', brand: brandOut(null) });
  } catch (err) { fail(res, err, 'Failed to reset branding'); }
};

// ═════════════ MY PROFILE ═════════════
// Works for both kinds of login (employee and admin account). Only the fields below can be changed here.
export const saveProfile = async (req, res) => {
  try {
    const id = req.user.id || req.user._id;
    const isAdmin = req.user.Source === 'admin';
    let doc = isAdmin ? await Admin.findById(id) : await Employee.findById(id);
    let asAdmin = isAdmin;
    if (!doc) { doc = isAdmin ? await Employee.findById(id) : await Admin.findById(id); asAdmin = !isAdmin; }
    if (!doc) return res.status(404).send({ message: 'Account not found' });

    const file = cleanImage(req.file, 'profile');
    if (file && file.size > 3 * 1024 * 1024) return res.status(400).send({ message: 'Photo is too large (max 3 MB)' });
    const old = Array.isArray(doc.Image) ? doc.Image[0] : doc.Image;
    const set = {};

    if (asAdmin) {
      const name = String(req.body.Name ?? '').trim();
      if (!name) return res.status(400).send({ message: 'Name cannot be empty' });
      if (name.length > 60) return res.status(400).send({ message: 'Name is too long' });
      set.User_Name = name;
    } else {
      const first = String(req.body.First_Name ?? '').trim();
      const last = String(req.body.Last_Name ?? '').trim();
      const phone = String(req.body.Mobilenumber ?? '').trim();
      if (!first) return res.status(400).send({ message: 'First name cannot be empty' });
      if (first.length > 40 || last.length > 40) return res.status(400).send({ message: 'Name is too long' });
      if (phone && !/^[+\d][\d\s-]{5,17}$/.test(phone)) return res.status(400).send({ message: 'Enter a valid mobile number' });
      Object.assign(set, { First_Name: first, Last_Name: last, Mobilenumber: phone });
    }

    if (file) set.Image = [await Saveimages(file, 'Employees')];
    else if (req.body.RemovePhoto === 'true') set.Image = [];
    if ('Image' in set) dropFile(old && String(old).startsWith('uploads/Employees/') ? old : null);

    const Model = asAdmin ? Admin : Employee;
    await Model.updateOne({ _id: id }, { $set: set });
    const fresh = await Model.findById(id).lean();
    res.send({
      message: 'Profile saved',
      profile: asAdmin
        ? { Name: fresh.User_Name, Email: fresh.Email, Image: fresh.Image || [] }
        : { First_Name: fresh.First_Name, Last_Name: fresh.Last_Name, Mobilenumber: fresh.Mobilenumber, Email: fresh.Email, Image: fresh.Image || [] },
    });
  } catch (err) {
    if (err.status) return res.status(err.status).send({ message: err.message });
    fail(res, err, 'Failed to save profile');
  }
};
