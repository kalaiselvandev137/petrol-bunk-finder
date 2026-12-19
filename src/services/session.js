import apiurl from './apiendpoint';

// ─────────────────────────────────────────────────────────────────────────────
// Session helpers shared by AuthContext, SocketContext and AttendanceContext.
//
// Why this exists: when the login token expired (or the server rejected it) the API answered
// 401/403, but nothing in the app reacted — every screen just showed "Could not load …" or
// "Check-in failed (403)" until the user logged out and in again.
// Now ANY API call that comes back 401 (or a bare 403 that the server confirms is a dead
// token) logs the user out cleanly and sends them to the login screen.
// ─────────────────────────────────────────────────────────────────────────────

export const STORAGE_KEYS = {
  user: 'auth_user',
  token: 'auth_token',
  loginDate: 'auth_login_date', // IST date (YYYY-MM-DD) of the login → drives the 12 AM logout
};

const IST_OFFSET_MS = 5.5 * 3600 * 1000;
const DAY_MS = 24 * 3600 * 1000;

/** Today's date in India as YYYY-MM-DD (same rule as trackingApi.istDate, kept here to avoid a cycle). */
export const todayIST = () => new Date(Date.now() + IST_OFFSET_MS).toISOString().slice(0, 10);

/** Milliseconds until the next 12:00 AM in India. */
export const msUntilMidnightIST = () => {
  const now = Date.now();
  const next = (Math.floor((now + IST_OFFSET_MS) / DAY_MS) + 1) * DAY_MS - IST_OFFSET_MS;
  return next - now;
};

/** Expiry time (ms since epoch) read from the JWT itself, or null if it can't be read. */
export const tokenExpiresAt = (token) => {
  try {
    let b64 = String(token).split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4) b64 += '=';
    const m = atob(b64).match(/"exp"\s*:\s*(\d+)/);
    return m ? Number(m[1]) * 1000 : null;
  } catch {
    return null;
  }
};

export const isTokenExpired = (token) => {
  const exp = tokenExpiresAt(token);
  return exp != null && exp <= Date.now();
};

// ---- the AuthProvider plugs itself in here --------------------------------------------------
//   getToken():        the token currently in use
//   onExpired(reason): log out and go to the login screen
let handler = null;
export const registerSessionHandler = (h) => {
  handler = h;
  return () => {
    if (handler === h) handler = null;
  };
};

let lastProbe = 0;

/**
 * Ask the server whether our token is still good. A dead token comes back 401, which the fetch
 * hook below turns into a logout. Safe to call often (throttled) — used when something looks
 * like an auth failure but isn't certain (a bare 403, a socket "Unauthorized").
 */
export async function verifySession({ force = false } = {}) {
  const token = handler?.getToken?.();
  if (!token) return;
  if (isTokenExpired(token)) {
    handler.onExpired('expired');
    return;
  }
  if (!force && Date.now() - lastProbe < 15000) return;
  lastProbe = Date.now();
  try {
    await fetch(`${apiurl()}/employees/apigetprofile`, {
      headers: { Authorization: `Bearer ${token}` },
    });
  } catch {
    // offline — nothing to conclude
  }
}

/**
 * For requests that don't go through fetch (the check-in selfie upload): pass the HTTP status and
 * raw body. Returns true when the session was found dead and a logout has started.
 */
export async function checkAuthFailure({ status, body, token }) {
  if (!handler || !token || token !== handler.getToken?.()) return false;
  if (status === 401) {
    handler.onExpired('rejected');
    return true;
  }
  if (status === 403 && isBareForbidden(body)) {
    await verifySession({ force: true });
    return !handler?.getToken?.() || handler.getToken() !== token;
  }
  return false;
}

// Express' res.sendStatus(403) answers with the plain text "Forbidden" (no JSON message).
// Real permission errors from the server carry a JSON { message }.
const isBareForbidden = (body) => {
  const t = String(body ?? '').trim();
  return t === '' || t === 'Forbidden';
};

// ---- fetch hook ---------------------------------------------------------------------------------

const bearerFrom = (headers) => {
  if (!headers) return null;
  let value;
  if (typeof headers.get === 'function') value = headers.get('Authorization');
  else if (Array.isArray(headers)) value = headers.find(([k]) => String(k).toLowerCase() === 'authorization')?.[1];
  else value = headers.Authorization ?? headers.authorization;
  return typeof value === 'string' && value.startsWith('Bearer ') ? value.slice(7) : null;
};

async function inspect(input, init, res) {
  const url = typeof input === 'string' ? input : input?.url || String(input);
  const base = apiurl();
  if (!url.startsWith(base) || url.startsWith(`${base}/auth/`)) return; // other hosts / the login call

  const used = bearerFrom(init?.headers) || bearerFrom(input?.headers);
  // ignore requests that were sent with an older token (e.g. in flight while logging in again)
  if (!used || used !== handler?.getToken?.()) return;

  if (res.status === 401) {
    handler.onExpired('rejected');
    return;
  }
  const body = await res.clone().text().catch(() => '');
  if (isBareForbidden(body)) verifySession();
}

if (!globalThis.__fuelpayAuthHook) {
  globalThis.__fuelpayAuthHook = true;
  const originalFetch = globalThis.fetch.bind(globalThis);
  globalThis.fetch = async (input, init) => {
    const res = await originalFetch(input, init);
    if (res.status === 401 || res.status === 403) inspect(input, init, res).catch(() => {});
    return res;
  };
}
