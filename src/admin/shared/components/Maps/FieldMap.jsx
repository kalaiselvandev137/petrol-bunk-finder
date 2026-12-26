import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import apiendpoint from '../../../../shared/services/apiendpoint/apiendpoint';
import { loadGoogleMaps, MAP_ID } from './googleMapsLoader';
import {
  BRANDS, OUTCOME_COLORS, distanceMeters, fmtDuration, fmtTime, formatDistance,
  liveSeconds, matchesBrand, normalizeDealer, normalizePlace,
} from './fuelMapUtils';
import { getalldealersformap } from '../../services/apidealers/apidealers';

/**
 * FieldMap: ONE Google map that shows everything, like the mobile app:
 *   - our dealers          (purple ring + star, OMC colour badge)
 *   - every fuel station   (Google Places, loaded for the area you are looking at)
 *   - highway stations     (amber ring + NH badge)
 *   - live salesmen        (green pulsing dot from each active session's last point)
 *   - a salesman's trail   (route line + numbered dealer visits) when `trail` is passed
 *   - your own location    (blue dot, "track me" button)
 * All controls (search, layers, area, brands, summary) float on the map. No sidebar.
 *
 * Props
 *   sessions        tracking sessions (from /tracking/apigettrackingsessions) -> live salesmen
 *   trail           { session, points, snap, visits, loading, error } -> draws that trail on this map
 *                   snap = route from the server (on the roads); the only line drawn, and the only km
 *                   rawPoints = every GPS point, shown as dots in the Raw view to check visits
 *   onSelectSession(session)  called from a salesman's pop-up "Show trail"
 *   onCloseTrail()            called from the trail pill's ×
 *   stops           [{ id, lat, lng, title, subtitle, phone }] numbered stops (route planner)
 *   origin          { lat, lng } start for the stops' dashed line / your-location override
 *   showDealers / showFuel / showTeam   turn layers on/off (default true)
 */

const PURPLE = '#7C3AED';
const AMBER = '#F59E0B';
const GREY = '#9CA3AF';
const GREEN = '#16A34A';
const MAX_MARKERS = 220;
const MIN_FUEL_ZOOM = 12; // Places returns 20 per query, so we only search once zoomed in
const INDIA = { lat: 20.5937, lng: 78.9629 };

// multi-select: pick any combination. Nothing picked = show everything.
const LAYERS = [
  { id: 'fuel', label: '⛽ Fuel stations' },
  { id: 'highway', label: '🛣️ Highway' },
  { id: 'dealers', label: '★ Dealers' },
  { id: 'team', label: '🧑‍💼 Live team' },
];

// ---- tiny DOM helpers (marker/info-window content) ---------------------------------------------

let cssDone = false;
function ensureCss() {
  if (cssDone) return;
  cssDone = true;
  const st = document.createElement('style');
  st.textContent = `
    @keyframes fm-pulse { 0%{box-shadow:0 0 0 0 rgba(22,163,74,.55)} 70%{box-shadow:0 0 0 14px rgba(22,163,74,0)} 100%{box-shadow:0 0 0 0 rgba(22,163,74,0)} }
    @keyframes fm-pulse-blue { 0%{box-shadow:0 0 0 0 rgba(37,99,235,.5)} 70%{box-shadow:0 0 0 16px rgba(37,99,235,0)} 100%{box-shadow:0 0 0 0 rgba(37,99,235,0)} }
    .fm-scroll::-webkit-scrollbar{display:none}
  `;
  document.head.appendChild(st);
}

function h(tag, style = {}, children = [], attrs = {}) {
  const el = document.createElement(tag);
  Object.assign(el.style, style);
  Object.entries(attrs).forEach(([k, v]) => (k.startsWith('on') ? el.addEventListener(k.slice(2), v) : el.setAttribute(k, v)));
  [].concat(children).forEach((c) => c != null && c !== false && el.append(c.nodeType ? c : document.createTextNode(String(c))));
  return el; // text is always appended as text nodes, so DB values can never inject HTML
}

const circle = (size, ring, bg, inner, innerStyle = {}) =>
  h('div', {
    width: `${size}px`, height: `${size}px`, borderRadius: '50%', background: bg, border: `3px solid ${ring}`,
    boxShadow: '0 1px 6px rgba(0,0,0,.35)', display: 'flex', alignItems: 'center', justifyContent: 'center',
    font: '700 11px/1 system-ui,sans-serif', color: '#111', boxSizing: 'border-box', ...innerStyle,
  }, inner);

const corner = (text, bg, pos) =>
  h('div', {
    position: 'absolute', ...pos, minWidth: '16px', height: '16px', padding: '0 3px', borderRadius: '8px',
    background: bg, color: '#fff', border: '1.5px solid #fff', font: '800 9px/13px system-ui,sans-serif',
    textAlign: 'center', boxSizing: 'border-box',
  }, text);

function markerContent(it) {
  if (it.kind === 'salesman') {
    const live = it.session.status === 'Active';
    const stale = live && it.ageMin > 15;
    const color = !live ? '#6B7280' : stale ? AMBER : GREEN;
    const dot = circle(34, '#fff', color, (it.session.employeeName || '?')[0].toUpperCase(), { color: '#fff', fontSize: '14px' });
    if (live && !stale) dot.style.animation = 'fm-pulse 1.8s infinite';
    return h('div', { display: 'flex', flexDirection: 'column', alignItems: 'center' }, [
      dot,
      h('div', {
        marginTop: '2px', padding: '1px 6px', borderRadius: '8px', background: '#fff', border: `1px solid ${color}`,
        font: '600 10px/14px system-ui,sans-serif', color: '#111', whiteSpace: 'nowrap', boxShadow: '0 1px 3px rgba(0,0,0,.25)',
      }, (it.session.employeeName || 'Salesman').split(' ')[0]),
    ]);
  }

  const dealer = it.kind === 'dealer';
  const size = dealer ? 40 : it.isHighway ? 38 : 32;
  const ring = dealer ? PURPLE : it.isHighway ? AMBER : GREY;
  const bg = dealer ? '#fff' : it.isHighway ? '#FFF4D6' : '#fff';
  const inner = it.brand
    ? h('span', { color: '#fff', background: it.brand.color, borderRadius: '50%', width: `${size - 14}px`, height: `${size - 14}px`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '10px', fontWeight: 800 }, it.brand.short)
    : '⛽';
  const wrap = h('div', { position: 'relative', width: `${size}px`, height: `${size}px` }, [circle(size, ring, bg, inner, { fontSize: '16px' })]);
  if (dealer) wrap.append(corner('★', PURPLE, { top: '-3px', right: '-3px' }));
  if (it.isHighway) wrap.append(corner('NH', AMBER, { bottom: '-3px', right: '-6px' }));
  return wrap;
}

const TEAL = '#0891B2';
const cameraPin = () =>
  h('div', {
    width: '30px', height: '30px', borderRadius: '8px', background: TEAL, border: '3px solid #fff', boxShadow: '0 1px 6px rgba(0,0,0,.4)',
    display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px', boxSizing: 'border-box',
  }, '📷');

function updateInfo(u) {
  const src = u.image ? `${apiendpoint()}/${u.image}` : '';
  return wrapInfo([
    h('div', { marginBottom: '4px' }, [pill('📷 Field update', '#CFFAFE', '#155E75'), u.status && pill(u.status, '#F3F4F6', '#4B5563')].filter(Boolean)),
    h('div', { fontWeight: 700, fontSize: '14px' }, u.bunkName || u.dealerName || 'Field update'),
    row('', [u.oilCompany, u.dealerName && u.bunkName ? u.dealerName : ''].filter(Boolean).join(' · ')),
    row('📞 ', u.dealerContact),
    row('', u.address || u.area),
    row('Purpose: ', u.purpose),
    h('div', { fontSize: '12px', fontWeight: 600, marginTop: '2px', color: TEAL }, `Submitted ${fmtTime(u.submittedAt)}${u.accuracy ? ` · ±${Math.round(u.accuracy)} m` : ''}`),
    u.notes && row('', u.notes, { marginTop: '4px' }),
    src && h('img', { width: '100%', maxHeight: '170px', objectFit: 'cover', borderRadius: '8px', marginTop: '8px', cursor: 'pointer' }, [], { src, alt: 'Visit photo', onclick: () => window.open(src, '_blank') }),
    btn('Open in Google Maps', () => window.open(`https://www.google.com/maps?q=${u.latitude},${u.longitude}`, '_blank'), '#4B5563'),
  ].filter(Boolean));
}

const numberPin = (n, color) => circle(28, '#fff', color, String(n), { color: '#fff' });
const dot = (color, size = 16) => h('div', { width: `${size}px`, height: `${size}px`, borderRadius: '50%', background: color, border: '3px solid #fff', boxShadow: '0 1px 5px rgba(0,0,0,.4)', boxSizing: 'border-box', transform: 'translateY(50%)' }); // centre on the position (markers anchor at the bottom)

// the one trail line: route on the roads + newest points not snapped yet, as [{ lat, lng }]
const routeLine = (snap) =>
  [...(snap?.path || []), ...(snap?.tail || [])].map(([lat, lng]) => ({ lat, lng }));

// nearest position ON the line, so every GPS dot sits on the polyline. null = too far from it (bad fix)
const onLine = (p, line, maxM = 60) => {
  const k = Math.cos((p.lat * Math.PI) / 180);
  let best = null, bestD = Infinity;
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i];
    const dx = (b.lng - a.lng) * k, dy = b.lat - a.lat;
    const len = dx * dx + dy * dy;
    const t = len ? Math.max(0, Math.min(1, ((p.lng - a.lng) * k * dx + (p.lat - a.lat) * dy) / len)) : 0;
    const q = { lat: a.lat + t * (b.lat - a.lat), lng: a.lng + t * (b.lng - a.lng) };
    const d = Math.hypot((p.lng - q.lng) * k, p.lat - q.lat);
    if (d < bestD) { bestD = d; best = q; }
  }
  return bestD * 111320 <= maxM ? best : null;
};

const row = (label, value, style) => (value ? h('div', { fontSize: '12px', color: '#4B5563', marginTop: '2px', ...style }, label ? `${label}${value}` : value) : null);
const btn = (text, onClick, bg = '#2563EB') =>
  h('button', { marginTop: '8px', width: '100%', padding: '7px 10px', border: 0, borderRadius: '8px', background: bg, color: '#fff', font: '600 12px system-ui,sans-serif', cursor: 'pointer' }, text, { onclick: onClick });
const pill = (text, bg, fg) => h('span', { display: 'inline-block', marginRight: '4px', marginBottom: '4px', padding: '1px 8px', borderRadius: '10px', background: bg, color: fg, font: '600 11px system-ui,sans-serif' }, text);
const wrapInfo = (children) => h('div', { minWidth: '200px', maxWidth: '260px', fontFamily: 'system-ui,sans-serif' }, children);
const navUrl = (lat, lng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;

function infoFor(it, { myPos, onShowTrail }) {
  if (it.kind === 'salesman') {
    const s = it.session;
    const live = s.status === 'Active';
    return wrapInfo([
      h('div', { fontWeight: 700, fontSize: '14px' }, s.employeeName || 'Salesman'),
      h('div', { margin: '4px 0' }, [live ? pill(it.ageMin > 15 ? 'Signal lost' : 'Live', it.ageMin > 15 ? '#FEF3C7' : '#DCFCE7', it.ageMin > 15 ? '#92400E' : '#166534') : pill('Completed', '#F3F4F6', '#4B5563')]),
      row('Last seen: ', `${fmtTime(s.lastPoint?.timestamp)} (${it.ageMin < 1 ? 'just now' : `${it.ageMin} min ago`})`),
      row('', `${(s.totalDistanceKm || 0).toFixed(1)} km · ${fmtDuration(liveSeconds(s))} · ${s.totalPoints || 0} points`),
      row('Started: ', fmtTime(s.startTime)),
      onShowTrail && btn('Show trail & visits', () => onShowTrail(s)),
      btn('Open in Google Maps', () => window.open(`https://www.google.com/maps?q=${it.lat},${it.lng}`, '_blank'), '#4B5563'),
    ]);
  }
  const d = it.dealer;
  const dist = myPos ? formatDistance(distanceMeters(myPos, it)) : '';
  return wrapInfo([
    h('div', { marginBottom: '4px' }, [
      it.kind === 'dealer' && pill('★ Our dealer', '#EDE9FE', '#6D28D9'),
      it.isHighway && pill('🛣️ Highway', '#FFF4D6', '#9A6B00'),
    ].filter(Boolean)),
    h('div', { fontWeight: 700, fontSize: '14px' }, it.name),
    row('', it.vicinity),
    d && row('OMC: ', d.OMC),
    d && row('📞 ', d.Primary_Mobile),
    d && d.Approved_Line_Amount && row('Line: ', `₹${Number(d.Approved_Line_Amount).toLocaleString('en-IN')}`),
    d && row('Lead: ', d.Lead_ID),
    it.rating != null && row('', `★ ${it.rating} / 5`, { color: '#B45309' }),
    it.open != null && h('div', { marginTop: '4px' }, [pill(it.open ? 'Open now' : 'Closed', it.open ? '#DCFCE7' : '#FEE2E2', it.open ? '#166534' : '#991B1B')]),
    dist && row('', `${dist} from you`),
    btn('⛽ Navigate here', () => window.open(navUrl(it.lat, it.lng), '_blank')),
  ].filter(Boolean));
}

function visitInfo(v) {
  return wrapInfo([
    h('div', { fontWeight: 700, fontSize: '14px' }, `${v.seq}. ${v.dealerName || 'Dealer'}`),
    row('', [v.leadId, v.omc].filter(Boolean).join(' · ')),
    h('div', { fontSize: '12px', fontWeight: 600, marginTop: '2px', color: OUTCOME_COLORS[v.outcome] || '#555' }, `${v.outcome || 'Visit'} · ${fmtTime(v.visitedAt)}`),
    v.onSite === true && row('', 'On site'),
    v.onSite === false && v.distanceFromDealer != null && row('', `Logged ${Math.round(v.distanceFromDealer)} m from the dealer`, { color: '#9A6B00' }),
    v.followUpDate && row('Follow up on ', v.followUpDate),
    v.notes && row('', v.notes, { marginTop: '4px' }),
    v.source === 'visit' && row('', 'Dealer has no saved location: pin is where the visit was logged', { color: '#9A6B00' }),
  ].filter(Boolean));
}

// ---- component -----------------------------------------------------------------------------------

export default function FieldMap({
  sessions = [],
  trail = null,
  onSelectSession,
  onCloseTrail,
  stops = [],
  origin = null,
  showDealers = true,
  showFuel = true,
  showTeam = true,
  height = '100%',
}) {
  const divRef = useRef(null);
  const gRef = useRef(null); // { map, info, AdvancedMarkerElement, Place, Polyline, Circle, LatLngBounds }
  const markersRef = useRef(new Map());
  const overlaysRef = useRef([]); // trail / stops overlays
  const myMarkerRef = useRef(null);
  const accCircleRef = useRef(null);
  const watchRef = useRef(null);
  const followRef = useRef(false);
  const lastSearchRef = useRef(null);
  const searchTimer = useRef(null);
  const fittedTrail = useRef(null);
  const propsRef = useRef({});
  propsRef.current = { onSelectSession, onCloseTrail };

  const [ready, setReady] = useState(false);
  const [lineView, setLineView] = useState('snapped'); // 'snapped' = route + km · 'raw' = all GPS points
  const [loadError, setLoadError] = useState(null);
  const [dealers, setDealers] = useState([]);
  const [places, setPlaces] = useState(new Map());
  const [view, setView] = useState(null); // { n, s, e, w, zoom }
  const [placesLoading, setPlacesLoading] = useState(false);
  const [placesError, setPlacesError] = useState(null);
  const [layers, setLayers] = useState([]);
  const [brands, setBrands] = useState([]);
  const [area, setArea] = useState({ state: null, district: null });
  const [areaOpen, setAreaOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchText, setSearchText] = useState('');
  const [query, setQuery] = useState('');
  const [tracking, setTracking] = useState(false);
  const [myLoc, setMyLoc] = useState(null);
  const [locError, setLocError] = useState(null);

  const myPos = origin || myLoc;

  // ---- map init ----
  useEffect(() => {
    let dead = false;
    ensureCss();
    (async () => {
      try {
        const google = await loadGoogleMaps();
        const [{ Map, InfoWindow, Polyline, Circle }, { AdvancedMarkerElement }, { LatLngBounds }, { Place }] = await Promise.all([
          google.maps.importLibrary('maps'),
          google.maps.importLibrary('marker'),
          google.maps.importLibrary('core'),
          google.maps.importLibrary('places'),
        ]);
        if (dead || !divRef.current) return;
        const map = new Map(divRef.current, {
          center: INDIA, zoom: 5, mapId: MAP_ID,
          streetViewControl: false, fullscreenControl: true, mapTypeControl: true, clickableIcons: false,
          // top-right, clear of our floating chips on the left (Map / Satellite + full screen stay visible)
          mapTypeControlOptions: { position: google.maps.ControlPosition.TOP_RIGHT, style: google.maps.MapTypeControlStyle.HORIZONTAL_BAR },
          fullscreenControlOptions: { position: google.maps.ControlPosition.RIGHT_TOP },
          gestureHandling: 'greedy',
        });
        const info = new InfoWindow();
        gRef.current = { map, info, AdvancedMarkerElement, Place, Polyline, Circle, LatLngBounds };
        map.addListener('idle', () => {
          const b = map.getBounds();
          if (!b) return;
          const ne = b.getNorthEast(), sw = b.getSouthWest();
          setView({ n: ne.lat(), e: ne.lng(), s: sw.lat(), w: sw.lng(), zoom: map.getZoom() });
        });
        map.addListener('dragstart', () => { followRef.current = false; });
        map.addListener('click', () => info.close());
        setReady(true);
      } catch (e) {
        if (!dead) setLoadError(e.message || 'Could not load the map');
      }
    })();
    return () => {
      dead = true;
      clearTimeout(searchTimer.current);
      if (watchRef.current != null) navigator.geolocation.clearWatch(watchRef.current);
      markersRef.current.forEach((m) => { m.map = null; });
      markersRef.current.clear();
      overlaysRef.current.forEach((o) => (o.setMap ? o.setMap(null) : (o.map = null)));
      overlaysRef.current = [];
      gRef.current = null;
    };
  }, []);

  // ---- dealers ----
  useEffect(() => {
    if (!showDealers) { setDealers([]); return; }
    let dead = false;
    (async () => {
      try {
        const res = await getalldealersformap();
        const rows = Array.isArray(res) ? res : res?.resdata || [];
        if (!dead) setDealers(rows.map(normalizeDealer).filter(Boolean));
      } catch (e) {
        console.error('Dealers for map failed:', e);
      }
    })();
    return () => { dead = true; };
  }, [showDealers]);

  // ---- fuel stations for the area being looked at (merged, so panning keeps what was found) ----
  useEffect(() => {
    if (!ready || !showFuel || !view) return;
    clearTimeout(searchTimer.current);
    searchTimer.current = setTimeout(async () => {
      if (view.zoom < MIN_FUEL_ZOOM) return;
      const cLat = (view.n + view.s) / 2, cLng = (view.e + view.w) / 2;
      const halfKm = distanceMeters({ lat: view.n, lng: cLng }, { lat: cLat, lng: cLng });
      const last = lastSearchRef.current;
      if (last && last.zoom <= view.zoom + 0.5 && distanceMeters(last, { lat: cLat, lng: cLng }) < halfKm * 0.4 && Math.abs(last.zoom - view.zoom) < 1) return;
      lastSearchRef.current = { lat: cLat, lng: cLng, zoom: view.zoom };

      // 2 x 2 cells so a big screen still gets up to 80 stations
      const cells = [];
      [0.25, 0.75].forEach((fy) => [0.25, 0.75].forEach((fx) =>
        cells.push({ lat: view.s + (view.n - view.s) * fy, lng: view.w + (view.e - view.w) * fx })));
      const radius = Math.min(50000, Math.max(500, halfKm / 2 * 1.1));

      setPlacesLoading(true);
      setPlacesError(null);
      try {
        const { Place } = gRef.current;
        const found = (await Promise.all(cells.map(async (c) => {
          const { places: list } = await Place.searchNearby({
            fields: ['id', 'displayName', 'location', 'formattedAddress', 'rating', 'regularOpeningHours', 'utcOffsetMinutes'],
            locationRestriction: { center: c, radius },
            includedPrimaryTypes: ['gas_station'],
            maxResultCount: 20,
          });
          return Promise.all(list.map(normalizePlace));
        }))).flat();
        setPlaces((prev) => {
          const next = new Map(prev);
          found.forEach((p) => next.set(p.key, p));
          return next;
        });
      } catch (e) {
        lastSearchRef.current = null; // retry on next move
        console.warn('Fuel station search failed:', e);
        setPlacesError('Could not load fuel stations (check that Places API (New) is enabled for the key)');
      } finally {
        setPlacesLoading(false);
      }
    }, 700);
    return () => clearTimeout(searchTimer.current);
  }, [ready, showFuel, view]);

  // ---- search box debounce ----
  useEffect(() => {
    const t = setTimeout(() => setQuery(searchText.trim().toLowerCase()), 250);
    return () => clearTimeout(t);
  }, [searchText]);
  const terms = useMemo(() => query.split(/\s+/).filter(Boolean), [query]);

  // ---- salesmen from the session list ----
  const salesmen = useMemo(() => {
    if (!showTeam) return [];
    return sessions
      .filter((s) => s.lastPoint?.latitude != null && s.lastPoint?.longitude != null)
      .map((s) => ({
        key: `s:${s._id}`, kind: 'salesman', session: s, name: s.employeeName || 'Salesman',
        lat: s.lastPoint.latitude, lng: s.lastPoint.longitude,
        ageMin: Math.max(0, Math.round((Date.now() - new Date(s.lastPoint.timestamp)) / 60000)),
        searchText: `${s.employeeName || ''} salesman live`.toLowerCase(),
      }));
  }, [sessions, showTeam]);

  // ---- everything, merged + filtered (same rules as the mobile map) ----
  const all = useMemo(() => {
    // a Google result sitting on one of our dealers is the same bunk: show the dealer one
    const stations = [...places.values()].filter((g) => !dealers.some((d) => distanceMeters(g, d) < 100));
    return [...salesmen, ...dealers, ...stations];
  }, [salesmen, dealers, places]);

  const filtered = useMemo(() => all.filter((it) => {
    const on = (id) => !layers.length || layers.includes(id);
    // an item is shown if ANY selected layer covers it
    if (it.kind === 'salesman') {
      if (!on('team')) return false;
      return !terms.length || terms.every((t) => it.searchText.includes(t));
    }
    const hit =
      !layers.length ||
      (it.kind === 'dealer' && layers.includes('dealers')) ||
      (it.kind === 'station' && layers.includes('fuel')) ||
      (it.isHighway && layers.includes('highway'));
    if (!hit) return false;
    if (it.kind === 'dealer') {
      if (area.state && it.state !== area.state) return false;
      if (area.district && it.district !== area.district) return false;
    }
    if (terms.length && (it.kind !== 'dealer' || !terms.every((t) => it.searchText.includes(t)))) return false;
    return matchesBrand(it.kind === 'dealer' ? `${it.name} ${it.dealer?.OMC || ''}` : it.name, brands);
  }), [all, layers, area, terms, brands]);

  const counts = useMemo(() => ({
    bunks: filtered.filter((i) => i.kind !== 'salesman').length,
    highway: filtered.filter((i) => i.kind !== 'salesman' && i.isHighway).length,
    dealers: filtered.filter((i) => i.kind === 'dealer').length,
    live: filtered.filter((i) => i.kind === 'salesman' && i.session.status === 'Active').length,
  }), [filtered]);

  // only draw what is on screen (+ padding), capped, important things first
  const visible = useMemo(() => {
    const rank = (i) => (i.kind === 'salesman' ? 0 : i.kind === 'dealer' ? 1 : i.isHighway ? 2 : 3);
    let list = filtered;
    if (view) {
      const padLat = (view.n - view.s) * 0.1, padLng = (view.e - view.w) * 0.1;
      list = filtered.filter((i) => i.lat <= view.n + padLat && i.lat >= view.s - padLat && i.lng <= view.e + padLng && i.lng >= view.w - padLng);
    } else list = filtered.slice();
    return list.sort((a, b) => rank(a) - rank(b)).slice(0, MAX_MARKERS);
  }, [filtered, view]);

  const openInfo = useCallback((it, marker) => {
    const g = gRef.current;
    if (!g) return;
    g.info.setContent(infoFor(it, { myPos, onShowTrail: (s) => { g.info.close(); propsRef.current.onSelectSession?.(s); } }));
    g.info.open({ map: g.map, anchor: marker });
  }, [myPos]);

  // ---- sync markers (diff, so live refreshes don't flicker) ----
  useEffect(() => {
    const g = gRef.current;
    if (!ready || !g) return;
    const want = new Map(visible.map((i) => [i.key, i]));
    markersRef.current.forEach((m, key) => {
      const cur = want.get(key);
      // salesmen move + change colour, so rebuild them whenever their data changes
      if (!cur || cur.kind === 'salesman') { m.map = null; markersRef.current.delete(key); }
    });
    visible.forEach((it) => {
      if (markersRef.current.has(it.key)) return;
      const m = new g.AdvancedMarkerElement({
        map: g.map, position: { lat: it.lat, lng: it.lng }, content: markerContent(it), title: it.name,
        zIndex: it.kind === 'salesman' ? 10 : it.kind === 'dealer' ? 5 : it.isHighway ? 3 : 1,
      });
      m.addListener('click', () => openInfo(it, m));
      markersRef.current.set(it.key, m);
    });
  }, [ready, visible, openInfo]);

  // ---- trail + visits of the selected salesman (drawn on this same map) ----
  useEffect(() => {
    const g = gRef.current;
    if (!ready || !g) return;
    overlaysRef.current.forEach((o) => (o.setMap ? o.setMap(null) : (o.map = null)));
    overlaysRef.current = [];
    if (!trail?.session) { fittedTrail.current = null; return; }

    const visits = trail.visits || [];
    const updates = trail.updates || [];
    const add = (o) => { overlaysRef.current.push(o); return o; };
    const points = trail.points || [];
    const line = routeLine(trail.snap);

    if (lineView === 'raw') {
      // evidence view: every point where the phone said it was. No line, so no false travel is drawn
      const all = trail.rawPoints || [];
      const every = Math.max(1, Math.ceil(all.length / 1500));
      for (let i = 0; i < all.length; i += every) {
        const p = all[i];
        add(new g.AdvancedMarkerElement({
          map: g.map, position: { lat: p.latitude, lng: p.longitude }, content: dot(p.used ? '#F59E0B' : '#9CA3AF', 12), zIndex: p.used ? 26 : 25,
          title: `#${i + 1} · ${fmtTime(p.timestamp)} · ±${Math.round(p.accuracy || 0)} m${p.note ? ` · not counted: ${p.note}` : ''}`,
        }));
      }
    } else if (points.length) {
      const first = points[0], last = points[points.length - 1];
      const live = trail.session.status === 'Active';
      const startAt = line[0] || { lat: first.latitude, lng: first.longitude };
      if (line.length > 1) add(new g.Polyline({ map: g.map, path: line, strokeColor: '#2563EB', strokeWeight: 5, strokeOpacity: 0.9, zIndex: 20 }));
      add(new g.AdvancedMarkerElement({ map: g.map, position: startAt, content: dot(GREEN), title: `Start · ${fmtTime(first.timestamp)}`, zIndex: 30 }));
      if (line.length > 1) {
        add(new g.AdvancedMarkerElement({ map: g.map, position: line[line.length - 1], content: dot(live ? '#2563EB' : '#DC2626'), title: `${live ? 'Last seen' : 'End'} · ${fmtTime(last.timestamp)}`, zIndex: 30 }));
      }
    }
    // recorded GPS times as dots on the line: hover for time, speed and accuracy
    const step = Math.max(1, Math.ceil(points.length / 400)); // keep the page fast on very long days
    for (let i = 1; lineView === 'snapped' && i < points.length - 1 && line.length > 1; i += step) {
      const p = points[i];
      const position = onLine({ lat: p.latitude, lng: p.longitude }, line);
      if (!position) continue;
      const spd = p.speed == null ? '—' : `${(p.speed * 3.6).toFixed(1)} km/h`;
      add(new g.AdvancedMarkerElement({
        map: g.map, position, content: dot('#F59E0B', 12), zIndex: 25,
        title: `#${i + 1} · ${fmtTime(p.timestamp)} · ${spd} · ±${Math.round(p.accuracy || 0)} m`,
      }));
    }
    visits.forEach((v) => {
      const m = add(new g.AdvancedMarkerElement({
        map: g.map, position: { lat: v.latitude, lng: v.longitude }, content: numberPin(v.seq, OUTCOME_COLORS[v.outcome] || '#9AA9C2'),
        title: v.dealerName || 'Visit', zIndex: 1000,
      }));
      m.addListener('click', () => { g.info.setContent(visitInfo(v)); g.info.open({ map: g.map, anchor: m }); });
    });

    // field updates (with photo), pinned where the salesman submitted them
    updates.forEach((u) => {
      const m = add(new g.AdvancedMarkerElement({
        map: g.map, position: { lat: u.latitude, lng: u.longitude }, content: cameraPin(),
        title: `${u.bunkName || u.dealerName || 'Field update'} · ${fmtTime(u.submittedAt)}`, zIndex: 1100,
      }));
      m.addListener('click', () => { g.info.setContent(updateInfo(u)); g.info.open({ map: g.map, anchor: m }); });
    });

    // fit once per selected session, so live refreshes never move the map while you pan
    const id = trail.session._id;
    const all = [...line, ...visits.map((v) => ({ lat: v.latitude, lng: v.longitude })), ...updates.map((u) => ({ lat: u.latitude, lng: u.longitude }))];
    if (all.length && fittedTrail.current !== id) {
      fittedTrail.current = id;
      if (all.length === 1) { g.map.setCenter(all[0]); g.map.setZoom(16); }
      else { const b = new g.LatLngBounds(); all.forEach((p) => b.extend(p)); g.map.fitBounds(b, 70); }
    }
  }, [ready, trail, lineView]);

  // ---- numbered stops (route planner) ----
  const stopsKey = stops.map((s) => s.id ?? `${s.lat},${s.lng}`).join('|') + `|${origin ? 'o' : ''}`;
  const stopOverlays = useRef([]);
  useEffect(() => {
    const g = gRef.current;
    if (!ready || !g) return;
    stopOverlays.current.forEach((o) => (o.setMap ? o.setMap(null) : (o.map = null)));
    stopOverlays.current = [];
    if (!stops.length) return;
    const color = origin ? '#10b981' : '#667eea';
    const path = origin ? [{ lat: origin.lat, lng: origin.lng }] : [];
    const bounds = new g.LatLngBounds();
    if (origin) bounds.extend(path[0]);
    stops.forEach((s, i) => {
      const pos = { lat: s.lat, lng: s.lng };
      path.push(pos);
      bounds.extend(pos);
      const m = new g.AdvancedMarkerElement({ map: g.map, position: pos, content: numberPin(i + 1, color), title: s.title, zIndex: 500 });
      m.addListener('click', () => {
        g.info.setContent(wrapInfo([
          h('div', { fontWeight: 700, fontSize: '14px' }, `Stop #${i + 1}: ${s.title || ''}`),
          s.distanceFromPrevious != null && row('', `${s.distanceFromPrevious.toFixed(2)} km from previous`, { color: '#047857', fontWeight: 600 }),
          row('', s.subtitle),
          row('📞 ', s.phone),
          btn('🧭 Navigate here', () => window.open(navUrl(s.lat, s.lng), '_blank'), color),
        ].filter(Boolean)));
        g.info.open({ map: g.map, anchor: m });
      });
      stopOverlays.current.push(m);
    });
    if (path.length > 1 && origin) {
      stopOverlays.current.push(new g.Polyline({
        map: g.map, path, strokeOpacity: 0,
        icons: [{ icon: { path: 'M 0,-1 0,1', strokeOpacity: 0.8, strokeColor: '#10b981', scale: 3 }, offset: '0', repeat: '14px' }],
      }));
    }
    if (path.length === 1) { g.map.setCenter(path[0]); g.map.setZoom(15); }
    else g.map.fitBounds(bounds, 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, stopsKey]);

  // ---- my location + live "track me" ----
  useEffect(() => {
    const g = gRef.current;
    if (!ready || !g) return;
    if (!myPos) {
      if (myMarkerRef.current) myMarkerRef.current.map = null;
      myMarkerRef.current = null;
      accCircleRef.current?.setMap(null);
      accCircleRef.current = null;
      return;
    }
    const pos = { lat: myPos.lat, lng: myPos.lng };
    if (!myMarkerRef.current) {
      const d = dot('#2563EB', 20);
      d.style.animation = 'fm-pulse-blue 2s infinite';
      myMarkerRef.current = new g.AdvancedMarkerElement({ map: g.map, position: pos, content: d, title: 'You are here', zIndex: 2000 });
    } else myMarkerRef.current.position = pos;
    if (myPos.accuracy && myPos.accuracy < 2000) {
      if (!accCircleRef.current) {
        accCircleRef.current = new g.Circle({ map: g.map, center: pos, radius: myPos.accuracy, strokeWeight: 0, fillColor: '#2563EB', fillOpacity: 0.12, clickable: false });
      } else { accCircleRef.current.setCenter(pos); accCircleRef.current.setRadius(myPos.accuracy); }
    }
    if (followRef.current) g.map.panTo(pos);
  }, [ready, myPos]);

  const toggleTracking = () => {
    const g = gRef.current;
    if (tracking) {
      if (watchRef.current != null) navigator.geolocation.clearWatch(watchRef.current);
      watchRef.current = null;
      followRef.current = false;
      setTracking(false);
      return;
    }
    if (!navigator.geolocation) { setLocError('This browser does not support location'); return; }
    setLocError(null);
    let first = true;
    watchRef.current = navigator.geolocation.watchPosition(
      (p) => {
        const loc = { lat: p.coords.latitude, lng: p.coords.longitude, accuracy: p.coords.accuracy };
        setMyLoc(loc);
        if (first && g) { first = false; followRef.current = true; g.map.setCenter(loc); g.map.setZoom(15); }
      },
      (e) => { setLocError(e.code === 1 ? 'Location permission denied' : 'Could not get your location'); setTracking(false); },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 15000 }
    );
    setTracking(true);
  };

  // ---- area picker (dealers' State / District) ----
  const stateOptions = useMemo(() => {
    const m = {};
    dealers.forEach((d) => { if (d.state) m[d.state] = (m[d.state] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [dealers]);
  const districtOptions = useMemo(() => {
    if (!area.state) return [];
    const m = {};
    dealers.forEach((d) => { if (d.state === area.state && d.district) m[d.district] = (m[d.district] || 0) + 1; });
    return Object.entries(m).sort((a, b) => a[0].localeCompare(b[0]));
  }, [dealers, area.state]);

  const flyTo = useCallback((list) => {
    const g = gRef.current;
    if (!g || !list.length) return;
    if (list.length === 1) { g.map.panTo({ lat: list[0].lat, lng: list[0].lng }); g.map.setZoom(16); return; }
    const b = new g.LatLngBounds();
    list.forEach((p) => b.extend({ lat: p.lat, lng: p.lng }));
    g.map.fitBounds(b, 80);
  }, []);

  const applyArea = (state, district, close) => {
    setArea({ state, district });
    if (close) setAreaOpen(false);
    if (state) flyTo(dealers.filter((d) => d.state === state && (!district || d.district === district)));
  };

  const suggestions = useMemo(() => (terms.length ? filtered.slice(0, 6) : []), [filtered, terms]);
  const pick = (it) => {
    setSearchOpen(false); setSearchText(''); setQuery('');
    flyTo([it]);
    setTimeout(() => {
      const m = markersRef.current.get(it.key);
      if (m) openInfo(it, m);
    }, 600);
  };

  const toggleBrand = (id) => setBrands((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const areaLabel = area.district ? `📍 ${area.district}` : area.state ? `📍 ${area.state}` : '📍 All areas';

  // ---- UI ----
  const chip = (active, on = '#2563EB') => ({
    padding: '6px 12px', borderRadius: 999, fontSize: 12, fontWeight: 600, whiteSpace: 'nowrap', cursor: 'pointer',
    border: `1px solid ${active ? on : '#E5E7EB'}`, background: active ? on : '#fff', color: active ? '#fff' : '#4B5563',
    boxShadow: '0 1px 3px rgba(0,0,0,.15)',
  });
  const card = { background: '#fff', borderRadius: 16, boxShadow: '0 2px 10px rgba(0,0,0,.2)' };
  const trailSession = trail?.session;
  // the same number as the person's card
  const trailKm = trail?.snap?.distanceKm ?? trailSession?.totalDistanceKm ?? 0;
  return (
    <div style={{ position: 'relative', width: '100%', height, minHeight: 320 }}>
      <div ref={divRef} style={{ position: 'absolute', inset: 0 }} />

      {loadError && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff', padding: 24, textAlign: 'center', color: '#B91C1C', fontSize: 14, zIndex: 5 }}>
          {loadError}
        </div>
      )}
      {!ready && !loadError && (
        <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F9FAFB', color: '#6B7280', fontSize: 14, zIndex: 5 }}>
          Loading map…
        </div>
      )}

      {ready && (
        <>
          {/* top: summary pill (or the trail pill) + chips / search, all floating on the map */}
          <div style={{ position: 'absolute', top: 10, left: 10, right: 240, zIndex: 3, display: 'flex', flexDirection: 'column', gap: 8, pointerEvents: 'none' }}>
            <div style={{ pointerEvents: 'auto', alignSelf: 'flex-start', maxWidth: '100%' }}>
              {trailSession ? (
                <div style={{ ...card, padding: '8px 12px', display: 'flex', alignItems: 'center', gap: 10, fontSize: 12 }}>
                  <span style={{ width: 9, height: 9, borderRadius: '50%', background: trailSession.status === 'Active' ? GREEN : '#9CA3AF' }} />
                  <b style={{ fontSize: 13 }}>{trailSession.employeeName || 'Salesman'}</b>
                  <span style={{ color: '#6B7280' }}>
                    {trailSession.date} · {fmtTime(trailSession.startTime)} – {trailSession.status === 'Active' ? 'now' : fmtTime(trailSession.endTime)}
                  </span>
                  <span style={{ color: '#2563EB', fontWeight: 600 }}>
                    {trailKm.toFixed(1)} km · {fmtDuration(liveSeconds(trailSession))} · {(trail.visits || []).length} visits · {(trail.updates || []).length} field updates
                  </span>
                  <span style={{ display: 'inline-flex', background: '#F3F4F6', borderRadius: 999, padding: 2 }}>
                    {[['snapped', 'Snapped', 'Route and distance'], ['raw', 'Raw', 'Every GPS point, to check visits']].map(([view, label, tip]) => (
                      <button
                        key={view}
                        onClick={() => setLineView(view)}
                        title={tip}
                        style={{ border: 0, cursor: 'pointer', padding: '3px 9px', fontSize: 11, fontWeight: 600, borderRadius: 999, background: lineView === view ? '#2563EB' : 'transparent', color: lineView === view ? '#fff' : '#4B5563' }}
                      >
                        {label}
                      </button>
                    ))}
                  </span>
                  {lineView === 'raw' && <span style={{ color: '#6B7280' }}>Orange: counted · Grey: ignored</span>}
                  {!trail.loading && trail.snap?.reason === 'ROADS_KEY_MISSING' && (
                    <span style={{ color: '#B45309' }} title="Set GOOGLE_ROADS_API_KEY on the server">Road snapping not set up</span>
                  )}
                  {!trail.loading && trail.snap?.reason === 'SNAP_FAILED' && (
                    <span style={{ color: '#B45309' }} title={trail.snap.detail || ''}>Road snapping failed (hover for reason)</span>
                  )}
                  {trail.loading && <span style={{ color: '#6B7280' }}>Loading trail…</span>}
                  {trail.error && <span style={{ color: '#DC2626' }}>{trail.error}</span>}
                  {!trail.loading && !trail.error && !(trail.points || []).length && <span style={{ color: '#6B7280' }}>No location points recorded</span>}
                  <button onClick={() => onCloseTrail?.()} title="Close trail" style={{ border: 0, background: '#F3F4F6', borderRadius: '50%', width: 22, height: 22, cursor: 'pointer', fontWeight: 700 }}>×</button>
                </div>
              ) : (
                <div style={{ background: '#2563EB', color: '#fff', borderRadius: 999, padding: '6px 16px', fontSize: 12, fontWeight: 600, display: 'flex', gap: 16, boxShadow: '0 2px 8px rgba(0,0,0,.25)' }}>
                  <span>⛽ {counts.bunks} bunks</span>
                  <span>🛣️ {counts.highway}</span>
                  <span>★ {counts.dealers}</span>
                  {showTeam && <span>🧑‍💼 {counts.live} live</span>}
                </div>
              )}
            </div>

            {!searchOpen ? (
              <div className="fm-scroll" style={{ pointerEvents: 'auto', display: 'flex', gap: 8, overflowX: 'auto', paddingBottom: 2 }}>
                <button style={{ ...chip(false), color: '#2563EB', borderColor: '#93C5FD' }} onClick={() => setSearchOpen(true)}>🔍 Search</button>
                <button style={chip(!layers.length)} onClick={() => { setLayers([]); setBrands([]); }}>All</button>
                {LAYERS.filter((l) => (l.id !== 'team' || showTeam) && (l.id !== 'dealers' || showDealers) && (l.id !== 'fuel' || showFuel)).map((l) => (
                  <button key={l.id} style={chip(layers.includes(l.id))} onClick={() => setLayers((p) => (p.includes(l.id) ? p.filter((x) => x !== l.id) : [...p, l.id]))}>{l.label}</button>
                ))}
                {stateOptions.length > 0 && (
                  <button style={chip(!!area.state, PURPLE)} onClick={() => setAreaOpen((o) => !o)}>{areaLabel} ▾</button>
                )}
                <span style={{ width: 1, background: '#D1D5DB', margin: '4px 0' }} />
                {BRANDS.map((b) => (
                  <button key={b.id} style={chip(brands.includes(b.id))} onClick={() => toggleBrand(b.id)}>{b.label}</button>
                ))}
              </div>
            ) : (
              <div style={{ pointerEvents: 'auto', maxWidth: 460 }}>
                <div style={{ ...card, display: 'flex', alignItems: 'center', padding: '0 12px', border: '1px solid #BFDBFE' }}>
                  <span style={{ marginRight: 8 }}>🔍</span>
                  <input
                    autoFocus value={searchText} onChange={(e) => setSearchText(e.target.value)}
                    placeholder="Dealer, OMC, area, Lead ID, salesman…"
                    style={{ flex: 1, border: 0, outline: 'none', padding: '10px 0', fontSize: 13, background: 'transparent' }}
                  />
                  <button onClick={() => { setSearchOpen(false); setSearchText(''); setQuery(''); }} style={{ border: 0, background: 'transparent', cursor: 'pointer', fontSize: 16, color: '#6B7280' }}>✕</button>
                </div>
                {!!terms.length && (
                  <div style={{ ...card, marginTop: 6, overflow: 'hidden' }}>
                    {suggestions.length === 0 ? (
                      <div style={{ padding: 14, textAlign: 'center', fontSize: 12, color: '#6B7280' }}>Nothing matches “{searchText}”</div>
                    ) : suggestions.map((it) => (
                      <div key={it.key} onClick={() => pick(it)} style={{ padding: '8px 12px', cursor: 'pointer', borderBottom: '1px solid #F3F4F6' }}>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{it.kind === 'salesman' ? '🧑‍💼 ' : '★ '}{it.name}</div>
                        <div style={{ fontSize: 11, color: '#6B7280' }}>
                          {it.kind === 'salesman' ? `${it.session.status === 'Active' ? 'Live' : 'Completed'} · last seen ${fmtTime(it.session.lastPoint?.timestamp)}` : `${it.dealer?.OMC ? `${it.dealer.OMC} · ` : ''}${it.district || it.vicinity}`}
                        </div>
                      </div>
                    ))}
                    {filtered.length > suggestions.length && (
                      <div style={{ padding: 6, textAlign: 'center', fontSize: 11, color: '#9CA3AF', background: '#F9FAFB' }}>
                        +{filtered.length - suggestions.length} more on the map
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {areaOpen && !searchOpen && (
              <div style={{ ...card, pointerEvents: 'auto', padding: 12, maxWidth: 520, maxHeight: 280, overflowY: 'auto' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 8, fontSize: 12 }}>
                  <b>Select area</b>
                  <span>
                    <button onClick={() => applyArea(null, null, true)} style={{ border: 0, background: 'none', color: '#2563EB', fontWeight: 600, cursor: 'pointer', marginRight: 12 }}>Clear</button>
                    <button onClick={() => setAreaOpen(false)} style={{ border: 0, background: 'none', cursor: 'pointer' }}>✕</button>
                  </span>
                </div>
                <div style={{ fontSize: 10, fontWeight: 700, color: '#6B7280', marginBottom: 4 }}>STATE</div>
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                  {stateOptions.map(([n, c]) => (
                    <button key={n} style={chip(area.state === n, PURPLE)} onClick={() => applyArea(n, null, false)}>{n} ({c})</button>
                  ))}
                </div>
                {!!area.state && districtOptions.length > 0 && (
                  <>
                    <div style={{ fontSize: 10, fontWeight: 700, color: '#6B7280', margin: '10px 0 4px' }}>DISTRICT</div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                      <button style={chip(!area.district, PURPLE)} onClick={() => applyArea(area.state, null, true)}>All districts</button>
                      {districtOptions.map(([n, c]) => (
                        <button key={n} style={chip(area.district === n, PURPLE)} onClick={() => applyArea(area.state, n, true)}>{n} ({c})</button>
                      ))}
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* status pill */}
          {showFuel && (placesLoading || placesError || (view && view.zoom < MIN_FUEL_ZOOM)) && !trailSession && (
            <div style={{ position: 'absolute', top: 100, left: '50%', transform: 'translateX(-50%)', zIndex: 2, pointerEvents: 'none' }}>
              <div style={{ ...card, borderRadius: 999, padding: '6px 14px', fontSize: 12, fontWeight: 700, color: placesError ? '#B91C1C' : '#2563EB', border: '1px solid #BFDBFE' }}>
                {placesLoading ? 'Loading fuel stations…' : placesError || 'Zoom in to see all fuel stations'}
              </div>
            </div>
          )}

          {/* my location / track me */}
          <button
            onClick={toggleTracking}
            title={tracking ? 'Stop tracking my location' : 'Show and track my location'}
            style={{
              position: 'absolute', right: 10, bottom: 120, zIndex: 3, width: 40, height: 40, borderRadius: 4, border: 0, cursor: 'pointer',
              background: tracking ? '#2563EB' : '#fff', color: tracking ? '#fff' : '#4B5563', boxShadow: '0 1px 4px rgba(0,0,0,.3)', fontSize: 18,
            }}
          >◎</button>
          {locError && (
            <div style={{ position: 'absolute', right: 58, bottom: 128, zIndex: 3, ...card, borderRadius: 8, padding: '6px 10px', fontSize: 12, color: '#B91C1C' }}>{locError}</div>
          )}

          {/* legend */}
          <div style={{ position: 'absolute', left: 10, bottom: 24, zIndex: 2, ...card, borderRadius: 10, padding: '6px 10px', fontSize: 11, color: '#4B5563', pointerEvents: 'none', opacity: 0.95 }}>
            <div><span style={{ color: GREY }}>●</span> Fuel station &nbsp; <span style={{ color: AMBER }}>●</span> Highway &nbsp; <span style={{ color: PURPLE }}>★</span> Our dealer &nbsp; <span style={{ color: GREEN }}>●</span> Live salesman &nbsp; <span>📷</span> Field update</div>
          </div>
        </>
      )}
    </div>
  );
}