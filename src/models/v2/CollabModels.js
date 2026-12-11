// v2.6 — meetings, knowledge base, scheduled reports, automation rules
import mongoose from 'mongoose';
import db from '../../config/db.js';
const { Schema } = mongoose;
const Id = Schema.Types.ObjectId;
const Actor = { id: String, Name: String };
const m = (name, schema) => db.models[name] || db.model(name, schema);

export const Meeting = m('meetings', new Schema({
  Title: { type: String, required: true }, Agenda: String, Start: { type: Date, index: true }, End: Date,
  Attendees: [{ type: Id, ref: 'employees' }], Location: String, Link: String, Room: String,
  CreatedBy: Actor, Reminded: { type: Boolean, default: false }, Status: { type: String, default: 'Scheduled' },
}, { timestamps: true }));

export const Article = m('kb_articles', new Schema({
  Title: { type: String, required: true }, Category: String, Body: String, Tags: [String],
  Department: { type: Id, ref: 'departments' }, Pinned: Boolean, Views: { type: Number, default: 0 }, Author: Actor, UpdatedBy: Actor,
}, { timestamps: true }));

export const ReportSchedule = m('report_schedules', new Schema({
  Name: String, Entity: String, Frequency: { type: String, enum: ['daily', 'weekly', 'monthly'], default: 'weekly' },
  Day: { type: Number, default: 1 }, Hour: { type: Number, default: 9 }, Recipients: [String], LastSentAt: Date, CreatedBy: Actor, Status: { type: String, default: 'Active' },
}, { timestamps: true }));

export const AutomationRule = m('automation_rules', new Schema({
  Name: String, Trigger: String, Params: { type: Schema.Types.Mixed, default: {} },
  Action: { type: String, enum: ['notify_owner', 'notify_lead', 'notify_hr', 'notify_role', 'email'], default: 'notify_owner' },
  Target: String, // role key or email
  Enabled: { type: Boolean, default: true }, LastRunAt: Date, FiredCount: { type: Number, default: 0 }, CreatedBy: Actor,
}, { timestamps: true }));

const RuleLogSchema = new Schema({ Rule: Id, Ref: String, Day: String }, { timestamps: true });
RuleLogSchema.index({ Rule: 1, Ref: 1, Day: 1 }, { unique: true }); // each item notified once per rule per day
RuleLogSchema.index({ createdAt: 1 }, { expireAfterSeconds: 60 * 60 * 24 * 60 }); // keep 60 days
export const RuleLog = m('automation_logs', RuleLogSchema);
