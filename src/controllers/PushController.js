import PushDevice from '../models/PushDeviceModel.js'

const looksLikeExpoToken = (t) => /^Expo(nent)?PushToken\[.+\]$/.test(t || '')

// POST /attendance/apiregisterpushtoken  { token, platform }
// A phone belongs to whoever logged in last, so the token is moved to this employee.
export const registerPushToken = async (req, res) => {
  try {
    const { token, platform } = req.body || {}
    if (!looksLikeExpoToken(token)) {
      return res.status(400).send({ success: false, message: 'Invalid push token' })
    }
    await PushDevice.findOneAndUpdate(
      { token },
      { $set: { employeeId: req.user.id, platform: platform || 'android' } },
      { upsert: true, new: true }
    )
    res.send({ success: true })
  } catch (err) {
    console.error('registerPushToken:', err)
    res.status(500).send({ success: false, message: 'Failed to register for notifications' })
  }
}

// POST /attendance/apiunregisterpushtoken  { token }  (called on logout)
export const unregisterPushToken = async (req, res) => {
  try {
    const { token } = req.body || {}
    if (token) await PushDevice.deleteOne({ token, employeeId: req.user.id })
    res.send({ success: true })
  } catch (err) {
    console.error('unregisterPushToken:', err)
    res.status(500).send({ success: false, message: 'Failed to unregister' })
  }
}
