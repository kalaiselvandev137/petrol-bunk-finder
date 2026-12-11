import mongoose from 'mongoose';
import db from '../../config/db.js';

// v2.4 — per-user appearance settings (theme, colour, font…) so they follow the user across devices
const UserPrefs = db.models.user_prefs || db.model('user_prefs', new mongoose.Schema({ User: { type: String, unique: true }, Prefs: mongoose.Schema.Types.Mixed }, { timestamps: true }));
const CompanyTheme = db.models.company_theme || db.model('company_theme', new mongoose.Schema({ Key: { type: String, unique: true }, Prefs: mongoose.Schema.Types.Mixed }, { timestamps: true }));

export const getPrefs = async (req, res) => {
  const [mine, company] = await Promise.all([
    UserPrefs.findOne({ User: String(req.user.id) }).lean(),
    CompanyTheme.findOne({ Key: 'default' }).lean(),
  ]);
  res.send({ prefs: mine?.Prefs || null, company: company?.Prefs || null });
};

export const savePrefs = async (req, res) => {
  const prefs = req.body?.prefs || {};
  await UserPrefs.updateOne({ User: String(req.user.id) }, { $set: { Prefs: prefs } }, { upsert: true });
  res.send({ message: 'Saved' });
};

// Super Admin: company default for everyone who hasn't chosen their own
export const saveCompanyTheme = async (req, res) => {
  await CompanyTheme.updateOne({ Key: 'default' }, { $set: { Prefs: req.body?.prefs || {} } }, { upsert: true });
  res.send({ message: 'Company default theme saved' });
};
