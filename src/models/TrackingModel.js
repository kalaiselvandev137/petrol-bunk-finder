import mongoose from 'mongoose'
import db from '../config/db.js'

const sessionSchema = new mongoose.Schema({
  employeeId: { type: mongoose.Schema.Types.ObjectId, required: true },
  employeeName: String,
  address: String, // copied from Employee.Address when the session starts
  date: { type: String, required: true }, // YYYY-MM-DD (IST)
  startTime: { type: Date, default: Date.now },
  endTime: Date,
  status: { type: String, enum: ['Active', 'Completed'], default: 'Active' },
  totalPoints: { type: Number, default: 0 },
  totalDistanceKm: { type: Number, default: 0 },
  durationSeconds: { type: Number, default: 0 },
  lastPoint: { latitude: Number, longitude: Number, timestamp: Date },
  filterState: mongoose.Schema.Types.Mixed, // distance filter memory between uploads
  roadDistanceKm: Number, // length of the line drawn on the map; shown everywhere once known
  routeDone: Boolean,     // finished session whose road line is complete
  routeRetryAt: Date,     // wait until then after a Google Roads error
}, { timestamps: true })
sessionSchema.index({ employeeId: 1, status: 1 })
sessionSchema.index({ date: 1, employeeId: 1 })

const pointSchema = new mongoose.Schema({
  sessionId: { type: mongoose.Schema.Types.ObjectId, required: true },
  employeeId: { type: mongoose.Schema.Types.ObjectId, required: true },
  latitude: Number,
  longitude: Number,
  accuracy: Number,
  speed: Number,
  timestamp: { type: Date, required: true },
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 90 }, // auto-delete after 90 days
})
pointSchema.index({ sessionId: 1, timestamp: 1 }, { unique: true })

// Road-snapped route of a session (see services/roadSnap.js). Cached so Google is called once per
// new batch of points, not on every page refresh. A live session only snaps its NEW points.
const routeSchema = new mongoose.Schema({
  sessionId: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true },
  path: { type: [[Number]], default: [] }, // [[lat, lng], …] along the roads
  version: Number, // filter version; older caches are rebuilt
  filterState: mongoose.Schema.Types.Mixed,
  anchor: { latitude: Number, longitude: Number, timestamp: Date }, // last cleaned GPS point already snapped
  processedUntil: Date, // timestamp of the last raw point already handled
  createdAt: { type: Date, default: Date.now, expires: 60 * 60 * 24 * 90 },
})

const consentSchema = new mongoose.Schema({
  employeeId: { type: mongoose.Schema.Types.ObjectId, required: true, unique: true },
  noticeVersion: Number,
  acceptedAt: { type: Date, default: Date.now },
})


const TrackingSession = db.model('tracking_sessions', sessionSchema)
const LocationPoint = db.model('tracking_points', pointSchema)
const TrackingConsent = db.model('tracking_consents', consentSchema)
const RouteCache = db.model('tracking_routes', routeSchema)

export { TrackingSession, LocationPoint, TrackingConsent, RouteCache }