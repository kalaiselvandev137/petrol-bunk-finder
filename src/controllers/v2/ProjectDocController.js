import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import ProjectDoc from '../../models/v2/ProjectDocModel.js';
import Project from '../../models/v2/ProjectModel.js';
import Team from '../../models/v2/TeamModel.js';
import { canSeeProject } from '../../services/v2/scopeService.js';
import { logActivity, actorOf } from '../../services/v2/activityService.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '../../../private_uploads/projects');

const safeName = (n = 'file') => n.replace(/[^\w.\- ()]+/g, '_').slice(0, 150);

// managers, team lead, admins (projects.edit / view_all) see confidential files
const canSeeConfidential = async (req, project) => {
  const uid = String(req.user.id);
  if (req.can('projects', 'view_all') || req.can('projects', 'edit')) return true;
  if (String(project.Manager) === uid) return true;
  if (project.Team && mongoose.isValidObjectId(uid) && (await Team.exists({ _id: project.Team, Lead: uid }))) return true;
  return false;
};

const loadProject = async (req, res) => {
  const id = req.params.id;
  if (!(await canSeeProject(req, id))) { res.status(404).send({ message: 'Project not found' }); return null; }
  return Project.findById(id).lean();
};

export const listDocs = async (req, res) => {
  try {
    const project = await loadProject(req, res);
    if (!project) return;
    const conf = await canSeeConfidential(req, project);
    const uid = String(req.user.id);
    const docs = await ProjectDoc.find({ Project: project._id }).sort({ createdAt: -1 }).lean();
    const visible = docs.filter((d) => !d.Confidential || conf || d.UploadedBy?.id === uid);
    res.send({
      docs: visible.map(({ StoredAs, ...d }) => d),
      hiddenCount: docs.length - visible.length,
      canSeeConfidential: conf,
      totalSize: visible.reduce((s, d) => s + (d.Size || 0), 0),
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load files' });
  }
};

export const uploadDocs = async (req, res) => {
  try {
    const project = await loadProject(req, res);
    if (!project) return;
    if (!req.files?.length) return res.status(400).send({ message: 'Choose at least one file' });
    const conf = req.body.Confidential === 'true' || req.body.Confidential === true;
    if (conf && !(await canSeeConfidential(req, project))) return res.status(403).send({ message: 'Only the project manager or team lead can upload confidential files' });

    const dir = path.join(ROOT, String(project._id));
    fs.mkdirSync(dir, { recursive: true });
    const saved = [];
    for (const f of req.files) {
      const name = safeName(f.originalname);
      const stored = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}_${name}`;
      fs.writeFileSync(path.join(dir, stored), f.buffer);
      // same file name again → new version number
      const prev = await ProjectDoc.findOne({ Project: project._id, Name: name }).sort({ Version: -1 }).lean();
      saved.push(await ProjectDoc.create({
        Project: project._id, Name: name, StoredAs: `${project._id}/${stored}`, Size: f.size, Mime: f.mimetype,
        Category: req.body.Category || 'other', Description: req.body.Description || '', Confidential: conf,
        Version: prev ? (prev.Version || 1) + 1 : 1, UploadedBy: actorOf(req),
      }));
    }
    logActivity(req, { Module: 'projects', Action: 'uploaded', Entity: 'ProjectDoc', EntityId: saved[0]._id, Project: project._id, Message: `uploaded ${saved.length === 1 ? saved[0].Name : `${saved.length} files`} to ${project.Name}` });
    res.send({ message: `${saved.length} file(s) uploaded`, docs: saved.map((d) => { const { StoredAs, ...rest } = d.toObject(); return rest; }) });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Upload failed' });
  }
};

export const downloadDoc = async (req, res) => {
  try {
    const project = await loadProject(req, res);
    if (!project) return;
    const doc = await ProjectDoc.findOne({ _id: req.params.docId, Project: project._id });
    if (!doc) return res.status(404).send({ message: 'File not found' });
    if (doc.Confidential && doc.UploadedBy?.id !== String(req.user.id) && !(await canSeeConfidential(req, project))) {
      return res.status(403).send({ message: 'This file is confidential' });
    }
    const full = path.join(ROOT, doc.StoredAs);
    if (!full.startsWith(ROOT) || !fs.existsSync(full)) return res.status(404).send({ message: 'File missing on server' });
    doc.Downloads = (doc.Downloads || 0) + 1;
    await doc.save();
    if (doc.Confidential) logActivity(req, { Module: 'projects', Action: 'downloaded', Entity: 'ProjectDoc', EntityId: doc._id, Project: project._id, Message: `downloaded confidential file ${doc.Name}` });
    res.setHeader('Content-Type', doc.Mime || 'application/octet-stream');
    res.setHeader('Content-Disposition', `${req.query.inline ? 'inline' : 'attachment'}; filename="${encodeURIComponent(doc.Name)}"`);
    fs.createReadStream(full).pipe(res);
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Download failed' });
  }
};

export const updateDoc = async (req, res) => {
  const project = await loadProject(req, res);
  if (!project) return;
  const doc = await ProjectDoc.findOne({ _id: req.params.docId, Project: project._id });
  if (!doc) return res.status(404).send({ message: 'File not found' });
  const mine = doc.UploadedBy?.id === String(req.user.id);
  if (!mine && !req.can('projects', 'edit')) return res.status(403).send({ message: 'Only the uploader or a project editor can change this file' });
  ['Category', 'Description'].forEach((k) => req.body[k] !== undefined && (doc[k] = req.body[k]));
  if (req.body.Confidential !== undefined) {
    if (!(await canSeeConfidential(req, project))) return res.status(403).send({ message: 'Only the manager / team lead can change confidentiality' });
    doc.Confidential = !!req.body.Confidential;
  }
  await doc.save();
  const { StoredAs, ...rest } = doc.toObject();
  res.send({ message: 'Saved', doc: rest });
};

export const deleteDoc = async (req, res) => {
  const project = await loadProject(req, res);
  if (!project) return;
  const doc = await ProjectDoc.findOne({ _id: req.params.docId, Project: project._id });
  if (!doc) return res.status(404).send({ message: 'File not found' });
  const mine = doc.UploadedBy?.id === String(req.user.id);
  if (!mine && !req.can('projects', 'delete') && !req.can('projects', 'edit')) return res.status(403).send({ message: 'Not allowed' });
  const full = path.join(ROOT, doc.StoredAs);
  if (full.startsWith(ROOT) && fs.existsSync(full)) fs.unlinkSync(full);
  await doc.deleteOne();
  logActivity(req, { Module: 'projects', Action: 'deleted', Entity: 'ProjectDoc', EntityId: doc._id, Project: project._id, Message: `deleted file ${doc.Name}` });
  res.send({ message: 'File deleted' });
};
