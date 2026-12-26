// v2.14 — Credentials Vault, project access keys, access log and purchases
import mongoose from 'mongoose';
import db from '../../config/db.js';

const { ObjectId } = mongoose.Schema.Types;
const ActorSchema = new mongoose.Schema({ id: String, Name: String, Role: String }, { _id: false });

// One credential. Project = null → company vault item; Project set → project access key.
// Every secret value is AES-256-GCM encrypted (see services/v2/vaultCrypto.js).
const FieldSchema = new mongoose.Schema(
  {
    Label: { type: String, required: true }, // "Access key ID", "Region", "Bucket"…
    Value: String, // plain (when Secret = false)
    ValueEnc: { type: String, select: false }, // encrypted (when Secret = true)
    Secret: { type: Boolean, default: false },
  },
  { _id: true }
);

const AccessSchema = new mongoose.Schema(
  { User: { type: ObjectId, ref: 'employees' }, CanEdit: { type: Boolean, default: false } },
  { _id: false }
);

const VaultItemSchema = new mongoose.Schema(
  {
    Title: { type: String, required: true, trim: true },
    Kind: { type: String, default: 'login' }, // login | ftp | sftp | ssh_key | aws | database | api_key | domain | email | other
    Category: { type: String, default: 'Other' }, // Hosting, Cloud, Domain, Email, Database, AI tools, Social…
    Project: { type: ObjectId, ref: 'projects', index: true, default: null },
    Url: String, // website / host
    Port: String,
    Username: String,
    SecretEnc: { type: String, select: false }, // password / secret key
    HasSecret: { type: Boolean, default: false },
    Fields: [FieldSchema],
    NotesEnc: { type: String, select: false },
    HasNotes: { type: Boolean, default: false },
    File: { Name: String, Size: Number, Mime: String, StoredAs: { type: String, select: false } }, // .ppk / .pem / keystore
    Tags: [String],
    ExpiresAt: Date, // renewal / password rotation reminder
    ExpiryNotified: Date,
    Owner: { type: ObjectId, ref: 'employees' },
    OwnerActor: ActorSchema, // for Super Admin / admin accounts (not in employees)
    Access: [AccessSchema], // people it is shared with
    AccessTeams: [{ type: ObjectId, ref: 'teams' }],
    AccessRoles: [String], // role keys
    ShareWithProject: { type: Boolean, default: false }, // project key: every project member can use it
    NotifyOnAccess: { type: Boolean, default: false }, // tell the owner whenever someone else opens it
    LastRotatedAt: Date,
    LastAccessAt: Date,
    LastAccessBy: ActorSchema,
    AccessCount: { type: Number, default: 0 },
    Status: { type: String, enum: ['Active', 'Archived'], default: 'Active' },
    CreatedBy: ActorSchema,
    UpdatedBy: ActorSchema,
  },
  { timestamps: true }
);
VaultItemSchema.index({ Title: 'text', Url: 'text', Username: 'text', Tags: 'text' });
export const VaultItem = db.model('vault_items', VaultItemSchema);

// who opened / copied / downloaded / changed what — never deleted from the app
const VaultLogSchema = new mongoose.Schema(
  {
    Item: { type: ObjectId, ref: 'vault_items', index: true },
    ItemTitle: String,
    Project: { type: ObjectId, ref: 'projects', index: true },
    Actor: ActorSchema,
    Action: { type: String, index: true }, // unlock | unlock_failed | reveal | copy | download | create | edit | delete | share | archive
    Field: String,
    Ip: String,
    Agent: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);
VaultLogSchema.index({ createdAt: -1 });
export const VaultLog = db.model('vault_logs', VaultLogSchema);

// purchases / subscriptions (AWS, MongoDB, Claude, domains…) with claim tracking
const PurchaseSchema = new mongoose.Schema(
  {
    Name: { type: String, required: true, trim: true }, // "AWS September month"
    Vendor: { type: String, trim: true }, // AWS, MongoDB, Anthropic, GoDaddy…
    Category: { type: String, default: 'Cloud & hosting' },
    Amount: { type: Number, required: true },
    Currency: { type: String, default: 'INR' },
    PaidOn: { type: Date, required: true },
    Month: { type: String, index: true }, // YYYY-MM (from PaidOn) for fast grouping
    Billing: { type: String, enum: ['One-time', 'Monthly', 'Yearly'], default: 'One-time' },
    NextRenewal: Date,
    RenewalNotified: Date,
    PaidBy: { type: ObjectId, ref: 'employees' },
    PaidByName: String, // when paid by someone not in employees (e.g. company card)
    PaymentMode: { type: String, default: 'Card' }, // Card / UPI / Bank / Company card
    InvoiceNo: String,
    Invoice: { Name: String, Size: Number, Mime: String, StoredAs: { type: String, select: false } },
    Status: { type: String, enum: ['Unclaimed', 'Claimed', 'Reimbursed', 'Company paid', 'Rejected'], default: 'Unclaimed', index: true },
    ClaimedOn: Date,
    ReimbursedOn: Date,
    DecisionBy: ActorSchema,
    DecisionNote: String,
    Project: { type: ObjectId, ref: 'projects' },
    VaultItem: { type: ObjectId, ref: 'vault_items' }, // the login of this service
    Notes: String,
    CreatedBy: ActorSchema,
  },
  { timestamps: true }
);
export const Purchase = db.model('purchases', PurchaseSchema);
