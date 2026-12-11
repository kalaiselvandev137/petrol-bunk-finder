// Sends push notifications through Expo's push service.
// Needs Node 18+ (global fetch). No API key is required; if you turn on
// "Enhanced push security" in your Expo account, set EXPO_ACCESS_TOKEN in .env.
import PushDevice from '../models/PushDeviceModel.js'

const EXPO_URL = 'https://exp.host/--/api/v2/push/send'
const isExpoToken = (t) => /^Expo(nent)?PushToken\[.+\]$/.test(t || '')

// messages: [{ to, title, body, data }]. Returns how many were accepted by Expo.
export const sendPush = async (messages) => {
  const valid = messages.filter((m) => isExpoToken(m.to))
  let accepted = 0

  for (let i = 0; i < valid.length; i += 100) {
    const chunk = valid.slice(i, i + 100).map((m) => ({
      sound: 'default',
      priority: 'high',
      channelId: 'checkin-reminders',
      ...m,
    }))
    try {
      const res = await fetch(EXPO_URL, {
        method: 'POST',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          ...(process.env.EXPO_ACCESS_TOKEN ? { Authorization: `Bearer ${process.env.EXPO_ACCESS_TOKEN}` } : {}),
        },
        body: JSON.stringify(chunk),
      })
      const json = await res.json().catch(() => ({}))
      const tickets = Array.isArray(json.data) ? json.data : []

      // tickets come back in the same order as the messages we sent
      const dead = []
      tickets.forEach((t, idx) => {
        if (t.status === 'ok') accepted++
        else if (t.details?.error === 'DeviceNotRegistered') dead.push(chunk[idx].to)
        else console.warn('Expo push error:', t.message || t)
      })
      if (dead.length) await PushDevice.deleteMany({ token: { $in: dead } }) // app uninstalled / token expired
    } catch (e) {
      console.error('Expo push request failed:', e.message)
    }
  }
  return accepted
}
