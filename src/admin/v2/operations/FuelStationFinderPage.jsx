import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Fuel, Crosshair, LocateFixed, MousePointerClick, Download, RefreshCw, X } from "lucide-react";
import FuelFinderMap from "../../shared/components/Maps/FuelFinderMap";
import {
  BRANDS, brandOf, isHighwayBunk, titleCase, distanceMeters, formatDistance, matchesBrand, normalizeDealer,
} from "../../shared/components/Maps/fuelMapUtils";
import { getActiveDealers, getFuelFinderStatus, getStationsNearby, searchStations, getSites, saveSite, deleteSite } from "../../shared/services/apifuelfinder/apifuelfinder";
import SitePanel from "../../shared/components/Maps/SitePanel";
import { SITE_STATUS, statusOf, siteScore, toSiteItem } from "../../shared/components/Maps/siteUtils";
import { errMsg } from "../../../shared/services/apiv2/http";
import { PageHeader, Btn, inputCls } from "../common/ui";

// ---- constants ---------------------------------------------------------------------------------

// how our brand chips map to the SSR API's `company` aliases
const BRAND_API = { indian_oil: "IOCL", bharat: "BPCL", hp: "HPCL", nayara: "Nayara", jio_bp: "JIO", shell: "Shell" };
const FUELS = [["petrol", "Petrol"], ["diesel", "Diesel"], ["cng", "CNG"]];
const RADIUS_QUICK = [2, 5, 10, 25, 50, 100];
const MAX_OPTIONS = [100, 250, 500];
const MIN_VIEW_ZOOM = 10; // below this the map shows too much ground for one request
const STATES = [
  "Andaman And Nicobar Islands", "Andhra Pradesh", "Arunachal Pradesh", "Assam", "Bihar", "Chandigarh", "Chhattisgarh",
  "Dadra And Nagar Haveli And Daman And Diu", "Delhi", "Goa", "Gujarat", "Haryana", "Himachal Pradesh", "Jammu And Kashmir",
  "Jharkhand", "Karnataka", "Kerala", "Ladakh", "Lakshadweep", "Madhya Pradesh", "Maharashtra", "Manipur", "Meghalaya", "Mizoram",
  "Nagaland", "Odisha", "Puducherry", "Punjab", "Rajasthan", "Sikkim", "Tamil Nadu", "Telangana", "Tripura", "Uttar Pradesh",
  "Uttarakhand", "West Bengal",
];
const norm = (s) => String(s || "").toLowerCase().replace(/\s+/g, " ").trim();
const sameState = (a, b) => norm(a).replace(/\band\b/g, "&") === norm(b).replace(/\band\b/g, "&");

// SSR API station -> map item
function toStation(s) {
  const vicinity = [s.address, /^\d+$/.test(s.city) ? "" : s.city, s.district, s.state].filter(Boolean).join(", ");
  const x = {
    key: `s:${s.id}`, kind: "station", name: s.name, vicinity, lat: s.lat, lng: s.lng,
    company: s.company, state: titleCase(s.state) || null, district: titleCase(s.district) || null, city: s.city,
    petrolPrice: s.petrolPrice, dieselPrice: s.dieselPrice, cngPrice: s.cngPrice,
    hasPetrol: s.hasPetrol, hasDiesel: s.hasDiesel, hasCng: s.hasCng, timing: s.timing, is24h: s.is24h,
    brand: brandOf(`${s.company} ${s.name}`),
    searchText: [s.name, s.company, s.address, s.city, s.district, s.state].filter(Boolean).join(" ").toLowerCase(),
  };
  x.isHighway = isHighwayBunk(x);
  return x;
}

// a leading = + @ would run as a formula in Excel
const csvCell = (v) => `"${String(v ?? "").replace(/^(?=[=+@])/, "'").replace(/"/g, '""')}"`;

// ---- small UI pieces ---------------------------------------------------------------------------

const Section = ({ title, hint, children, right }) => (
  <div className="px-4 py-3 border-b border-slate-100">
    <div className="flex items-center justify-between mb-2">
      <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase">{title}</p>
      {right}
    </div>
    {children}
    {hint && <p className="text-[11px] text-slate-400 mt-1.5">{hint}</p>}
  </div>
);

const Pill = ({ active, onClick, children, tone = "indigo", title }) => {
  const on = { indigo: "bg-indigo-600 text-white border-indigo-600", purple: "bg-violet-600 text-white border-violet-600", amber: "bg-amber-500 text-white border-amber-500", teal: "bg-teal-600 text-white border-teal-600" }[tone];
  return (
    <button type="button" title={title} onClick={onClick}
      className={`px-2.5 py-1 rounded-full text-xs font-medium border transition ${active ? on : "bg-white text-slate-600 border-slate-300 hover:bg-slate-50"}`}>
      {children}
    </button>
  );
};

// ---- page --------------------------------------------------------------------------------------

export default function FuelStationFinderPage() {
  // data
  const [ssrOk, setSsrOk] = useState(null); // null = unknown, false = SSR key missing on the server
  const [dealers, setDealers] = useState([]);
  const [dealerInfo, setDealerInfo] = useState({ total: 0, withLocation: 0 });
  const [stations, setStations] = useState(new Map());
  const [google, setGoogle] = useState(new Map());
  const [meta, setMeta] = useState(null); // { mode, received, total, next, page }
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [viewHint, setViewHint] = useState(false);

  // filters
  const [layers, setLayers] = useState({ dealers: true, stations: true, google: false });
  const [q, setQ] = useState("");
  const [qd, setQd] = useState("");
  const [state, setState] = useState("");
  const [district, setDistrict] = useState("");
  const [brands, setBrands] = useState([]);
  const [fuel, setFuel] = useState([]);
  const [highwayOnly, setHighwayOnly] = useState(false);
  const [only24h, setOnly24h] = useState(false);
  const [maxPetrol, setMaxPetrol] = useState("");
  const [maxDiesel, setMaxDiesel] = useState("");
  const [maxStations, setMaxStations] = useState(250);
  const [center, setCenter] = useState(null); // { lat, lng }
  const [radiusInput, setRadiusInput] = useState("");
  const [coordText, setCoordText] = useState("");
  const [picking, setPicking] = useState(false);
  const [myPos, setMyPos] = useState(null);
  const [locError, setLocError] = useState(null);

  // food court planner
  const [sites, setSites] = useState(new Map());
  const [sitesOnly, setSitesOnly] = useState(false);
  const [siteStatus, setSiteStatus] = useState([]);
  const [minArea, setMinArea] = useState("");
  const [byScore, setByScore] = useState(false);
  const [planning, setPlanning] = useState(null); // the map item whose survey form is open
  const [path, setPath] = useState([]);
  const [measuring, setMeasuring] = useState(false);

  // map
  const [view, setView] = useState(null);
  const [focus, setFocus] = useState(null);
  const [fitKey, setFitKey] = useState(0);
  const lastViewRef = useRef(null);
  const prevModeRef = useRef("view");
  const radiusTimer = useRef(null);
  const pointReq = useRef(0); // bumped whenever the point is set or cleared, so a late GPS reply is ignored

  const radiusKm = center ? Math.min(500, Math.max(0.1, parseFloat(radiusInput) > 0 ? parseFloat(radiusInput) : 10)) : null;
  const apiCompany = brands.length === 1 ? BRAND_API[brands[0]] : undefined;
  const apiFuel = fuel.length === 1 ? fuel[0] : undefined;
  const areaText = (district || state || qd).trim();
  const mode = center ? "radius" : areaText ? "area" : "view";

  useEffect(() => { const t = setTimeout(() => setQd(q.trim()), 450); return () => clearTimeout(t); }, [q]);

  // ---- load: active dealers + SSR status ----
  const loadDealers = useCallback(async () => {
    try {
      const res = await getActiveDealers();
      setDealers((res?.resdata || []).map(normalizeDealer).filter(Boolean));
      setDealerInfo({ total: res?.total || 0, withLocation: res?.withLocation || 0 });
    } catch (e) { setError(errMsg(e, "Could not load dealers")); }
  }, []);
  useEffect(() => {
    loadDealers();
    getFuelFinderStatus().then((r) => setSsrOk(!!r.ssrConfigured)).catch(() => setSsrOk(null));
  }, [loadDealers]);

  // ---- food court sites ----
  useEffect(() => {
    getSites()
      .then((r) => setSites(new Map((r?.resdata || []).map((s) => [s.key, s]))))
      .catch((e) => setError(errMsg(e, "Could not load food court sites")));
  }, []);
  const openPlan = useCallback((it) => {
    setPlanning(it); setMeasuring(false); setPicking(false);
    setPath(it.site?.polygon?.map(({ lat, lng }) => ({ lat, lng })) || []);
  }, []);
  const closePlan = () => { setPlanning(null); setMeasuring(false); setPath([]); };
  const startMeasure = () => { setPicking(false); setMeasuring(true); };
  const addCorner = useCallback((pt) => setPath((p) => [...p, pt]), []);
  const savePlan = async (form) => {
    const { key, name, vicinity, company, state: st, district: dt, lat, lng, isHighway, is24h, dealer } = planning;
    const res = await saveSite(key, {
      name, vicinity, company: company || dealer?.OMC || "", state: st || "", district: dt || "", lat, lng,
      isHighway: !!isHighway, is24h: !!is24h, ...form,
    });
    setSites((m) => new Map(m).set(key, res.resdata));
    setMeasuring(false);
    setPlanning((p) => (p?.key === key ? { ...p, site: res.resdata } : p));
  };
  const removePlan = async () => {
    await deleteSite(planning.key);
    setSites((m) => { const n = new Map(m); n.delete(planning.key); return n; });
    closePlan();
  };

  // ---- stations: around a point, or for an area / text (replaces the previous result) ----
  useEffect(() => {
    if (!layers.stations || ssrOk === false || mode === "view") {
      setLoading(false);
      // leaving a radius / area search: drop its results so the map-follow search starts clean
      if (prevModeRef.current !== "view" && mode === "view") { setStations(new Map()); setMeta(null); lastViewRef.current = null; }
      prevModeRef.current = mode;
      return;
    }
    prevModeRef.current = mode;
    lastViewRef.current = null;
    const ctrl = new AbortController();
    setLoading(true); setError(null);
    const t = setTimeout(async () => {
      try {
        const res = mode === "radius"
          ? await getStationsNearby({ latitude: center.lat, longitude: center.lng, radius: radiusKm, company: apiCompany, fuel_type: apiFuel, limit: "all" }, ctrl.signal)
          : await searchStations({ mode: "all", search: areaText, company: apiCompany, fuel_type: apiFuel, page: 1, limit: maxStations }, ctrl.signal);
        if (ctrl.signal.aborted) return;
        const list = res.results.map(toStation);
        setStations(new Map(list.map((s) => [s.key, s])));
        setMeta({ mode, received: list.length, total: res.totalWithinRadius ?? res.count ?? list.length, next: res.next, page: 1 });
        if (mode === "area") setFitKey((k) => k + 1);
        setLoading(false);
      } catch (e) {
        if (ctrl.signal.aborted) return;
        setError(errMsg(e, "Could not load fuel stations"));
        setStations(new Map()); setMeta(null); setLoading(false);
      }
    }, 350);
    return () => { clearTimeout(t); ctrl.abort(); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [layers.stations, ssrOk, mode, center?.lat, center?.lng, radiusKm, apiCompany, apiFuel, areaText, maxStations]);

  // ---- stations: follow the map (no search point and no area) ----
  useEffect(() => {
    if (mode !== "view" || !layers.stations || ssrOk === false || !view) return;
    if (view.zoom < MIN_VIEW_ZOOM) { setViewHint(true); return; }
    setViewHint(false);
    const sig = `${apiCompany}|${apiFuel}|${maxStations}`;
    const last = lastViewRef.current;
    if (last && last.sig === sig && Math.abs(last.zoom - view.zoom) < 1 && distanceMeters(last, view) < view.halfKm * 1000 * 0.4) return;
    const ctrl = new AbortController();
    const t = setTimeout(async () => {
      lastViewRef.current = { lat: view.lat, lng: view.lng, zoom: view.zoom, sig };
      setLoading(true); setError(null);
      try {
        const res = await getStationsNearby({
          latitude: view.lat, longitude: view.lng, radius: Math.min(150, Math.max(1, view.halfKm * 1.1)),
          company: apiCompany, fuel_type: apiFuel, limit: maxStations,
        }, ctrl.signal);
        if (ctrl.signal.aborted) return;
        const list = res.results.map(toStation);
        const replace = !last || last.sig !== sig;
        setStations((prev) => { const n = replace ? new Map() : new Map(prev); list.forEach((s) => n.set(s.key, s)); return n; });
        setMeta({ mode: "view", received: list.length, total: res.totalWithinRadius ?? list.length, next: null, page: 1 });
        setLoading(false);
      } catch (e) {
        if (ctrl.signal.aborted) return;
        lastViewRef.current = null;
        setError(errMsg(e, "Could not load fuel stations")); setLoading(false);
      }
    }, 600);
    return () => { clearTimeout(t); ctrl.abort(); };
  }, [mode, layers.stations, ssrOk, view, apiCompany, apiFuel, maxStations]);

  const loadMore = async () => {
    if (!meta?.next || meta.mode !== "area") return;
    setLoading(true);
    try {
      const page = meta.page + 1;
      const res = await searchStations({ mode: "all", search: areaText, company: apiCompany, fuel_type: apiFuel, page, limit: maxStations });
      const list = res.results.map(toStation);
      setStations((prev) => { const n = new Map(prev); list.forEach((s) => n.set(s.key, s)); return n; });
      setMeta((m) => ({ ...m, received: m.received + list.length, next: res.next, page }));
    } catch (e) { setError(errMsg(e, "Could not load more")); }
    setLoading(false);
  };

  const onGoogle = useCallback((list) => setGoogle((prev) => { const n = new Map(prev); list.forEach((p) => n.set(p.key, { ...p, searchText: `${p.name} ${p.vicinity}`.toLowerCase() })); return n; }), []);
  useEffect(() => { if (!layers.google) setGoogle(new Map()); }, [layers.google]);

  // ---- merge + filter everything ----
  const all = useMemo(() => {
    const ds = layers.dealers ? dealers : [];
    const ss = layers.stations ? [...stations.values()] : [];
    // a station sitting on one of our dealers is the same bunk: show the dealer
    const notDealer = (p) => !ds.some((d) => Math.abs(d.lat - p.lat) < 0.002 && Math.abs(d.lng - p.lng) < 0.002 && distanceMeters(d, p) < 100);
    const ssr = ss.filter(notDealer);
    const gs = layers.google
      ? [...google.values()].filter(notDealer).filter((p) => !ssr.some((s) => Math.abs(s.lat - p.lat) < 0.001 && Math.abs(s.lng - p.lng) < 0.001 && distanceMeters(s, p) < 60))
      : [];
    const loaded = [...ds, ...ssr, ...gs].map((p) => (sites.has(p.key) ? { ...p, site: sites.get(p.key) } : p));
    // saved sites stay on the map even when their station is not loaded
    const have = new Set(loaded.map((p) => p.key));
    const saved = [...sites.values()].filter((s) => !have.has(s.key)).map(toSiteItem);
    return [...loaded, ...saved];
  }, [dealers, stations, google, layers, sites]);

  const terms = useMemo(() => norm(qd).split(" ").filter(Boolean), [qd]);
  const pMax = parseFloat(maxPetrol), dMax = parseFloat(maxDiesel);

  const minSqft = parseFloat(minArea);
  const filtered = useMemo(() => {
    const out = all.filter((it) => {
      if (center && distanceMeters(center, it) > radiusKm * 1000) return false;
      if (state) { if (!it.state || !sameState(it.state, state)) return false; }
      if (district) {
        const d = norm(district);
        if (!(norm(it.district) === d || norm(it.city).includes(d) || norm(it.vicinity).includes(d))) return false;
      }
      if (terms.length && !terms.every((t) => (it.searchText || "").includes(t))) return false;
      if (!matchesBrand(it.kind === "dealer" ? `${it.name} ${it.dealer?.OMC || ""}` : `${it.company || ""} ${it.name}`, brands)) return false;
      if (highwayOnly && !it.isHighway) return false;
      if (sitesOnly && !it.site) return false;
      if (siteStatus.length && !siteStatus.includes(it.site?.status)) return false;
      if (minSqft > 0 && !(it.site?.areaSqft >= minSqft)) return false;
      if (it.savedOnly) {
        if (only24h && !it.is24h) return false;
      } else if (it.kind === "station") {
        // fuel / 24h / price only exist on SSR stations; dealers and Google results are not hidden by them
        if (fuel.length && !fuel.some((f) => (f === "petrol" ? it.hasPetrol : f === "diesel" ? it.hasDiesel : it.hasCng))) return false;
        if (only24h && !it.is24h) return false;
        if (pMax > 0 && !(it.petrolPrice != null && it.petrolPrice <= pMax)) return false;
        if (dMax > 0 && !(it.dieselPrice != null && it.dieselPrice <= dMax)) return false;
      }
      return true;
    });
    if (center) {
      out.forEach((i) => { i.distM = distanceMeters(center, i); });
      out.sort((a, b) => a.distM - b.distM);
    } else out.forEach((i) => { i.distM = undefined; });
    if (byScore) out.sort((a, b) => siteScore(b) - siteScore(a)); // stable: ties stay nearest first
    return out;
  }, [all, center, radiusKm, state, district, terms, brands, highwayOnly, only24h, fuel, pMax, dMax, sitesOnly, siteStatus, minSqft, byScore]);

  const counts = useMemo(() => ({
    dealers: filtered.filter((i) => i.kind === "dealer").length,
    stations: filtered.filter((i) => i.kind !== "dealer").length,
    highway: filtered.filter((i) => i.isHighway).length,
    h24: filtered.filter((i) => i.is24h).length,
  }), [filtered]);

  // district suggestions for the chosen state, from whatever is loaded
  const districtOptions = useMemo(() => {
    const s = new Set();
    [...dealers, ...stations.values()].forEach((i) => { if (i.district && (!state || (i.state && sameState(i.state, state)))) s.add(i.district); });
    return [...s].sort();
  }, [dealers, stations, state]);
  const dealerStates = useMemo(() => {
    const m = {};
    dealers.forEach((d) => { if (d.state) m[d.state] = (m[d.state] || 0) + 1; });
    return m;
  }, [dealers]);

  // ---- actions ----
  const cancelPending = () => { clearTimeout(radiusTimer.current); pointReq.current += 1; };
  const setPoint = useCallback((p) => { cancelPending(); setCenter({ lat: p.lat, lng: p.lng }); setPicking(false); setLocError(null); }, []);
  const clearPoint = () => { cancelPending(); setCenter(null); setPicking(false); setStations(new Map()); setMeta(null); lastViewRef.current = null; };

  // A radius needs a point to draw the circle around. If none is set yet: use the area on screen
  // when zoomed in, else the user's location, else ask for a click on the map.
  const ensurePoint = () => {
    if (center) return;
    if (view && view.zoom >= MIN_VIEW_ZOOM) { setPoint(view); return; }
    const askClick = () => { setPicking(true); setLocError("Click the map to choose where the radius starts"); };
    if (!navigator.geolocation) { askClick(); return; }
    const req = ++pointReq.current;
    navigator.geolocation.getCurrentPosition(
      (p) => { if (req !== pointReq.current) return; const loc = { lat: p.coords.latitude, lng: p.coords.longitude }; setMyPos(loc); setPoint(loc); },
      () => { if (req === pointReq.current) askClick(); },
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };
  const chooseRadius = (value, delay = 0) => {
    setRadiusInput(value);
    cancelPending();
    if (!(parseFloat(value) > 0)) return;
    if (delay) radiusTimer.current = setTimeout(ensurePoint, delay); // wait until typing stops
    else ensurePoint();
  };
  useEffect(() => cancelPending, []);
  const useMyLocation = () => {
    if (!navigator.geolocation) { setLocError("This browser does not support location"); return; }
    setLocError(null);
    navigator.geolocation.getCurrentPosition(
      (p) => { const loc = { lat: p.coords.latitude, lng: p.coords.longitude }; setMyPos(loc); setPoint(loc); },
      (e) => setLocError(e.code === 1 ? "Location permission denied" : "Could not get your location"),
      { enableHighAccuracy: true, timeout: 15000 }
    );
  };
  const applyCoords = () => {
    const m = coordText.match(/(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)/);
    if (!m) { setLocError("Type coordinates like 12.9716, 77.5946"); return; }
    const lat = parseFloat(m[1]), lng = parseFloat(m[2]);
    if (Math.abs(lat) > 90 || Math.abs(lng) > 180) { setLocError("Those coordinates are out of range"); return; }
    setLocError(null); setPoint({ lat, lng }); setCoordText("");
  };
  const toggle = (setter, id) => setter((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  const resetAll = () => {
    setQ(""); setQd(""); setState(""); setDistrict(""); setBrands([]); setFuel([]); setHighwayOnly(false); setOnly24h(false);
    setMaxPetrol(""); setMaxDiesel(""); clearPoint(); setRadiusInput("");
    setSitesOnly(false); setSiteStatus([]); setMinArea(""); setByScore(false);
  };
  const anyFilter = q || state || district || brands.length || fuel.length || highwayOnly || only24h || maxPetrol || maxDiesel || center || sitesOnly || siteStatus.length || minArea || byScore;

  const exportCsv = () => {
    const head = ["Type", "Name", "Company / OMC", "Address", "District", "State", "Latitude", "Longitude", "Petrol", "Diesel", "CNG", "Timing", "Highway", "Distance km", "Phone", "Lead ID", "Food court status", "Open space sq ft", "Car parking", "Owner", "Owner phone", "Rent per month", "Food places within 1 km", "Score", "Notes"];
    const rows = filtered.map((i) => [
      i.kind === "dealer" ? "Active dealer" : i.kind === "google" ? "Google" : "Station", i.name, i.dealer?.OMC || i.company || i.brand?.label || "",
      i.vicinity, i.district || "", i.state || "", i.lat, i.lng, i.petrolPrice ?? "", i.dieselPrice ?? "", i.cngPrice ?? "", i.timing || "",
      i.isHighway ? "Yes" : "", i.distM != null ? (i.distM / 1000).toFixed(2) : "", i.dealer?.Primary_Mobile || "", i.dealer?.Lead_ID || "",
      i.site ? statusOf(i.site.status).label : "", i.site?.areaSqft ?? "", i.site?.parkingCars ?? "", i.site?.ownerName || "", i.site?.ownerPhone || "",
      i.site?.expectedRent ?? "", i.site?.foodNearby ?? "", siteScore(i), i.site?.notes || "",
    ]);
    const blob = new Blob([[head, ...rows].map((r) => r.map(csvCell).join(",")).join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = `fuel-stations-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  };

  const listed = filtered.slice(0, 150);
  const truncated = meta && meta.total > meta.received;

  // ---- UI ----
  return (
    <div className="space-y-4">
      <PageHeader
        icon={Fuel} title="Fuel Station Finder"
        subtitle="Our active dealers and every other fuel station in one map. Filter by highway, radius, area, state, brand, fuel and more"
        actions={<>
          <Btn variant="light" icon={Download} onClick={exportCsv} disabled={!filtered.length}>Export CSV</Btn>
          <Btn variant="light" icon={RefreshCw} onClick={loadDealers}>Refresh dealers</Btn>
        </>}
      />

      <div className="flex flex-col lg:flex-row bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden" style={{ height: "calc(100vh - 170px)", minHeight: 620 }}>
        {/* ---------------- filter panel ---------------- */}
        <aside className="lg:w-[370px] shrink-0 border-b lg:border-b-0 lg:border-r border-slate-200 overflow-y-auto max-h-[46vh] lg:max-h-none">
          <div className="px-4 py-3 border-b border-slate-100 bg-slate-50/70">
            <div className="grid grid-cols-4 gap-2 text-center">
              {[["★", counts.dealers, "dealers"], ["⛽", counts.stations, "stations"], ["🛣️", counts.highway, "highway"], ["24h", counts.h24, "24 hours"]].map(([ic, n, l]) => (
                <div key={l} className="bg-white border border-slate-200 rounded-lg py-1.5">
                  <p className="text-sm font-semibold text-slate-900">{ic} {n}</p>
                  <p className="text-[10px] text-slate-500">{l}</p>
                </div>
              ))}
            </div>
            <p className="text-[11px] text-slate-500 mt-2">
              {dealerInfo.withLocation} of {dealerInfo.total} active dealers have a saved location.
              {loading && " Loading stations…"}
            </p>
            {ssrOk === false && <p className="text-xs text-red-600 mt-1">SSR_PUMPS_API_KEY is not set on the server, so only dealers are shown.</p>}
            {error && <p className="text-xs text-red-600 mt-1">{error}</p>}
            {viewHint && mode === "view" && layers.stations && <p className="text-xs text-blue-600 mt-1">Zoom in, or set a radius / state, to load stations.</p>}
            {truncated && <p className="text-xs text-amber-700 mt-1">Showing {meta.received} of {meta.total}. {meta.mode === "area" && meta.next ? "Load more below, or " : ""}narrow the radius / filters{meta.mode === "area" ? " or raise “Max stations”" : ""}.</p>}
          </div>

          <Section title="Show on map">
            <div className="flex flex-wrap gap-1.5">
              <Pill tone="purple" active={layers.dealers} onClick={() => setLayers((l) => ({ ...l, dealers: !l.dealers }))}>★ Active dealers</Pill>
              <Pill active={layers.stations} onClick={() => setLayers((l) => ({ ...l, stations: !l.stations }))}>⛽ Other fuel stations</Pill>
              <Pill tone="teal" active={layers.google} onClick={() => setLayers((l) => ({ ...l, google: !l.google }))} title="Adds Google Places stations for the area on screen">Google Places</Pill>
            </div>
          </Section>

          <Section title="Search">
            <input className={inputCls} value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, OMC, city, Lead ID, mobile…" />
          </Section>

          <Section title="Radius" hint="Type any distance in km. Dealers and stations outside the circle are hidden. Drag the 📍 pin to move it."
            right={center && <button className="text-xs text-indigo-600 font-medium" onClick={clearPoint}>Clear</button>}>
            <div className="flex items-center gap-2">
              <input type="number" min="0.1" step="any" className={`${inputCls} max-w-[110px]`} value={radiusInput} onChange={(e) => chooseRadius(e.target.value, 900)} onKeyDown={(e) => e.key === "Enter" && chooseRadius(e.currentTarget.value)} placeholder="10" />
              <span className="text-sm text-slate-500">km around</span>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {RADIUS_QUICK.map((r) => <Pill key={r} active={parseFloat(radiusInput) === r} onClick={() => chooseRadius(String(r))}>{r} km</Pill>)}
            </div>
            <div className="flex flex-wrap gap-1.5 mt-3">
              <Btn variant="light" className="!px-2.5 !py-1.5 text-xs" icon={LocateFixed} onClick={useMyLocation}>My location</Btn>
              <Btn variant="light" className="!px-2.5 !py-1.5 text-xs" icon={Crosshair} disabled={!view} onClick={() => view && setPoint({ lat: view.lat, lng: view.lng })}>Map centre</Btn>
              <Btn variant={picking ? "dark" : "light"} className="!px-2.5 !py-1.5 text-xs" icon={MousePointerClick} onClick={() => setPicking((p) => !p)}>{picking ? "Click the map…" : "Pick on map"}</Btn>
            </div>
            <div className="flex gap-2 mt-2">
              <input className={inputCls} value={coordText} onChange={(e) => setCoordText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && applyCoords()} placeholder="or type lat, lng" />
              <Btn variant="light" className="!px-3" onClick={applyCoords}>Go</Btn>
            </div>
            {center && <p className="text-xs text-violet-700 mt-2">📍 {center.lat.toFixed(5)}, {center.lng.toFixed(5)} · {radiusKm} km{!parseFloat(radiusInput) ? " (default, type a radius)" : ""}</p>}
            {locError && <p className="text-xs text-red-600 mt-1">{locError}</p>}
          </Section>

          <Section title="State & area" hint="Picking a state or district searches that area and zooms to it. Highway detection and all other filters still apply.">
            <select className={inputCls} value={state} onChange={(e) => { setState(e.target.value); setDistrict(""); }}>
              <option value="">All states</option>
              {STATES.map((s) => <option key={s} value={s}>{s}{dealerStates[s] ? ` (${dealerStates[s]} dealers)` : ""}</option>)}
            </select>
            <input className={`${inputCls} mt-2`} list="ff-districts" value={district} onChange={(e) => setDistrict(e.target.value)} placeholder="District / city (optional)" />
            <datalist id="ff-districts">{districtOptions.map((d) => <option key={d} value={d} />)}</datalist>
          </Section>

          <Section title="🍽️ Food court sites" hint="Click a station, then Plan food court, to record its space and owner details.">
            <div className="flex flex-wrap gap-1.5">
              <Pill tone="teal" active={sitesOnly} onClick={() => setSitesOnly((v) => !v)}>Shortlisted only ({sites.size})</Pill>
              <Pill active={byScore} onClick={() => setByScore((v) => !v)}>Best score first</Pill>
            </div>
            <div className="flex flex-wrap gap-1.5 mt-2">
              {SITE_STATUS.map((s) => <Pill key={s.id} active={siteStatus.includes(s.id)} onClick={() => toggle(setSiteStatus, s.id)}>{s.label}</Pill>)}
            </div>
            <input type="number" min="0" className={`${inputCls} mt-2`} value={minArea} onChange={(e) => setMinArea(e.target.value)} placeholder="Minimum open space (sq ft)" />
          </Section>

          <Section title="Location type">
            <div className="flex flex-wrap gap-1.5">
              <Pill tone="amber" active={highwayOnly} onClick={() => setHighwayOnly((v) => !v)} title="Detected from NH / SH / highway / bypass in the name or address">🛣️ Highway only</Pill>
              <Pill tone="teal" active={only24h} onClick={() => setOnly24h((v) => !v)}>🕐 Open 24 hours</Pill>
            </div>
          </Section>

          <Section title="Brand">
            <div className="flex flex-wrap gap-1.5">
              {BRANDS.map((b) => <Pill key={b.id} active={brands.includes(b.id)} onClick={() => toggle(setBrands, b.id)}>{b.label}</Pill>)}
            </div>
          </Section>

          <Section title="Fuel & price" hint="Fuel, 24h and price filters apply to fuel stations (dealers have no fuel data, so they stay visible).">
            <div className="flex flex-wrap gap-1.5">
              {FUELS.map(([id, label]) => <Pill key={id} active={fuel.includes(id)} onClick={() => toggle(setFuel, id)}>{label}</Pill>)}
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2">
              <input type="number" min="0" step="any" className={inputCls} value={maxPetrol} onChange={(e) => setMaxPetrol(e.target.value)} placeholder="Max petrol ₹" />
              <input type="number" min="0" step="any" className={inputCls} value={maxDiesel} onChange={(e) => setMaxDiesel(e.target.value)} placeholder="Max diesel ₹" />
            </div>
          </Section>

          <Section title={center ? "Max stations (area / map search only; radius search loads all)" : "Max stations per search"}>
            <div className="flex gap-1.5">
              {MAX_OPTIONS.map((n) => <Pill key={n} active={maxStations === n} onClick={() => setMaxStations(n)}>{n}</Pill>)}
            </div>
            {meta?.mode === "area" && meta.next && <Btn variant="light" className="mt-2 text-xs" loading={loading} onClick={loadMore}>Load more stations</Btn>}
          </Section>

          {anyFilter && (
            <div className="px-4 py-3 border-b border-slate-100">
              <Btn variant="ghost" icon={X} className="w-full" onClick={resetAll}>Reset all filters</Btn>
            </div>
          )}

          <div className="px-4 py-3">
            <p className="text-[11px] font-semibold tracking-wide text-slate-500 uppercase mb-2">
              Results ({filtered.length}){center ? " · nearest first" : ""}
            </p>
            {!filtered.length && <p className="text-sm text-slate-500">Nothing matches. Loosen a filter or move the map.</p>}
            <ul className="divide-y divide-slate-100">
              {listed.map((i) => (
                <li key={i.key}>
                  <button type="button" onClick={() => setFocus({ key: i.key, at: Date.now() })} className="w-full text-left py-2 hover:bg-slate-50 rounded-lg px-1.5">
                    <div className="flex items-start gap-2">
                      <span className={`mt-0.5 shrink-0 w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center text-white ${i.kind === "dealer" ? "bg-violet-600" : i.isHighway ? "bg-amber-500" : "bg-slate-400"}`}>
                        {i.kind === "dealer" ? "★" : i.brand?.short || "⛽"}
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{i.name}</p>
                        <p className="text-xs text-slate-500 truncate">{i.dealer?.OMC || i.company || ""}{(i.dealer?.OMC || i.company) && (i.district || i.vicinity) ? " · " : ""}{i.district || i.vicinity}</p>
                        <p className="text-[11px] text-slate-400">
                          {[i.petrolPrice != null && `P ₹${i.petrolPrice.toFixed(2)}`, i.dieselPrice != null && `D ₹${i.dieselPrice.toFixed(2)}`, i.isHighway && "Highway", i.is24h && "24h", i.distM != null && formatDistance(i.distM)].filter(Boolean).join(" · ")}
                        </p>
                      </div>
                    </div>
                  </button>
                  <div className="flex items-center justify-between pl-8 pr-1.5 pb-2 -mt-1">
                    <span className="text-[11px] font-medium" style={{ color: i.site ? statusOf(i.site.status).color : "#94A3B8" }}>
                      {i.site ? [statusOf(i.site.status).label, i.site.areaSqft && `${i.site.areaSqft.toLocaleString("en-IN")} sq ft`].filter(Boolean).join(" · ") : ""}
                      {byScore ? `${i.site ? " · " : ""}Score ${siteScore(i)}` : ""}
                    </span>
                    <button type="button" onClick={() => { setFocus({ key: i.key, at: Date.now() }); openPlan(i); }} className="text-[11px] font-semibold text-teal-700 hover:underline">🍽️ Plan</button>
                  </div>
                </li>
              ))}
            </ul>
            {filtered.length > listed.length && <p className="text-xs text-slate-400 mt-2">Showing the first {listed.length}. Narrow the filters or export the CSV for all {filtered.length}.</p>}
          </div>
        </aside>

        {/* ---------------- map ---------------- */}
        <div className="flex-1 min-h-[420px] relative">
          <FuelFinderMap
            items={filtered} center={center} radiusKm={radiusKm} picking={picking} onPickCenter={setPoint}
            onView={setView} maxMarkers={mode === "radius" ? 5000 : undefined} focus={focus} fitKey={fitKey} googleOn={layers.google} onGoogle={onGoogle}
            onSearchAround={(it) => setPoint({ lat: it.lat, lng: it.lng })} myPos={myPos}
            onPlanSite={openPlan} measuring={measuring} measureAt={planning} path={path} onMeasurePoint={addCorner}
          />
          {planning && (
            <SitePanel
              key={planning.key} item={planning} path={path} measuring={measuring}
              onMeasure={startMeasure} onStopMeasure={() => setMeasuring(false)}
              onUndo={() => setPath((p) => p.slice(0, -1))} onClearShape={() => setPath([])}
              onSave={savePlan} onDelete={removePlan} onClose={closePlan}
            />
          )}
        </div>
      </div>
    </div>
  );
}