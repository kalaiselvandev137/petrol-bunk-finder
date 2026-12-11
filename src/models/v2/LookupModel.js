import mongoose from 'mongoose';
import db from '../../config/db.js';

// A category = one dropdown (e.g. "task_status")
const LookupCategorySchema = new mongoose.Schema(
  {
    Key: { type: String, required: true, unique: true, trim: true },
    Name: { type: String, required: true },
    Description: String,
    Module: String, // which screen uses it (for grouping in the UI)
    ParentCategory: String, // for dependent dropdowns (e.g. city → state)
    AllowQuickAdd: { type: Boolean, default: true }, // "+" button beside the dropdown
    IsSystem: { type: Boolean, default: false },
    Status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  { timestamps: true }
);

// An option inside a dropdown
const LookupSchema = new mongoose.Schema(
  {
    Category: { type: String, required: true, index: true },
    Label: { type: String, required: true, trim: true },
    Value: { type: String, required: true, trim: true },
    Color: { type: String, default: '#64748b' },
    Order: { type: Number, default: 0 },
    Parent: { type: String }, // Value of the parent option (dependent dropdown)
    Meta: { type: mongoose.Schema.Types.Mixed, default: {} }, // e.g. { isDone: true }
    IsDefault: { type: Boolean, default: false },
    Status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  { timestamps: true }
);
LookupSchema.index({ Category: 1, Value: 1 }, { unique: true });

export const LookupCategory = db.model('lookup_categories', LookupCategorySchema);
export const Lookup = db.model('lookups', LookupSchema);
