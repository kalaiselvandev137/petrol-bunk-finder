import mongoose from 'mongoose';
import db from '../../config/db.js';

const ActorSchema = new mongoose.Schema({ id: String, Name: String, Role: String }, { _id: false });

const TaskSchema = new mongoose.Schema(
  {
    Project: { type: mongoose.Schema.Types.ObjectId, ref: 'projects', required: true, index: true },
    Key: { type: String, index: true }, // e.g. PMS-12
    Title: { type: String, required: true, trim: true },
    Description: String,
    Type: { type: String, default: 'feature' }, // lookup: task_type
    Status: { type: String, default: 'todo', index: true }, // lookup: task_status
    Priority: { type: String, default: 'medium' }, // lookup: priority
    Assignee: { type: mongoose.Schema.Types.ObjectId, ref: 'employees', index: true },
    Reviewer: { type: mongoose.Schema.Types.ObjectId, ref: 'employees' },
    ReviewStatus: { type: String, enum: ['None', 'Pending', 'Approved', 'Changes_Requested'], default: 'None' },
    Reporter: ActorSchema,
    StartDate: Date,
    DueDate: Date,
    EstimateHours: { type: Number, default: 0 },
    LoggedHours: { type: Number, default: 0 },
    Checklist: [{ Text: String, Done: { type: Boolean, default: false } }],
    Labels: [String],
    Attachments: [String],
    Order: { type: Number, default: 0 },
    // v2.6 sprints, bug reports
    Sprint: { type: mongoose.Schema.Types.ObjectId, ref: 'sprints', index: true },
    Severity: String, // bug: minor | major | critical | blocker
    Steps: String, Expected: String, Actual: String, Environment: String,
    CompletedAt: Date,
  },
  { timestamps: true }
);

const Task = db.model('tasks', TaskSchema);
export default Task;
