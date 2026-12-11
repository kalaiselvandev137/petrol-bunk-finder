import { Attendance } from '../models/AttendanceModel.js'
import { Employee } from '../models/EmployeeModel.js'
import { compareFaces, loadReference } from '../services/faceVerifyService.js'
import { Saveimages } from '../services/Imageservice.js'
import { getPolicy } from './v2/AttendanceV2Controller.js'
import { blockAfterCheckOut, enforceCheckIn } from '../services/checkInPolicy.js'
import { checkInGate, approvedCheckIn, markRequestUsed, shiftFor, closeWork } from '../services/v2/attendanceCore.js'
import { broadcast } from '../socket/index.js'

// Today's calendar date in India as 'YYYY-MM-DD' (don't trust the phone's clock)
const todayIST = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata' }).format(new Date())

const readPoint = (b) => {
  const latitude = parseFloat(b?.latitude)
  const longitude = parseFloat(b?.longitude)
  const ok =
    Number.isFinite(latitude) && Number.isFinite(longitude) &&
    Math.abs(latitude) <= 90 && Math.abs(longitude) <= 180
  return ok ? { latitude, longitude } : undefined
}

const isLeave = (status) => String(status || '').toLowerCase().startsWith('leave')

// ---- POST /apicheckin  { latitude, longitude } ------------------------------
// Employee identity comes from the token, never from the body.

export const checkIn = async (req, res) => {
  try {
    const employeeId = req.user.id
    const date = todayIST()
    const point = readPoint(req.body)
    const now = new Date()

    let rec = await Attendance.findOne({ employeeId, date })

    if (rec && isLeave(rec.status)) {
      return res.status(409).send({ success: false, code: 'ON_LEAVE', message: 'You are marked on leave today' })
    }

    const alreadyIn = !!(rec?.checkInAt && !rec?.checkOutAt)

    // forgot to check out on an earlier day? → must send a "Request check-in" first (same rule as the web)
    if (!alreadyIn) {
      const gate = await checkInGate(employeeId, date)
      if (gate.blocked) {
        return res.status(409).send({ success: false, code: gate.code, message: gate.message, gate })
      }
    }
    let face = {}

    // ---- face verification (skipped only for the idempotent "already checked in" case) ----
    if (!alreadyIn) {
      if (!req.file) {
        return res.status(400).send({ success: false, message: 'A live selfie is required to check in' })
      }

      const emp = await Employee.findById(employeeId).select('face_verify_reference_image')
      const refPath = emp?.face_verify_reference_image?.[0]
      if (!refPath) {
        return res.status(412).send({
          success: false, code: 'NO_REFERENCE',
          message: 'Face reference photo is not set. Please go to Settings -> My Account -> Face Verification.',
        })
      }

      const result = await compareFaces(req.file.buffer, await loadReference(refPath))

      if (!result.matched) {
        console.warn(`Face mismatch for employee ${employeeId} at ${now.toISOString()}`, result)
        return res.status(403).send({
          success: false, code: 'FACE_MISMATCH',
          message: result.noFace
            ? 'No clear face detected. Retake the photo in good light.'
            : 'Face verification failed. Check-in denied.',
        })
      }

      face = {
        faceVerified: true,
        faceSimilarity: result.similarity,
        checkInSelfie: await Saveimages(req.file, 'CheckinSelfies'), // audit trail; remove if you don't want to store selfies
      }
    }

    // an approved "Request check-in" fixes the check-in time to the one the employee asked for
    const approved = alreadyIn ? null : await approvedCheckIn(employeeId, date)
    const checkInAt = approved ? approved.at : now
    const viaRequest = approved ? { checkInViaRequest: true } : {}

    // ---- your existing logic, with the face fields added ----
    if (!rec) {
      try {
        rec = await Attendance.create({
          employeeId, date, status: 'present', markedAt: now,
          checkInAt, checkInLocation: point, source: 'self', ...viaRequest, ...face,
        })
      } catch (e) {
        if (e?.code !== 11000) throw e
        rec = await Attendance.findOne({ employeeId, date })
      }
    } else if (!alreadyIn) {
      if (!rec.checkInAt) {
        rec.checkInAt = checkInAt
        rec.checkInLocation = point
        rec.markedAt = now
        rec.source = 'self'
        if (approved) rec.checkInViaRequest = true
      }
      rec.checkOutAt = undefined
      rec.checkOutLocation = undefined
      if (rec.status !== 'half-day') rec.status = 'present'
      Object.assign(rec, face)
      await rec.save()
    }

    if (approved) await markRequestUsed(approved.request)

    res.send({ success: true, message: 'Checked in', attendance: rec })
  } catch (err) {
    console.error('Error checking in:', err)
    res.status(500).send({ success: false, message: 'Failed to check in', error: err.message })
  }
}

// ---- POST /apicheckout  { latitude?, longitude? } ---------------------------

export const checkOut = async (req, res) => {
  try {
    const employeeId = req.user.id
    const date = todayIST()

    const rec = await Attendance.findOne({ employeeId, date })
    if (!rec || !rec.checkInAt) {
      return res.status(409).send({ success: false, message: 'You have not checked in today' })
    }

    if (!rec.checkOutAt) {
      // same maths as the web check-out: working minutes, overtime and present / half-day
      const [policy, emp] = await Promise.all([
        getPolicy(),
        Employee.findById(employeeId).select('Shift').lean(),
      ])
      const sh = await shiftFor(emp, policy)
      const now = new Date()
      rec.checkOutLocation = readPoint(req.body)
      closeWork(rec, now, { policy, ...sh })
      await rec.save()
      broadcast('hr:attendance', { at: now })
    }

    const minutes = rec.workMinutes || 0
    res.send({
      success: true,
      message: `Checked out · ${Math.floor(minutes / 60)}h ${minutes % 60}m today`,
      attendance: rec,
    })
  } catch (err) {
    console.error('Error checking out:', err)
    res.status(500).send({ success: false, message: 'Failed to check out', error: err.message })
  }
}

// ---- GET /apigetmyattendancetoday -------------------------------------------

export const getMyAttendanceToday = async (req, res) => {
  try {
    const date = todayIST()
    const [attendance, policy, gate] = await Promise.all([
      Attendance.findOne({ employeeId: req.user.id, date }).lean(),
      getPolicy(),
      checkInGate(req.user.id, date),
    ])
    // the app uses these flags to lock DPD / field updates / dealers until check-in
    res.send({
      success: true, date, attendance: attendance || null,
      gate, // { blocked, prevDate, prevCheckIn, request } — blocked = forgot to check out earlier
      policy: { enforceCheckIn: enforceCheckIn(policy), blockAfterCheckOut: blockAfterCheckOut(policy) },
    })
  } catch (err) {
    console.error('Error fetching today attendance:', err)
    res.status(500).send({ success: false, message: 'Failed to fetch attendance', error: err.message })
  }
}
