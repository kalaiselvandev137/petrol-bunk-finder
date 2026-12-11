// v2.7 — HR recruitment & People asset register
import mongoose from 'mongoose';
import db from '../../config/db.js';
const { Schema } = mongoose;
const Id = Schema.Types.ObjectId;
const m = (name, schema) => db.models[name] || db.model(name, schema);

// ── Recruitment ──
export const JOB_STAGES = ['Applied', 'Screening', 'Interview', 'Offer', 'Hired', 'Rejected'];

export const JobOpening = m('job_openings', new Schema({
  Title: { type: String, required: true, trim: true },
  Department: { type: Id, ref: 'departments' },
  Location: String,
  EmploymentType: { type: String, default: 'Full-time' }, // Full-time | Contract | Intern
  Openings: { type: Number, default: 1 },
  Status: { type: String, enum: ['Open', 'On hold', 'Closed'], default: 'Open', index: true },
  Description: String,
  Owner: { type: Id, ref: 'employees' }, // hiring manager
  CreatedBy: { id: String, Name: String },
}, { timestamps: true }));

export const Candidate = m('candidates', new Schema({
  Job: { type: Id, ref: 'job_openings', required: true, index: true },
  Name: { type: String, required: true, trim: true },
  Phone: String,
  Email: String,
  Source: { type: String, default: 'Direct' }, // Referral | Job portal | Walk-in | Direct | Agency
  ExperienceYears: { type: Number, default: 0 },
  CurrentCompany: String,
  ExpectedCTC: Number, // ₹ per year
  Stage: { type: String, enum: JOB_STAGES, default: 'Applied', index: true },
  InterviewAt: Date,
  Rating: { type: Number, min: 0, max: 5, default: 0 },
  Notes: [{ _id: false, Text: String, By: String, At: { type: Date, default: Date.now } }],
  StageHistory: [{ _id: false, Stage: String, By: String, At: { type: Date, default: Date.now } }],
}, { timestamps: true }));

// ── Asset register ──
export const Asset = m('assets', new Schema({
  Tag: { type: String, required: true, unique: true, trim: true }, // PM-LT-0007
  Name: { type: String, required: true, trim: true },
  Category: { type: String, default: 'Laptop' }, // Laptop | Mobile | SIM | Vehicle | Accessory | Other
  SerialNo: String,
  PurchaseDate: Date,
  WarrantyTill: Date,
  Status: { type: String, enum: ['Available', 'Assigned', 'In repair', 'Retired'], default: 'Available', index: true },
  AssignedTo: { type: Id, ref: 'employees', index: true },
  AssignedOn: Date,
  Notes: String,
  History: [{ _id: false, Employee: { type: Id, ref: 'employees' }, From: Date, To: Date, Note: String }],
}, { timestamps: true }));
