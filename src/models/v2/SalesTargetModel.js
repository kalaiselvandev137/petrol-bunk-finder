import mongoose from 'mongoose';
import db from '../../config/db.js';

const SalesTargetSchema = new mongoose.Schema(
  {
    Employee: { type: mongoose.Schema.Types.ObjectId, ref: 'employees' },
    SalesmanName: { type: String, required: true }, // matches Borrower.Sales_Man
    Month: { type: String, required: true }, // YYYY-MM
    TargetBorrowers: { type: Number, default: 0 },
    TargetApprovedAmount: { type: Number, default: 0 },
    TargetActiveAmount: { type: Number, default: 0 },
    Notes: String,
    CreatedBy: { id: String, Name: String },
  },
  { timestamps: true }
);
SalesTargetSchema.index({ SalesmanName: 1, Month: 1 }, { unique: true });

const SalesTarget = db.model('sales_targets', SalesTargetSchema);
export default SalesTarget;
