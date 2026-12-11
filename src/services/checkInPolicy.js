// Shared helpers for "must be checked in" rules and check-in reminders.
// The policy lives in the single AttendancePolicy document (dashboard → Attendance Settings).

export const TZ = 'Asia/Kolkata'

// Today's calendar date in India as 'YYYY-MM-DD'
export const todayIST = () => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date())

export const toMin = (s = '00:00') => {
  const [h, m] = String(s).split(':').map(Number)
  return (h || 0) * 60 + (m || 0)
}

export const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/

// Day of week (0 = Sunday) and minutes since midnight, in India
export const istNow = () => {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: TZ, weekday: 'short', hour: '2-digit', minute: '2-digit', hour12: false,
  }).formatToParts(new Date())
  const get = (t) => parts.find((p) => p.type === t)?.value
  const dow = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(get('weekday'))
  return { dow, minutes: (Number(get('hour')) % 24) * 60 + Number(get('minute')) }
}

export const DEFAULT_REMINDER = {
  Enabled: true,
  StartTime: '09:00',
  EndTime: '11:00',
  IntervalMinutes: 15,
  Days: [1, 2, 3, 4, 5, 6], // Mon–Sat
  Title: 'Time to check in',
  Body: 'Please check in to start your day. DPD, field updates and dealers stay locked until you do.',
}

// Old policy documents don't have the new fields yet, so always read through these.
export const reminderConfig = (policy) => ({ ...DEFAULT_REMINDER, ...(policy?.CheckInReminder || {}) })
export const enforceCheckIn = (policy) => policy?.EnforceCheckIn !== false
export const blockAfterCheckOut = (policy) => policy?.BlockAfterCheckOut === true

export const isLeaveStatus = (status) => String(status || '').toLowerCase().startsWith('leave')

// Clean what the dashboard sends before it is saved
export const sanitizePolicyBody = (body) => {
  const out = { ...body }
  if ('EnforceCheckIn' in out) out.EnforceCheckIn = !!out.EnforceCheckIn
  if ('BlockAfterCheckOut' in out) out.BlockAfterCheckOut = !!out.BlockAfterCheckOut
  if (out.CheckInReminder) {
    const r = { ...DEFAULT_REMINDER, ...out.CheckInReminder }
    if (!HHMM.test(r.StartTime) || !HHMM.test(r.EndTime)) throw new Error('Reminder times must look like 09:00')
    if (toMin(r.StartTime) >= toMin(r.EndTime)) throw new Error('Reminder start time must be before the end time')
    r.IntervalMinutes = Math.min(240, Math.max(5, Math.round(Number(r.IntervalMinutes) || 15)))
    r.Days = [...new Set((r.Days || []).map(Number).filter((d) => d >= 0 && d <= 6))].sort()
    r.Enabled = !!r.Enabled
    r.Title = String(r.Title || DEFAULT_REMINDER.Title).slice(0, 80)
    r.Body = String(r.Body || DEFAULT_REMINDER.Body).slice(0, 240)
    out.CheckInReminder = r
  }
  return out
}
