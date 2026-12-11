import mongoose from 'mongoose';
import db from '../../config/db.js';

const LeaveSchema = new mongoose.Schema(
  {
    Employee: { type: mongoose.Schema.Types.ObjectId, ref: 'employees', required: true, index: true },
    Type: { type: String, required: true }, // lookup: leave_type
    From: { type: Date, required: true },
    To: { type: Date, required: true },
    HalfDay: { type: Boolean, default: false },
    Days: { type: Number, default: 1 },
    Reason: String,
    Status: { type: String, enum: ['Pending', 'Approved', 'Rejected', 'Cancelled'], default: 'Pending', index: true },
    Approver: { id: String, Name: String },
    ApproverNote: String,
    DecidedAt: Date,
    AppliedBy: { id: String, Name: String },
  },
  { timestamps: true }
);

const Leave = db.model('leaves', LeaveSchema);
export default Leave;
