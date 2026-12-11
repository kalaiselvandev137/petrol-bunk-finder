import mongoose from 'mongoose';
import db from '../../config/db.js';

const AnnouncementSchema = new mongoose.Schema(
  {
    Title: { type: String, required: true },
    Body: { type: String, default: '' },
    Department: { type: mongoose.Schema.Types.ObjectId, ref: 'departments' }, // empty = everyone
    Pinned: { type: Boolean, default: false },
    ExpiresAt: Date,
    CreatedBy: { id: String, Name: String },
  },
  { timestamps: true }
);

const Announcement = db.model('announcements', AnnouncementSchema);
export default Announcement;
