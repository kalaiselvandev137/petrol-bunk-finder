import mongoose from 'mongoose';
import db from '../../config/db.js';

const PermissionSchema = new mongoose.Schema(
  { Module: { type: String, required: true }, Actions: [{ type: String }] },
  { _id: false }
);

const RoleSchema = new mongoose.Schema(
  {
    Key: { type: String, required: true, unique: true, trim: true }, // stored on Employee.Role
    Name: { type: String, required: true, trim: true },
    Description: String,
    Department: { type: mongoose.Schema.Types.ObjectId, ref: 'departments' },
    Level: { type: Number, default: 5 }, // 1 = top of hierarchy
    BaseAccess: { type: String, enum: ['Admin', 'Sales_Man', 'None'], default: 'None' }, // v1 bridge
    Permissions: [PermissionSchema],
    HomePath: { type: String, default: '/dashboard/adminhome' },
    Color: { type: String, default: '#6366f1' },
    IsSystem: { type: Boolean, default: false },
    Status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  { timestamps: true }
);

const Role = db.model('roles', RoleSchema);
export default Role;
