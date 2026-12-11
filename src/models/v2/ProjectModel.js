import mongoose from 'mongoose';
import db from '../../config/db.js';

const ActorSchema = new mongoose.Schema({ id: String, Name: String, Role: String }, { _id: false });

const ProjectSchema = new mongoose.Schema(
  {
    Code: { type: String, required: true, uppercase: true, trim: true, unique: true }, // e.g. PMS
    Name: { type: String, required: true, trim: true },
    Description: String,
    Client: String,
    Department: { type: mongoose.Schema.Types.ObjectId, ref: 'departments' },
    Team: { type: mongoose.Schema.Types.ObjectId, ref: 'teams' },
    Manager: { type: mongoose.Schema.Types.ObjectId, ref: 'employees' },
    Members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'employees' }],
    Stage: { type: String, default: 'planning' }, // lookup: project_stage
    Priority: { type: String, default: 'medium' }, // lookup: priority
    Status: { type: String, enum: ['Active', 'On_Hold', 'Completed', 'Archived'], default: 'Active' },
    StartDate: Date,
    DueDate: Date,
    Tags: [String],
    Color: { type: String, default: '#6366f1' },
    RepoUrl: String,
    TaskSeq: { type: Number, default: 0 },
    GitSecret: { type: String, select: false }, // v2.6 webhook secret
    ClientVisible: { type: Boolean, default: false },
    CreatedBy: ActorSchema,
  },
  { timestamps: true }
);

const Project = db.model('projects', ProjectSchema);
export default Project;
