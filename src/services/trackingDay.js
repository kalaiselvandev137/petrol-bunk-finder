// The rules for WHEN a tracked day ends and WHAT its distance is. Used by tracking and attendance,
// so the cards, the map and the attendance register always agree.
//
//  • checked out (normally or by an approved "Request check-in") → the day ends at that time
//  • never checked out → the day ends at its last GPS point, never on the next day
//  • GPS points after the end time are not shown and not counted
import { TrackingSession, LocationPoint, RouteCache } from '../models/TrackingModel.js'
import { Attendance } from '../models/AttendanceModel.js'
import { cleanPoints, haversineM } from './roadSnap.js'

export const istDate = (d = new Date()) =>
  new Date(d.getTime() + 5.5 * 3600 * 1000).toISOString().slice(0, 10)

export const gpsKm = (points) => {
  let m = 0
  for (let i = 1; i < points.length; i++) m += haversineM(points[i - 1], points[i])
  return Number((m / 1000).toFixed(3))
}

// count, distance and last position again from the stored points up to the end time
async function recount(s, end) {
  const points = await LocationPoint.find({ sessionId: s._id, timestamp: { $lte: end } })
    .sort({ timestamp: 1 }).select('latitude longitude accuracy speed timestamp -_id').lean()
  // points are auto-deleted after 90 days: then keep the stored totals
  if (!points.length && !(await LocationPoint.exists({ sessionId: s._id }))) return
  const last = points[points.length - 1]
  s.totalPoints = points.length
  s.totalDistanceKm = gpsKm(cleanPoints(points).kept)
  s.lastPoint = last ? { latitude: last.latitude, longitude: last.longitude, timestamp: last.timestamp } : undefined
  s.roadDistanceKm = undefined
  s.routeDone = false
  s.routeRetryAt = undefined
  await RouteCache.deleteOne({ sessionId: s._id }) // the road line is rebuilt without the removed points
}

/**
 * Makes every session of one employee-day end at the right time. Safe to call again and again:
 * nothing is written when the sessions are already correct.
 * force = recount even if the end time does not change (late points arrived).
 */
export async function settleDay(employeeId, date, { force = false } = {}) {
  const [sessions, att] = await Promise.all([
    TrackingSession.find({ employeeId, date }).sort({ startTime: 1 }),
    Attendance.findOne({ employeeId, date }).select('checkOutAt checkOutViaRequest').lean(),
  ])
  const past = date < istDate()
  const out = att?.checkOutAt && istDate(att.checkOutAt) === date ? att.checkOutAt : null

  for (let i = 0; i < sessions.length; i++) {
    const s = sessions[i]
    const open = s.status === 'Active'
    if (!past && !out) continue // still working today

    const isLast = i === sessions.length - 1
    let end = s.endTime
    if (att?.checkOutViaRequest && out && isLast) end = out // the time the employee gave
    else if (open || !end || istDate(end) !== date) {
      const lastPoint = out ? null : await LocationPoint.findOne({ sessionId: s._id, timestamp: { $lte: new Date(`${date}T23:59:59.999+05:30`) } })
        .sort({ timestamp: -1 }).select('timestamp').lean()
      end = out || lastPoint?.timestamp || s.startTime
    } else if (out && end - out > 60000) end = out
    if (end < s.startTime) end = s.startTime

    const changed = open || !s.endTime || Math.abs(end - s.endTime) > 1000
    if (!changed && !force) continue
    s.endTime = end
    s.status = 'Completed'
    s.durationSeconds = Math.round((end - s.startTime) / 1000)
    await recount(s, end)
    await s.save()
  }
}
