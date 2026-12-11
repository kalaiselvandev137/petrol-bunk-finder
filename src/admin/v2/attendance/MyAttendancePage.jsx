import React, { useState } from "react";
import { Fingerprint, ChevronLeft, ChevronRight, ScanFace, CheckCircle, XCircle, Clock, AlertTriangle, CalendarCheck, Timer, MapPin, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import { attendanceApi } from "../../../shared/services/apiv2/api";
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
const STATUS = {
  present: { label: "Present", cls: "bg-emerald-500" },
  "half-day": { label: "Half day", cls: "bg-amber-400" },
  leave: { label: "Leave", cls: "bg-sky-500" },
};
const keyOf = (s = "") => (/half/i.test(s) ? "half-day" : /leave/i.test(s) ? "leave" : /present/i.test(s) ? "present" : null);

export default function MyAttendancePage() {
  const [month, setMonth] = useState(monthOf());
  const [data, reload] = useMyAttendance(month);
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
  const leaveOn = (d) => (data.leaves || []).some((l) => { const a = new Date(l.From); a.setHours(0, 0, 0, 0); const b = new Date(l.To); b.setHours(23, 59, 59); return d >= a && d <= b; });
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
        <StatCard label="Present" value={S.present || 0} icon={CheckCircle} color="#059669" sub="days this month" />
        <StatCard label="Half days" value={S.halfDay || 0} icon={Clock} color="#d97706" />
        <StatCard label="Late check-ins" value={S.late || 0} icon={AlertTriangle} color="#e11d48" />
        <StatCard label="Leave" value={S.leaveDays || 0} icon={CalendarCheck} color="#0284c7" sub="approved days" />
        <StatCard label="Avg. hours" value={fmtMins(S.avgMinutes)} icon={Timer} color="#4f46e5" sub="per worked day" />
      </div>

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
              const st = r ? keyOf(r.status) : leaveOn(d) ? "leave" : null;
              const today = key === new Date().toLocaleDateString("en-CA");
              const future = d > new Date();
              return (
                <button
                  key={key}
                  onClick={() => r && setPhoto(r)}
                  className={`aspect-square sm:aspect-auto sm:h-16 rounded-xl p-1.5 text-left flex flex-col justify-between transition-colors ${today ? "ring-2 ring-indigo-500" : ""} ${d.getDay() === 0 ? "bg-slate-50" : "bg-white border border-slate-100"} ${r ? "hover:border-indigo-300 cursor-pointer" : "cursor-default"} ${future ? "opacity-40" : ""}`}
                >
                  <span className="font-semibold text-slate-700">{i + 1}</span>
                  {st && (
                    <span className="flex items-center gap-1">
                      <span className={`w-2 h-2 rounded-full ${STATUS[st].cls}`} />
                      <span className="hidden sm:inline truncate text-[10px] text-slate-500">{r?.checkInAt ? t(r.checkInAt) : STATUS[st].label}</span>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
          <div className="flex flex-wrap gap-4 mt-4 text-xs text-slate-500">
            {Object.values(STATUS).map((s) => <span key={s.label} className="inline-flex items-center gap-1.5"><span className={`w-2 h-2 rounded-full ${s.cls}`} />{s.label}</span>)}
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
                const st = keyOf(r.status);
                return (
                  <tr key={r._id} onClick={() => setPhoto(r)} className="border-t border-slate-100 hover:bg-slate-50/60 cursor-pointer">
                    <td className="px-5 py-3 font-medium text-slate-900">{new Date(r.date).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}</td>
                    <td className="px-5 py-3">{st && <span className="inline-flex items-center gap-1.5"><span className={`w-2 h-2 rounded-full ${STATUS[st].cls}`} />{STATUS[st].label}</span>}{r.late && <span className="ml-2 text-xs text-rose-600">late {r.lateMinutes}m</span>}</td>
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
