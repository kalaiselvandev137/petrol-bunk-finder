import mongoose from 'mongoose';
import db from '../config/db.js';

// One row per phone that can receive push notifications (Expo push token).
const pushDeviceSchema = new mongoose.Schema(
  {
    employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'employees', required: true, index: true },
    token: { type: String, required: true, unique: true }, // ExponentPushToken[...]
    platform: { type: String, default: 'android' },
    lastReminderAt: Date, // last check-in reminder sent to this phone
  },
  { timestamps: true }
);

const PushDevice = db.model('push_devices', pushDeviceSchema);
export default PushDevice;
