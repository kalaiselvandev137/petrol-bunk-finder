// v2.6 — HR: payroll, corrections, shifts, documents, checklists, performance, field tracking
import mongoose from 'mongoose';
import db from '../../config/db.js';
const { Schema } = mongoose;
const Id = Schema.Types.ObjectId;
const Actor = { id: String, Name: String };
const m = (name, schema) => db.models[name] || db.model(name, schema);

export const PayrollSettings = m('payroll_settings', new Schema({
  Key: { type: String, default: 'default', unique: true },
  BasicPercent: { type: Number, default: 50 },     // of gross
  HraPercent: { type: Number, default: 40 },       // of basic
  PfEnabled: { type: Boolean, default: true }, PfPercent: { type: Number, default: 12 }, PfWageCap: { type: Number, default: 15000 },
  EsiEnabled: { type: Boolean, default: true }, EsiPercent: { type: Number, default: 0.75 }, EsiGrossLimit: { type: Number, default: 21000 },
  PtEnabled: { type: Boolean, default: true },
  PtSlabs: { type: [{ _id: false, From: Number, To: Number, Amount: Number }], default: [
    { From: 0, To: 21000, Amount: 0 }, { From: 21001, To: 30000, Amount: 23 }, { From: 30001, To: 45000, Amount: 53 },
    { From: 45001, To: 60000, Amount: 115 }, { From: 60001, To: 75000, Amount: 171 }, { From: 75001, To: 99999999, Amount: 208 }] },
  DayBasis: { type: String, enum: ['actual', '30', '26'], default: 'actual' },
  LatesPerHalfDay: { type: Number, default: 3 },
  CountAbsentAsLop: { type: Boolean, default: true },
  OtEnabled: { type: Boolean, default: false }, OtMultiplier: { type: Number, default: 1.5 },
  PayDay: { type: Number, default: 1 },
}, { timestamps: true }));

export const SalaryStructure = m('salary_structures', new Schema({
  Employee: { type: Id, ref: 'employees', unique: true },
  MonthlyGross: { type: Number, default: 0 },
  Allowances: [{ _id: false, Name: String, Amount: Number }], // fixed extras inside gross
  Deductions: [{ _id: false, Name: String, Amount: Number }], // fixed monthly (loan, advance…)
  PfApplicable: { type: Boolean, default: true }, EsiApplicable: { type: Boolean, default: true }, PtApplicable: { type: Boolean, default: true },
  BankName: String, AccountLast4: String, UAN: String, PAN: String,
  EffectiveFrom: Date,
}, { timestamps: true }));

export const PayrollRun = m('payroll_runs', new Schema({
  Month: { type: String, required: true, unique: true }, // YYYY-MM
  Status: { type: String, enum: ['Draft', 'Finalized'], default: 'Draft' },
  Items: [{ _id: false, Employee: { type: Id, ref: 'employees' }, Name: String, Code: String, Designation: String, Department: String,
    DaysInMonth: Number, PaidDays: Number, LopDays: Number, Lates: Number, OtHours: Number,
    Earnings: [{ _id: false, Name: String, Amount: Number }], DeductionsList: [{ _id: false, Name: String, Amount: Number }],
    Gross: Number, TotalDeductions: Number, Net: Number, EmployerPf: Number, EmployerEsi: Number }],
  Totals: { Gross: Number, Deductions: Number, Net: Number, Employees: Number },
  FinalizedBy: Actor, FinalizedAt: Date, CreatedBy: Actor,
}, { timestamps: true }));

export const AttendanceCorrection = m('attendance_corrections', new Schema({
  Employee: { type: Id, ref: 'employees', index: true }, Date: String, // YYYY-MM-DD
  CheckIn: String, CheckOut: String, // HH:mm
  Status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
  Reason: String, Approver: Actor, Note: String, DecidedAt: Date,
}, { timestamps: true }));

// Forgot to check out yesterday → blocked from checking in today → asks the top role to fix it.
// PrevCheckOut is saved on the previous day's record when approved; CheckIn is the time stamped on
// today's check-in when the employee checks in after approval (Used = true once consumed).
export const CheckInRequest = m('checkin_requests', new Schema({
  Employee: { type: Id, ref: 'employees', index: true },
  Date: String,          // today, YYYY-MM-DD (the day the check-in is wanted)
  PrevDate: String,      // the day the check-out was forgotten
  PrevCheckOut: String,  // HH:mm
  CheckIn: String,       // HH:mm
  Reason: String,
  Status: { type: String, enum: ['Pending', 'Approved', 'Rejected'], default: 'Pending' },
  Approver: Actor, Note: String, DecidedAt: Date,
  Used: { type: Boolean, default: false }, UsedAt: Date,
  Via: { type: String, default: 'web' }, // web | mobile
}, { timestamps: true }));

export const Shift = m('shifts', new Schema({
  Name: { type: String, required: true }, Start: { type: String, default: '09:30' }, End: { type: String, default: '18:30' },
  GraceMinutes: { type: Number, default: 15 }, WeekOffs: { type: [Number], default: [0] }, // 0 = Sunday
  OtAfterMinutes: { type: Number, default: 0 }, Color: { type: String, default: '#6366f1' }, Status: { type: String, default: 'Active' },
}, { timestamps: true }));

export const EmployeeDoc = m('employee_docs', new Schema({
  Employee: { type: Id, ref: 'employees', index: true }, Type: { type: String, default: 'other' }, Name: String,
  StoredAs: String, Size: Number, Mime: String, Number: String, Expiry: Date, Verified: { type: Boolean, default: false },
  RemindersSent: [Number], UploadedBy: Actor,
}, { timestamps: true }));

export const ChecklistTemplate = m('checklist_templates', new Schema({
  Name: String, Kind: { type: String, enum: ['onboarding', 'exit'], default: 'onboarding' },
  Items: [{ _id: false, Title: String, Owner: String }], // Owner: HR / IT / Manager / Employee / Accounts
}, { timestamps: true }));

export const EmployeeChecklist = m('employee_checklists', new Schema({
  Employee: { type: Id, ref: 'employees', index: true }, Kind: String, Name: String,
  Items: [{ Title: String, Owner: String, Done: { type: Boolean, default: false }, DoneBy: Actor, DoneAt: Date, Note: String }],
  Status: { type: String, enum: ['Open', 'Completed'], default: 'Open' }, DueDate: Date, CreatedBy: Actor,
}, { timestamps: true }));

export const Goal = m('goals', new Schema({
  Employee: { type: Id, ref: 'employees', index: true }, Period: String, // 2026-Q4
  Title: String, Description: String, Weight: { type: Number, default: 1 }, Progress: { type: Number, default: 0 },
  Status: { type: String, enum: ['On track', 'At risk', 'Behind', 'Done'], default: 'On track' }, CreatedBy: Actor,
}, { timestamps: true }));

export const Review = m('reviews', new Schema({
  Employee: { type: Id, ref: 'employees', index: true }, Reviewer: { type: Id, ref: 'employees' }, Period: String,
  SelfRating: Number, SelfComment: String, ManagerRating: Number, ManagerComment: String, Strengths: String, Improve: String,
  Status: { type: String, enum: ['Self review', 'Manager review', 'Completed'], default: 'Self review' },
}, { timestamps: true }));

export const LocationPing = m('location_pings', new Schema({
  Employee: { type: Id, ref: 'employees', index: true }, Lat: Number, Lng: Number, Accuracy: Number, Battery: Number, At: { type: Date, default: Date.now, index: true },
}));

export const Visit = m('field_visits', new Schema({
  Employee: { type: Id, ref: 'employees', index: true }, Place: String, Purpose: String, Notes: String, Lat: Number, Lng: Number,
  Photo: String, At: { type: Date, default: Date.now }, Outcome: String,
}, { timestamps: true }));
