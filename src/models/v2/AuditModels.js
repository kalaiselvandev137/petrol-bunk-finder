// v2.10 — Audit: findings register and audit plan (engagements)
import mongoose from 'mongoose';
import db from '../../config/db.js';
const { Schema } = mongoose;
const Id = Schema.Types.ObjectId;
const m = (name, schema) => db.models[name] || db.model(name, schema);
const Actor = { id: String, Name: String };

export const AUDIT_AREAS = ['Operations', 'Software', 'HR', 'People', 'Finance', 'Compliance', 'IT Security'];
export const SEVERITIES = ['Low', 'Medium', 'High', 'Critical'];
export const FINDING_STATUS = ['Open', 'In progress', 'Fixed', 'Closed'];
export const ENGAGEMENT_STATUS = ['Planned', 'Fieldwork', 'Reporting', 'Completed'];

const Counter = m('audit_counters', new Schema({ Key: { type: String, unique: true }, Seq: { type: Number, default: 0 } }));
export const nextRef = async () => {
  const c = await Counter.findOneAndUpdate({ Key: 'finding' }, { $inc: { Seq: 1 } }, { upsert: true, new: true });
  return `AUD-${String(c.Seq).padStart(4, '0')}`;
};

export const Engagement = m('audit_engagements', new Schema({
  Title: { type: String, required: true, trim: true },
  Area: { type: String, default: 'Operations' },
  Period: String, // "Oct 2026", "Q3 FY26" — what is being audited
  Scope: String,
  Lead: { type: Id, ref: 'employees' },
  StartDate: Date,
  EndDate: Date,
  Status: { type: String, enum: ENGAGEMENT_STATUS, default: 'Planned', index: true },
  CreatedBy: Actor,
}, { timestamps: true }));

export const Finding = m('audit_findings', new Schema({
  Ref: { type: String, unique: true, index: true },
  Title: { type: String, required: true, trim: true },
  Area: { type: String, default: 'Operations', index: true },
  Severity: { type: String, enum: SEVERITIES, default: 'Medium', index: true },
  Status: { type: String, enum: FINDING_STATUS, default: 'Open', index: true },
  Description: String,
  Evidence: String,
  Recommendation: String,
  Owner: { type: Id, ref: 'employees', index: true }, // who has to fix it
  DueDate: Date,
  Engagement: { type: Id, ref: 'audit_engagements', index: true },
  Source: { type: String, default: 'Manual' }, // Manual | Check: <key>
  Thread: [{ _id: false, Kind: { type: String, default: 'note' }, Text: String, By: Actor, At: { type: Date, default: Date.now } }],
  CreatedBy: Actor,
  ClosedAt: Date,
  ClosedBy: Actor,
}, { timestamps: true }));
