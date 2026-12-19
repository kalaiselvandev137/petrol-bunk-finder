const DEFAULT_BASE = 'https://api.ssrinnovationlab.com';
const BASE = () => {
  const raw = (process.env.SSR_PUMPS_API_BASE || DEFAULT_BASE).trim();
  try {
    return new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`).origin;
  } catch {
    return DEFAULT_BASE;
  }
};
const TIMEOUT_MS = 20000;

// tiny in-memory cache so panning / re-filtering does not burn the SSR quota
const CACHE = new Map();
const TTL_MS = 5 * 60 * 1000;
const MAX_CACHE = 300;

const clean = (params) =>
  Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== ''));

async function call(path, params) {
  const key = process.env.SSR_PUMPS_API_KEY;
  if (!key) {
    const e = new Error('SSR_PUMPS_API_KEY is missing in the backend .env');
    e.status = 503;
    throw e;
  }
  const qs = new URLSearchParams(clean(params)).toString();
  const url = `${BASE()}/api/petrol-pumps/pumps/${path}${qs ? `?${qs}` : ''}`;

  const hit = CACHE.get(url);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.data;

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  let r;
  try {
    r = await fetch(url, { headers: { 'X-API-Key': key, Accept: 'application/json' }, signal: ctrl.signal });
  } catch (err) {
    const e = new Error(err.name === 'AbortError' ? 'SSR pumps API timed out' : `Could not reach SSR pumps API: ${err.message}`);
    e.status = 504;
    throw e;
  } finally {
    clearTimeout(timer);
  }

  if (!r.ok) {
    const body = await r.text().catch(() => '');
    // DRF answers an out-of-range page / empty lookup with 404 {"detail": "..."}: that is "no results", not a broken route
    if (r.status === 404 && /^\s*\{/.test(body) && /invalid page|not found|no .*found/i.test(body)) {
      return { count: 0, next: null, previous: null, results: [] };
    }
    const upstream = `${r.status} ${new URL(url).pathname}`;
    const e = new Error(
      r.status === 401 || r.status === 403 ? 'SSR pumps API rejected the key (check SSR_PUMPS_API_KEY and your subscription)'
        : r.status === 429 ? 'SSR pumps API limit reached, try again later'
        : r.status === 404 ? `SSR pumps API endpoint not found (${upstream}). Check SSR_PUMPS_API_BASE`
        : `SSR pumps API error (${upstream})`
    );
    // never forward SSR's 404 as our own: the browser would think /v2/fuel-finder/* is missing on this server
    e.status = r.status === 429 ? 429 : r.status >= 500 ? 502 : r.status === 400 ? 400 : 502;
    e.detail = body.slice(0, 300);
    console.error('[ssr-pumps]', upstream, body.slice(0, 200));
    throw e;
  }

  const data = await r.json();
  if (CACHE.size >= MAX_CACHE) CACHE.delete(CACHE.keys().next().value);
  CACHE.set(url, { at: Date.now(), data });
  return data;
}

const num = (v) => {
  const n = parseFloat(v);
  return Number.isFinite(n) ? n : null;
};

// one shape for every endpoint, numbers as numbers
export function normalizePump(p) {
  const lat = num(p.latitude);
  const lng = num(p.longitude);
  if (lat == null || lng == null) return null;
  return {
    id: p.id,
    name: p.pump_name || p.name || 'Fuel station',
    company: p.company || '',
    lat,
    lng,
    address: p.address && !/not available/i.test(p.address) ? p.address : '',
    city: p.city || '',
    district: p.district || '',
    state: p.state || '',
    petrolPrice: num(p.petrol_price),
    dieselPrice: num(p.diesel_price),
    cngPrice: num(p.cng_price),
    hasPetrol: !!p.has_petrol,
    hasDiesel: !!p.has_diesel,
    hasCng: !!p.has_cng,
    timing: p.station_timing || '',
    is24h: /24\s*h/i.test(p.station_timing || ''),
    directionLink: p.direction_link || '',
  };
}

const shape = (data, extra = {}) => ({
  count: data.count ?? (data.results || []).length,
  next: data.next || null,
  results: (data.results || []).map(normalizePump).filter(Boolean),
  ...extra,
});

export async function nearby({ latitude, longitude, radius, company, fuel_type, limit }) {
  // SSR documents radius as an integer number of km
  const km = radius == null ? undefined : Math.max(1, Math.ceil(Number(radius)));
  const data = await call('nearby/', { latitude, longitude, radius: km, company, fuel_type, limit, format: 'full' });
  return shape(data, {
    totalWithinRadius: data.total_within_radius ?? null,
    limitApplied: data.limit_applied ?? null,
    radiusKm: data.search_radius_km ?? km,
  });
}

// Every station inside the radius: ask for a normal batch first, and if SSR says more exist
// (total_within_radius) ask again with limit = that total. Falls back to the first batch if the big call fails.
const ALL_FIRST = 500;
const ALL_MAX = 5000;
export async function nearbyAll(args) {
  const first = await nearby({ ...args, limit: ALL_FIRST });
  const total = first.totalWithinRadius;
  if (!total || total <= first.results.length) return first;
  try {
    return await nearby({ ...args, limit: Math.min(total, ALL_MAX) });
  } catch (err) {
    console.error('[ssr-pumps] full nearby fetch failed, using first batch:', err.message);
    return first;
  }
}

export async function list({ page, limit, search, company, city, fuel_type }) {
  return shape(await call('', { page, limit, search, company, city, fuel_type }));
}

export async function byCity({ city, company, page, limit, fuel_type }) {
  return shape(await call('by-city/', { city, company, page, limit, fuel_type }));
}

export async function byCompany({ company, city, page, limit, fuel_type }) {
  return shape(await call('by-company/', { company, city, page, limit, fuel_type }));
}