import mongoose from 'mongoose';
import db from '../../config/db.js';

const DepartmentSchema = new mongoose.Schema(
  {
    Name: { type: String, required: true, trim: true },
    Code: { type: String, trim: true },
    Description: String,
    Head: { type: mongoose.Schema.Types.ObjectId, ref: 'employees' },
    Color: { type: String, default: '#0ea5e9' },
    Status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  { timestamps: true }
);

const Department = db.model('departments', DepartmentSchema);
export default Department;
