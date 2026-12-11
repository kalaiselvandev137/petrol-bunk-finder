import mongoose from 'mongoose';
import db from '../../config/db.js';

const ActivitySchema = new mongoose.Schema(
  {
    Actor: { id: String, Name: String, Role: String },
    Module: { type: String, index: true },
    Action: String, // created / updated / deleted / moved / reviewed ...
    Entity: String,
    EntityId: String,
    Project: { type: mongoose.Schema.Types.ObjectId, ref: 'projects', index: true },
    Message: String,
    Meta: { type: mongoose.Schema.Types.Mixed },
  },
  { timestamps: true }
);

const Activity = db.model('activities', ActivitySchema);
export default Activity;
