import mongoose from 'mongoose';
import db from '../config/db.js';


const appVersionSchema = new mongoose.Schema(
  {
    versionCode: { type: Number, required: true, unique: true, index: true },
    versionName: { type: String, required: true, trim: true },
    apkUrl: { type: String, required: true },
    fileSize: { type: Number, default: 0 },
    sha256: { type: String, default: '' },
    releaseNotes: { type: String, default: '' },
    forceUpdate: { type: Boolean, default: false },
    // Installed apps with versionCode below this are blocked until they update
    minSupportedVersionCode: { type: Number, default: 0 },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    publishedBy: { type: String, default: '' },
  },
  { timestamps: true }
);

const AppVersion = db.model('appversions', appVersionSchema);
export default AppVersion;
