import { Attendance } from '../models/AttendanceModel.js'
import { getPolicy } from '../controllers/v2/AttendanceV2Controller.js'
import { blockAfterCheckOut, enforceCheckIn, isLeaveStatus, todayIST } from '../services/checkInPolicy.js'

// Put this AFTER authMiddleware / permit on any route that completes a field task
// (DPD update, field update, dealer edit / visit, daily update ...).
//
//   router.post('/apisavefieldupdate', authMiddleware([...]), requireCheckIn, upload.single(...), save)
//
// Only people who behave as Sales_Man are held to the rule; admins and office roles pass.
// Switch it off for everyone from the dashboard: Attendance Settings → Check-in rules.
// Status 428 + code are what the mobile app looks for.
const requireCheckIn = async (req, res, next) => {
  try {
    if (req.user?.Role !== 'Sales_Man') return next()

    const policy = await getPolicy()
    if (!enforceCheckIn(policy)) return next()

    const rec = await Attendance.findOne({ employeeId: req.user.id, date: todayIST() })
      .select('status checkInAt checkOutAt').lean()

    if (rec && isLeaveStatus(rec.status)) {
      return res.status(428).send({ success: false, code: 'ON_LEAVE', message: 'You are marked on leave today.' })
    }
    if (!rec?.checkInAt) {
      return res.status(428).send({
        success: false, code: 'CHECKIN_REQUIRED',
        message: 'Please check in first. You can update DPD, field updates and dealers only after checking in.',
      })
    }
    if (rec.checkOutAt && blockAfterCheckOut(policy)) {
      return res.status(428).send({
        success: false, code: 'CHECKED_OUT',
        message: 'You have already checked out for today.',
      })
    }
    return next()
  } catch (err) {
    console.error('requireCheckIn error:', err)
    return res.status(500).send({ success: false, message: 'Could not verify your check-in' })
  }
}

export default requireCheckIn
