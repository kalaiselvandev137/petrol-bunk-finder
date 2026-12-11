import mongoose from 'mongoose';
import db from '../../config/db.js';

const CommentSchema = new mongoose.Schema(
  {
    Task: { type: mongoose.Schema.Types.ObjectId, ref: 'tasks', required: true, index: true },
    Project: { type: mongoose.Schema.Types.ObjectId, ref: 'projects' },
    Author: { id: String, Name: String, Role: String },
    Body: { type: String, required: true },
    Kind: { type: String, enum: ['comment', 'review', 'system'], default: 'comment' },
    ReviewDecision: { type: String, enum: ['Approved', 'Changes_Requested', null], default: null },
  },
  { timestamps: true }
);

const TaskComment = db.model('task_comments', CommentSchema);
export default TaskComment;
