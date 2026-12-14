import React, { useCallback, useEffect, useMemo, useState } from "react";
import { CalendarClock, ChevronLeft, ChevronRight, Lock, Unlock, Download, RefreshCw, Search, Save, Wand2, History, Plus, Minus, CheckSquare, X, Settings2, Scale, PlayCircle, AlertTriangle, Sun, Users, LayoutGrid, Wallet, UserCheck, Clock, UserX, Plane, Upload, Coffee, CheckCircle2 } from "lucide-react";
import toast from "react-hot-toast";
import { acApi } from "../../../shared/services/apiv2/attendanceControlApi";
import { download } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, Modal, Field, inputCls, Chip, Avatar, Spinner, Empty, Panel, fmtDate } from "../common/ui";

// v2.16 — Attendance Control: Today board, per-person calendar, month register,
// leave balances like the HR sheet (Total / Taken / Pending) with opening-balance import, and settings.
// v2.17 — nothing is company-specific: leave types, how they are earned, the leave year, the order used for
// days without check-in and the register codes are all set by each company in Settings.

const KIND_STYLE = {
  present: "bg-emerald-100 text-emerald-800", half: "bg-amber-100 text-amber-800", absent: "bg-rose-100 text-rose-700",
  lop: "bg-rose-200 text-rose-800", leave: "bg-sky-100 text-sky-800", off: "bg-slate-100 text-slate-400", missing: "bg-white text-rose-400 ring-1 ring-inset ring-rose-200",
  future: "bg-white text-slate-300", na: "bg-slate-50 text-slate-300",
};
const DOW = ["S", "M", "T", "W", "T", "F", "S"];
const shiftMonth = (m, n) => { const [y, mm] = m.split("-").map(Number); const d = new Date(y, mm - 1 + n, 1); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`; };
const thisMonth = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7);
const today = () => new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
const shiftDay = (d, n) => { const x = new Date(`${d}T12:00:00`); x.setDate(x.getDate() + n); return x.toLocaleDateString("en-CA"); };
const monthName = (m) => new Date(`${m}-01T12:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" });

const VIEWS = [
  { key: "today", label: "Today", icon: Sun, hint: "Who is in, who is missing" },
  { key: "people", label: "People", icon: Users, hint: "One person's calendar & leave" },
  { key: "register", label: "Month register", icon: LayoutGrid, hint: "Everyone × every day" },
  { key: "balances", label: "Leave balances", icon: Wallet, hint: "Total · Taken · Pending" },
  { key: "settings", label: "Settings", icon: Settings2, hint: "Rules & automation", approve: true },
];

export default function AttendanceControlPage() {
  const { can } = useAccess();
  const [view, setView] = useState("today");
  const [person, setPerson] = useState(null); // jump from any view to People
  const openPerson = (p) => { setPerson(p); setView("people"); };
  const views = VIEWS.filter((v) => !v.approve || can("attendance_control", "approve"));
  return (
    <div className="space-y-5">
      <PageHeader icon={CalendarClock} title="Attendance Control" subtitle="Fix anyone's day, see who has not checked in, and keep every leave balance right — with your own leave policy." />
      <SetupBanner onSetup={can("attendance_control", "approve") ? () => setView("settings") : null} />
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2">
        {views.map((v) => {
          const on = view === v.key; const I = v.icon;
          return (
            <button key={v.key} type="button" onClick={() => setView(v.key)}
              className={`text-left rounded-xl border px-3 py-2.5 transition ${on ? "bg-indigo-600 border-indigo-600 text-white shadow-sm" : "bg-white border-slate-200 text-slate-700 hover:border-indigo-300 hover:bg-indigo-50/40"}`}>
              <span className="flex items-center gap-2 font-semibold text-sm"><I className="w-4 h-4" />{v.label}</span>
              <span className={`block text-[11px] mt-0.5 ${on ? "text-indigo-100" : "text-slate-400"}`}>{v.hint}</span>
            </button>
          );
        })}
      </div>
      {view === "today" && <Today onPerson={openPerson} />}
      {view === "people" && <People initial={person} />}
      {view === "register" && <Register />}
      {view === "balances" && <Balances onPerson={openPerson} />}
      {view === "settings" && <Rules />}
    </div>
  );
}

function SetupBanner({ onSetup }) {
  const [show, setShow] = useState(false);
  useEffect(() => { acApi.rules().then((d) => setShow(!d.rules?.Configured)).catch(() => {}); }, []);
  if (!show) return null;
  return (
    <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex flex-wrap items-center gap-2">
      <AlertTriangle className="w-4 h-4" /><span className="flex-1">Your company's leave policy is not set up yet, so no leave is credited automatically.</span>
      {onSetup && <Btn onClick={() => { setShow(false); onSetup(); }}>Set up leave policy</Btn>}
    </div>
  );
}

// ═══════════════════════ today board ═══════════════════════
const STATE = {
  missing: { label: "Not checked in", cls: "bg-rose-50 text-rose-700 ring-rose-200", icon: UserX },
  in: { label: "Working", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200", icon: UserCheck },
  done: { label: "Checked out", cls: "bg-slate-50 text-slate-600 ring-slate-200", icon: CheckCircle2 },
  leave: { label: "On leave", cls: "bg-sky-50 text-sky-700 ring-sky-200", icon: Plane },
  lop: { label: "LOP / absent", cls: "bg-rose-100 text-rose-800 ring-rose-300", icon: UserX },
  off: { label: "Week off / holiday", cls: "bg-slate-50 text-slate-400 ring-slate-200", icon: Coffee },
  na: { label: "Not joined yet", cls: "bg-slate-50 text-slate-300 ring-slate-100", icon: Clock },
};

function Today({ onPerson }) {
  const [date, setDate] = useState(today());
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [act, setAct] = useState(null); // { row, status }
  const load = useCallback(async () => { try { setData(await acApi.today(date)); } catch (e) { toast.error(errMsg(e)); } }, [date]);
  useEffect(() => { setData(null); load(); }, [load]);
  useEffect(() => { if (date !== today()) return undefined; const t = setInterval(load, 60000); return () => clearInterval(t); }, [date, load]);

  const people = useMemo(() => (data?.people || []).filter((p) => p.state !== "na")
    .filter((p) => filter === "all" || (filter === "in" ? ["in", "done"].includes(p.state) : filter === "late" ? p.late : p.state === filter))
    .filter((p) => p.Name.toLowerCase().includes(q.toLowerCase()))
    .sort((a, b) => (a.state === "missing" ? -1 : 0) - (b.state === "missing" ? -1 : 0)), [data, filter, q]);
  const canEdit = data?.canEdit && !data?.locked;
  const c = data?.counts || {};
  const cards = [
    ["all", "Everyone", c.total, "#475569"], ["in", "Checked in", c.in, "#059669"], ["missing", "Not checked in", c.missing, "#e11d48"],
    ["late", "Late", c.late, "#d97706"], ["leave", "On leave", c.leave, "#0284c7"], ["lop", "LOP / absent", c.lop, "#9f1239"], ["off", "Off", c.off, "#94a3b8"],
  ];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
          <button type="button" onClick={() => setDate((d) => shiftDay(d, -1))} className="p-2 hover:bg-slate-50 rounded-l-lg"><ChevronLeft className="w-4 h-4" /></button>
          <input type="date" value={date} max={today()} onChange={(e) => e.target.value && setDate(e.target.value)} className="px-2 py-1.5 text-sm outline-none" />
          <button type="button" disabled={date >= today()} onClick={() => setDate((d) => shiftDay(d, 1))} className="p-2 hover:bg-slate-50 rounded-r-lg disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
        </div>
        {date !== today() && <Btn variant="light" onClick={() => setDate(today())}>Today</Btn>}
        <div className="relative w-56"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a person…" className={`${inputCls} pl-9`} /></div>
        {data?.holiday && <Chip color="#e11d48">Holiday</Chip>}
        {data?.locked && <Chip color="#64748b">Month locked</Chip>}
        <div className="flex-1" />
        <Btn variant="light" icon={RefreshCw} onClick={load}>Refresh</Btn>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2">
        {cards.map(([k, l, n, col]) => (
          <button key={k} type="button" onClick={() => setFilter(k)} className={`rounded-xl border px-3 py-2 text-left bg-white ${filter === k ? "ring-2 ring-indigo-500 border-transparent" : "border-slate-200 hover:border-slate-300"}`}>
            <span className="block text-2xl font-bold" style={{ color: col }}>{n ?? "–"}</span>
            <span className="block text-xs text-slate-500">{l}</span>
          </button>
        ))}
      </div>
      {!data ? <Spinner /> : !people.length ? <Empty icon={UserCheck} title="Nobody here" text={filter === "missing" ? "Everyone has checked in or is off." : "No one matches."} /> : (
        <div className="bg-white border border-slate-200/80 rounded-xl divide-y divide-slate-100">
          {people.map((p) => {
            const st = STATE[p.state] || STATE.missing; const I = st.icon;
            return (
              <div key={p._id} className="flex flex-wrap items-center gap-3 px-4 py-2.5">
                <button type="button" onClick={() => onPerson(p)} className="flex items-center gap-2.5 min-w-[220px] flex-1 text-left">
                  <Avatar person={{ First_Name: p.Name, Image: p.Image }} size={32} />
                  <span className="min-w-0"><span className="block font-medium text-slate-800 truncate">{p.Name}</span><span className="block text-xs text-slate-400 truncate">{p.Designation || p.Department?.Name || ""}</span></span>
                </button>
                <span className={`inline-flex items-center gap-1.5 text-xs font-medium px-2 py-1 rounded-full ring-1 ${st.cls}`}><I className="w-3.5 h-3.5" />{p.state === "leave" && p.leaveType ? `${p.leaveType.toUpperCase()} leave` : st.label}{p.mode && p.mode !== "office" ? ` · ${p.mode.toUpperCase()}` : ""}</span>
                <span className="text-xs text-slate-500 w-36">{p.in ? <>In <b>{p.in}</b>{p.late ? <span className="text-amber-600"> · late {p.lateMinutes}m</span> : ""}{p.out ? <> · out {p.out}</> : ""}</> : p.leavePending ? <span className="text-amber-600">Leave request waiting</span> : "—"}</span>
                <span className="text-xs w-20 text-right" title={`${data.useTypeLabel || "Leave"} left this year`}><span className={`font-semibold ${p.balance < 0 ? "text-rose-600" : p.balance > 0 ? "text-emerald-700" : "text-slate-500"}`}>{p.balance ?? "—"}</span> <span className="text-slate-400">{data.useCode || "L"} left</span></span>
                {canEdit && (
                  <span className="flex gap-1">
                    {p.state === "missing" || p.state === "lop" ? <>
                      <QuickBtn onClick={() => setAct({ row: p, status: "present" })}>Present</QuickBtn>
                      <QuickBtn onClick={() => setAct({ row: p, status: "wfh" })}>WFH</QuickBtn>
                      <QuickBtn tone="sky" disabled={!(p.balance > 0)} title={p.balance > 0 ? `Use 1 ${data.useTypeLabel}` : `No ${data.useTypeLabel} left`} onClick={() => setAct({ row: p, status: "leave" })}>{data.useCode || "Leave"}</QuickBtn>
                      <QuickBtn tone="rose" onClick={() => setAct({ row: p, status: "absent" })}>LOP</QuickBtn>
                    </> : <QuickBtn onClick={() => setAct({ row: p, status: null })}>Change…</QuickBtn>}
                  </span>
                )}
              </div>
            );
          })}
        </div>
      )}
      {act && <DayDialog target={{ row: { _id: act.row._id, Name: act.row.Name }, d: date, cell: { c: STATE[act.row.state]?.label, in: act.row.in, out: act.row.out } }} initialStatus={act.status} data={{ useType: data.useType, types: [{ Value: data.useType || "casual", Label: data.useTypeLabel || "Leave" }] }} onClose={() => setAct(null)} onSaved={() => { setAct(null); load(); }} />}
    </div>
  );
}

function QuickBtn({ children, tone = "emerald", ...rest }) {
  const t = { emerald: "border-emerald-200 text-emerald-700 hover:bg-emerald-50", sky: "border-sky-200 text-sky-700 hover:bg-sky-50", rose: "border-rose-200 text-rose-700 hover:bg-rose-50" }[tone];
  return <button type="button" {...rest} className={`px-2.5 py-1 rounded-md border text-xs font-medium bg-white disabled:opacity-30 disabled:cursor-not-allowed ${t}`}>{children}</button>;
}

// ═══════════════════════ one person ═══════════════════════
function People({ initial }) {
  const { can } = useAccess();
  const [list, setList] = useState(null);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(initial?._id || null);
  const [month, setMonth] = useState(thisMonth());
  const [data, setData] = useState(null);
  const [edit, setEdit] = useState(null);
  const [rev, setRev] = useState(0);
  const [tv, setTv] = useState(null);
  const [year, setYear] = useState(null); // current leave year, from the server
  useEffect(() => { if (!year) acApi.balances().then((d) => setYear(d.year)).catch(() => setYear(Number(month.slice(0, 4)))); }, [year, month]);
  useEffect(() => { if (year) acApi.balances(year).then((d) => { setList(d); if (!sel && d.rows?.[0]) setSel(d.rows[0]._id); }).catch((e) => toast.error(errMsg(e))); }, [year, rev]); // eslint-disable-line react-hooks/exhaustive-deps
  const load = useCallback(async () => { if (!sel) return; try { setData(await acApi.month({ month, employee: sel })); } catch (e) { toast.error(errMsg(e)); } }, [month, sel]);
  useEffect(() => { setData(null); load(); }, [load]);
  if (!list) return <Spinner />;
  const rows = (list.rows || []).filter((r) => `${r.First_Name} ${r.Last_Name || ""} ${r.Employee_Code || ""}`.toLowerCase().includes(q.toLowerCase()));
  const me = (list.rows || []).find((r) => r._id === sel);
  const type = list.types?.find((t) => t.Value === tv) || list.types?.[0];
  const b = me?.balances?.[type?.Value] || {};
  const row = data?.rows?.[0];
  const first = data?.days?.[0]?.dow || 0;
  const canEdit = data?.canEdit && !data?.locked;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-4">
      <Panel bodyClass="p-2">
        <div className="relative mb-2"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find…" className={`${inputCls} pl-9`} /></div>
        <div className="max-h-[65vh] overflow-y-auto space-y-0.5">
          {rows.map((r) => { const rb = r.balances?.[type?.Value]; return (
            <button key={r._id} type="button" onClick={() => setSel(r._id)} className={`w-full flex items-center gap-2 px-2 py-1.5 rounded-lg text-left ${sel === r._id ? "bg-indigo-50 ring-1 ring-indigo-200" : "hover:bg-slate-50"}`}>
              <Avatar person={r} size={26} /><span className="flex-1 truncate text-sm text-slate-800">{r.First_Name} {r.Last_Name || ""}</span>
              {rb && <span className={`text-xs font-semibold ${rb.remaining < 0 ? "text-rose-600" : "text-slate-500"}`}>{rb.remaining}</span>}
            </button>
          ); })}
        </div>
      </Panel>
      {!me ? <Empty icon={Users} title="Choose a person" text="Pick someone on the left." /> : (
        <div className="space-y-4">
          <div className="bg-gradient-to-br from-indigo-600 to-violet-600 rounded-xl p-4 text-white">
            <div className="flex items-center gap-3">
              <Avatar person={me} size={44} />
              <div className="flex-1 min-w-0"><p className="text-lg font-semibold truncate">{me.First_Name} {me.Last_Name || ""}</p><p className="text-xs text-indigo-100">{me.Designation || me.Employee_Code || ""}{me.Joining_Date ? ` · joined ${fmtDate(me.Joining_Date)}` : ""}</p></div>
              <span className="flex flex-wrap gap-1 justify-end">{(list.types || []).map((t) => <button key={t.Value} type="button" onClick={() => setTv(t.Value)} className={`text-xs rounded-full px-2.5 py-1 ${t.Value === type?.Value ? "bg-white text-indigo-700 font-semibold" : "bg-white/15 text-white hover:bg-white/25"}`}>{t.Code || t.Label}</button>)}<span className="text-xs text-indigo-100 self-center ml-1">{list.yearLabel || year}</span></span>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mt-4">
              {[["Total", b.allowance], ["Taken", b.used], ["Pending", b.remaining], ["Carried in", b.carried], ["Waiting approval", b.pending]].map(([l, v]) => (
                <div key={l} className="bg-white/10 rounded-lg px-3 py-2"><p className="text-2xl font-bold">{v ?? 0}</p><p className="text-[11px] text-indigo-100">{l}</p></div>
              ))}
            </div>
          </div>

          <Panel title={monthName(month)} icon={CalendarClock} action={
            <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
              <button type="button" onClick={() => setMonth((m) => shiftMonth(m, -1))} className="p-1.5 hover:bg-slate-50 rounded-l-lg"><ChevronLeft className="w-4 h-4" /></button>
              <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="px-2 py-1 text-sm outline-none" />
              <button type="button" onClick={() => setMonth((m) => shiftMonth(m, 1))} className="p-1.5 hover:bg-slate-50 rounded-r-lg"><ChevronRight className="w-4 h-4" /></button>
            </div>}>
            {!data ? <Spinner /> : !row ? <p className="text-sm text-slate-400">No attendance.</p> : (
              <>
                <div className="grid grid-cols-7 gap-1.5 text-center">
                  {["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map((d) => <div key={d} className="text-[11px] font-semibold text-slate-400">{d}</div>)}
                  {Array.from({ length: first }).map((_, i) => <div key={`b${i}`} />)}
                  {data.days.map((d) => { const c = row.cells[d.d] || {}; return (
                    <button key={d.d} type="button" disabled={!canEdit || c.k === "na" || c.k === "future"} onClick={() => setEdit({ row, d: d.d, cell: c })} title={[d.holiday, c.in && `In ${c.in}`, c.out && `Out ${c.out}`, c.note].filter(Boolean).join(" · ")}
                      className={`relative rounded-lg p-1.5 min-h-[58px] text-left ${KIND_STYLE[c.k] || KIND_STYLE.future} ${d.d === today() ? "ring-2 ring-indigo-500" : ""} ${canEdit && !["na", "future"].includes(c.k) ? "hover:ring-2 hover:ring-indigo-300" : ""}`}>
                      <span className="block text-[11px] opacity-70">{Number(d.d.slice(8))}</span>
                      <span className="block text-sm font-bold">{c.c || ""}</span>
                      {c.in && <span className="block text-[10px] opacity-80">{c.in}{c.out ? `–${c.out}` : ""}</span>}
                      {c.hr && <span className="absolute top-1 right-1 w-1.5 h-1.5 rounded-full bg-violet-500" />}
                      {c.auto && <span className="absolute top-1 right-3 w-1.5 h-1.5 rounded-full bg-orange-500" />}
                    </button>
                  ); })}
                </div>
                <div className="flex flex-wrap gap-3 mt-3 text-xs text-slate-600">
                  <span>Present <b>{row.totals.P}</b></span><span>Half day <b>{row.totals.HD}</b></span><span>Leave <b>{row.totals.L}</b></span><span>LOP <b>{row.totals.LOP + row.totals.A}</b></span><span>Late <b>{row.totals.late}</b></span>
                  <span className="ml-auto inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-violet-500" />HR changed</span><span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500" />automatic</span>
                </div>
              </>
            )}
          </Panel>

          <Panel title="Leave history" icon={History}>
            <LedgerBody person={me} year={year} types={list.types} canAdjust={can("attendance_control", "approve")} onChanged={() => setRev((x) => x + 1)} key={`${sel}-${year}-${rev}`} />
          </Panel>
        </div>
      )}
      {edit && <DayDialog target={edit} data={data} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); setRev((x) => x + 1); }} />}
    </div>
  );
}

// ═══════════════════════ month register ═══════════════════════
function Register() {
  const [month, setMonth] = useState(thisMonth());
  const [q, setQ] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [edit, setEdit] = useState(null); // { row, d }
  const [select, setSelect] = useState(false);
  const [selPeople, setSelPeople] = useState([]);
  const [selDays, setSelDays] = useState([]);
  const [bulk, setBulk] = useState(false);
  const [fill, setFill] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { setData(await acApi.month({ month, q: q || undefined })); } catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, [month, q]);
  useEffect(() => { const t = setTimeout(load, q ? 300 : 0); return () => clearTimeout(t); }, [load, q]);

  const toggleLock = async () => {
    const locked = !data.locked;
    if (locked && !window.confirm(`Lock ${month}? Nobody (including the automatic job) can change its attendance until it is unlocked. Lock it after payroll is final.`)) return;
    try { const r = await acApi.lock(month, locked); toast.success(r.message); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const pick = (arr, set, v) => set(arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  const canEdit = data?.canEdit && !data?.locked;

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="inline-flex items-center rounded-lg border border-slate-200 bg-white">
          <button type="button" onClick={() => setMonth((m) => shiftMonth(m, -1))} className="p-2 hover:bg-slate-50 rounded-l-lg"><ChevronLeft className="w-4 h-4" /></button>
          <input type="month" value={month} onChange={(e) => e.target.value && setMonth(e.target.value)} className="px-2 py-1.5 text-sm outline-none" />
          <button type="button" onClick={() => setMonth((m) => shiftMonth(m, 1))} className="p-2 hover:bg-slate-50 rounded-r-lg"><ChevronRight className="w-4 h-4" /></button>
        </div>
        <div className="relative w-56"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a person…" className={`${inputCls} pl-9`} /></div>
        {data?.locked && <Chip color="#64748b">Locked</Chip>}
        <div className="flex-1" />
        {canEdit && (select
          ? <>
            <span className="text-sm text-slate-600">{selPeople.length} people · {selDays.length} days</span>
            <Btn icon={Wand2} disabled={!selPeople.length || !selDays.length} onClick={() => setBulk(true)}>Change selected</Btn>
            <Btn variant="light" icon={X} onClick={() => { setSelect(false); setSelPeople([]); setSelDays([]); }}>Cancel</Btn>
          </>
          : <><Btn variant="light" icon={CheckSquare} onClick={() => setSelect(true)}>Select many</Btn><Btn variant="light" icon={Wand2} onClick={() => setFill(true)}>Fill empty days</Btn></>)}
        {data?.canApprove && <Btn variant="light" icon={data?.locked ? Unlock : Lock} onClick={toggleLock}>{data?.locked ? "Unlock month" : "Lock month"}</Btn>}
        <Btn variant="light" icon={Download} onClick={() => download("/attendance-control/month/export", `attendance-${month}.xlsx`, { month }).catch((e) => toast.error(errMsg(e)))}>Excel</Btn>
        <Btn variant="light" icon={RefreshCw} onClick={load}>Refresh</Btn>
      </div>
      {select && <p className="text-xs text-indigo-700 bg-indigo-50 rounded-lg px-3 py-2">Tick people on the left and click day numbers at the top, then "Change selected" — e.g. mark everyone Present on a day the app was down.</p>}

      <div className="flex flex-wrap gap-2 text-xs text-slate-600">
        {(() => { const C = data?.codes || {}; return [[C.present || "P", "present", "Present"], [C.wfh || "WFH", "present", "Work from home"], [C["on-duty"] || "OD", "present", "On duty"], [C["half-day"] || "HD", "half", "Half day"], ...(data?.types || []).filter((t) => t.Value !== "lop").map((t) => [t.Code || t.Label.split(/\s+/).map((w) => w[0]).join("").toUpperCase().slice(0, 3), "leave", t.Label]), [C.lop || "LOP", "lop", "Loss of pay"], [C.absent || "A", "absent", "Absent"], [C.missing || "·", "missing", "No check-in yet"], [C["week-off"] || "WO", "off", "Week off"], [C.holiday || "H", "off", "Holiday"]]; })().map(([c, k, l]) => (
          <span key={l} className="inline-flex items-center gap-1"><span className={`inline-flex items-center justify-center min-w-[26px] h-5 px-1 rounded text-[10px] font-semibold ${KIND_STYLE[k]}`}>{c}</span>{l}</span>
        ))}
        <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-violet-500" />changed by HR</span>
        <span className="inline-flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-orange-500" />automatic CL / LOP</span>
      </div>

      {loading && !data ? <Spinner /> : !data?.rows?.length ? <Empty icon={CalendarClock} title="Nobody here" text="No active employees match." /> : (
        <div className="bg-white border border-slate-200/80 rounded-xl overflow-auto max-h-[70vh]">
          <table className="text-xs border-separate border-spacing-0">
            <thead className="sticky top-0 z-20 bg-white">
              <tr>
                <th className="sticky left-0 z-30 bg-white text-left px-3 py-2 font-semibold text-slate-600 border-b border-slate-200 min-w-[200px]">Employee</th>
                {data.days.map((d) => {
                  const on = selDays.includes(d.d);
                  return (
                    <th key={d.d} onClick={() => select && pick(selDays, setSelDays, d.d)} title={d.holiday || ""} className={`px-0.5 py-1 border-b border-slate-200 font-medium text-center min-w-[34px] ${select ? "cursor-pointer" : ""} ${on ? "bg-indigo-600 text-white" : d.holiday ? "text-rose-500" : d.dow === 0 ? "text-slate-400" : "text-slate-600"} ${d.d === today() ? "ring-2 ring-inset ring-indigo-400" : ""}`}>
                      <div>{Number(d.d.slice(8))}</div><div className="text-[9px] opacity-70">{DOW[d.dow]}</div>
                    </th>
                  );
                })}
                {["P", "HD", "Leave", "LOP", "Late", `${data.useTypeLabel?.split(" ").map((w) => w[0]).join("") || "CL"} left`].map((h) => <th key={h} className="px-2 py-2 border-b border-slate-200 font-semibold text-slate-600 whitespace-nowrap">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r._id} className="hover:bg-slate-50/60">
                  <td className="sticky left-0 z-10 bg-white px-3 py-1.5 border-b border-slate-100">
                    <span className="flex items-center gap-2">
                      {select && <input type="checkbox" checked={selPeople.includes(r._id)} onChange={() => pick(selPeople, setSelPeople, r._id)} />}
                      <Avatar person={{ First_Name: r.Name, Image: r.Image }} size={24} />
                      <span className="min-w-0"><span className="block font-medium text-slate-800 truncate max-w-[150px]">{r.Name}</span><span className="block text-[10px] text-slate-400 truncate max-w-[150px]">{r.Designation || r.Code || ""}</span></span>
                    </span>
                  </td>
                  {data.days.map((d) => {
                    const c = r.cells[d.d] || {};
                    return (
                      <td key={d.d} className="px-0.5 py-1 border-b border-slate-100 text-center">
                        <button type="button" disabled={!canEdit || c.k === "na"} onClick={() => setEdit({ row: r, d: d.d, cell: c })}
                          title={[c.in && `In ${c.in}`, c.out && `Out ${c.out}`, c.late && "Late", c.note].filter(Boolean).join(" · ")}
                          className={`relative inline-flex items-center justify-center w-[30px] h-6 rounded text-[10px] font-semibold ${KIND_STYLE[c.k] || KIND_STYLE.future} ${canEdit && c.k !== "na" ? "hover:ring-2 hover:ring-indigo-400 cursor-pointer" : "cursor-default"}`}>
                          {c.c}
                          {c.hr && <span className="absolute -top-0.5 -right-0.5 w-1.5 h-1.5 rounded-full bg-violet-500" />}
                          {c.auto && <span className="absolute -top-0.5 -left-0.5 w-1.5 h-1.5 rounded-full bg-orange-500" />}
                          {c.late && <span className="absolute bottom-0 left-1/2 -translate-x-1/2 w-3 h-0.5 rounded bg-amber-500" />}
                        </button>
                      </td>
                    );
                  })}
                  <td className="px-2 text-center border-b border-slate-100 font-semibold text-emerald-700">{r.totals.P}</td>
                  <td className="px-2 text-center border-b border-slate-100 text-amber-700">{r.totals.HD}</td>
                  <td className="px-2 text-center border-b border-slate-100 text-sky-700">{r.totals.L}</td>
                  <td className="px-2 text-center border-b border-slate-100 text-rose-700">{r.totals.LOP + r.totals.A}</td>
                  <td className="px-2 text-center border-b border-slate-100 text-slate-600">{r.totals.late}</td>
                  <td className="px-2 text-center border-b border-slate-100 font-semibold">{r.balance ?? "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {edit && <DayDialog target={edit} data={data} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
      {fill && <FillDialog month={month} onClose={() => setFill(false)} onDone={() => { setFill(false); load(); }} />}
      {bulk && <DayDialog bulk={{ employees: selPeople, dates: selDays, names: data.rows.filter((r) => selPeople.includes(r._id)).map((r) => r.Name) }} data={data} onClose={() => setBulk(false)} onSaved={() => { setBulk(false); setSelect(false); setSelPeople([]); setSelDays([]); load(); }} />}
    </div>
  );
}

// fill every unmarked working day in a range — e.g. the days before the attendance system started
function FillDialog({ month, onClose, onDone }) {
  const yesterday = shiftDay(today(), -1);
  const end = `${month}-31` > yesterday ? yesterday : new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0).toLocaleDateString("en-CA");
  const [f, setF] = useState({ from: `${month}-01`, to: end, status: "present", checkIn: "", checkOut: "", note: "" });
  const [prev, setPrev] = useState(null);
  const [busy, setBusy] = useState(false);
  const set = (k) => (e) => { setPrev(null); setF((x) => ({ ...x, [k]: e.target.value })); };
  const body = () => ({ ...f, checkIn: f.checkIn || undefined, checkOut: f.checkOut || undefined });
  const run = async (dry) => {
    setBusy(true);
    try {
      const res = f.status === "auto" ? await acApi.absences({ from: f.from, to: f.to, dry }) : await acApi.fill({ ...body(), dry });
      if (dry) setPrev(res); else { toast.success(res.message); if (res.errors?.length) toast.error(res.errors.slice(0, 3).map((e) => e.message).join("\n")); onDone(); }
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const OPTS = [["present", "Present"], ["wfh", "Work from home"], ["absent", "Absent (LOP)"], ["auto", "Use leave balance, else LOP"]];
  return (
    <Modal open onClose={onClose} title="Fill empty days" width="max-w-3xl"
      footer={<><Btn variant="light" onClick={onClose}>Cancel</Btn><Btn variant="light" loading={busy} onClick={() => run(true)}>Preview</Btn><Btn icon={Save} loading={busy} disabled={!prev} onClick={() => run(false)}>Fill {prev?.rows?.length ?? ""} day(s)</Btn></>}>
      <div className="space-y-4">
        <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2.5">Only <b>working days with nothing marked</b> are filled — days with a check-in, a leave, a week off or a holiday are left as they are. Use it for the days before your attendance system started, then change the few people who were absent with a click on their day.</p>
        <div className="flex flex-wrap gap-1.5">{OPTS.map(([v, l]) => <button key={v} type="button" onClick={() => { setPrev(null); setF((x) => ({ ...x, status: v })); }} className={`px-3 py-1.5 rounded-lg text-sm border ${f.status === v ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`}>{l}</button>)}</div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="From"><input type="date" className={inputCls} value={f.from} max={yesterday} onChange={set("from")} /></Field>
          <Field label="To"><input type="date" className={inputCls} value={f.to} max={yesterday} onChange={set("to")} /></Field>
          {["present", "wfh"].includes(f.status) && <>
            <Field label="Check-in time (optional)"><input type="time" className={inputCls} value={f.checkIn} onChange={set("checkIn")} /></Field>
            <Field label="Check-out time (optional)"><input type="time" className={inputCls} value={f.checkOut} onChange={set("checkOut")} /></Field>
          </>}
          {f.status !== "auto" && <div className="col-span-2"><Field label="Reason (optional)"><input className={inputCls} value={f.note} onChange={set("note")} placeholder="Before attendance tracking started" /></Field></div>}
        </div>
        {prev && <><p className="text-sm text-slate-700">{prev.message}</p><PreviewTable result={prev} /></>}
      </div>
    </Modal>
  );
}

const CHOICES = [
  ["present", "Present"], ["wfh", "Work from home"], ["on-duty", "On duty"], ["half-day", "Half day"],
  ["leave", "Leave"], ["absent", "Absent (LOP)"], ["week-off", "Week off"], ["holiday", "Holiday"], ["clear", "Clear (not marked)"],
];

function DayDialog({ target, bulk, data, initialStatus, onClose, onSaved }) {
  const [f, setF] = useState({ status: initialStatus || "present", leaveType: data.useType || "casual", half: false, checkIn: "", checkOut: "", note: "" });
  const [hist, setHist] = useState(null);
  const [saving, setSaving] = useState(false);
  useEffect(() => {
    if (!target) return;
    setF((x) => ({ ...x, checkIn: target.cell?.in || "", checkOut: target.cell?.out || "" }));
    acApi.day(target.row._id, target.d).then(setHist).catch(() => setHist({}));
  }, [target]);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e?.target ? (e.target.type === "checkbox" ? e.target.checked : e.target.value) : e }));
  const withTimes = ["present", "wfh", "on-duty", "half-day"].includes(f.status);

  const save = async (force = false) => {
    setSaving(true);
    try {
      const body = { ...f, checkIn: withTimes ? f.checkIn || undefined : undefined, checkOut: withTimes ? f.checkOut || undefined : undefined, force };
      const r = bulk ? await acApi.bulk({ ...body, employees: bulk.employees, dates: bulk.dates }) : await acApi.setDay({ ...body, employee: target.row._id, date: target.d });
      toast.success(r.message);
      if (r.errors?.length) toast.error(r.errors.slice(0, 3).map((e) => `${e.date}: ${e.message}`).join("\n"));
      onSaved();
    } catch (e) {
      if (e?.response?.data?.needForce && window.confirm(`${errMsg(e)}\n\nSave it anyway (balance goes below zero)?`)) { setSaving(false); return save(true); }
      toast.error(errMsg(e));
    } finally { setSaving(false); }
  };

  const title = bulk ? `Change ${bulk.dates.length} day(s) for ${bulk.employees.length} people` : `${target.row.Name} · ${fmtDate(`${target.d}T12:00:00`)}`;
  return (
    <Modal open onClose={onClose} title={title} width="max-w-2xl" footer={<><Btn variant="light" onClick={onClose}>Cancel</Btn><Btn icon={Save} loading={saving} onClick={() => save(false)}>Save</Btn></>}>
      <div className="space-y-4">
        {bulk && <p className="text-xs text-slate-500">{bulk.names.slice(0, 8).join(", ")}{bulk.names.length > 8 ? ` +${bulk.names.length - 8}` : ""} · {bulk.dates.map((d) => Number(d.slice(8))).join(", ")}</p>}
        {!bulk && target.cell?.c && (
          <p className="text-sm text-slate-600">Now: <b>{target.cell.c}</b>{target.cell.in ? ` · in ${target.cell.in}` : ""}{target.cell.out ? ` · out ${target.cell.out}` : ""}{target.cell.note ? ` · ${target.cell.note}` : ""}</p>
        )}
        <div className="flex flex-wrap gap-1.5">
          {CHOICES.map(([v, l]) => <button key={v} type="button" onClick={() => setF((x) => ({ ...x, status: v }))} className={`px-3 py-1.5 rounded-lg text-sm border ${f.status === v ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"}`}>{l}</button>)}
        </div>
        {withTimes && (
          <div className="grid grid-cols-2 gap-3">
            <Field label="Check-in time" hint="e.g. forgot to check in → enter the real time"><input type="time" className={inputCls} value={f.checkIn} onChange={set("checkIn")} /></Field>
            <Field label="Check-out time"><input type="time" className={inputCls} value={f.checkOut} onChange={set("checkOut")} /></Field>
          </div>
        )}
        {f.status === "leave" && (
          <div className="grid grid-cols-2 gap-3 items-end">
            <Field label="Leave type"><select className={inputCls} value={f.leaveType} onChange={set("leaveType")}>{(data.types || []).map((t) => <option key={t.Value} value={t.Value}>{t.Label}</option>)}</select></Field>
            <label className="text-sm inline-flex items-center gap-2 pb-2"><input type="checkbox" checked={f.half} onChange={set("half")} />Half day (other half worked)</label>
          </div>
        )}
        <Field label="Reason (optional)" hint="Shown in the history and to the employee"><input className={inputCls} value={f.note} onChange={set("note")} placeholder="Was in office, phone battery dead" /></Field>
        {!bulk && hist?.attendance?.overrides?.length > 0 && (
          <div>
            <p className="text-xs font-semibold text-slate-500 uppercase mb-1 flex items-center gap-1"><History className="w-3.5 h-3.5" />History</p>
            <div className="space-y-1 max-h-40 overflow-y-auto">
              {[...hist.attendance.overrides].reverse().map((o, i) => <p key={i} className="text-xs text-slate-600"><b>{o.by?.Name}</b> · {o.from} → {o.to} · {o.reason} · <span className="text-slate-400">{new Date(o.at).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</span></p>)}
            </div>
          </div>
        )}
        {!bulk && hist?.leaves?.length > 0 && <p className="text-xs text-slate-500">Leaves on this day: {hist.leaves.map((l) => `${l.Type} (${l.Status}${l.Source && l.Source !== "employee" ? `, ${l.Source}` : ""})`).join(", ")}</p>}
      </div>
    </Modal>
  );
}

// ═══════════════════════ leave balances (like the HR sheet) ═══════════════════════
function Balances({ onPerson }) {
  const [year, setYear] = useState(null); // null = the current leave year (server decides: Jan–Dec, Apr–Mar …)
  const [data, setData] = useState(null);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("name");
  const [tv, setTv] = useState(null);
  const [imp, setImp] = useState(false);
  const load = useCallback(async () => { try { setData(await acApi.balances(year || undefined)); } catch (e) { toast.error(errMsg(e)); } }, [year]);
  useEffect(() => { setData(null); load(); }, [load]);
  const type = data?.types?.find((t) => t.Value === tv) || data?.types?.[0];
  const yl = (n) => (data?.yearStartMonth > 1 ? `${n}-${String(n + 1).slice(2)}` : String(n));
  const rows = useMemo(() => {
    const r = (data?.rows || []).filter((x) => `${x.First_Name} ${x.Last_Name || ""} ${x.Employee_Code || ""}`.toLowerCase().includes(q.toLowerCase()))
      .map((x) => ({ ...x, b: x.balances?.[type?.Value] || {} }));
    if (sort === "pending") r.sort((a, b) => (a.b.remaining ?? 0) - (b.b.remaining ?? 0));
    if (sort === "taken") r.sort((a, b) => (b.b.used ?? 0) - (a.b.used ?? 0));
    return r;
  }, [data, q, sort, type]);
  const sum = (k) => Math.round(rows.reduce((n, r) => n + (Number(r.b[k]) || 0), 0) * 100) / 100;
  const csv = () => {
    const lines = [["Employee Name", "Total Leave", "Leave Taken", "Pending Leave", "Carried In", "Waiting Approval"], ...rows.map((r) => [`${r.First_Name} ${r.Last_Name || ""}`.trim(), r.b.allowance ?? 0, r.b.used ?? 0, r.b.remaining ?? 0, r.b.carried ?? 0, r.b.pending ?? 0])];
    const blob = new Blob([lines.map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\n")], { type: "text/csv" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `leave-details-${type?.Value || "leave"}-${data.yearLabel || data.year}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };
  if (!data) return <Spinner />;
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2 items-center">
        <select className={`${inputCls} !w-auto`} value={data.year} onChange={(e) => setYear(Number(e.target.value))}>{[-1, 0, 1].map((n) => { const y = data.currentYear + n; return <option key={y} value={y}>{yl(y)}</option>; })}</select>
        {data.types.length > 1 && <div className="inline-flex rounded-lg border border-slate-200 bg-white p-0.5">{data.types.map((t) => <button key={t.Value} type="button" onClick={() => setTv(t.Value)} className={`px-2.5 py-1 rounded-md text-sm ${t.Value === type?.Value ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>{t.Label}</button>)}</div>}
        <div className="relative w-56"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a person…" className={`${inputCls} pl-9`} /></div>
        <select className={`${inputCls} !w-auto`} value={sort} onChange={(e) => setSort(e.target.value)}><option value="name">Sort: name</option><option value="pending">Sort: least pending</option><option value="taken">Sort: most taken</option></select>
        <div className="flex-1" />
        {data.canApprove && <Btn variant="light" icon={Upload} onClick={() => setImp(true)}>Import opening balances</Btn>}
        <Btn variant="light" icon={Download} onClick={csv}>Download</Btn>
      </div>
      {!type ? <Empty icon={Wallet} title="No leave type is given" text="Set up your leave types in Settings." /> : (
        <Panel bodyClass="p-0">
          <div className="px-4 py-2.5 border-b border-slate-100 text-xs text-slate-500">
            <b className="text-slate-700">{type.Label}</b> · {type.rule?.Accrual === "monthly" ? `${type.rule.PerMonth} every month${type.rule.CarryForward ? ", unused days carried forward" : ""}` : type.rule?.Accrual === "yearly" ? `${type.rule.PerYear} a year` : "fixed per year"} · click a person to see their calendar and history
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-slate-500 border-b border-slate-100 bg-slate-50/60">
                <th className="px-4 py-2.5 font-semibold">Employee name</th>
                <th className="px-3 py-2.5 font-semibold text-center">Total leave</th>
                <th className="px-3 py-2.5 font-semibold text-center">Leave taken</th>
                <th className="px-3 py-2.5 font-semibold text-center">Pending leave</th>
                <th className="px-3 py-2.5 font-medium text-center">Carried in</th>
                <th className="px-3 py-2.5 font-medium text-center">Waiting approval</th>
                <th className="px-3 py-2.5 font-medium w-40">Used</th>
              </tr></thead>
              <tbody>
                {rows.map((r) => { const b = r.b; const pct = b.allowance ? Math.min(100, Math.round(((b.used || 0) / b.allowance) * 100)) : 0; return (
                  <tr key={r._id} className="border-b border-slate-50 hover:bg-indigo-50/40 cursor-pointer" onClick={() => onPerson(r)}>
                    <td className="px-4 py-2"><span className="inline-flex items-center gap-2"><Avatar person={r} size={26} /><span className="font-medium text-slate-800">{r.First_Name} {r.Last_Name || ""}</span></span></td>
                    <td className="px-3 py-2 text-center font-semibold text-slate-800">{b.allowance ?? 0}</td>
                    <td className="px-3 py-2 text-center text-rose-700">{b.used ?? 0}</td>
                    <td className="px-3 py-2 text-center"><span className={`inline-block min-w-[36px] px-2 py-0.5 rounded-full font-bold ${b.remaining < 0 ? "bg-rose-100 text-rose-700" : b.remaining <= 1 ? "bg-amber-100 text-amber-800" : "bg-emerald-100 text-emerald-800"}`}>{b.remaining ?? 0}</span></td>
                    <td className="px-3 py-2 text-center text-slate-500">{b.carried || "—"}</td>
                    <td className="px-3 py-2 text-center text-amber-600">{b.pending || "—"}</td>
                    <td className="px-3 py-2"><div className="h-1.5 bg-slate-100 rounded-full"><div className={`h-1.5 rounded-full ${pct >= 90 ? "bg-rose-500" : pct >= 60 ? "bg-amber-500" : "bg-emerald-500"}`} style={{ width: `${pct}%` }} /></div></td>
                  </tr>
                ); })}
              </tbody>
              <tfoot><tr className="bg-slate-50 font-semibold text-slate-700"><td className="px-4 py-2">{rows.length} people</td><td className="px-3 py-2 text-center">{sum("allowance")}</td><td className="px-3 py-2 text-center">{sum("used")}</td><td className="px-3 py-2 text-center">{sum("remaining")}</td><td className="px-3 py-2 text-center">{sum("carried")}</td><td className="px-3 py-2 text-center">{sum("pending")}</td><td /></tr></tfoot>
            </table>
          </div>
        </Panel>
      )}
      {imp && <ImportOpening year={data.year} yearLabel={data.yearLabel} yearStartMonth={data.yearStartMonth || 1} people={data.rows} type={type?.Value || "casual"} typeLabel={type?.Label || "Leave"} onClose={() => setImp(false)} onDone={() => { setImp(false); load(); }} />}
    </div>
  );
}

const toks = (s) => String(s || "").toLowerCase().split(/[^a-z]+/).filter((t) => t.length >= 2);
const matchPerson = (name, people) => {
  const a = toks(name); let best = null; let score = 0; let tie = false;
  for (const p of people) {
    const b = toks(`${p.First_Name} ${p.Last_Name || ""}`);
    let s = 0;
    for (const x of a) for (const y of b) { if (x === y) s += x.length >= 3 ? 3 : 1; else if (x.length >= 4 && y.length >= 4 && (x.startsWith(y) || y.startsWith(x))) s += 2; }
    if (s > score) { best = p; score = s; tie = false; } else if (s && s === score) tie = true;
  }
  return score >= 3 && !tie ? best?._id : "";
};

function ImportOpening({ year, yearLabel, yearStartMonth, people, type, typeLabel, onClose, onDone }) {
  const lastMonth = yearStartMonth === 1 ? `${year}-12` : `${year + 1}-${String(yearStartMonth - 1).padStart(2, "0")}`;
  const [text, setText] = useState("");
  const [coverTo, setCoverTo] = useState(lastMonth);
  const readFile = (f) => { if (!f) return; const rd = new FileReader(); rd.onload = () => setText(String(rd.result || "")); rd.readAsText(f); };
  const [rows, setRows] = useState([]);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  useEffect(() => {
    setPreview(null);
    setRows(text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((l) => {
      const parts = l.split(/\t|,|\s{2,}|\s+(?=\d)/).map((x) => x.trim()).filter(Boolean);
      const nums = parts.filter((x) => /^\d+(\.\d+)?$/.test(x)).map(Number);
      const name = parts.filter((x) => !/^\d+(\.\d+)?$/.test(x)).join(" ");
      return { name, total: nums[0] ?? 0, taken: nums[1] ?? 0, employee: matchPerson(name, people) };
    }).filter((r) => r.name && !/employee name/i.test(r.name)));
  }, [text, people]);
  const setRow = (i, patch) => { setPreview(null); setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r))); };
  const matched = rows.filter((r) => r.employee);
  const run = async (dry) => {
    setBusy(true);
    try {
      const r = await acApi.opening({ year, type, coverTo, dry, rows: matched.map(({ employee, total, taken }) => ({ employee, total, taken })) });
      if (dry) setPreview(r.rows); else { toast.success(r.message); onDone(); }
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  const P = preview ? Object.fromEntries(preview.map((p) => [p.employee, p])) : {};
  return (
    <Modal open onClose={onClose} title={`Opening ${typeLabel} balances · ${yearLabel || year}`} width="max-w-4xl"
      footer={<><Btn variant="light" onClick={onClose}>Cancel</Btn><Btn variant="light" loading={busy} disabled={!matched.length} onClick={() => run(true)}>Check</Btn><Btn icon={Save} loading={busy} disabled={!preview} onClick={() => run(false)}>Save {matched.length} people</Btn></>}>
      <div className="space-y-3">
        <p className="text-xs text-slate-600 bg-slate-50 rounded-lg p-2.5">Paste the sheet (<b>name · total · taken</b>, one person per line). <b>Total</b> replaces the monthly credits up to the month below, so nothing is counted twice. <b>Taken</b> is reduced by any leave already recorded in the dashboard. Pending = Total − Taken. Running it again replaces the earlier import.</p>
        <div className="grid grid-cols-1 md:grid-cols-[1fr_200px] gap-3">
          <div className="space-y-1.5">
            <textarea rows={5} className={`${inputCls} font-mono text-xs`} value={text} onChange={(e) => setText(e.target.value)} placeholder={"Employee name, total, taken\nAsha Kumar, 12, 4"} />
            <label className="text-xs text-indigo-600 cursor-pointer inline-flex items-center gap-1"><Upload className="w-3.5 h-3.5" />or choose a .csv / .txt file<input type="file" accept=".csv,.txt,.tsv" className="hidden" onChange={(e) => readFile(e.target.files?.[0])} /></label>
          </div>
          <Field label="Total covers months up to" hint="From the next month the normal +1 CL a month continues"><input type="month" className={inputCls} value={coverTo} onChange={(e) => { setCoverTo(e.target.value); setPreview(null); }} /></Field>
        </div>
        <div className="border border-slate-100 rounded-lg max-h-[45vh] overflow-auto">
          <table className="w-full text-xs">
            <thead className="bg-slate-50 sticky top-0"><tr className="text-left text-slate-600"><th className="px-2 py-1.5">From the sheet</th><th className="px-2 py-1.5">Dashboard employee</th><th className="px-2 py-1.5 w-20">Total</th><th className="px-2 py-1.5 w-20">Taken</th><th className="px-2 py-1.5">Pending</th>{preview && <th className="px-2 py-1.5">Already in dashboard</th>}</tr></thead>
            <tbody>
              {rows.map((r, i) => (
                <tr key={i} className={`border-t border-slate-50 ${r.employee ? "" : "bg-amber-50"}`}>
                  <td className="px-2 py-1 font-medium">{r.name}</td>
                  <td className="px-2 py-1"><select className={`${inputCls} !py-1 !text-xs`} value={r.employee} onChange={(e) => setRow(i, { employee: e.target.value })}><option value="">— skip / not found —</option>{people.map((p) => <option key={p._id} value={p._id}>{p.First_Name} {p.Last_Name || ""}</option>)}</select></td>
                  <td className="px-2 py-1"><input type="number" step="0.5" min="0" className={`${inputCls} !py-1 !text-xs`} value={r.total} onChange={(e) => setRow(i, { total: e.target.value })} /></td>
                  <td className="px-2 py-1"><input type="number" step="0.5" min="0" className={`${inputCls} !py-1 !text-xs`} value={r.taken} onChange={(e) => setRow(i, { taken: e.target.value })} /></td>
                  <td className="px-2 py-1 font-semibold">{Math.round((Number(r.total) - Number(r.taken)) * 100) / 100}</td>
                  {preview && <td className="px-2 py-1 text-slate-500">{P[r.employee] ? `${P[r.employee].inDashboard} (adds ${P[r.employee].deductedBefore} more taken)` : "—"}</td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-xs text-slate-500">{matched.length} of {rows.length} matched{rows.length - matched.length ? " — pick the right employee for the yellow rows or leave them skipped" : ""}.{preview ? " Checked — press Save." : ""}</p>
      </div>
    </Modal>
  );
}

const KIND_LABEL = { accrual: "Monthly credit", carry_forward: "Carried forward", adjust: "Adjusted by HR", opening: "Opening balance", lapse: "Lapsed" };

function LedgerBody({ person, year, types, canAdjust, onChanged }) {
  const [data, setData] = useState(null);
  const [f, setF] = useState({ type: types?.[0]?.Value || "casual", days: 1, note: "", opening: false });
  const [saving, setSaving] = useState(false);
  const load = useCallback(() => acApi.ledger(person._id, year).then(setData).catch((e) => toast.error(errMsg(e))), [person._id, year]);
  useEffect(() => { load(); }, [load]);
  const save = async (sign) => {
    setSaving(true);
    try { await acApi.adjust({ employee: person._id, type: f.type, days: sign * Math.abs(Number(f.days) || 0), note: f.note, year, opening: f.opening }); toast.success("Balance updated"); onChanged?.(); }
    catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };
  if (!data) return <Spinner />;
  const ledger = data.ledger.filter((l) => l.Days !== 0);
  const items = [...ledger.map((l) => ({ k: `l${l._id}`, at: l.Period || "", days: l.Days, what: KIND_LABEL[l.Kind] || l.Kind, note: l.Note, by: l.By?.Name })),
    ...data.leaves.map((l) => ({ k: `v${l._id}`, at: String(l.From).slice(0, 10), days: -l.Days, what: `${l.Type.toUpperCase()} leave${l.Status === "Pending" ? " (waiting)" : ""}`, note: `${fmtDate(l.From)}${String(l.From) !== String(l.To) ? ` → ${fmtDate(l.To)}` : ""}${l.Reason ? ` · ${l.Reason}` : ""}`, src: l.Source }))]
    .sort((a, b) => String(b.at).localeCompare(String(a.at)));
  return (
    <div className="space-y-3">
      {canAdjust && (
        <div className="rounded-lg border border-slate-200 p-3 grid grid-cols-1 md:grid-cols-[90px_2fr_auto] gap-2 items-end">
          <Field label="Days"><input type="number" step="0.5" min="0.5" className={inputCls} value={f.days} onChange={(e) => setF({ ...f, days: e.target.value })} /></Field>
          <Field label="Reason (optional)"><input className={inputCls} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} placeholder="Extra CL for working on Sunday" /></Field>
          <div className="flex gap-1.5"><Btn icon={Plus} loading={saving} onClick={() => save(1)}>Add</Btn><Btn variant="light" icon={Minus} loading={saving} onClick={() => save(-1)}>Deduct</Btn></div>
          <label className="md:col-span-3 text-xs text-slate-600 inline-flex items-center gap-1.5"><input type="checkbox" checked={f.opening} onChange={(e) => setF({ ...f, opening: e.target.checked })} />Opening balance (brought over from before the dashboard)</label>
        </div>
      )}
      {!items.length ? <p className="text-sm text-slate-400">Nothing yet for {year}.</p> : (
        <div className="divide-y divide-slate-50 border border-slate-100 rounded-lg max-h-80 overflow-y-auto">
          {items.map((i) => (
            <div key={i.k} className="flex items-center gap-3 px-3 py-1.5 text-sm">
              <span className={`w-12 text-right font-semibold ${i.days < 0 ? "text-rose-600" : "text-emerald-700"}`}>{i.days > 0 ? "+" : ""}{i.days}</span>
              <span className="w-36 text-slate-700">{i.what}</span>
              <span className="flex-1 text-slate-500 truncate">{i.note || ""}</span>
              {i.src && i.src !== "employee" && <Chip color={i.src === "auto-absence" ? "#ea580c" : "#7c3aed"}>{i.src === "auto-absence" ? "auto" : "HR"}</Chip>}
              {i.by && <span className="text-xs text-slate-400">{i.by}</span>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ═══════════════════════ settings (every company sets its own policy) ═══════════════════════
const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const CODE_NAMES = { present: "Present", wfh: "Work from home", "on-duty": "On duty", "half-day": "Half day", absent: "Absent", "week-off": "Week off", holiday: "Holiday", lop: "Loss of pay", missing: "No check-in", pending: "Request waiting" };
const NEW_RULE = (v) => ({ Type: v, Accrual: "disabled", PerMonth: 1, PerQuarter: 3, PerYear: 12, CarryForward: false, MaxCarry: 0, MaxBalance: 0, ProbationMonths: 0, JoinCutoffDay: 15, BlockOverBalance: false, AllowHalfDay: true, Departments: [] });
const TEMPLATES = [
  { key: "monthly1", title: "1 leave every month, fresh each year", text: "Casual Leave +1 on the 1st of each month. Unused days add up during the year; every new year starts from zero. No other paid leave.",
    build: (types) => types.map((t) => (t.Value === "casual" ? { ...NEW_RULE(t.Value), Accrual: "monthly", PerMonth: 1, CarryForward: false } : NEW_RULE(t.Value))), order: ["casual"] },
  { key: "india", title: "CL + SL yearly, EL monthly", text: "Casual 12 and Sick 12 given each year (not carried). Earned 1.25 a month, carried up to 30. Common in Indian companies.",
    build: (types) => types.map((t) => ({ ...NEW_RULE(t.Value), ...(t.Value === "casual" ? { Accrual: "yearly", PerYear: 12 } : t.Value === "sick" ? { Accrual: "yearly", PerYear: 12, BlockOverBalance: true } : t.Value === "earned" ? { Accrual: "monthly", PerMonth: 1.25, CarryForward: true, MaxCarry: 30, ProbationMonths: 6 } : {}) })), order: ["casual", "earned"] },
  { key: "quarter", title: "Leave every quarter", text: "Casual Leave +3 at the start of every quarter, carried forward, capped at 12.",
    build: (types) => types.map((t) => (t.Value === "casual" ? { ...NEW_RULE(t.Value), Accrual: "quarterly", PerQuarter: 3, CarryForward: true, MaxBalance: 12 } : NEW_RULE(t.Value))), order: ["casual"] },
  { key: "fixed", title: "Fixed days per year", text: "Every leave type gets the yearly days set in Dropdown Masters. Nothing is credited monthly.",
    build: (types) => types.map((t) => ({ ...NEW_RULE(t.Value), Accrual: "none" })), order: ["casual"] },
];

function Rules() {
  const [data, setData] = useState(null);
  const [r, setR] = useState(null);
  const [lt, setLt] = useState([]); // leave types being edited
  const [saving, setSaving] = useState(false);
  const [tool, setTool] = useState(null);
  const [depFor, setDepFor] = useState(null);
  const load = useCallback(async () => {
    try {
      const d = await acApi.rules(); setData(d);
      setR({ ...JSON.parse(JSON.stringify(d.rules)), Codes: d.codes, AutoAbsence: { ...d.rules.AutoAbsence, UseOrder: d.useOrder } });
      setLt((d.allTypes || d.types).filter((t) => t.Value !== "lop").map((t) => ({ Value: t.Value, Label: t.Label, Code: t.Meta?.code || "", Color: t.Color || "#0ea5e9", Active: t.Status !== "Inactive" })));
    } catch (e) { toast.error(errMsg(e)); }
  }, []);
  useEffect(() => { load(); }, [load]);
  if (!r) return <Spinner />;
  const types = (data.types || []).filter((t) => t.Value !== "lop");
  const ruleOf = (v) => ({ ...NEW_RULE(v), ...(r.Types.find((t) => t.Type === v) || { Accrual: "none" }) });
  const setRule = (v, patch) => setR((x) => ({ ...x, Types: [...x.Types.filter((t) => t.Type !== v), { ...ruleOf(v), ...patch }] }));
  const A = r.AutoAbsence || {};
  const setA = (patch) => setR((x) => ({ ...x, AutoAbsence: { ...x.AutoAbsence, ...patch } }));
  const order = (A.UseOrder || []).filter((v) => types.some((t) => t.Value === v));
  const given = types.filter((t) => ruleOf(t.Value).Accrual !== "disabled");
  const move = (v, n) => { const o = [...order]; const i = o.indexOf(v); const j = i + n; if (j < 0 || j >= o.length) return; [o[i], o[j]] = [o[j], o[i]]; setA({ UseOrder: o }); };
  const save = async () => {
    setSaving(true);
    try { await acApi.saveRules({ Types: types.map((t) => ruleOf(t.Value)), YearEndAuto: r.YearEndAuto, YearStartMonth: r.YearStartMonth || 1, Codes: r.Codes, AutoAbsence: { ...r.AutoAbsence, UseOrder: order } }); toast.success("Settings saved"); load(); }
    catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };
  const saveTypes = async () => {
    try { await acApi.saveLeaveTypes(lt); toast.success("Leave types saved"); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const applyTemplate = (tp) => { setR((x) => ({ ...x, Types: tp.build(types), AutoAbsence: { ...x.AutoAbsence, UseOrder: tp.order.filter((v) => types.some((t) => t.Value === v)) } })); toast.success(`"${tp.title}" filled in — check it and press Save`); };
  const y = data.currentYear || new Date().getFullYear();
  const ys = r.YearStartMonth || 1;
  const ylabel = (n) => (ys === 1 ? String(n) : `${n}-${String(n + 1).slice(2)}`);
  const SaveBtn = <Btn icon={Save} loading={saving} onClick={save}>Save settings</Btn>;

  return (
    <div className="space-y-4">
      {!r.Configured && <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex items-center gap-2"><AlertTriangle className="w-4 h-4 shrink-0" />Your leave policy is not set up yet. Pick a starting template below (or fill the cards yourself) and press <b>Save settings</b>. Nothing is credited or processed automatically until then.</div>}

      <Panel title="Start from a template" icon={Wand2}>
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {TEMPLATES.map((tp) => (
            <button key={tp.key} type="button" onClick={() => applyTemplate(tp)} className="text-left border border-slate-200 rounded-xl p-3 hover:border-indigo-400 hover:bg-indigo-50/40">
              <p className="font-semibold text-sm text-slate-900">{tp.title}</p><p className="text-xs text-slate-500 mt-1">{tp.text}</p>
            </button>
          ))}
        </div>
        <p className="text-xs text-slate-400 mt-2">A template only fills the form — change anything, then save.</p>
      </Panel>

      <Panel title="Leave year" icon={CalendarClock} action={SaveBtn}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <Field label="Leave year starts in" hint={`This year = ${ylabel(y)}`}><select className={inputCls} value={ys} onChange={(e) => setR({ ...r, YearStartMonth: Number(e.target.value) })}>{MONTHS.map((m, i) => <option key={m} value={i + 1}>{m}{i === 0 ? " (Jan – Dec)" : i === 3 ? " (Apr – Mar, financial year)" : ""}</option>)}</select></Field>
          <label className="md:col-span-2 text-sm inline-flex items-center gap-2 pb-2"><input type="checkbox" checked={!!r.YearEndAuto} onChange={(e) => setR({ ...r, YearEndAuto: e.target.checked })} />At the start of each leave year, carry the remaining balances forward automatically</label>
        </div>
        <p className="text-xs text-slate-500 mt-2">Last credit: {r.LastAccrual || "never"} · last year end: {r.LastYearEnd ? ylabel(r.LastYearEnd) : "never"}.</p>
      </Panel>

      <Panel title="Leave types" icon={Wallet} action={<Btn variant="light" icon={Save} onClick={saveTypes}>Save leave types</Btn>}>
        <div className="space-y-2">
          {lt.map((t, i) => (
            <div key={t.Value || `new${i}`} className="grid grid-cols-[28px_1fr_80px_auto_auto] gap-2 items-center">
              <input type="color" value={t.Color} onChange={(e) => setLt(lt.map((x, j) => (j === i ? { ...x, Color: e.target.value } : x)))} className="w-7 h-7 rounded border border-slate-200" />
              <input className={inputCls} value={t.Label} placeholder="e.g. Maternity Leave" onChange={(e) => setLt(lt.map((x, j) => (j === i ? { ...x, Label: e.target.value } : x)))} />
              <input className={inputCls} value={t.Code} maxLength={4} placeholder="Code" onChange={(e) => setLt(lt.map((x, j) => (j === i ? { ...x, Code: e.target.value.toUpperCase() } : x)))} />
              <label className="text-xs inline-flex items-center gap-1"><input type="checkbox" checked={t.Active} onChange={(e) => setLt(lt.map((x, j) => (j === i ? { ...x, Active: e.target.checked } : x)))} />Active</label>
              {!t.Value ? <button type="button" onClick={() => setLt(lt.filter((_, j) => j !== i))} className="p-1 text-slate-400 hover:text-rose-600"><X className="w-4 h-4" /></button> : <span className="w-6" />}
            </div>
          ))}
          <Btn variant="light" icon={Plus} onClick={() => setLt([...lt, { Value: "", Label: "", Code: "", Color: "#0ea5e9", Active: true }])}>Add leave type</Btn>
          <p className="text-xs text-slate-400">Code is the short letters shown in the register (CL, SL, EL…). Loss of Pay is built in. Save the leave types first, then set how each one is earned below.</p>
        </div>
      </Panel>

      <Panel title="How each leave is earned" icon={Scale} action={SaveBtn}>
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-3">
          {types.map((t) => { const x = ruleOf(t.Value); const off = x.Accrual === "disabled"; const set = (k) => (e) => setRule(t.Value, { [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }); return (
            <div key={t.Value} className={`border rounded-xl p-3 ${off ? "border-slate-200 bg-slate-50/60" : "border-indigo-200"}`}>
              <div className="flex items-center gap-2 mb-2">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: t.Color || "#64748b" }} />
                <p className="font-semibold text-slate-900 flex-1">{t.Label}</p>
                <select className={`${inputCls} !w-auto !py-1`} value={x.Accrual} onChange={set("Accrual")}>
                  <option value="monthly">Every month</option><option value="quarterly">Every quarter</option><option value="yearly">Once a year</option><option value="none">Fixed per year (Dropdown Masters)</option><option value="disabled">Not given</option>
                </select>
              </div>
              {off ? <p className="text-xs text-slate-400">Hidden from balances; employees cannot request it.</p> : (
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 text-sm">
                  {x.Accrual === "monthly" && <Field label="Days a month"><input type="number" step="0.25" min="0" className={inputCls} value={x.PerMonth} onChange={set("PerMonth")} /></Field>}
                  {x.Accrual === "quarterly" && <Field label="Days a quarter"><input type="number" step="0.5" min="0" className={inputCls} value={x.PerQuarter} onChange={set("PerQuarter")} /></Field>}
                  {x.Accrual === "yearly" && <Field label="Days a year"><input type="number" step="0.5" min="0" className={inputCls} value={x.PerYear} onChange={set("PerYear")} /></Field>}
                  {x.Accrual === "none" && <Field label="Days a year"><input disabled className={inputCls} value={t.Meta?.daysPerYear || 0} /></Field>}
                  <Field label="Max balance" hint="0 = no limit"><input type="number" min="0" className={inputCls} value={x.MaxBalance} onChange={set("MaxBalance")} /></Field>
                  <Field label="Probation (months)" hint="No credit before"><input type="number" min="0" max="36" className={inputCls} value={x.ProbationMonths} onChange={set("ProbationMonths")} /></Field>
                  {x.Accrual === "monthly" && <Field label="Joined after day" hint="→ no credit that month"><input type="number" min="1" max="28" className={inputCls} value={x.JoinCutoffDay} onChange={set("JoinCutoffDay")} /></Field>}
                  <Field label="Max carried" hint="0 = all"><input type="number" min="0" className={inputCls} value={x.MaxCarry} onChange={set("MaxCarry")} disabled={!x.CarryForward} /></Field>
                  <div className="col-span-2 sm:col-span-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-700 pt-1">
                    <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={!!x.CarryForward} onChange={set("CarryForward")} />Carry forward to next year</label>
                    <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={x.AllowHalfDay !== false} onChange={set("AllowHalfDay")} />Half day allowed</label>
                    <label className="inline-flex items-center gap-1.5"><input type="checkbox" checked={!!x.BlockOverBalance} onChange={set("BlockOverBalance")} />Stop requests over balance</label>
                    <button type="button" onClick={() => setDepFor(t.Value)} className="text-indigo-600 hover:underline">{x.Departments?.length ? `Only ${x.Departments.length} department(s)` : "All departments"}</button>
                  </div>
                </div>
              )}
            </div>
          ); })}
        </div>
      </Panel>

      <Panel title="Days without check-in" icon={Settings2} action={SaveBtn}>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <label className="md:col-span-3 text-sm inline-flex items-center gap-2 font-medium"><input type="checkbox" checked={!!A.Enabled} onChange={(e) => setA({ Enabled: e.target.checked })} />Handle them automatically every day</label>
          <div className="md:col-span-3">
            <p className="text-xs font-semibold text-slate-500 mb-1.5">Use leave in this order, then Loss of Pay</p>
            <div className="flex flex-wrap items-center gap-1.5">
              {order.map((v, i) => { const t = types.find((z) => z.Value === v); return (
                <span key={v} className="inline-flex items-center gap-1 rounded-lg border border-indigo-200 bg-indigo-50 pl-2 pr-1 py-1 text-sm">
                  <b className="text-indigo-700 mr-1">{i + 1}</b>{t?.Label || v}
                  <button type="button" onClick={() => move(v, -1)} className="px-1 text-slate-500 hover:text-slate-900"><ChevronLeft className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => move(v, 1)} className="px-1 text-slate-500 hover:text-slate-900"><ChevronRight className="w-3.5 h-3.5" /></button>
                  <button type="button" onClick={() => setA({ UseOrder: order.filter((z) => z !== v) })} className="px-1 text-slate-400 hover:text-rose-600"><X className="w-3.5 h-3.5" /></button>
                </span>
              ); })}
              <span className="text-sm text-slate-500">→ LOP</span>
              {given.filter((t) => !order.includes(t.Value)).map((t) => <button key={t.Value} type="button" onClick={() => setA({ UseOrder: [...order, t.Value] })} className="text-xs rounded-lg border border-dashed border-slate-300 px-2 py-1 text-slate-600 hover:border-indigo-400">+ {t.Label}</button>)}
            </div>
          </div>
          <Field label="Process the day at"><input type="time" className={inputCls} value={A.RunAt || "23:30"} onChange={(e) => setA({ RunAt: e.target.value })} /></Field>
          <Field label="Start from" hint="Days before this are never touched"><input type="date" className={inputCls} value={A.StartFrom || ""} onChange={(e) => setA({ StartFrom: e.target.value })} /></Field>
          <div />
          <label className="text-sm inline-flex items-center gap-2"><input type="checkbox" checked={!!A.HalfDayUsesLeave} onChange={(e) => setA({ HalfDayUsesLeave: e.target.checked })} />Half day uses 0.5 leave (else 0.5 LOP)</label>
          <label className="text-sm inline-flex items-center gap-2"><input type="checkbox" checked={A.SkipIfRequestPending !== false} onChange={(e) => setA({ SkipIfRequestPending: e.target.checked })} />Skip if a request is waiting</label>
          <label className="text-sm inline-flex items-center gap-2"><input type="checkbox" checked={A.Notify !== false} onChange={(e) => setA({ Notify: e.target.checked })} />Tell the employee</label>
        </div>
        <p className="text-xs text-slate-600 mt-3 bg-slate-50 rounded-lg p-2.5">On a working day (not a week off, holiday or approved leave) with no check-in, the leave types above are used in order while the person has balance; whatever is left becomes LOP. If HR later marks the day Present, or a leave request is approved, the automatic entry is removed. Week offs come from each person's shift (HR Plus → Shifts); holidays from the Holidays list. Last processed: {A.LastProcessed || "never"}.</p>
      </Panel>

      <Panel title="Register codes" icon={LayoutGrid} action={SaveBtn}>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
          {Object.keys(CODE_NAMES).map((k) => <Field key={k} label={CODE_NAMES[k]}><input maxLength={4} className={inputCls} value={r.Codes?.[k] ?? ""} placeholder={data.defaultCodes?.[k]} onChange={(e) => setR({ ...r, Codes: { ...r.Codes, [k]: e.target.value } })} /></Field>)}
        </div>
        <p className="text-xs text-slate-400 mt-2">Shown in the month register, the calendar and the Excel export. Leave codes come from the leave types above.</p>
      </Panel>

      <Panel title="Tools" icon={PlayCircle}>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
          <ToolCard title="Credit past months" text="Add the earned leave for months already gone so this year's balances are right. Safe to run twice." fields={[["from", "month", `${y}-${String(ys).padStart(2, "0")}`], ["to", "month", thisMonth()]]} run={(v, dry) => acApi.accrual({ ...v, dry })} onDone={setTool} />
          <ToolCard title="Year end — carry forward" text="Moves each person's remaining balance into the next leave year (up to the max carried)." fields={[["year", "number", String(y - 1)]]} run={(v, dry) => acApi.yearEnd({ year: Number(v.year), dry })} onDone={setTool} />
          <ToolCard title="Process days without check-in" text="Use leave / LOP for past working days with no check-in. Preview first." fields={[["from", "date", `${thisMonth()}-01`], ["to", "date", today()]]} run={(v, dry) => acApi.absences({ ...v, dry })} onDone={setTool} />
        </div>
      </Panel>

      {depFor && (
        <Modal open onClose={() => setDepFor(null)} title={`Who gets ${types.find((t) => t.Value === depFor)?.Label}?`} width="max-w-md" footer={<Btn onClick={() => setDepFor(null)}>Done</Btn>}>
          <p className="text-xs text-slate-500 mb-2">Tick none for everyone.</p>
          <div className="space-y-1 max-h-80 overflow-y-auto">
            {(data.departments || []).map((d) => { const on = (ruleOf(depFor).Departments || []).map(String).includes(String(d._id)); return (
              <label key={d._id} className="flex items-center gap-2 text-sm"><input type="checkbox" checked={on} onChange={() => setRule(depFor, { Departments: on ? ruleOf(depFor).Departments.filter((x) => String(x) !== String(d._id)) : [...(ruleOf(depFor).Departments || []), d._id] })} />{d.Name}</label>
            ); })}
            {!data.departments?.length && <p className="text-sm text-slate-400">No departments yet.</p>}
          </div>
        </Modal>
      )}
      {tool && (
        <Modal open onClose={() => setTool(null)} title={tool.title} width="max-w-3xl"
          footer={<><Btn variant="light" onClick={() => setTool(null)}>Close</Btn>{tool.dry && <Btn icon={PlayCircle} onClick={async () => { try { const res = await tool.run(false); toast.success(res.message); setTool(null); load(); } catch (e) { toast.error(errMsg(e)); } }}>Run it now</Btn>}</>}>
          <p className="text-sm text-slate-700 mb-2">{tool.result.message}</p>
          {tool.dry && <p className="text-xs text-amber-700 mb-2 flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" />Preview only — nothing changed yet.</p>}
          <PreviewTable result={tool.result} />
        </Modal>
      )}
    </div>
  );
}

function ToolCard({ title, text, fields, run, onDone }) {
  const [v, setV] = useState(Object.fromEntries(fields.map(([k, , d]) => [k, d])));
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try { const result = await run(v, true); onDone({ title, result, dry: true, run: (dry) => run(v, dry) }); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <div className="border border-slate-200 rounded-xl p-3 flex flex-col gap-2">
      <p className="font-semibold text-slate-900 text-sm">{title}</p>
      <p className="text-xs text-slate-500 flex-1">{text}</p>
      <div className="flex gap-2">{fields.map(([k, type]) => <input key={k} type={type} className={`${inputCls} !py-1.5`} value={v[k]} onChange={(e) => setV({ ...v, [k]: e.target.value })} />)}</div>
      <Btn variant="light" loading={busy} onClick={go}>Preview</Btn>
    </div>
  );
}

function PreviewTable({ result }) {
  const rows = result.rows || result.preview || [];
  if (!rows.length) return <p className="text-sm text-slate-400">Nothing to do.</p>;
  const cols = Object.keys(rows[0]).filter((k) => !["id"].includes(k));
  return (
    <div className="border border-slate-100 rounded-lg max-h-96 overflow-auto">
      <table className="w-full text-xs">
        <thead className="bg-slate-50 sticky top-0"><tr>{cols.map((c) => <th key={c} className="px-2 py-1.5 text-left font-semibold text-slate-600">{c}</th>)}</tr></thead>
        <tbody>{rows.slice(0, 500).map((r, i) => <tr key={i} className="border-t border-slate-50">{cols.map((c) => <td key={c} className="px-2 py-1">{String(r[c] ?? "")}</td>)}</tr>)}</tbody>
      </table>
    </div>
  );
}
