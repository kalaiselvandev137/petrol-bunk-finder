import mongoose from 'mongoose';
import db from '../../config/db.js';

// v2.3 — every live notification is also saved so the bell keeps history
const NotificationSchema = new mongoose.Schema(
  {
    User: { type: String, required: true, index: true },
    Type: String,
    Title: String,
    Body: String,
    Link: String,
    Read: { type: Boolean, default: false, index: true },
  },
  { timestamps: true }
);
NotificationSchema.index({ User: 1, createdAt: -1 });

const UserNotification = db.model('user_notifications', NotificationSchema);
export default UserNotification;
