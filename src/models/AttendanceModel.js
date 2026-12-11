import mongoose from 'mongoose';
import db from '../config/db.js';

const PointSchema = new mongoose.Schema(
  { latitude: Number, longitude: Number },
  { _id: false }
);

const AttendanceSchema = new mongoose.Schema({
  employeeId: { type: mongoose.Schema.Types.ObjectId, ref: 'employees',required: true},
  date: {
    type: String, // Format: YYYY-MM-DD
    required: true
  },
  status: {
    type: String,
    required: true,
    default:"Not Marked"
  },
  markedAt: {
    type: Date,
    default: Date.now
  },
  notes: {
    type: String
  },
   // ---- self check-in / check-out from the mobile app ----
  checkInAt: { type: Date },
  checkOutAt: { type: Date },
  checkInLocation: { type: PointSchema },
  checkOutLocation: { type: PointSchema },
  source: { type: String, default: 'admin' },
  // ---- v2.3 web check-in: selfie, face match, geo-fence ----
  checkInSelfie: String,
  checkOutSelfie: String,
  checkInAccuracy: Number,
  checkOutAccuracy: Number,
  faceVerified: Boolean,
  checkOutFaceVerified: Boolean,
  checkInDescriptor: { type: [Number], select: false }, // so check-out can be matched to the same face
  faceDistance: Number, // legacy (browser descriptor match)
  faceSimilarity: Number, // Rekognition similarity % at check-in
  checkOutFaceSimilarity: Number,
  geoStatus: String,        // inside | outside | unknown
  officeName: String,
  distanceMeters: Number,
  late: Boolean,
  lateMinutes: Number,
  workMinutes: Number,
  overtimeMinutes: Number,
  shiftName: String,
  checkInNote: String,
  checkOutNote: String,
  // times that came from an approved "request check-in" (not from the live button press)
  checkInViaRequest: Boolean,
  checkOutViaRequest: Boolean
}, {
  timestamps: true
});

// Compound index to ensure one record per employee per day
AttendanceSchema.index({ employeeId: 1, date: 1 }, { unique: true });

const Attendance = db.model('attendances', AttendanceSchema)
export { Attendance }