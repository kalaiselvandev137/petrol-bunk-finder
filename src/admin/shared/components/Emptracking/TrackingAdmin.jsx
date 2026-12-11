import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import FieldMap from '../Maps/FieldMap';
import { getalltrackingsessions, getfieldupdatemarkers, getsessionpoints, getvisitmarkers } from '../../services/apiadmintracking/trackingService';

// ---- helpers ----------------------------------------------------------------

const todayIST = () => new Date().toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' }); // YYYY-MM-DD

const fmtTime = (iso) =>
  iso
    ? new Date(iso).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true, timeZone: 'Asia/Kolkata' })
    : '—';

const fmtDuration = (sec = 0) => {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  return h > 0 ? `${h}h ${m}m` : `${m}m`;
};

const liveSeconds = (s) =>
  s.status === 'Active' ? Math.max(0, Math.round((Date.now() - new Date(s.startTime)) / 1000)) : s.durationSeconds || 0;

const errMsg = (e) => e?.response?.data?.message || e?.message || 'Something went wrong';

// ---- small pieces ----------------------------------------------------------

function StatCard({ label, value, accent = 'text-gray-900' }) {
  return (
    <div className="bg-white rounded-xl border border-gray-200 px-4 py-3">
      <p className="text-xs text-gray-500">{label}</p>
      <p className={`text-xl font-bold mt-1 ${accent}`}>{value}</p>
    </div>
  );
}

function StatusBadge({ status }) {
  const active = status === 'Active';
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium ${active ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${active ? 'bg-green-500 animate-pulse' : 'bg-gray-400'}`} />
      {active ? 'Live' : 'Completed'}
    </span>
  );
}

// ---- trail data for the session picked in the table / on the map ------------------------------

function useTrail(selected) {
  const [points, setPoints] = useState([]);
  const [visits, setVisits] = useState([]);
  const [updates, setUpdates] = useState([]);
  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const seqRef = useRef(0);

  const id = selected?._id;
  const employeeId = selected?.employeeId;
  const date = selected?.date;
  const status = session?.status ?? selected?.status;

  const load = useCallback(async ({ silent = false } = {}) => {
    if (!id) return;
    const mine = ++seqRef.current;
    if (!silent) setLoading(true);
    try {
      // visits are a bonus layer: if they fail, the trail must still show
      const [res, visitRes, updateRes] = await Promise.all([
        getsessionpoints({ sessionId: id }),
        getvisitmarkers({ employeeId, date }).catch((e) => {
          console.error('Error fetching visits:', e);
          return null;
        }),
        getfieldupdatemarkers({ employeeId, date }).catch((e) => {
          console.error('Error fetching field updates:', e);
          return null;
        }),
      ]);
      if (mine !== seqRef.current) return;
      setPoints(res?.resdata || []);
      if (res?.session) setSession(res.session);
      if (visitRes) setVisits(visitRes.markers || []);
      if (updateRes) setUpdates(updateRes.markers || []);
      setError(null);
    } catch (e) {
      console.error('Error fetching trail:', e);
      if (mine === seqRef.current) setError(errMsg(e));
    } finally {
      if (mine === seqRef.current) setLoading(false);
    }
  }, [id, employeeId, date]);

  useEffect(() => {
    setPoints([]); setVisits([]); setUpdates([]); setSession(null); setError(null);
    load();
  }, [load]);

  // live refresh while the session is active
  useEffect(() => {
    if (!id || status !== 'Active') return;
    const t = setInterval(() => load({ silent: true }), 15000);
    return () => clearInterval(t);
  }, [id, status, load]);

  return useMemo(
    () => (selected ? { session: { ...selected, ...(session || {}) }, points, visits, updates, loading, error } : null),
    [selected, session, points, visits, updates, loading, error]
  );
}

// ---- main page -------------------------------------------------------------

export default function TrackingAdmin() {
  const [tabledata, setTabledata] = useState([]);
  const [totalLength, setTotalLength] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [first, setFirst] = useState(0);
  const [rows, setRows] = useState(10);
  const [globalfilter, setGlobalfilter] = useState('');
  const [search, setSearch] = useState('');
  const [date, setDate] = useState(todayIST());
  const [selected, setSelected] = useState(null);
  const seq = useRef(0);
  const [liveOpen, setLiveOpen] = useState(false); // map without a trail: all live salesmen, dealers, fuel
  const trail = useTrail(selected);
  const mapOpen = !!selected || liveOpen;
  const closeMap = () => { setSelected(null); setLiveOpen(false); };
  const showTrail = (s) => setSelected(s);

  useEffect(() => {
    if (!mapOpen) return;
    const onKey = (e) => e.key === 'Escape' && closeMap();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [mapOpen]);

  // debounce the search box into globalfilter
  useEffect(() => {
    const id = setTimeout(() => {
      setGlobalfilter(search.trim());
      setFirst(0);
    }, 400);
    return () => clearTimeout(id);
  }, [search]);

  const getsessions = useCallback(async ({ silent = false } = {}) => {
    const mine = ++seq.current;
    if (!silent) setLoading(true);
    try {
      const res = await getalltrackingsessions({ first, rows, globalfilter, date });
      if (mine !== seq.current) return; // ignore stale responses
      setTabledata(res?.resdata || []);
      setTotalLength(res?.totallength || 0);
      setError(null);
    } catch (error) {
      console.error('Error fetching data:', error);
      if (mine === seq.current) {
        setTabledata([]);
        setTotalLength(0);
        setError(errMsg(error));
      }
    } finally {
      if (mine === seq.current) setLoading(false);
    }
  }, [first, rows, globalfilter, date]);

  useEffect(() => {
    getsessions();
  }, [getsessions]);

  // auto-refresh every 30 s when looking at today
  useEffect(() => {
    if (date !== todayIST()) return;
    const id = setInterval(() => getsessions({ silent: true }), 30000);
    return () => clearInterval(id);
  }, [date, getsessions]);

  // summary of the rows currently on screen
  const totals = useMemo(
    () => ({
      salesmen: new Set(tabledata.map((s) => String(s.employeeId))).size,
      live: tabledata.filter((s) => s.status === 'Active').length,
      km: tabledata.reduce((sum, s) => sum + (s.totalDistanceKm || 0), 0),
    }),
    [tabledata]
  );

  const page = Math.floor(first / rows) + 1;
  const pageCount = Math.max(1, Math.ceil(totalLength / rows));

  return (
    <div className="p-2 bg-gray-50 min-h-screen">
      {/* header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3 mb-5">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">Salesman Tracking</h1>
          <p className="text-sm text-gray-500">Daily movement trails and time on the road</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search salesman…"
            className="px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <input
            type="date"
            value={date}
            max={todayIST()}
            onChange={(e) => { setDate(e.target.value); setFirst(0); setSelected(null); }}
            className="px-3 py-2 text-sm bg-white border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
          <button
            onClick={() => setLiveOpen(true)}
            className="px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100"
          >
            Live map
          </button>
          <button
            onClick={() => getsessions()}
            className="px-4 py-2 text-sm font-medium text-white bg-blue-600 rounded-lg hover:bg-blue-700"
          >
            Refresh
          </button>
        </div>
      </div>

      {/* summary */}
      <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 mb-5">
        <StatCard label="Salesmen (this page)" value={totals.salesmen} />
        <StatCard label="Live now" value={totals.live} accent="text-green-600" />
        <StatCard label="Distance (this page)" value={`${totals.km.toFixed(1)} km`} accent="text-blue-600" />
      </div>

      {/* table */}
      <div className="bg-white rounded-xl border border-gray-200 overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-gray-50 text-xs uppercase tracking-wider text-gray-500">
            <tr>
              <th className="text-left px-4 py-3">Salesman</th>
              <th className="text-left px-4 py-3">Status</th>
              <th className="text-left px-4 py-3">Start</th>
              <th className="text-left px-4 py-3">End</th>
              <th className="text-right px-4 py-3">Duration</th>
              <th className="text-right px-4 py-3">Distance</th>
              <th className="text-right px-4 py-3">Points</th>
              <th className="px-4 py-3" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {loading ? (
              <tr><td colSpan={8} className="text-center py-12 text-gray-500">Loading…</td></tr>
            ) : error ? (
              <tr><td colSpan={8} className="text-center py-12 text-red-600">{error}</td></tr>
            ) : tabledata.length === 0 ? (
              <tr><td colSpan={8} className="text-center py-12 text-gray-500">No tracking data for this date.</td></tr>
            ) : (
              tabledata.map((s) => (
                <tr key={s._id} className="hover:bg-gray-50">
                  <td className="px-4 py-3">
                    <p className="font-semibold text-gray-900">{s.employeeName || '—'}</p>
                    {s.address && <p className="text-xs text-gray-400 truncate max-w-[220px]">{s.address}</p>}
                  </td>
                  <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                  <td className="px-4 py-3 text-gray-700">{fmtTime(s.startTime)}</td>
                  <td className="px-4 py-3 text-gray-700">{s.status === 'Active' ? '—' : fmtTime(s.endTime)}</td>
                  <td className="px-4 py-3 text-right font-medium text-gray-900">{fmtDuration(liveSeconds(s))}</td>
                  <td className="px-4 py-3 text-right font-medium text-gray-900">{(s.totalDistanceKm || 0).toFixed(2)} km</td>
                  <td className="px-4 py-3 text-right text-gray-500">{s.totalPoints || 0}</td>
                  <td className="px-4 py-3 text-right">
                    <button
                      onClick={() => showTrail(s)}
                      className="px-3 py-1.5 text-xs font-semibold text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100"
                    >
                      View trail
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {/* pagination */}
        <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-gray-100 text-sm text-gray-600">
          <div className="flex items-center gap-2">
            <span>Rows</span>
            <select
              value={rows}
              onChange={(e) => { setRows(Number(e.target.value)); setFirst(0); }}
              className="px-2 py-1 border border-gray-200 rounded-lg bg-white"
            >
              {[10, 25, 50, 100].map((n) => <option key={n} value={n}>{n}</option>)}
            </select>
            <span className="text-gray-400">· {totalLength} total</span>
          </div>
          <div className="flex items-center gap-2">
            <button
              disabled={first === 0}
              onClick={() => setFirst(Math.max(0, first - rows))}
              className="px-3 py-1.5 border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50"
            >
              Prev
            </button>
            <span>Page {page} of {pageCount}</span>
            <button
              disabled={first + rows >= totalLength}
              onClick={() => setFirst(first + rows)}
              className="px-3 py-1.5 border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50"
            >
              Next
            </button>
          </div>
        </div>
      </div>
      {/* map opens in a modal only when asked: View trail, or Live map */}
      {mapOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4" onClick={closeMap}>
          <div className="bg-white rounded-2xl w-full max-w-6xl h-[88vh] overflow-hidden flex flex-col" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between px-5 py-3 border-b border-gray-100">
              <p className="font-semibold text-gray-900">{selected ? `${selected.employeeName || 'Salesman'} · trail` : 'Live map'}</p>
              <button onClick={closeMap} className="text-gray-400 hover:text-gray-700 text-2xl leading-none px-2" title="Close">×</button>
            </div>
            <div className="flex-1 min-h-0 relative">
            <FieldMap
              sessions={tabledata}
              trail={trail}
              onSelectSession={showTrail}
              onCloseTrail={() => setSelected(null)}
            />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}