// v2.14 — daily code backups: a small agent on the developer's PC uploads only the
// files that changed (content-addressed, gzip) plus the git commits since last time.
import mongoose from 'mongoose';
import db from '../../config/db.js';

const { ObjectId } = mongoose.Schema.Types;
const ActorSchema = new mongoose.Schema({ id: String, Name: String, Role: String }, { _id: false });

const CodeRepoSchema = new mongoose.Schema(
  {
    Name: { type: String, required: true, trim: true }, // "Employee Dashboard – Backend"
    Project: { type: ObjectId, ref: 'projects', index: true },
    PathHint: String, // the folder on the developer's PC (shown only)
    Schedule: {
      Time: { type: String, default: '17:40' }, // HH:MM, India time
      Days: { type: [Number], default: [1, 2, 3, 4, 5, 6] }, // 0 = Sunday
    },
    Excludes: { type: [String], default: [] }, // extra patterns on top of the defaults + .gitignore
    IncludeEnv: { type: Boolean, default: false }, // .env files are skipped unless this is on
    MaxFileMB: { type: Number, default: 10 },
    KeepDays: { type: Number, default: 120 }, // daily copies kept; older ones thinned to 1 per month
    Owner: { type: ObjectId, ref: 'employees' },
    OwnerActor: ActorSchema,
    // who else may see this folder's backups (owner decides): people, or every project member
    Access: [{ type: ObjectId, ref: 'employees' }],
    ShareWithProject: { type: Boolean, default: false },
    TokenHash: { type: String, select: false, index: true },
    TokenHint: String, // last 4 characters, to recognise it
    TokenCreatedAt: Date,
    LastSeenAt: Date,
    LastMachine: String,
    LastSnapshot: { Day: String, At: Date, Files: Number, Added: Number, Modified: Number, Deleted: Number, Commits: Number, Head: String, Branch: String },
    MissedNotified: String, // YYYY-MM-DD
    StoredBytes: { type: Number, default: 0 }, // new bytes this repo added to the store (approx.)
    Status: { type: String, enum: ['Active', 'Paused'], default: 'Active' },
    CreatedBy: ActorSchema,
  },
  { timestamps: true }
);
export const CodeRepo = db.model('code_repos', CodeRepoSchema);

const ChangeSchema = new mongoose.Schema({ p: String, t: String, s: Number }, { _id: false }); // t: A | M | D
const CommitSchema = new mongoose.Schema(
  { h: String, a: String, e: String, d: Date, m: String, f: Number, ins: Number, del: Number },
  { _id: false }
);

const CodeSnapshotSchema = new mongoose.Schema(
  {
    Repo: { type: ObjectId, ref: 'code_repos', required: true, index: true },
    Project: { type: ObjectId, ref: 'projects', index: true },
    Day: { type: String, required: true }, // YYYY-MM-DD (India) — one copy per day
    TakenAt: Date,
    Runs: { type: Number, default: 1 }, // how many times the agent ran that day
    Trigger: { type: String, default: 'schedule' }, // schedule | manual
    Machine: String,
    Branch: String,
    Head: String,
    Uncommitted: Number, // files changed but not committed when the copy was taken
    Files: Number,
    TotalBytes: Number,
    NewBlobs: Number,
    NewBytes: Number, // compressed bytes this copy really added to storage
    Added: Number,
    Modified: Number,
    Deleted: Number,
    Changes: [ChangeSchema], // capped list (see ChangesTruncated)
    ChangesTruncated: { type: Boolean, default: false },
    Commits: [CommitSchema],
    ManifestGz: { type: Buffer, select: false }, // gzip JSON [[path, hash, size], …]
  },
  { timestamps: true }
);
CodeSnapshotSchema.index({ Repo: 1, Day: -1 }, { unique: true });
export const CodeSnapshot = db.model('code_snapshots', CodeSnapshotSchema);

// one row per stored file content (sha256 of the raw content)
const CodeBlobSchema = new mongoose.Schema(
  { _id: String, Size: Number, Stored: Number },
  { timestamps: { createdAt: true, updatedAt: false } }
);
export const CodeBlob = db.model('code_blobs', CodeBlobSchema);
