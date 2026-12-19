import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { loadGoogleMaps, MAP_ID } from './googleMapsLoader';
import { distanceMeters, formatDistance, normalizePlace } from './fuelMapUtils';
import { statusOf } from './siteUtils';

/**
 * FuelFinderMap: the map of the Fuel Station Finder page. Separate from FieldMap (which is untouched).
 * The page owns the data and the filters; this component only draws what it is given.
 *
 * Props
 *   items            [{ key, kind: 'dealer'|'station'|'google', name, lat, lng, brand, isHighway, ... }] already filtered
 *   center, radiusKm search point + radius circle (center = { lat, lng } | null)
 *   picking          true -> the next map click sets the search point
 *   onPickCenter({lat,lng})   map click while picking / search-point pin dragged
 *   onView({n,s,e,w,zoom,lat,lng,halfKm})   map moved (debounced by the page)
 *   focus            { key, at } -> fly to that item and open its pop-up
 *   fitKey           change this value to fit all `items` (e.g. after a new search)
 *   googleOn / onGoogle(list)  also search Google Places for the area on screen (zoom >= 12)
 *   onSearchAround(item)       pop-up button "Search around here"
 *   myPos            { lat, lng } blue dot
 *   onPlanSite(item)           pop-up button "Plan food court"
 *   measuring, measureAt, path, onMeasurePoint({lat,lng})   draw the outline of the empty land
 *   maxMarkers       marker cap (default 350); the page raises it for a radius search so every station in it is drawn
 */

const PURPLE = '#7C3AED';
const AMBER = '#F59E0B';
const GREY = '#9CA3AF';
const GREEN = '#16A34A';
const MAX_MARKERS = 350;
const MIN_GOOGLE_ZOOM = 12;
const INDIA = { lat: 20.5937, lng: 78.9629 };

// ---- tiny DOM helpers (text is always appended as text nodes, so data can never inject HTML) ----
function h(tag, style = {}, children = [], attrs = {}) {
  const el = document.createElement(tag);
  Object.assign(el.style, style);
  Object.entries(attrs).forEach(([k, v]) => (k.startsWith('on') ? el.addEventListener(k.slice(2), v) : el.setAttribute(k, v)));
  [].concat(children).forEach((c) => c != null && c !== false && el.append(c.nodeType ? c : document.createTextNode(String(c))));
  return el;
}
const circle = (size, ring, bg, inner, extra = {}) =>
  h('div', {
    width: `${size}px`, height: `${size}px`, borderRadius: '50%', background: bg, border: `3px solid ${ring}`,
    boxShadow: '0 1px 6px rgba(0,0,0,.35)', display: 'flex', alignItems: 'center', justifyContent: 'center',
    font: '700 11px/1 system-ui,sans-serif', color: '#111', boxSizing: 'border-box', ...extra,
  }, inner);
const corner = (text, bg, pos) =>
  h('div', {
    position: 'absolute', ...pos, minWidth: '16px', height: '16px', padding: '0 3px', borderRadius: '8px', background: bg,
    color: '#fff', border: '1.5px solid #fff', font: '800 9px/13px system-ui,sans-serif', textAlign: 'center', boxSizing: 'border-box',
  }, text);

function markerContent(it) {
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
  if (it.is24h) wrap.append(corner('24h', '#0F766E', { top: '-3px', left: '-6px' }));
  if (it.site) wrap.append(corner('🍽', statusOf(it.site.status).color, { bottom: '-4px', left: '-8px' }));
  return wrap;
}

const row = (label, value, style) => (value ? h('div', { fontSize: '12px', color: '#4B5563', marginTop: '2px', ...style }, label ? `${label}${value}` : value) : null);
const pill = (text, bg, fg) => h('span', { display: 'inline-block', marginRight: '4px', marginBottom: '4px', padding: '1px 8px', borderRadius: '10px', background: bg, color: fg, font: '600 11px system-ui,sans-serif' }, text);
const btn = (text, onClick, bg = '#2563EB') =>
  h('button', { marginTop: '6px', width: '100%', padding: '7px 10px', border: 0, borderRadius: '8px', background: bg, color: '#fff', font: '600 12px system-ui,sans-serif', cursor: 'pointer' }, text, { onclick: onClick });
const navUrl = (lat, lng) => `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}&travelmode=driving`;
const price = (label, v) => (v != null ? `${label} ₹${v.toFixed(2)}` : null);

function infoFor(it, { center, onSearchAround, onPlanSite }) {
  const d = it.dealer;
  const dist = center ? formatDistance(distanceMeters(center, it)) : '';
  const prices = [price('Petrol', it.petrolPrice), price('Diesel', it.dieselPrice), price('CNG', it.cngPrice)].filter(Boolean).join(' · ');
  return h('div', { minWidth: '210px', maxWidth: '270px', fontFamily: 'system-ui,sans-serif' }, [
    h('div', { marginBottom: '4px' }, [
      it.kind === 'dealer' && pill('★ Our active dealer', '#EDE9FE', '#6D28D9'),
      it.isHighway && pill('🛣️ Highway', '#FFF4D6', '#9A6B00'),
      it.is24h && pill('24 hours', '#CCFBF1', '#0F766E'),
      it.kind === 'google' && pill('Google Places', '#E0F2FE', '#075985'),
    ].filter(Boolean)),
    h('div', { fontWeight: 700, fontSize: '14px' }, it.name),
    row('', it.vicinity),
    row('', [it.company, it.state].filter(Boolean).join(' · ')),
    d && row('OMC: ', d.OMC),
    d && row('📞 ', d.Primary_Mobile),
    d && d.Approved_Line_Amount && row('Line: ', `₹${Number(d.Approved_Line_Amount).toLocaleString('en-IN')}`),
    d && row('Lead: ', d.Lead_ID),
    d && row('Salesman: ', d.Employee_Name),
    prices && row('', prices, { fontWeight: 600, color: '#065F46' }),
    it.timing && row('🕐 ', it.timing),
    it.rating != null && row('', `★ ${it.rating} / 5`, { color: '#B45309' }),
    dist && row('', `${dist} from the search point`),
    it.site && row('Food court: ', [statusOf(it.site.status).label, it.site.areaSqft && `${it.site.areaSqft.toLocaleString('en-IN')} sq ft`].filter(Boolean).join(' · ')),
    onPlanSite && btn('🍽️ Plan food court', () => onPlanSite(it), '#0D9488'),
    onSearchAround && btn('📍 Search around here', () => onSearchAround(it), '#7C3AED'),
    btn('⛽ Navigate here', () => window.open(navUrl(it.lat, it.lng), '_blank')),
  ].filter(Boolean));
}

export default function FuelFinderMap({
  items = [], center = null, radiusKm = null, picking = false, onPickCenter, onView, focus = null, fitKey = 0,
  googleOn = false, onGoogle, onSearchAround, myPos = null, maxMarkers = MAX_MARKERS,
  onPlanSite, measuring = false, measureAt = null, path = [], onMeasurePoint,
}) {
  const divRef = useRef(null);
  const gRef = useRef(null);
  const markersRef = useRef(new Map());
  const centerPinRef = useRef(null);
  const circleRef = useRef(null);
  const myMarkerRef = useRef(null);
  const lastGoogleRef = useRef(null);
  const gTimer = useRef(null);
  const propsRef = useRef({});
  propsRef.current = { onPickCenter, onView, onSearchAround, picking, center, items, onPlanSite, measuring, onMeasurePoint };
  const shapeRef = useRef(null);

  const [ready, setReady] = useState(false);
  const [loadError, setLoadError] = useState(null);
  const [view, setView] = useState(null);
  const [gLoading, setGLoading] = useState(false);
  const [gError, setGError] = useState(null);

  // ---- map init ----
  useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const google = await loadGoogleMaps();
        const [{ Map, InfoWindow, Circle }, { AdvancedMarkerElement }, { LatLngBounds }, { Place }] = await Promise.all([
          google.maps.importLibrary('maps'), google.maps.importLibrary('marker'), google.maps.importLibrary('core'), google.maps.importLibrary('places'),
        ]);
        if (dead || !divRef.current) return;
        const map = new Map(divRef.current, {
          center: INDIA, zoom: 5, mapId: MAP_ID, streetViewControl: false, fullscreenControl: true, mapTypeControl: true,
          clickableIcons: false, gestureHandling: 'greedy',
          mapTypeControlOptions: { position: google.maps.ControlPosition.TOP_RIGHT, style: google.maps.MapTypeControlStyle.HORIZONTAL_BAR },
        });
        const info = new InfoWindow();
        gRef.current = { map, info, AdvancedMarkerElement, Place, Circle, LatLngBounds };
        map.addListener('idle', () => {
          const b = map.getBounds();
          if (!b) return;
          const ne = b.getNorthEast(), sw = b.getSouthWest(), c = map.getCenter();
          const v = { n: ne.lat(), e: ne.lng(), s: sw.lat(), w: sw.lng(), zoom: map.getZoom(), lat: c.lat(), lng: c.lng() };
          v.halfKm = distanceMeters({ lat: v.n, lng: v.lng }, { lat: v.lat, lng: v.lng }) / 1000;
          setView(v);
          propsRef.current.onView?.(v);
        });
        map.addListener('click', (e) => {
          info.close();
          if (propsRef.current.measuring && e.latLng) { propsRef.current.onMeasurePoint?.({ lat: e.latLng.lat(), lng: e.latLng.lng() }); return; }
          if (propsRef.current.picking && e.latLng) propsRef.current.onPickCenter?.({ lat: e.latLng.lat(), lng: e.latLng.lng() });
        });
        setReady(true);
      } catch (e) {
        if (!dead) setLoadError(e.message || 'Could not load the map');
      }
    })();
    return () => {
      dead = true;
      clearTimeout(gTimer.current);
      markersRef.current.forEach((m) => { m.map = null; });
      markersRef.current.clear();
      if (centerPinRef.current) centerPinRef.current.map = null;
      if (myMarkerRef.current) myMarkerRef.current.map = null;
      circleRef.current?.setMap(null);
      shapeRef.current?.setMap(null);
      gRef.current = null;
    };
  }, []);

  // crosshair cursor while picking
  useEffect(() => {
    const g = gRef.current;
    if (ready && g) g.map.setOptions({ draggableCursor: picking || measuring ? 'crosshair' : null });
  }, [ready, picking, measuring]);

  // measuring: switch to satellite and zoom right in on the station
  const zoomToPlot = useCallback((it) => {
    const g = gRef.current;
    if (!g) return;
    g.info.close();
    g.map.setMapTypeId('hybrid');
    g.map.setTilt(0);
    g.map.panTo({ lat: it.lat, lng: it.lng });
    g.map.setZoom(19);
  }, []);
  useEffect(() => { if (ready && measuring && measureAt) zoomToPlot(measureAt); }, [ready, measuring, measureAt, zoomToPlot]);

  // outline of the measured land
  useEffect(() => {
    const g = gRef.current;
    if (!ready || !g) return;
    if (!path.length) { shapeRef.current?.setMap(null); shapeRef.current = null; return; }
    if (!shapeRef.current) {
      shapeRef.current = new window.google.maps.Polygon({ map: g.map, strokeColor: '#22D3EE', strokeWeight: 3, fillColor: '#22D3EE', fillOpacity: 0.25, clickable: false });
    }
    // two corners: a polygon draws them as a line, so no separate polyline is needed
    shapeRef.current.setPath(path);
  }, [ready, path]);

  const openInfo = useCallback((it, marker) => {
    const g = gRef.current;
    if (!g) return;
    g.info.setContent(infoFor(it, {
      center: propsRef.current.center,
      onPlanSite: (x) => { g.info.close(); propsRef.current.onPlanSite?.(x); },
      onSearchAround: (x) => { g.info.close(); propsRef.current.onSearchAround?.(x); },
    }));
    g.info.open({ map: g.map, anchor: marker });
  }, []);

  // ---- markers: only what is on screen (+ padding), capped, dealers first ----
  const visible = useMemo(() => {
    const rank = (i) => (i.kind === 'dealer' ? 0 : i.isHighway ? 1 : 2);
    let list = items;
    if (view) {
      const pl = (view.n - view.s) * 0.1, pg = (view.e - view.w) * 0.1;
      list = items.filter((i) => i.lat <= view.n + pl && i.lat >= view.s - pl && i.lng <= view.e + pg && i.lng >= view.w - pg);
    }
    return list.slice().sort((a, b) => rank(a) - rank(b)).slice(0, maxMarkers);
  }, [items, view, maxMarkers]);

  useEffect(() => {
    const g = gRef.current;
    if (!ready || !g) return;
    const want = new Map(visible.map((i) => [i.key, i]));
    markersRef.current.forEach((m, key) => { if (!want.has(key)) { m.map = null; markersRef.current.delete(key); } });
    visible.forEach((it) => {
      // redraw the marker when its food court record changes
      const sig = it.site ? `${it.site.status}|${it.site.areaSqft}` : '';
      const old = markersRef.current.get(it.key);
      if (old && old.ffSig === sig) return;
      if (old) old.map = null;
      const m = new g.AdvancedMarkerElement({
        map: g.map, position: { lat: it.lat, lng: it.lng }, content: markerContent(it), title: it.name,
        zIndex: it.kind === 'dealer' ? 5 : it.isHighway ? 3 : 1,
      });
      m.addListener('click', () => openInfo(it, m));
      m.ffSig = sig;
      markersRef.current.set(it.key, m);
    });
  }, [ready, visible, openInfo]);

  // ---- search point pin (draggable) + radius circle ----
  useEffect(() => {
    const g = gRef.current;
    if (!ready || !g) return;
    if (!center) {
      if (centerPinRef.current) centerPinRef.current.map = null;
      centerPinRef.current = null;
      circleRef.current?.setMap(null);
      circleRef.current = null;
      return;
    }
    const pos = { lat: center.lat, lng: center.lng };
    if (!centerPinRef.current) {
      const pin = h('div', { fontSize: '30px', lineHeight: '30px', filter: 'drop-shadow(0 1px 2px rgba(0,0,0,.5))' }, '📍');
      centerPinRef.current = new g.AdvancedMarkerElement({ map: g.map, position: pos, content: pin, title: 'Search point (drag to move)', gmpDraggable: true, zIndex: 2000 });
      centerPinRef.current.addListener('dragend', () => {
        const p = centerPinRef.current.position;
        const lat = typeof p.lat === 'function' ? p.lat() : p.lat;
        const lng = typeof p.lng === 'function' ? p.lng() : p.lng;
        propsRef.current.onPickCenter?.({ lat, lng });
      });
    } else centerPinRef.current.position = pos;

    if (radiusKm > 0) {
      if (!circleRef.current) {
        circleRef.current = new g.Circle({ map: g.map, center: pos, radius: radiusKm * 1000, strokeColor: '#7C3AED', strokeWeight: 2, strokeOpacity: 0.9, fillColor: '#7C3AED', fillOpacity: 0.07, clickable: false });
      } else { circleRef.current.setCenter(pos); circleRef.current.setRadius(radiusKm * 1000); }
    } else { circleRef.current?.setMap(null); circleRef.current = null; }
  }, [ready, center, radiusKm]);

  // fit to the circle when the search point / radius is set from the panel
  const fitSig = center ? `${center.lat.toFixed(4)},${center.lng.toFixed(4)},${radiusKm}` : '';
  useEffect(() => {
    const g = gRef.current;
    if (!ready || !g || !center) return;
    if (radiusKm > 0 && circleRef.current) {
      const b = circleRef.current.getBounds();
      if (b) g.map.fitBounds(b, 40);
    } else { g.map.panTo({ lat: center.lat, lng: center.lng }); if (g.map.getZoom() < 12) g.map.setZoom(12); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, fitSig]);

  // fit everything after a new search (page bumps fitKey)
  useEffect(() => {
    const g = gRef.current;
    const list = propsRef.current.items;
    if (!ready || !g || !fitKey || !list.length) return;
    if (list.length === 1) { g.map.panTo({ lat: list[0].lat, lng: list[0].lng }); g.map.setZoom(15); return; }
    const b = new g.LatLngBounds();
    list.forEach((p) => b.extend({ lat: p.lat, lng: p.lng }));
    g.map.fitBounds(b, 60);
  }, [ready, fitKey]);

  // fly to a result chosen in the list
  useEffect(() => {
    const g = gRef.current;
    if (!ready || !g || !focus) return;
    const it = propsRef.current.items.find((i) => i.key === focus.key);
    if (!it) return;
    g.map.panTo({ lat: it.lat, lng: it.lng });
    if (g.map.getZoom() < 15) g.map.setZoom(15);
    setTimeout(() => {
      const m = markersRef.current.get(it.key);
      if (m) openInfo(it, m);
    }, 500);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, focus?.at]);

  // my location blue dot
  useEffect(() => {
    const g = gRef.current;
    if (!ready || !g) return;
    if (!myPos) { if (myMarkerRef.current) myMarkerRef.current.map = null; myMarkerRef.current = null; return; }
    const pos = { lat: myPos.lat, lng: myPos.lng };
    if (!myMarkerRef.current) {
      const dot = h('div', { width: '18px', height: '18px', borderRadius: '50%', background: '#2563EB', border: '3px solid #fff', boxShadow: '0 1px 5px rgba(0,0,0,.4)', boxSizing: 'border-box' });
      myMarkerRef.current = new g.AdvancedMarkerElement({ map: g.map, position: pos, content: dot, title: 'You are here', zIndex: 1500 });
    } else myMarkerRef.current.position = pos;
  }, [ready, myPos]);

  // ---- optional Google Places layer (what the current map shows), for the area on screen ----
  useEffect(() => {
    if (!ready || !googleOn || !view) return;
    clearTimeout(gTimer.current);
    gTimer.current = setTimeout(async () => {
      if (view.zoom < MIN_GOOGLE_ZOOM) return;
      const last = lastGoogleRef.current;
      if (last && Math.abs(last.zoom - view.zoom) < 1 && distanceMeters(last, view) < view.halfKm * 1000 * 0.4) return;
      lastGoogleRef.current = { lat: view.lat, lng: view.lng, zoom: view.zoom };
      const cells = [];
      [0.25, 0.75].forEach((fy) => [0.25, 0.75].forEach((fx) => cells.push({ lat: view.s + (view.n - view.s) * fy, lng: view.w + (view.e - view.w) * fx })));
      const radius = Math.min(50000, Math.max(500, (view.halfKm * 1000 / 2) * 1.1));
      setGLoading(true); setGError(null);
      try {
        const { Place } = gRef.current;
        const found = (await Promise.all(cells.map(async (c) => {
          const { places } = await Place.searchNearby({
            fields: ['id', 'displayName', 'location', 'formattedAddress', 'rating', 'regularOpeningHours', 'utcOffsetMinutes'],
            locationRestriction: { center: c, radius }, includedPrimaryTypes: ['gas_station'], maxResultCount: 20,
          });
          return Promise.all(places.map(normalizePlace));
        }))).flat();
        onGoogle?.(found.map((p) => ({ ...p, kind: 'google', company: p.brand?.label || '' })));
      } catch (e) {
        lastGoogleRef.current = null;
        console.warn('Google Places search failed:', e);
        setGError('Could not load Google Places stations (is Places API (New) enabled for the key?)');
      } finally { setGLoading(false); }
    }, 700);
    return () => clearTimeout(gTimer.current);
  }, [ready, googleOn, view, onGoogle]);

  const pillStyle = { background: '#fff', borderRadius: 999, padding: '6px 14px', fontSize: 12, fontWeight: 700, boxShadow: '0 2px 10px rgba(0,0,0,.2)', border: '1px solid #BFDBFE' };
  return (
    <div style={{ position: 'relative', width: '100%', height: '100%', minHeight: 320 }}>
      <div ref={divRef} style={{ position: 'absolute', inset: 0 }} />
      {loadError && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#fff', padding: 24, textAlign: 'center', color: '#B91C1C', fontSize: 14, zIndex: 5 }}>{loadError}</div>}
      {!ready && !loadError && <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#F9FAFB', color: '#6B7280', fontSize: 14, zIndex: 5 }}>Loading map…</div>}
      {ready && picking && <div style={{ position: 'absolute', top: 10, left: '50%', transform: 'translateX(-50%)', zIndex: 3, pointerEvents: 'none' }}><div style={{ ...pillStyle, color: '#6D28D9', borderColor: '#C4B5FD' }}>Click the map to set the search point</div></div>}
      {ready && googleOn && (gLoading || gError || (view && view.zoom < MIN_GOOGLE_ZOOM)) && (
        <div style={{ position: 'absolute', bottom: 60, left: '50%', transform: 'translateX(-50%)', zIndex: 3, pointerEvents: 'none' }}>
          <div style={{ ...pillStyle, color: gError ? '#B91C1C' : '#2563EB' }}>{gLoading ? 'Loading Google stations…' : gError || 'Zoom in to load Google Places stations'}</div>
        </div>
      )}
      {ready && (
        <div style={{ position: 'absolute', left: 10, bottom: 24, zIndex: 2, background: '#fff', borderRadius: 10, boxShadow: '0 2px 10px rgba(0,0,0,.2)', padding: '6px 10px', fontSize: 11, color: '#4B5563', pointerEvents: 'none', opacity: 0.95 }}>
          <span style={{ color: PURPLE }}>★</span> Active dealer &nbsp; <span style={{ color: AMBER }}>●</span> Highway &nbsp; <span style={{ color: GREY }}>●</span> Fuel station &nbsp; <span style={{ color: GREEN }}>24h</span> open round the clock
        </div>
      )}
    </div>
  );
}