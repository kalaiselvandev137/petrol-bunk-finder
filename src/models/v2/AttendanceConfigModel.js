import mongoose from 'mongoose';
import db from '../../config/db.js';

// Office / site locations used for geo-fenced check-in
const OfficeSchema = new mongoose.Schema(
  {
    Name: { type: String, required: true },
    Address: String,
    Latitude: { type: Number, required: true },
    Longitude: { type: Number, required: true },
    RadiusMeters: { type: Number, default: 200 },
    Status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  { timestamps: true }
);

// One policy document for the whole company
const PolicySchema = new mongoose.Schema(
  {
    Key: { type: String, default: 'default', unique: true },
    ShiftStart: { type: String, default: '09:30' }, // HH:mm
    ShiftEnd: { type: String, default: '18:30' },
    GraceMinutes: { type: Number, default: 15 },
    HalfDayMinutes: { type: Number, default: 240 }, // worked less than this = half day
    RequireSelfie: { type: Boolean, default: true },
    RequireFace: { type: Boolean, default: true }, // face must match the enrolled face (people must enrol first)
    FaceThreshold: { type: Number, default: 0.45 }, // legacy (browser matching), no longer used
    FaceMinSimilarity: { type: Number, default: 90 }, // Rekognition similarity %, higher = stricter
    Geofence: { type: String, enum: ['off', 'warn', 'block'], default: 'warn' },
    AnywhereRoles: { type: [String], default: ['Sales_Man'] }, // field roles allowed outside offices
    // ---- check-in rules for field staff ----
    EnforceCheckIn: { type: Boolean, default: true }, // DPD / field updates / dealers / daily updates need a check-in first
    BlockAfterCheckOut: { type: Boolean, default: false }, // also lock those tasks once they have checked out
    CheckInReminder: {
      Enabled: { type: Boolean, default: true },
      StartTime: { type: String, default: '09:00' }, // HH:mm IST, first reminder
      EndTime: { type: String, default: '11:00' }, // HH:mm IST, reminders stop
      IntervalMinutes: { type: Number, default: 15 }, // repeat until they check in
      Days: { type: [Number], default: [1, 2, 3, 4, 5, 6] }, // 0 = Sunday
      Title: { type: String, default: 'Time to check in' },
      Body: { type: String, default: 'Please check in to start your day. DPD, field updates and dealers stay locked until you do.' },
    },
  },
  { timestamps: true }
);

export const Office = db.model('offices', OfficeSchema);
export const AttendancePolicy = db.model('attendance_policies', PolicySchema);
