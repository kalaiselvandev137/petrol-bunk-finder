// v2.6 — sales: leads, collections follow-up, incentives, messaging settings
import mongoose from 'mongoose';
import db from '../../config/db.js';
const { Schema } = mongoose;
const Id = Schema.Types.ObjectId;
const Actor = { id: String, Name: String };
const m = (name, schema) => db.models[name] || db.model(name, schema);

export const Lead = m('leads', new Schema({
  Name: { type: String, required: true }, Business: String, Phone: String, Email: String, City: String,
  Source: String, Stage: { type: String, default: 'new' }, Value: { type: Number, default: 0 },
  Owner: { type: Id, ref: 'employees', index: true }, NextFollowUp: Date, LostReason: String,
  Notes: [{ Body: String, By: Actor, At: { type: Date, default: Date.now } }], FollowUpNotified: Date,
  ConvertedAt: Date, CreatedBy: Actor,
}, { timestamps: true }));

export const CollectionAction = m('collection_actions', new Schema({
  Borrower: { type: Id, ref: 'borrowers', index: true }, BorrowerName: String, Employee: { type: Id, ref: 'employees' }, By: Actor,
  Outcome: String, Notes: String, PromiseDate: Date, PromiseAmount: Number, PromiseKept: Boolean, Channel: String,
}, { timestamps: true }));

export const IncentiveRule = m('incentive_rules', new Schema({
  Name: String, Metric: { type: String, enum: ['approved', 'activeAmount', 'borrowers'], default: 'approved' },
  Slabs: [{ _id: false, FromPct: Number, ToPct: Number, Type: { type: String, enum: ['fixed', 'percent'], default: 'fixed' }, Value: Number }],
  Status: { type: String, default: 'Active' },
}, { timestamps: true }));

export const MessagingSettings = m('messaging_settings', new Schema({
  Key: { type: String, default: 'default', unique: true },
  Provider: { type: String, enum: ['none', 'webhook', 'twilio', 'msg91', 'interakt'], default: 'none' },
  Channel: { type: String, enum: ['whatsapp', 'sms'], default: 'whatsapp' },
  WebhookUrl: String, ApiKey: { type: String, select: false }, AccountSid: String, Sender: String, TemplateId: String,
  ReminderTemplate: { type: String, default: 'Dear {name}, your payment of ₹{amount} is due. Please pay at the earliest. — Petromoney' },
}, { timestamps: true }));

export const MessageLog = m('message_logs', new Schema({
  To: String, Body: String, Provider: String, Status: String, Error: String, By: Actor, Ref: String,
}, { timestamps: true }));
