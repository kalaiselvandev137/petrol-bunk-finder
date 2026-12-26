// Turns raw GPS points into a route that follows real roads, using the Google Roads API
// (snapToRoads). Pure functions only (no database) so they are easy to test.
//
//   cleanPoints()  – drops bad GPS fixes (poor accuracy, impossible jumps, standing-still jitter)
//   snapPath()     – sends the cleaned points to Google in overlapping chunks of ≤100 and joins the result
//
// Needs an API key with "Roads API" enabled, set as GOOGLE_ROADS_API_KEY (or GOOGLE_MAPS_API_KEY).
// Use a SERVER key (restricted by IP / unrestricted) — a browser key restricted to website
// referrers is rejected for server-side calls.

const num = (v, d) => (Number.isFinite(Number(v)) ? Number(v) : d)

export const CONFIG = {
  MAX_ACCURACY_M: num(process.env.SNAP_MAX_ACCURACY_M, 50), // ignore fixes worse than ±50 m
  MAX_SPEED_MS: num(process.env.SNAP_MAX_SPEED_MS, 45),     // 45 m/s ≈ 160 km/h → anything faster is a GPS jump
  MIN_MOVE_M: num(process.env.SNAP_MIN_MOVE_M, 30),         // closer than this to the last kept point = standing still
  STILL_SPEED_MS: num(process.env.SNAP_STILL_SPEED_MS, 0.5), // phone says it is not moving…
  STILL_JUMP_M: num(process.env.SNAP_STILL_JUMP_M, 300),     // …so a "move" shorter than this is GPS drift
  CHUNK: 100,                                               // Roads API limit per request
  OVERLAP: 8,                                               // chunks overlap so the snap stays smooth across joins
  MIN_BATCH: num(process.env.SNAP_MIN_BATCH, 4),            // live sessions: snap once this many new points are waiting
}

const toRad = (x) => (x * Math.PI) / 180
export const haversineM = (a, b) => {
  const h =
    Math.sin(toRad(b.latitude - a.latitude) / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) *
      Math.sin(toRad(b.longitude - a.longitude) / 2) ** 2
  return 2 * 6371000 * Math.asin(Math.sqrt(h))
}

const ts = (p) => new Date(p.timestamp).getTime()

/**
 * The ONE filter used for both the distance and the snapped route.
 * A position counts as movement only when two fixes in a row are outside the
 * radius around the last kept point, so standing-still jitter and single spikes are ignored.
 *
 * @param points  raw points, oldest first: { latitude, longitude, accuracy?, timestamp }
 * @param state   { anchor, pending } returned by an earlier run, or null
 * @returns { kept, state, lastTs }
 */
export function cleanPoints(points, state = null) {
  const kept = []
  let anchor = state?.anchor || null
  let pending = state?.pending || null
  let lastTs = null

  const fastEnough = (a, b) => {
    const dt = (ts(b) - ts(a)) / 1000
    return dt <= 0 || haversineM(a, b) / dt <= CONFIG.MAX_SPEED_MS
  }
  const outside = (p) => haversineM(anchor, p) >= Math.max(CONFIG.MIN_MOVE_M, p.accuracy || 0)
  const keep = (p) => { kept.push(p); anchor = p }

  for (const p of points) {
    lastTs = p.timestamp
    if (!Number.isFinite(p.latitude) || !Number.isFinite(p.longitude)) continue
    if (p.accuracy != null && p.accuracy > CONFIG.MAX_ACCURACY_M) continue

    if (!anchor) { keep(p); continue }
    // indoor drift: the position jumps but the GPS speed stays at zero
    if (p.speed != null && p.speed >= 0 && p.speed < CONFIG.STILL_SPEED_MS && haversineM(anchor, p) < CONFIG.STILL_JUMP_M) continue
    if (!outside(p)) { pending = null; continue } // still at the same place
    if (!pending || !fastEnough(pending, p)) { pending = p; continue } // wait for a second fix
    keep(pending)
    pending = outside(p) ? p : null
  }
  return { kept, state: { anchor, pending }, lastTs }
}

/** One snapToRoads call → points along the road, with unsnappable raw points kept in place. */
export async function snapChunk(points, fetchJson) {
  const path = points.map((p) => `${p.latitude.toFixed(6)},${p.longitude.toFixed(6)}`).join('|')
  const json = await fetchJson(path)
  const snapped = json.snappedPoints || []

  const raw = (i) => ({ lat: points[i].latitude, lng: points[i].longitude, oi: i })
  const have = new Set(snapped.map((s) => s.originalIndex).filter((i) => i != null))
  const out = []
  let next = 0
  for (const s of snapped) {
    const oi = s.originalIndex ?? null // interpolated points (added between fixes) have none
    if (oi != null) {
      // fixes Google could not place on a road (a compound, a footpath) stay where they were recorded
      for (; next < oi; next++) if (!have.has(next)) out.push(raw(next))
      next = oi + 1
    }
    out.push({ lat: s.location.latitude, lng: s.location.longitude, oi })
  }
  for (; next < points.length; next++) if (!have.has(next)) out.push(raw(next))
  return out
}

/** Snaps any number of points by chaining overlapping chunks. Returns [{ lat, lng }]. */
export async function snapPath(points, fetchJson) {
  const out = []
  let start = 0
  while (start < points.length) {
    const slice = points.slice(start, start + CONFIG.CHUNK)
    const isLast = start + slice.length >= points.length
    const items = await snapChunk(slice, fetchJson)

    let used = items
    if (!isLast) {
      // the overlapping tail is redone (with more context) by the next chunk
      const cut = items.findIndex((i) => i.oi != null && i.oi >= slice.length - CONFIG.OVERLAP)
      if (cut >= 0) used = items.slice(0, cut + 1)
    }
    out.push(...used)
    if (isLast) break
    start += slice.length - CONFIG.OVERLAP
  }

  // drop consecutive duplicates
  return out
    .map(({ lat, lng }) => ({ lat, lng }))
    .filter((p, i, a) => i === 0 || p.lat !== a[i - 1].lat || p.lng !== a[i - 1].lng)
}

/** Length of a [[lat, lng], …] path in km. */
export function pathKm(path) {
  let m = 0
  for (let i = 1; i < path.length; i++) {
    m += haversineM({ latitude: path[i - 1][0], longitude: path[i - 1][1] }, { latitude: path[i][0], longitude: path[i][1] })
  }
  return m / 1000
}

export const roadsKey = () => process.env.GOOGLE_ROADS_API_KEY || process.env.GOOGLE_MAPS_API_KEY || ''

/** Real fetcher for the Google Roads API (the key never appears in logs or errors). */
export const googleRoadsFetcher = (key) => {
  const once = googleRoadsRequest(key)
  return (path) => once(path).catch(() => once(path)) // one retry for a passing timeout / server error
}

const googleRoadsRequest = (key) => async (path) => {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), 12000)
  try {
    const url = `https://roads.googleapis.com/v1/snapToRoads?interpolate=true&path=${encodeURIComponent(path)}&key=${encodeURIComponent(key)}`
    const r = await fetch(url, { signal: ctrl.signal })
    const j = await r.json().catch(() => ({}))
    if (!r.ok || j.error) throw new Error(`Roads API ${r.status}: ${j.error?.message || j.error?.status || 'request failed'}`)
    return j
  } finally {
    clearTimeout(timer)
  }
}
