import mongoose from 'mongoose'
import { Employee } from '../models/EmployeeModel.js'
import {
  TrackingSession, LocationPoint, TrackingConsent, RouteCache,
} from '../models/TrackingModel.js'
import {
  CONFIG as SNAP, cleanPoints, snapPath, pathKm, roadsKey, googleRoadsFetcher,
} from '../services/roadSnap.js'
import { istDate, settleDay } from '../services/trackingDay.js'
import { Attendance } from '../models/AttendanceModel.js'

// ---- helpers ---------------------------------------------------------------

const fullName = (e) => [e.First_Name, e.Last_Name].filter(Boolean).join(' ')

const getEmployee = async (req) => {
  const u = req.user?.user || req.user?.employee || req.user || {}
  const id = u._id || u.id || u.userId || u.Id || u.employeeId || u.user_id || u.sub
  const select = 'First_Name Last_Name Address Role'

  if (id && mongoose.isValidObjectId(id)) {
    const e = await Employee.findById(id).select(select)
    if (e) return e
  }
  const email = u.Email || u.email
  if (email) {
    const e = await Employee.findOne({ Email: email }).select(select)
    if (e) return e
  }
  console.log('Tracking: employee not found for JWT payload:', req.user) // remove once it works
  return null
}

const fail = (res, e) => {
  console.error('tracking error:', e)
  res.status(500).json({ success: false, message: 'Server error' })
}

// salesman endpoints: the employee must be found
const handle = (fn) => async (req, res) => {
  try {
    const emp = await getEmployee(req)
    if (!emp) return res.status(401).json({ success: false, message: 'Employee not found' })
    await fn(req, res, emp)
  } catch (e) { fail(res, e) }
}

// admin endpoints: the role is already checked by authMiddleware
const adminHandle = (fn) => async (req, res) => {
  try {
    await fn(req, res)
  } catch (e) { fail(res, e) }
}

const toRad = (x) => (x * Math.PI) / 180
const haversineKm = (a, b) => {
  const h =
    Math.sin(toRad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) *
      Math.sin(toRad(b.longitude - a.longitude) / 2) ** 2
  return 2 * 6371 * Math.asin(Math.sqrt(h))
}

// one distance everywhere: the road line when it is known, else the filtered GPS distance
const shown = ({ roadDistanceKm, filterState, ...s }) =>
  ({ ...s, totalDistanceKm: roadDistanceKm ?? s.totalDistanceKm })

// ---- consent (Sales_Man) ---------------------------------------------------

export const getConsent = handle(async (req, res, emp) => {
  const accepted = !!(await TrackingConsent.exists({ employeeId: emp._id }))
  res.json({ success: true, accepted })
})

export const saveConsent = handle(async (req, res, emp) => {
  await TrackingConsent.updateOne(
    { employeeId: emp._id },
    { $set: { noticeVersion: Number(req.body.noticeVersion) || 1, acceptedAt: new Date() } },
    { upsert: true }
  )
  res.json({ success: true })
})

// ---- write endpoints (Sales_Man) ------------------------------------------

// Idempotent: returns today's active session, or creates one
export const startSession = handle(async (req, res, emp) => {
  if (!(await TrackingConsent.exists({ employeeId: emp._id }))) {
    return res.status(403).json({ success: false, message: 'Consent required' })
  }
  const today = istDate()
  // close sessions left open on earlier days: at that day's end time, NOT at this check-in
  const stale = await TrackingSession.distinct('date', { employeeId: emp._id, status: 'Active', date: { $lt: today } })
  for (const date of stale) await settleDay(emp._id, date)

  let s = await TrackingSession.findOne({ employeeId: emp._id, date: today, status: 'Active' }).sort({ startTime: -1 })
  if (!s) {
    if (await Attendance.exists({ employeeId: emp._id, date: today, checkOutAt: { $ne: null } })) {
      return res.status(409).json({ success: false, message: 'Already checked out' })
    }
    s = await TrackingSession.create({
      employeeId: emp._id,
      employeeName: fullName(emp),
      address: emp.Address || '',
      date: today,
    })
  }
  res.json({ success: true, session: s })
})

export const saveLocationPoints = handle(async (req, res, emp) => {
  const { sessionId, points } = req.body
  if (!mongoose.isValidObjectId(sessionId) || !Array.isArray(points) || !points.length || points.length > 300) {
    return res.status(400).json({ success: false, message: 'Invalid request' })
  }
  const s = await TrackingSession.findOne({ _id: sessionId, employeeId: emp._id })
  if (!s) return res.status(404).json({ success: false, message: 'Session not found' })
  if (s.status !== 'Active') return res.status(409).json({ success: false, message: 'Session ended' })

  const lastTs = s.lastPoint?.timestamp ? s.lastPoint.timestamp.getTime() : 0
  const valid = points
    .map((p) => ({
      latitude: Number(p.latitude),
      longitude: Number(p.longitude),
      accuracy: p.accuracy == null ? null : Number(p.accuracy),
      speed: p.speed == null ? null : Number(p.speed),
      timestamp: new Date(Number(p.timestamp)),
    }))
    .filter((p) =>
      Number.isFinite(p.latitude) && Math.abs(p.latitude) <= 90 &&
      Number.isFinite(p.longitude) && Math.abs(p.longitude) <= 180 &&
      !isNaN(p.timestamp.getTime())
    )
    .sort((a, b) => a.timestamp - b.timestamp)

  // points queued offline on an earlier day belong to THAT day's session, not to today's
  const earlier = valid.filter((p) => istDate(p.timestamp) < s.date)
  for (const date of new Set(earlier.map((p) => istDate(p.timestamp)))) {
    const old = await TrackingSession.findOne({ employeeId: emp._id, date }).sort({ startTime: -1 })
    if (!old) continue
    try {
      await LocationPoint.insertMany(
        earlier.filter((p) => istDate(p.timestamp) === date && p.timestamp >= old.startTime)
          .map((p) => ({ ...p, sessionId: old._id, employeeId: emp._id })),
        { ordered: false }
      )
    } catch (e) {
      if (e.code !== 11000) throw e
    }
    await settleDay(emp._id, date, { force: true })
  }

  const clean = valid.filter((p) => istDate(p.timestamp) === s.date && p.timestamp.getTime() > lastTs) // drops retried duplicates

  if (!clean.length) return res.json({ success: true, saved: 0 })

  let prev = s.filterState?.anchor || null
  const { kept, state } = cleanPoints(clean, s.filterState)
  let added = 0
  for (const p of kept) {
    if (prev) added += haversineKm(prev, p)
    prev = p
  }

  try {
    await LocationPoint.insertMany(
      clean.map((p) => ({ ...p, sessionId: s._id, employeeId: emp._id })),
      { ordered: false }
    )
  } catch (e) {
    if (e.code !== 11000) throw e // duplicate timestamps are fine
  }

  const last = clean[clean.length - 1]
  // the live marker follows the newest GOOD fix, so a weak (±100 m) fix cannot throw it off
  const good = [...clean].reverse().find((p) => p.accuracy == null || p.accuracy <= SNAP.MAX_ACCURACY_M)
  const spot = good || (s.lastPoint?.latitude != null ? s.lastPoint : last)
  await TrackingSession.updateOne(
    { _id: s._id },
    {
      $inc: { totalPoints: clean.length, totalDistanceKm: Number(added.toFixed(3)) },
      $set: {
        lastPoint: { latitude: spot.latitude, longitude: spot.longitude, timestamp: last.timestamp },
        filterState: state,
      },
    }
  )
  res.json({ success: true, saved: clean.length })
})

export const endSession = handle(async (req, res, emp) => {
  const { sessionId } = req.body
  const s = mongoose.isValidObjectId(sessionId)
    ? await TrackingSession.findOne({ _id: sessionId, employeeId: emp._id })
    : null
  if (!s) return res.status(404).json({ success: false, message: 'Session not found' })
  if (s.status === 'Active') {
    if (s.date < istDate()) await settleDay(emp._id, s.date)
    else await closeSession(s)
  }
  res.json({ success: true, session: await TrackingSession.findById(s._id) })
})

// ---- read endpoints (Admin / Management only) -----------------------------

export const getTrackingSessions = adminHandle(async (req, res) => {
  const { date, employeeId } = req.query
  const q = {}
  if (date) q.date = date
  if (employeeId && mongoose.isValidObjectId(employeeId)) q.employeeId = employeeId

  const find = () => TrackingSession.find(q).sort({ startTime: -1 }).limit(500).lean()
  let rows = await find()

  // repair days left open (or closed on the next day), then fill in the road distance
  const today = istDate()
  const wrong = rows.filter((s) => s.date < today && (s.status === 'Active' || (s.endTime && istDate(s.endTime) !== s.date)))
  for (const s of wrong) await settleDay(s.employeeId, s.date)
  if (wrong.length) rows = await find()

  if (date) {
    // live sessions are snapped here only in full blocks of 100 points, to keep Google calls low
    await Promise.all(rows.filter((s) => !s.routeDone).map((s) =>
      snappedRoute(s, s.status === 'Active' ? SNAP.CHUNK : 1).catch((e) => console.error('route failed:', e.message))))
    rows = await find()
  }
  const resdata = rows.map(shown)
  res.json({ success: true, resdata })
})

export const getSessionPoints = adminHandle(async (req, res) => {
  const { sessionId } = req.query
  if (!mongoose.isValidObjectId(sessionId)) {
    return res.status(400).json({ success: false, message: 'Invalid sessionId' })
  }
  const session = await TrackingSession.findById(sessionId).lean()
  const all = await LocationPoint.find({ sessionId, ...upToEnd(session) }).sort({ timestamp: 1 })
    .select('latitude longitude accuracy speed timestamp -_id').lean()
  const resdata = cleanPoints(all).kept // points used for the route and km
  // every recorded point, for checking visits (Raw view). Never used for distance.
  const used = new Set(resdata)
  const raw = all.map((p) => ({
    ...p,
    used: used.has(p),
    note: used.has(p) ? undefined : p.accuracy > SNAP.MAX_ACCURACY_M ? 'weak signal' : 'no real movement',
  }))
  res.json({ success: true, session: session && shown(session), resdata, raw })
})

const upToEnd = (s) => (s?.status === 'Completed' && s.endTime ? { timestamp: { $lte: s.endTime } } : {})

// ---- road-snapped route (Admin / Management only) --------------------------
// Returns the trail following real roads (Google Roads API). Heavy lifting is cached per session:
// only points that arrived since the last call are sent to Google. If snapping is not possible the
// answer has snapped:false and the web page keeps drawing the raw GPS line.

const r6 = (n) => Math.round(n * 1e6) / 1e6
const FILTER_VERSION = 3
const inflight = new Map() // sessionId → promise, so two admins opening the same trail share one Google call

async function buildSnappedRoute(session, minBatch) {
  const key = roadsKey()
  const sessionId = session._id
  const stored = await RouteCache.findOne({ sessionId }).lean()
  const cache = stored?.version === FILTER_VERSION ? stored : null
  const anchor = cache?.anchor?.latitude != null ? cache.anchor : null

  const end = upToEnd(session).timestamp
  const after = cache?.processedUntil ? { $gt: cache.processedUntil } : null
  const fresh = await LocationPoint.find({
    sessionId, ...(end || after ? { timestamp: { ...end, ...after } } : {}),
  }).sort({ timestamp: 1 }).select('latitude longitude accuracy speed timestamp -_id').lean()

  const { kept, lastTs, state } = cleanPoints(fresh, cache?.filterState)
  const finished = session.status !== 'Active'
  let path = cache?.path || []
  let tail = kept // cleaned points not snapped yet (shown as-is)
  let reason, detail

  const enough = kept.length >= (finished ? 1 : minBatch)
  const waiting = session.routeRetryAt && session.routeRetryAt > new Date()
  const canSnap = anchor ? kept.length >= 1 : kept.length >= 2
  if (!key) {
    if (kept.length) reason = 'ROADS_KEY_MISSING'
  } else if (enough && canSnap && !waiting) {
    try {
      const snapped = await snapPath(anchor ? [anchor, ...kept] : kept, googleRoadsFetcher(key))
      let add = snapped.map((p) => [r6(p.lat), r6(p.lng)])
      const lastOld = path[path.length - 1]
      // the first new point is the already-drawn anchor again
      if (lastOld && add.length && Math.abs(lastOld[0] - add[0][0]) < 3e-5 && Math.abs(lastOld[1] - add[0][1]) < 3e-5) add = add.slice(1)
      path = path.concat(add)
      const last = kept[kept.length - 1]
      await RouteCache.updateOne(
        { sessionId },
        { $set: { path, version: FILTER_VERSION, filterState: state, anchor: { latitude: last.latitude, longitude: last.longitude, timestamp: last.timestamp }, processedUntil: lastTs } },
        { upsert: true }
      )
      tail = []
    } catch (e) {
      console.error('road snapping failed:', e.message)
      reason = 'SNAP_FAILED'
      detail = e.message
      await TrackingSession.updateOne({ _id: sessionId }, { $set: { routeRetryAt: new Date(Date.now() + 10 * 60000) } })
    }
  }

  const tailPath = tail.map((p) => [r6(p.latitude), r6(p.longitude)])
  const snapped = path.length > 1
  const distanceKm = Number(pathKm(path.concat(tailPath)).toFixed(2))
  // remember the drawn length so the cards show the same number as the map
  const set = {}
  if (fresh.length || path.length) set.roadDistanceKm = distanceKm // 0 km too, when he has not moved
  if (finished && !reason && !waiting) set.routeDone = true
  if (Object.keys(set).length) await TrackingSession.updateOne({ _id: sessionId }, { $set: set })
  return {
    snapped,
    reason: snapped ? undefined : reason || (kept.length < 2 ? 'NOT_ENOUGH_POINTS' : undefined),
    detail,               // Google's error text when snapping failed
    path,                 // [[lat, lng], …] on the roads
    tail: tailPath,       // newest points not snapped yet (live sessions), drawn straight
    distanceKm,
  }
}

// one build per session at a time, so two admins share one Google call
function snappedRoute(session, minBatch = SNAP.MIN_BATCH) {
  const k = String(session._id)
  if (!inflight.has(k)) inflight.set(k, buildSnappedRoute(session, minBatch).finally(() => inflight.delete(k)))
  return inflight.get(k)
}

export const getSnappedRoute = adminHandle(async (req, res) => {
  const { sessionId } = req.query
  if (!mongoose.isValidObjectId(sessionId)) {
    return res.status(400).json({ success: false, message: 'Invalid sessionId' })
  }
  const session = await TrackingSession.findById(sessionId).lean()
  if (!session) return res.status(404).json({ success: false, message: 'Session not found' })

  res.json({ success: true, ...(await snappedRoute(session)) })
})
