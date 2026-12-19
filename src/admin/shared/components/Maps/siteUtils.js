// Food court site planner helpers
import { loadGoogleMaps } from './googleMapsLoader';
import { brandOf } from './fuelMapUtils';

export const SITE_STATUS = [
  { id: 'to_visit', label: 'To visit', color: '#64748B' },
  { id: 'visited', label: 'Visited', color: '#2563EB' },
  { id: 'interested', label: 'Owner interested', color: '#0D9488' },
  { id: 'negotiating', label: 'Negotiating', color: '#D97706' },
  { id: 'finalised', label: 'Finalised', color: '#16A34A' },
  { id: 'rejected', label: 'Rejected', color: '#DC2626' },
];
export const statusOf = (id) => SITE_STATUS.find((s) => s.id === id) || SITE_STATUS[0];

// Score out of 100. These weights are a starting point: change them to what the MD cares about.
export const TARGET_AREA_SQFT = 5000; // this much space (or more) gets full space marks
export function siteScore(item) {
  const site = item.site || {};
  let score = 0;
  score += Math.min(1, (site.areaSqft || 0) / TARGET_AREA_SQFT) * 40;
  if (item.isHighway) score += 20;
  if (item.is24h) score += 10;
  if (item.kind === 'dealer') score += 10; // we already know the owner
  if (site.foodNearby != null) score += Math.max(0, 20 - site.foodNearby * 4); // less competition is better
  return Math.round(score);
}

/** Area of a small plot in square feet (flat-earth shoelace, fine for anything station sized) */
export function polygonAreaSqft(path) {
  if (!path || path.length < 3) return 0;
  const R = 6371000;
  const rad = Math.PI / 180;
  const lat0 = path[0].lat * rad;
  const pts = path.map((p) => [
    (p.lng - path[0].lng) * rad * Math.cos(lat0) * R,
    (p.lat - path[0].lat) * rad * R,
  ]);
  let twice = 0;
  pts.forEach(([x1, y1], i) => {
    const [x2, y2] = pts[(i + 1) % pts.length];
    twice += x1 * y2 - x2 * y1;
  });
  return Math.round((Math.abs(twice) / 2) * 10.7639);
}

/** A saved site as a map item, so it shows even when its station is not loaded */
export function toSiteItem(s) {
  return {
    key: s.key,
    kind: s.key.startsWith('d:') ? 'dealer' : 'station',
    name: s.name || 'Saved site',
    vicinity: s.vicinity || '',
    company: s.company || '',
    state: s.state || null,
    district: s.district || null,
    lat: s.lat,
    lng: s.lng,
    isHighway: !!s.isHighway,
    is24h: !!s.is24h,
    brand: brandOf(`${s.company || ''} ${s.name || ''}`),
    searchText: [s.name, s.company, s.vicinity, s.district, s.state].filter(Boolean).join(' ').toLowerCase(),
    savedOnly: true,
    site: s,
  };
}

/** Restaurants and cafes within 1 km (Google returns at most 20) */
export async function countFoodNearby({ lat, lng }) {
  const google = await loadGoogleMaps();
  const { Place } = await google.maps.importLibrary('places');
  const { places } = await Place.searchNearby({
    fields: ['id'],
    locationRestriction: { center: { lat, lng }, radius: 1000 },
    includedTypes: ['restaurant', 'cafe'],
    maxResultCount: 20,
  });
  return places.length;
}
