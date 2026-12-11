import mongoose from 'mongoose';
import db from '../../config/db.js';

const TeamSchema = new mongoose.Schema(
  {
    Name: { type: String, required: true, trim: true },
    Department: { type: mongoose.Schema.Types.ObjectId, ref: 'departments' },
    Lead: { type: mongoose.Schema.Types.ObjectId, ref: 'employees' },
    Members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'employees' }],
    Description: String,
    Color: { type: String, default: '#f59e0b' },
    Status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  { timestamps: true }
);

const Team = db.model('teams', TeamSchema);
export default Team;
