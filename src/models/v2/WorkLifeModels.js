// v2.8 — Promise-to-pay tracker, expense claims, peer recognition
import mongoose from 'mongoose';
import db from '../../config/db.js';
const { Schema } = mongoose;
const Id = Schema.Types.ObjectId;
const m = (name, schema) => db.models[name] || db.model(name, schema);

// ── Operations: promise to pay ──
export const PTP_STATUS = ['Pending', 'Kept', 'Partial', 'Broken'];
export const Ptp = m('ptps', new Schema({
  Borrower: { type: Id, index: true },
  BorrowerName: { type: String, required: true, trim: true },
  Mobile: String,
  DPD: { type: Number, default: 0 }, // snapshot when the promise was taken
  Amount: { type: Number, required: true },
  PromiseDate: { type: Date, required: true, index: true },
  Mode: { type: String, default: 'UPI' }, // Cash | UPI | Bank transfer | Cheque
  Status: { type: String, enum: PTP_STATUS, default: 'Pending', index: true },
  CollectedAmount: { type: Number, default: 0 },
  Owner: { type: Id, ref: 'employees', index: true },
  OwnerName: String,
  Notes: [{ _id: false, Text: String, By: String, At: { type: Date, default: Date.now } }],
  ClosedAt: Date,
}, { timestamps: true }));

// ── HR: expense claims ──
export const EXPENSE_CATEGORIES = ['Travel', 'Fuel', 'Food', 'Accommodation', 'Phone & Internet', 'Client meeting', 'Office supplies', 'Other'];
export const Expense = m('expense_claims', new Schema({
  Employee: { type: Id, ref: 'employees', required: true, index: true },
  Title: { type: String, required: true, trim: true },
  Category: { type: String, default: 'Travel' },
  Amount: { type: Number, required: true },
  ExpenseDate: { type: Date, required: true },
  BillNo: String,
  Description: String,
  Status: { type: String, enum: ['Pending', 'Approved', 'Rejected', 'Paid', 'Cancelled'], default: 'Pending', index: true },
  ApprovedAmount: Number,
  DecidedBy: { id: String, Name: String },
  DecidedAt: Date,
  DecisionNote: String,
  PaidOn: Date,
}, { timestamps: true }));

// ── People: recognition ──
export const KUDO_BADGES = ['Thank you', 'Team player', 'Problem solver', 'Above and beyond', 'Customer first'];
export const Kudo = m('kudos', new Schema({
  From: { type: Id, ref: 'employees', required: true },
  To: { type: Id, ref: 'employees', required: true, index: true },
  Badge: { type: String, default: 'Thank you' },
  Message: { type: String, required: true, trim: true, maxlength: 400 },
  Likes: [{ type: Id }],
}, { timestamps: true }));
