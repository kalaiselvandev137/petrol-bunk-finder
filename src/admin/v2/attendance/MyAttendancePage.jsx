import React, { useEffect, useState } from "react";
import { Fingerprint, ChevronLeft, ChevronRight, ScanFace, CheckCircle, XCircle, Clock, AlertTriangle, CalendarCheck, Timer, MapPin, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import { attendanceApi } from "../../../shared/services/apiv2/api";
import { acApi } from "../../../shared/services/apiv2/attendanceControlApi";
import { errMsg, fileUrl } from "../../../shared/services/apiv2/http";
import { PageHeader, StatCard, Spinner, Btn, Modal } from "../common/ui";
import CheckInCard, { useMyAttendance } from "./CheckInCard";
import CameraCapture from "./CameraCapture";
import { useAccess } from "../../../shared/context/AccessContext";
import { mapLink } from "./geo";
import CorrectionsPanel from "../hrplus/CorrectionsPanel";
import CheckInRequestsPanel from "./CheckInRequestsPanel";
import VisitButton from "../hrplus/VisitButton";

const monthOf = (d = new Date()) => d.toLocaleDateString("en-CA").slice(0, 7);
const t = (d) => (d ? new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "—");
// v2.18 — the calendar shows exactly what HR sees in Attendance Control (P, CL, LOP, WO, H …)
const KIND = {
  present: { label: "Present", box: "bg-emerald-50 border-emerald-200", txt: "text-emerald-700", dot: "bg-emerald-500" },
  half: { label: "Half day", box: "bg-amber-50 border-amber-200", txt: "text-amber-700", dot: "bg-amber-400" },
  leave: { label: "Leave", box: "bg-sky-50 border-sky-200", txt: "text-sky-700", dot: "bg-sky-500" },
  lop: { label: "Loss of pay", box: "bg-rose-50 border-rose-200", txt: "text-rose-700", dot: "bg-rose-500" },
  absent: { label: "Absent", box: "bg-rose-50 border-rose-200", txt: "text-rose-700", dot: "bg-rose-500" },
  off: { label: "Week off / holiday", box: "bg-slate-50 border-slate-100", txt: "text-slate-400", dot: "bg-slate-300" },
  missing: { label: "Not marked", box: "bg-white border-rose-200 border-dashed", txt: "text-rose-400", dot: "bg-white ring-1 ring-rose-300" },
};

export default function MyAttendancePage() {
  const [month, setMonth] = useState(monthOf());
  const [data, reload] = useMyAttendance(month);
  const [mine, setMine] = useState(null);
  useEffect(() => { setMine(null); acApi.mine(month).then(setMine).catch(() => setMine({})); }, [month, data]);
  const [enrolling, setEnrolling] = useState(false);
  const [photo, setPhoto] = useState(null);
  const { can } = useAccess();
  const isAdmin = can("attendance_settings", "edit");

  if (!data) return <Spinner />;
  if (data.notEmployee) return <div className="p-6 text-slate-500">Check-in is available for employee logins.</div>;
  if (data.error) return <div className="p-6 text-rose-600">Could not load attendance.</div>;

  const [y, m] = month.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const days = new Date(y, m, 0).getDate();
  const offset = (first.getDay() + 6) % 7;
  const byDate = Object.fromEntries((data.records || []).map((r) => [r.date, r]));
  const cells = mine?.row?.cells || {};
  const T = mine?.row?.totals;
  const shift = (n) => { const x = new Date(y, m - 1 + n, 1); setMonth(monthOf(x)); };
  const S = data.summary || {};
  const fmtMins = (n) => (n ? `${Math.floor(n / 60)}h ${n % 60}m` : "—");

  const enroll = async (shot) => {
    setEnrolling(false);
    try {
      const res = await attendanceApi.enrollFace({}, shot.blob);
      toast.success(res.message);
      reload();
    } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="space-y-6">
      <PageHeader icon={Fingerprint} title="My Attendance" subtitle="Check in and out with a selfie, face match and your location" actions={data.policy?.anywhere && data.today?.checkInAt && !data.today?.checkOutAt ? <VisitButton /> : null} />

      <CheckInCard data={data} reload={reload} />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <StatCard label="Present" value={T ? T.P : S.present || 0} icon={CheckCircle} color="#059669" sub="days this month" />
        <StatCard label="Half days" value={T ? T.HD : S.halfDay || 0} icon={Clock} color="#d97706" />
        <StatCard label="Leave / LOP" value={T ? `${T.L} / ${T.LOP + T.A}` : S.leaveDays || 0} icon={CalendarCheck} color="#0284c7" sub="days this month" />
        <StatCard label="Late check-ins" value={T ? T.late : S.late || 0} icon={AlertTriangle} color="#e11d48" />
        <StatCard label="Avg. hours" value={fmtMins(S.avgMinutes)} icon={Timer} color="#4f46e5" sub="per worked day" />
      </div>

      {mine?.balances?.length > 0 && (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-5">
          <h3 className="font-semibold text-slate-900 mb-3">My leave · {mine.yearLabel}</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {mine.balances.map((b) => (
              <div key={b.Type} className="rounded-xl border border-slate-100 p-3">
                <p className="text-sm font-medium text-slate-700 flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: b.Color || "#0ea5e9" }} />{b.Label}</p>
                <div className="grid grid-cols-3 gap-2 mt-2 text-center">
                  <div><p className="text-xl font-bold text-slate-800">{b.allowance}</p><p className="text-[11px] text-slate-500">Total</p></div>
                  <div><p className="text-xl font-bold text-rose-600">{b.used}</p><p className="text-[11px] text-slate-500">Taken</p></div>
                  <div><p className={`text-xl font-bold ${b.remaining > 0 ? "text-emerald-600" : "text-slate-500"}`}>{b.remaining}</p><p className="text-[11px] text-slate-500">Pending</p></div>
                </div>
                {(b.carried > 0 || b.pending > 0) && <p className="text-[11px] text-slate-400 mt-1.5">{b.carried > 0 ? `${b.carried} carried from last year` : ""}{b.carried > 0 && b.pending > 0 ? " · " : ""}{b.pending > 0 ? `${b.pending} waiting approval` : ""}</p>}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Calendar */}
        <div className="xl:col-span-2 bg-white border border-slate-200/80 rounded-2xl shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-slate-900">{first.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</h3>
            <div className="flex gap-1">
              <button onClick={() => shift(-1)} className="p-2 rounded-xl hover:bg-slate-100"><ChevronLeft className="w-4 h-4" /></button>
              <button onClick={() => shift(1)} disabled={month >= monthOf()} className="p-2 rounded-xl hover:bg-slate-100 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
          <div className="grid grid-cols-7 gap-1.5 text-xs">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="text-center font-medium text-slate-400 pb-1">{d}</div>)}
            {Array.from({ length: offset }).map((_, i) => <div key={`e${i}`} />)}
            {Array.from({ length: days }, (_, i) => {
              const d = new Date(y, m - 1, i + 1);
              const key = d.toLocaleDateString("en-CA");
              const r = byDate[key];
              const c = cells[key] || {};
              const k = KIND[c.k];
              const today = key === new Date().toLocaleDateString("en-CA");
              const future = d > new Date();
              return (
                <button
                  key={key}
                  onClick={() => r && setPhoto(r)}
                  title={[k?.label, c.in && `In ${c.in}`, c.out && `Out ${c.out}`, c.late && "Late", c.note].filter(Boolean).join(" · ")}
                  className={`aspect-square sm:aspect-auto sm:h-16 rounded-xl p-1.5 text-left flex flex-col justify-between transition-colors border ${k ? k.box : "bg-white border-slate-100"} ${today ? "ring-2 ring-indigo-500" : ""} ${r ? "hover:border-indigo-300 cursor-pointer" : "cursor-default"} ${future ? "opacity-40" : ""}`}
                >
                  <span className="flex items-start justify-between gap-1">
                    <span className="font-semibold text-slate-700">{i + 1}</span>
                    {c.c && c.k !== "future" && <span className={`text-[11px] font-bold ${k?.txt || "text-slate-500"}`}>{c.c}</span>}
                  </span>
                  {c.k && c.k !== "future" && c.k !== "na" && (
                    <span className="hidden sm:inline truncate text-[10px] text-slate-500">
                      {c.in ? `${c.in}${c.out ? `–${c.out}` : ""}${c.late ? " · late" : ""}` : c.pend ? "Request waiting" : k?.label}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-4 mt-4 text-xs text-slate-500">
            {Object.values(KIND).map((s) => <span key={s.label} className="inline-flex items-center gap-1.5"><span className={`w-2 h-2 rounded-full ${s.dot}`} />{s.label}</span>)}
            <span className="text-slate-400">Something wrong? Ask HR, or send a correction request.</span>
          </div>
        </div>

        {/* Face enrolment */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-5">
          <h3 className="font-semibold text-slate-900 flex items-center gap-2"><ScanFace className="w-4 h-4 text-indigo-600" /> Face recognition</h3>
          {data.face?.enrolled ? (
            <div className="mt-4 flex items-center gap-4">
              {data.face.photo ? <img src={fileUrl(data.face.photo)} alt="" className="w-20 h-20 rounded-2xl object-cover" /> : <div className="w-20 h-20 rounded-2xl bg-slate-100" />}
              <div>
                <p className="text-sm font-medium text-emerald-700 flex items-center gap-1"><ShieldCheck className="w-4 h-4" /> Enrolled</p>
                <p className="text-xs text-slate-500 mt-0.5">{data.face.enrolledAt ? new Date(data.face.enrolledAt).toLocaleDateString("en-IN") : ""}</p>
                {isAdmin ? <button onClick={() => setEnrolling(true)} className="mt-2 text-sm text-indigo-600 hover:underline">Re-enrol</button> : <p className="mt-2 text-xs text-slate-500">To change it, ask HR / admin to reset your face.</p>}
              </div>
            </div>
          ) : (
            <div className="mt-3">
              <p className="text-sm text-slate-500">Take a clear reference photo once (same as the mobile app). After that, every check-in selfie is matched with it automatically.</p>
              <Btn className="mt-4 w-full" icon={ScanFace} onClick={() => setEnrolling(true)}>Enrol my face</Btn>
            </div>
          )}
          <ul className="mt-5 space-y-2 text-xs text-slate-500">
            <li>• Good light, face the camera, no cap or mask.</li>
            <li>• Check-in and check-out selfies must match this face — nobody else can mark your attendance.</li>
            <li>• Your face data stays on the company server and is used only for attendance.</li>
            {data.policy?.RequireFace && <li className="text-amber-600">• Your company requires a face match for check-in.</li>}
          </ul>
        </div>
      </div>

      <CheckInRequestsPanel scope="mine" />
      <CorrectionsPanel scope="mine" />

      {/* History */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100"><h3 className="font-semibold text-slate-900">History</h3></div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50/70 text-slate-500">
              <tr>{["Date", "Status", "In", "Out", "Worked", "Location", "Face"].map((h) => <th key={h} className="text-left font-medium px-5 py-2.5">{h}</th>)}</tr>
            </thead>
            <tbody>
              {[...(data.records || [])].reverse().map((r) => {
                const c = cells[r.date] || {}; const st = KIND[c.k];
                return (
                  <tr key={r._id} onClick={() => setPhoto(r)} className="border-t border-slate-100 hover:bg-slate-50/60 cursor-pointer">
                    <td className="px-5 py-3 font-medium text-slate-900">{new Date(r.date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</td>
                    <td className="px-5 py-3">{st ? <span className="inline-flex items-center gap-1.5"><span className={`w-2 h-2 rounded-full ${st.dot}`} />{c.c && c.c !== st.label ? `${c.c} · ` : ""}{st.label}</span> : <span className="text-slate-500">{r.status}</span>}{r.late && <span className="ml-2 text-xs text-rose-600">late {r.lateMinutes}m</span>}</td>
                    <td className="px-5 py-3">{t(r.checkInAt)}</td>
                    <td className="px-5 py-3">{t(r.checkOutAt)}</td>
                    <td className="px-5 py-3">{fmtMins(r.workMinutes)}</td>
                    <td className="px-5 py-3 text-slate-600">{r.geoStatus === "inside" ? r.officeName : r.geoStatus === "outside" ? `${r.distanceMeters} m away` : r.checkInLocation ? "Recorded" : "—"}</td>
                    <td className="px-5 py-3">{r.faceVerified ? <ShieldCheck className="w-4 h-4 text-emerald-600" /> : r.faceVerified === false ? <XCircle className="w-4 h-4 text-rose-500" /> : "—"}</td>
                  </tr>
                );
              })}
              {!data.records?.length && <tr><td colSpan={7} className="px-5 py-10 text-center text-slate-400">No attendance this month yet.</td></tr>}
            </tbody>
          </table>
        </div>
      </div>

      <CameraCapture open={enrolling} title="Enrol your face" requireFace onCancel={() => setEnrolling(false)} onCapture={enroll} />

      <Modal open={!!photo} onClose={() => setPhoto(null)} title={photo ? new Date(photo.date).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" }) : ""} width="max-w-xl">
        {photo && (
          <div className="grid grid-cols-2 gap-4">
            {[["Check in", photo.checkInAt, photo.checkInSelfie, photo.checkInLocation], ["Check out", photo.checkOutAt, photo.checkOutSelfie, photo.checkOutLocation]].map(([k, at, img, loc]) => (
              <div key={k}>
                <p className="text-sm font-medium text-slate-900">{k} · {t(at)}</p>
                {img ? <img src={fileUrl(img)} alt="" className="mt-2 w-full aspect-[4/3] object-cover rounded-xl" /> : <div className="mt-2 w-full aspect-[4/3] rounded-xl bg-slate-100 flex items-center justify-center text-xs text-slate-400">No selfie</div>}
                {loc?.latitude && <a href={mapLink(loc.latitude, loc.longitude)} target="_blank" rel="noreferrer" className="mt-2 text-xs text-indigo-600 hover:underline inline-flex items-center gap-1"><MapPin className="w-3 h-3" /> Open in Maps</a>}
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
}
