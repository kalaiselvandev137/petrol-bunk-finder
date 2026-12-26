import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { MapPinned, RefreshCw, Navigation } from "lucide-react";
import FieldMap from "../../shared/components/Maps/FieldMap";
import { useSocketEvent } from "../../../shared/context/SocketContext";
import { PageHeader, Btn, inputCls } from "../common/ui";
import { getalltrackingsessions,  getsessionpoints, getsnappedroute, getvisitmarkers, getfieldupdatemarkers } from "../../shared/services/apiadmintracking/trackingService";

// ---- helpers ----------------------------------------------------------------

const todayIST = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });

const fmtTime = (iso) =>
  iso
    ? new Date(iso).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: true, timeZone: "Asia/Kolkata" })
    : "—";

const fmtDuration = (sec = 0) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};


const liveSeconds = (s) =>
  s.status === "Active" ? Math.max(0, Math.round((Date.now() - new Date(s.startTime)) / 1000)) : s.durationSeconds || 0;

const errMsg = (e) => e?.response?.data?.message || e?.message || "Something went wrong";

// ---- page -------------------------------------------------------------------

export default function FieldTrackingPage() {
  const [sessions, setSessions] = useState([]);
  const [listError, setListError] = useState(null);
  const [date, setDate] = useState(todayIST());
  const [selected, setSelected] = useState(null);
  const [liveOpen, setLiveOpen] = useState(false); // map without a trail: all live staff, dealers, fuel
  const [points, setPoints] = useState([]);
  const [rawPoints, setRawPoints] = useState([]); // everything the phone sent (Raw view)
  const [snap, setSnap] = useState(null); // road-snapped route from the server (null = not loaded / unavailable)
  const [visits, setVisits] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [trailLoading, setTrailLoading] = useState(false);
  const [trailError, setTrailError] = useState(null);
  const listSeq = useRef(0);
  const trailSeq = useRef(0);

  const isToday = date === todayIST();
  const selId = selected?._id;
  const selEmployeeId = selected?.employeeId;
  const selDate = selected?.date;

  // ---- session list (sidebar) ----
  const load = useCallback(async () => {
    const mine = ++listSeq.current;
    try {
      const res = await getalltrackingsessions({ first: 0, rows: 100, globalfilter: "", date });
      if (mine !== listSeq.current) return; // ignore stale responses
      setSessions(res?.resdata || []);
      setListError(null);
    } catch (e) {
      console.error("Error fetching sessions:", e);
      if (mine === listSeq.current) { setSessions([]); setListError(errMsg(e)); }
    }
  }, [date]);

  useEffect(() => { load(); }, [load]);

  // auto-refresh the list every 30 s when looking at today
  useEffect(() => {
    if (!isToday) return;
    const id = setInterval(load, 30000);
    return () => clearInterval(id);
  }, [isToday, load]);

  // a different date means a different set of sessions
  useEffect(() => { setSelected(null); }, [date]);

  // ---- trail + visits for the selected session ----
  const loadTrail = useCallback(async ({ silent = false } = {}) => {
    if (!selId) { setPoints([]); setVisits([]); setUpdates([]); setSnap(null); setTrailError(null); return; }
    const mine = ++trailSeq.current;
    if (!silent) setTrailLoading(true);
    try {
      // visits are a bonus layer: if they fail, the trail must still show
      const [res, visitRes, updateRes, snapRes] = await Promise.all([
        getsessionpoints({ sessionId: selId }),
        getvisitmarkers({ employeeId: selEmployeeId, date: selDate }).catch((e) => {
          console.error("Error fetching visits:", e);
          return null;
        }),
        getfieldupdatemarkers({ employeeId: selEmployeeId, date: selDate }).catch((e) => {
          console.error("Error fetching field updates:", e);
          return null;
        }),
        // the road-snapped line is an upgrade: if it fails, the raw GPS line is still drawn
        getsnappedroute({ sessionId: selId }).catch((e) => {
          console.error("Error fetching snapped route:", e);
          return null;
        }),
      ]);
      if (mine !== trailSeq.current) return;
      setPoints(res?.resdata || []);
      setRawPoints(res?.raw || []);
      setSnap(snapRes);
      if (res?.session) setSelected((cur) => (cur && cur._id === res.session._id ? { ...cur, ...res.session } : cur));
      if (visitRes) setVisits(visitRes.markers || []);
      if (updateRes) setUpdates(updateRes.markers || []);
      setTrailError(null);
    } catch (e) {
      console.error("Error fetching trail:", e);
      if (mine === trailSeq.current) { setPoints([]); setVisits([]); setUpdates([]); setSnap(null); setTrailError(errMsg(e)); }
    } finally {
      if (mine === trailSeq.current) setTrailLoading(false);
    }
  }, [selId, selEmployeeId, selDate]);

  useEffect(() => { setVisits([]); setUpdates([]); setPoints([]); setRawPoints([]); setSnap(null); loadTrail(); }, [loadTrail]);

  // live refresh of the trail while the session is active
  const selStatus = selected?.status;
  useEffect(() => {
    if (selStatus !== "Active") return;
    const id = setInterval(() => loadTrail({ silent: true }), 15000);
    return () => clearInterval(id);
  }, [selStatus, loadTrail]);

  useEffect(() => {
    if (!selected) return;
    const onKey = (e) => e.key === "Escape" && setSelected(null);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [selected]);

  useEffect(() => {
    if (!liveOpen) return;
    const onKey = (e) => e.key === "Escape" && setLiveOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [liveOpen]);

  // instant refresh when a field ping arrives
  useSocketEvent("field:ping", () => { load(); loadTrail({ silent: true }); });

  const trail = useMemo(
    () => (selected ? { session: selected, points, rawPoints, snap, visits, updates, loading: trailLoading, error: trailError } : null),
    [selected, points, rawPoints, snap, visits, updates, trailLoading, trailError]
  );

  return (
  <div className="space-y-6">
    <PageHeader icon={MapPinned} title="Field Tracking" subtitle="Live location of field staff while they are checked in, routes and visits" actions={<div className="flex gap-2"><Btn variant="light" icon={MapPinned} onClick={() => setLiveOpen(true)}>Live map</Btn><Btn variant="light" icon={RefreshCw} onClick={() => { load(); loadTrail(); }}>Refresh</Btn></div>} />

    <div className="flex items-center gap-3">
      <input type="date" value={date} max={todayIST()} onChange={(e) => setDate(e.target.value)} className={`${inputCls} max-w-[200px]`} />
      <span className="text-sm text-slate-500">{sessions.length} staff tracked</span>
    </div>

    {listError && <p className="text-sm text-red-600">{listError}</p>}
    {!listError && !sessions.length && (
      <p className="text-sm text-slate-500">No tracking data for this date. Locations are sent every few minutes by field staff who are checked in.</p>
    )}

    {/* ---- grid of people ---- */}
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
      {sessions.map((s) => (
        <button
          key={s._id}
          onClick={() => setSelected(s)}
          className="text-left bg-white border border-slate-200/80 rounded-2xl shadow-sm p-4 hover:shadow-md hover:border-indigo-300 transition"
        >
          <div className="flex items-center gap-3">
            <span className="relative">
              <span className="w-10 h-10 rounded-full bg-indigo-100 text-indigo-700 font-semibold flex items-center justify-center">
                {(s.employeeName || "?")[0].toUpperCase()}
              </span>
              <span className={`absolute bottom-0 right-0 w-3 h-3 rounded-full ring-2 ring-white ${s.status === "Active" ? "bg-emerald-500" : "bg-slate-300"}`} />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-semibold text-slate-900 truncate">{s.employeeName || "Salesman"}</p>
              <p className={`text-xs ${s.status === "Active" ? "text-emerald-600" : "text-slate-500"}`}>
                {s.status === "Active" ? "Live" : "Completed"}
              </p>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-3 gap-2 text-center">
            <div className="bg-slate-50 rounded-lg py-2">
              <p className="text-sm font-semibold text-slate-900">{(s.totalDistanceKm || 0).toFixed(1)}</p>
              <p className="text-[11px] text-slate-500">km</p>
            </div>
            <div className="bg-slate-50 rounded-lg py-2">
              <p className="text-sm font-semibold text-slate-900">{fmtDuration(liveSeconds(s))}</p>
              <p className="text-[11px] text-slate-500">duration</p>
            </div>
            <div className="bg-slate-50 rounded-lg py-2">
              <p className="text-sm font-semibold text-slate-900">{s.totalPoints || 0}</p>
              <p className="text-[11px] text-slate-500">points</p>
            </div>
          </div>
          <p className="mt-3 text-xs text-slate-500">
            {fmtTime(s.startTime)} – {s.status === "Active" ? "now" : fmtTime(s.endTime)}
          </p>
        </button>
      ))}
    </div>

    {/* map opens in a modal only when asked: click a person, or Live map */}
    {(selected || liveOpen) && (
      <div className="fixed inset-0 z-[2000] bg-black/50 flex items-center justify-center p-4" onClick={() => { setSelected(null); setLiveOpen(false); }}>
        <div className="bg-white rounded-2xl shadow-xl w-full max-w-6xl h-[88vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
            <p className="font-semibold text-slate-900">{selected ? `${selected.employeeName || "Salesman"} · trail` : "Live map"}</p>
            <button onClick={() => { setSelected(null); setLiveOpen(false); }} className="text-slate-500 hover:text-slate-900 text-xl leading-none px-2" title="Close">×</button>
          </div>
          <div className="flex-1 min-h-0 relative">
            <FieldMap sessions={sessions} trail={trail} onSelectSession={setSelected} onCloseTrail={() => setSelected(null)} />
          </div>
        </div>
      </div>
    )}

    <p className="text-xs text-slate-500 flex items-center gap-1"><Navigation className="w-3 h-3" /> Location is only collected between check-in and check-out, for roles allowed to work in the field.</p>
  </div>
);

}