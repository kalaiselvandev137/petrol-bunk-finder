// Web port of the mobile app's bunkUtils / brands / dealer normalisation.

export const BRANDS = [
  { id: 'indian_oil', label: 'Indian Oil', short: 'IO', color: '#FF6B00', keywords: ['indian oil', 'iocl', 'indianoil', 'indian oil corporation'] },
  { id: 'bharat', label: 'Bharat Petroleum', short: 'BP', color: '#1E3A8A', keywords: ['bharat petroleum', 'bpcl', 'bharat', 'bp '] },
  { id: 'hp', label: 'Hindustan Petroleum', short: 'HP', color: '#DC2626', keywords: ['hindustan petroleum', 'hpcl', 'hp petrol', 'hp diesel', 'hp '] },
  { id: 'nayara', label: 'Nayara', short: 'NY', color: '#059669', keywords: ['nayara', 'essar'] },
  { id: 'jio_bp', label: 'Jio-bp', short: 'JB', color: '#7C3AED', keywords: ['jio-bp', 'jio bp', 'reliance', 'jiobp'] },
  { id: 'shell', label: 'Shell', short: 'SH', color: '#EAB308', keywords: ['shell'] },
];

export const brandOf = (text = '') => {
  const t = `${text} `.toLowerCase();
  return BRANDS.find((b) => b.keywords.some((k) => t.includes(k))) || null;
};

export const matchesBrand = (text = '', selected = []) => {
  if (!selected.length) return true;
  const t = `${text} `.toLowerCase();
  return selected.some((id) => BRANDS.find((b) => b.id === id)?.keywords.some((k) => t.includes(k)));
};

const HIGHWAY_RE =
  /\b(?:NH|SH)[\s.\-]*\d+[A-Z]?\b|\bnational\s+highway\b|\bstate\s+highway\b|\bhighways?\b|\bhwy\b|\bbye?[\s\-]?pass\b|\bexpressway\b/i;

export const isHighwayBunk = (b) => HIGHWAY_RE.test(`${b?.name || ''} ${b?.vicinity || ''}`);

export const titleCase = (s) =>
  String(s || '').toLowerCase().replace(/\s+/g, ' ').trim().replace(/\b[a-z]/g, (c) => c.toUpperCase());

const toRad = (v) => (v * Math.PI) / 180;
export function distanceMeters(a, b) {
  const R = 6371000;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export const formatDistance = (m) => (!Number.isFinite(m) ? '' : m < 1000 ? `${Math.round(m)} m` : `${(m / 1000).toFixed(1)} km`);

const num = (...vals) => {
  for (const v of vals) {
    const n = parseFloat(v);
    if (Number.isFinite(n)) return n;
  }
  return null;
};

export function normalizeDealer(d) {
  const lat = num(d.latitude, d.Latitude, d.lat, d.location?.latitude, d.location?.coordinates?.[1]);
  const lng = num(d.longitude, d.Longitude, d.lng, d.location?.longitude, d.location?.coordinates?.[0]);
  if (lat == null || lng == null || (lat === 0 && lng === 0)) return null;
  const status = (d.Status || d.status || '').toString();
  const x = {
    key: `d:${d._id}`,
    kind: 'dealer',
    name: d.Business_Name || 'Dealer',
    vicinity: [d.Current_Address_Locality, d.Current_Address_State].filter(Boolean).join(', '),
    lat, lng,
    dealer: d,
    brand: brandOf(`${d.OMC || ''} ${d.Business_Name || ''}`),
    state: titleCase(d.Current_Address_State) || null,
    district: titleCase(d.District) || null,
    status,
    isActive: !status || status.toLowerCase() === 'active',
    searchText: [d.Business_Name, d.OMC, d.Lead_ID, d.Primary_Mobile, d.Current_Address_Locality, d.District, d.Current_Address_State]
      .filter(Boolean).join(' ').toLowerCase(),
  };
  x.isHighway = isHighwayBunk(x);
  return x;
}

// Places API (New) result -> same shape
export async function normalizePlace(p) {
  let open;
  try { open = await p.isOpen?.(); } catch { open = undefined; }
  const x = {
    key: `g:${p.id}`,
    kind: 'station',
    name: p.displayName || 'Fuel station',
    vicinity: p.formattedAddress || '',
    lat: p.location.lat(),
    lng: p.location.lng(),
    rating: p.rating ?? null,
    open,
  };
  x.brand = brandOf(x.name);
  x.isHighway = isHighwayBunk(x);
  return x;
}

/** OpenStreetMap / Overpass element -> same shape as normalizePlace */
export function normalizeOsmFuel(el) {
  const tags = el.tags || {};
  const lat = el.lat ?? el.center?.lat;
  const lng = el.lon ?? el.center?.lon;
  if (lat == null || lng == null) return null;
  const name =
    tags.name ||
    tags.brand ||
    tags.operator ||
    [tags['brand:en'], tags['name:en']].filter(Boolean)[0] ||
    'Fuel station';
  const vicinity = [tags['addr:street'], tags['addr:city'], tags['addr:state'], tags['addr:district']]
    .filter(Boolean)
    .join(', ');
  const brandText = `${name} ${tags.brand || ''} ${tags.operator || ''}`;
  const x = {
    key: `osm:${el.type}:${el.id}`,
    kind: 'station',
    name,
    vicinity,
    lat: Number(lat),
    lng: Number(lng),
    rating: null,
    open: tags.opening_hours ? undefined : undefined,
    brand: brandOf(brandText),
    source: 'osm',
    osmTags: tags,
    searchText: [name, tags.brand, tags.operator, vicinity, tags.amenity].filter(Boolean).join(' ').toLowerCase(),
  };
  x.isHighway = isHighwayBunk(x) || /highway|motorway|trunk/i.test(tags.highway || tags.road || '');
  return x;
}

/**
 * Fetch fuel stations from OpenStreetMap via Overpass API (open source, no API key).
 * @param {{ lat: number, lng: number, radiusMeters: number }} opts
 * @returns {Promise<ReturnType<typeof normalizeOsmFuel>[]>}
 */
export async function fetchOsmFuelStations({ lat, lng, radiusMeters = 5000 }) {
  const r = Math.max(200, Math.min(50000, Math.round(radiusMeters)));
  // amenity=fuel covers petrol/diesel bunks in OSM worldwide
  const query = `
[out:json][timeout:25];
(
  node["amenity"="fuel"](around:${r},${lat},${lng});
  way["amenity"="fuel"](around:${r},${lat},${lng});
);
out center tags;
`.trim();

  const endpoints = [
    'https://overpass-api.de/api/interpreter',
    'https://overpass.kumi.systems/api/interpreter',
  ];

  let lastErr;
  for (const url of endpoints) {
    try {
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: `data=${encodeURIComponent(query)}`,
      });
      if (!res.ok) throw new Error(`Overpass ${res.status}`);
      const data = await res.json();
      const list = (data.elements || []).map(normalizeOsmFuel).filter(Boolean);
      return list;
    } catch (e) {
      lastErr = e;
    }
  }
  throw lastErr || new Error('Overpass request failed');
}

export const OUTCOME_COLORS = {
  Onboarded: '#00C9B1',
  Interested: '#0A5BFF',
  'Follow-up': '#F5A524',
  'Not Interested': '#D93036',
  'Not Available': '#9AA9C2',
};

export const fmtTime = (iso) =>
  iso ? new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' }) : '—';

export const fmtDuration = (sec = 0) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

export const liveSeconds = (s) =>
  s.status === 'Active' ? Math.max(0, Math.round((Date.now() - new Date(s.startTime)) / 1000)) : s.durationSeconds || 0;
