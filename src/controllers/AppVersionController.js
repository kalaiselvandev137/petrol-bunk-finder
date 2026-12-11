import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import AppVersion from '../models/AppVersionModel.js';

const APK_DIR = path.join(process.cwd(), 'uploads', 'Apk');

// PUBLIC: latest active version. No auth so it works on the login screen.
export const getLatestVersion = async (req, res) => {
  try {
    const latest = await AppVersion.findOne({ status: 'Active' })
      .sort({ versionCode: -1 })
      .lean();

    if (!latest) {
      return res.status(200).json({ success: true, data: null });
    }

    return res.status(200).json({
      success: true,
      data: {
        versionCode: latest.versionCode,
        versionName: latest.versionName,
        apkUrl: latest.apkUrl,
        fileSize: latest.fileSize,
        sha256: latest.sha256,
        releaseNotes: latest.releaseNotes,
        forceUpdate: latest.forceUpdate,
        minSupportedVersionCode: latest.minSupportedVersionCode,
        publishedAt: latest.createdAt,
      },
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ADMIN: upload APK + create version record
export const publishVersion = async (req, res) => {
  try {
    const { versionCode, versionName, releaseNotes, forceUpdate, minSupportedVersionCode } = req.body;
    const code = Number(versionCode);

    if (!Number.isInteger(code) || code <= 0) {
      return res.status(400).json({ success: false, message: 'versionCode must be a positive integer' });
    }
    if (!versionName) {
      return res.status(400).json({ success: false, message: 'versionName is required' });
    }
    if (!req.file || !req.file.buffer) {
      return res.status(400).json({ success: false, message: 'APK file is required (field name: apk)' });
    }

    const existing = await AppVersion.findOne({ versionCode: code });
    if (existing) {
      return res.status(409).json({ success: false, message: `versionCode ${code} already published` });
    }

    const latest = await AppVersion.findOne().sort({ versionCode: -1 }).lean();
    if (latest && code < latest.versionCode) {
      return res.status(400).json({
        success: false,
        message: `versionCode must be higher than current latest (${latest.versionCode})`,
      });
    }

    fs.mkdirSync(APK_DIR, { recursive: true });
    const fileName = `fuelpay-sales-v${code}-${Date.now()}.apk`;
    fs.writeFileSync(path.join(APK_DIR, fileName), req.file.buffer);

    const sha256 = crypto.createHash('sha256').update(req.file.buffer).digest('hex');
    const baseUrl = process.env.PUBLIC_BASE_URL || `${req.protocol}://${req.get('host')}`;

    const record = await AppVersion.create({
      versionCode: code,
      versionName,
      apkUrl: `${baseUrl}/uploads/Apk/${fileName}`,
      fileSize: req.file.size,
      sha256,
      releaseNotes: releaseNotes || '',
      forceUpdate: String(forceUpdate) === 'true',
      minSupportedVersionCode: Number(minSupportedVersionCode) || 0,
      publishedBy: req.user?.name || req.user?.id || '',
    });

    return res.status(201).json({ success: true, data: record });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ADMIN: all versions, newest first
export const listVersions = async (req, res) => {
  try {
    const data = await AppVersion.find().sort({ versionCode: -1 }).lean();
    return res.status(200).json({ success: true, data });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ADMIN: edit notes / force flags / min supported / status of a published version
export const updateVersion = async (req, res) => {
  try {
    const allowed = ['releaseNotes', 'forceUpdate', 'minSupportedVersionCode', 'status', 'versionName'];
    const patch = {};
    for (const k of allowed) if (req.body[k] !== undefined) patch[k] = req.body[k];
    if (patch.minSupportedVersionCode !== undefined) patch.minSupportedVersionCode = Number(patch.minSupportedVersionCode) || 0;
    if (patch.forceUpdate !== undefined) patch.forceUpdate = String(patch.forceUpdate) === 'true';

    const doc = await AppVersion.findByIdAndUpdate(req.params.id, patch, { new: true });
    if (!doc) return res.status(404).json({ success: false, message: 'Version not found' });
    return res.status(200).json({ success: true, data: doc });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};

// ADMIN: delete a version and its APK file
export const deleteVersion = async (req, res) => {
  try {
    const doc = await AppVersion.findByIdAndDelete(req.params.id);
    if (!doc) return res.status(404).json({ success: false, message: 'Version not found' });
    try {
      fs.unlinkSync(path.join(APK_DIR, path.basename(doc.apkUrl)));
    } catch {}
    return res.status(200).json({ success: true });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
};