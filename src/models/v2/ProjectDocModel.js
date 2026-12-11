import mongoose from 'mongoose';
import db from '../../config/db.js';

// v2.4 — project documents (requirements, designs, key files, contracts…)
// Files are stored OUTSIDE the public /uploads folder and downloaded through an
// authenticated route, so confidential files (keys, credentials) never get a public URL.
const ProjectDocSchema = new mongoose.Schema(
  {
    Project: { type: mongoose.Schema.Types.ObjectId, ref: 'projects', required: true, index: true },
    Name: { type: String, required: true },
    StoredAs: { type: String, required: true }, // relative path inside private_uploads
    Size: Number,
    Mime: String,
    Category: { type: String, default: 'other' }, // lookup: project_doc_type
    Description: String,
    Version: { type: Number, default: 1 },
    Confidential: { type: Boolean, default: false }, // only manager, leads, uploader & admins
    Downloads: { type: Number, default: 0 },
    SharedWithClient: { type: Boolean, default: false }, // v2.6 client portal
    UploadedBy: { id: String, Name: String, Role: String },
  },
  { timestamps: true }
);

const ProjectDoc = db.model('project_docs', ProjectDocSchema);
export default ProjectDoc;
