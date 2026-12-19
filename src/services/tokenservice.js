import jwt from 'jsonwebtoken'

// v2.5: tokens expire (default 7 days, change with TOKEN_EXPIRES=12h / 30d …)
// `expiresIn` can be overridden per token (the mobile app uses a token that dies at midnight IST).
const Createtoken = (data, expiresIn = process.env.TOKEN_EXPIRES || '7d') =>
  jwt.sign(data, process.env.TOKENSECRET, { expiresIn })

// Seconds from now until the next 12:00 AM in India, plus a short grace period so the phone
// can still close its tracking session / sync right after it logs itself out at midnight.
const IST_OFFSET_MS = 5.5 * 3600 * 1000
const DAY_MS = 24 * 3600 * 1000
const secondsUntilMidnightIST = (graceSeconds = 300) => {
  const now = Date.now()
  const nextMidnight = (Math.floor((now + IST_OFFSET_MS) / DAY_MS) + 1) * DAY_MS - IST_OFFSET_MS
  return Math.max(60, Math.ceil((nextMidnight - now) / 1000) + graceSeconds)
}

export { Createtoken, secondsUntilMidnightIST }
