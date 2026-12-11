// v2.6 — software team: sprints, time logs, releases, client portal users
import mongoose from 'mongoose';
import db from '../../config/db.js';
import { passwordPlugin } from '../../services/v2/passwordService.js';
const { Schema } = mongoose;
const Id = Schema.Types.ObjectId;
const m = (name, schema) => db.models[name] || db.model(name, schema);

export const Sprint = m('sprints', new Schema({
  Project: { type: Id, ref: 'projects', index: true }, Name: String, Goal: String, Start: Date, End: Date,
  Status: { type: String, enum: ['Planned', 'Active', 'Completed'], default: 'Planned' },
}, { timestamps: true }));

export const TimeLog = m('time_logs', new Schema({
  Task: { type: Id, ref: 'tasks', index: true }, Project: { type: Id, ref: 'projects', index: true }, Employee: { type: Id, ref: 'employees', index: true },
  Start: Date, End: Date, Minutes: { type: Number, default: 0 }, Note: String, Manual: { type: Boolean, default: false },
}, { timestamps: true }));

export const Release = m('releases', new Schema({
  Project: { type: Id, ref: 'projects', index: true }, Version: String, Title: String, Date: Date, Notes: String,
  Tasks: [{ type: Id, ref: 'tasks' }], Status: { type: String, enum: ['Draft', 'Released'], default: 'Draft' }, CreatedBy: { id: String, Name: String },
}, { timestamps: true }));

const ClientSchema = new Schema({
  Name: String, Company: String, Email: { type: String, unique: true }, Password: { type: String, select: false },
  Projects: [{ type: Id, ref: 'projects' }], Status: { type: String, default: 'Active' }, TokenVersion: { type: Number, default: 0 }, LastLoginAt: Date,
}, { timestamps: true });
ClientSchema.plugin(passwordPlugin);
export const ClientUser = m('client_users', ClientSchema);
