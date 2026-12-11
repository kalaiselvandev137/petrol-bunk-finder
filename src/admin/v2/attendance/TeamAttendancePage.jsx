import React, { useCallback, useEffect, useMemo, useState } from "react";
import { UsersRound, MapPin, ShieldCheck, Search, RefreshCw, Image as ImageIcon } from "lucide-react";
import toast from "react-hot-toast";
import { attendanceApi } from "../../../shared/services/apiv2/api";
import { errMsg, fileUrl } from "../../../shared/services/apiv2/http";
import { useSocketEvent, useSocket } from "../../../shared/context/SocketContext";
import { PageHeader, Btn, Spinner, Empty, Avatar, Modal, fullName, inputCls } from "../common/ui";
import { mapLink } from "./geo";
import CorrectionsPanel from "../hrplus/CorrectionsPanel";
import { useAccess } from "../../../shared/context/AccessContext";

const t = (d) => (d ? new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "—");
const STATE = {
  working: { label: "Working", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200", dot: "bg-emerald-500" },
  checked_out: { label: "Checked out", cls: "bg-slate-100 text-slate-600 ring-slate-200", dot: "bg-slate-400" },
  present: { label: "Present", cls: "bg-emerald-50 text-emerald-700 ring-emerald-200", dot: "bg-emerald-500" },
  half_day: { label: "Half day", cls: "bg-amber-50 text-amber-700 ring-amber-200", dot: "bg-amber-400" },
  on_leave: { label: "On leave", cls: "bg-sky-50 text-sky-700 ring-sky-200", dot: "bg-sky-500" },
  absent: { label: "Absent", cls: "bg-rose-50 text-rose-700 ring-rose-200", dot: "bg-rose-500" },
  not_marked: { label: "Not checked in", cls: "bg-white text-slate-500 ring-slate-200", dot: "bg-slate-300" },
};

export default function TeamAttendancePage() {
  const [date, setDate] = useState(new Date().toLocaleDateString("en-CA"));
  const [data, setData] = useState(null);
  const [filter, setFilter] = useState("all");
  const [q, setQ] = useState("");
  const [view, setView] = useState(null);
  const { online } = useSocket();
  const { can } = useAccess();
  const resetFace = async (p) => {
    if (!window.confirm(`Reset ${fullName(p)}'s face? They will have to enrol again before the next check-in.`)) return;
    try { await attendanceApi.resetFace(p._id); toast.success("Face reset"); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  const load = useCallback(() => attendanceApi.team({ date }).then(setData).catch((e) => toast.error(errMsg(e))), [date]);
  useEffect(() => { load(); }, [load]);
  useSocketEvent("hr:attendance", load);

  const rows = useMemo(() => (data?.rows || []).filter((r) =>
    (filter === "all" || (filter === "late" ? r.record?.late : filter === "outside" ? r.record?.geoStatus === "outside" : r.state === filter)) &&
    fullName(r.person).toLowerCase().includes(q.toLowerCase())), [data, filter, q]);

  if (!data) return <Spinner />;
  const S = data.summary || {};
  const chips = [
    ["all", "Everyone", data.total],
    ["working", "Working", S.working || 0],
    ["checked_out", "Checked out", S.checked_out || 0],
    ["not_marked", "Not in yet", S.not_marked || 0],
    ["on_leave", "On leave", S.on_leave || 0],
    ["late", "Late", S.late || 0],
    ["outside", "Outside office", S.outside || 0],
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={UsersRound}
        title="Team Attendance"
        subtitle={data.scope === "all" ? "Everyone in the company" : "People in the teams you lead and who report to you"}
        actions={<>
          <input type="date" value={date} max={new Date().toLocaleDateString("en-CA")} onChange={(e) => setDate(e.target.value)} className={`${inputCls} w-auto`} />
          <Btn variant="light" icon={RefreshCw} onClick={load}>Refresh</Btn>
        </>}
      />

      <div className="flex flex-wrap gap-2">
        {chips.map(([k, l, n]) => (
          <button key={k} onClick={() => setFilter(k)} className={`px-3.5 py-2 rounded-full text-sm font-medium transition-colors ${filter === k ? "bg-indigo-600 text-white shadow-sm" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50"}`}>
            {l} <span className={`ml-1 ${filter === k ? "text-indigo-100" : "text-slate-400"}`}>{n}</span>
          </button>
        ))}
        <div className="relative ml-auto">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search person" className={`${inputCls} pl-9 w-56`} />
        </div>
      </div>

      <CorrectionsPanel scope="team" onChange={load} />

      {!rows.length ? (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm"><Empty icon={UsersRound} title="No one here" text={data.total ? "Try another filter." : "You don't lead a team yet, or nobody reports to you."} /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {rows.map(({ person, record, leave, state }) => {
            const s = STATE[state] || STATE.not_marked;
            return (
              <div key={person._id} className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-4">
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Avatar person={person} size={44} />
                    {online.has(String(person._id)) && <span className="absolute bottom-0 right-0 w-3 h-3 rounded-full bg-emerald-500 ring-2 ring-white" title="Online now" />}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{fullName(person)}</p>
                    <p className="text-xs text-slate-500 truncate">{person.Designation || person.Role}{person.Team?.Name ? ` · ${person.Team.Name}` : ""}</p>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ring-1 ${s.cls}`}><span className={`w-1.5 h-1.5 rounded-full ${s.dot}`} />{s.label}</span>
                </div>
                {record?.checkInAt ? (
                  <div className="mt-4 grid grid-cols-3 gap-2 text-center">
                    <div className="rounded-xl bg-slate-50 py-2"><p className="text-[11px] text-slate-500">In</p><p className={`text-sm font-semibold ${record.late ? "text-rose-600" : "text-slate-900"}`}>{t(record.checkInAt)}</p></div>
                    <div className="rounded-xl bg-slate-50 py-2"><p className="text-[11px] text-slate-500">Out</p><p className="text-sm font-semibold text-slate-900">{t(record.checkOutAt)}</p></div>
                    <div className="rounded-xl bg-slate-50 py-2"><p className="text-[11px] text-slate-500">Hours</p><p className="text-sm font-semibold text-slate-900">{record.workMinutes ? `${Math.floor(record.workMinutes / 60)}h ${record.workMinutes % 60}m` : "—"}</p></div>
                  </div>
                ) : leave ? (
                  <p className="mt-4 text-sm text-sky-700 bg-sky-50 rounded-xl px-3 py-2">On approved leave{leave.Reason ? ` · ${leave.Reason}` : ""}</p>
                ) : null}
                {record && (
                  <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
                    {record.late && <span className="px-2 py-0.5 rounded-full bg-rose-50 text-rose-700">{record.lateMinutes} min late</span>}
                    {record.geoStatus === "inside" && <span className="px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{record.officeName}</span>}
                    {record.geoStatus === "outside" && <span className="px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 inline-flex items-center gap-1"><MapPin className="w-3 h-3" />{record.distanceMeters} m from {record.officeName}</span>}
                    {record.faceVerified && <span className="px-2 py-0.5 rounded-full bg-indigo-50 text-indigo-700 inline-flex items-center gap-1"><ShieldCheck className="w-3 h-3" />Face OK</span>}
                    {!person.faceEnrolled && <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">No face enrolled</span>}
                    {(record.checkInSelfie || record.checkInLocation) && <button onClick={() => setView({ person, record })} className="ml-auto text-indigo-600 hover:underline inline-flex items-center gap-1"><ImageIcon className="w-3 h-3" /> Details</button>}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      <Modal open={!!view} onClose={() => setView(null)} title={view ? `${fullName(view.person)} · ${new Date(date).toLocaleDateString("en-IN")}` : ""} width="max-w-xl">
        {view && (
          <div className="grid grid-cols-2 gap-4">
            {[["Check in", view.record.checkInAt, view.record.checkInSelfie, view.record.checkInLocation, view.record.checkInAccuracy], ["Check out", view.record.checkOutAt, view.record.checkOutSelfie, view.record.checkOutLocation, view.record.checkOutAccuracy]].map(([k, at, img, loc, acc]) => (
              <div key={k}>
                <p className="text-sm font-medium text-slate-900">{k} · {t(at)}</p>
                {img ? <img src={fileUrl(img)} alt="" className="mt-2 w-full aspect-[4/3] object-cover rounded-xl" /> : <div className="mt-2 w-full aspect-[4/3] rounded-xl bg-slate-100 flex items-center justify-center text-xs text-slate-400">No selfie</div>}
                {loc?.latitude && <a href={mapLink(loc.latitude, loc.longitude)} target="_blank" rel="noreferrer" className="mt-2 text-xs text-indigo-600 hover:underline inline-flex items-center gap-1"><MapPin className="w-3 h-3" /> Open in Maps{acc ? ` (±${acc} m)` : ""}</a>}
              </div>
            ))}
            {view.record.faceDistance != null && <p className="col-span-2 text-xs text-slate-500">Face match score {view.record.faceDistance} (lower is a closer match)</p>}
            {can("attendance_settings", "edit") && view.person.faceEnrolled && <div className="col-span-2"><Btn variant="light" onClick={() => resetFace(view.person)}>Reset enrolled face</Btn></div>}
          </div>
        )}
      </Modal>
    </div>
  );
}
