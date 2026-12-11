import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Fingerprint, LogOut as LogOutIcon, MapPin, ScanFace, Loader2, Clock, ShieldCheck, AlertTriangle, ArrowRight, Send } from "lucide-react";
import toast from "react-hot-toast";
import { attendanceApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { useSocketEvent } from "../../../shared/context/SocketContext";
import CameraCapture from "./CameraCapture";
import CheckInRequestDialog from "./CheckInRequestDialog";
import { getPosition, nearestOffice } from "./geo";
import { post } from "../../../shared/services/apiv2/rest";

const t = (d) => (d ? new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" }) : "—");
const dur = (mins) => `${Math.floor(mins / 60)}h ${String(Math.max(0, mins % 60)).padStart(2, "0")}m`;

export function useMyAttendance(month, skip = false) {
  const [data, setData] = useState(null);
  const load = useCallback(() => attendanceApi.me(month).then((r) => { setData(r); return r; }).catch(() => setData({ error: true })), [month]);
  useEffect(() => { if (!skip) load(); }, [load, skip]);
  return [data, load];
}

// Big card on My Attendance; `compact` version sits on top of dashboards
export default function CheckInCard({ compact = false, data: given, reload: givenReload }) {
  const { can } = useAccess();
  const [own, ownReload] = useMyAttendance(undefined, !!given);
  const data = given || own;
  const reload = givenReload || ownReload;
  const [now, setNow] = useState(new Date());
  const [busy, setBusy] = useState(false);
  const [camera, setCamera] = useState(null); // { kind, pos, enrolled }
  const [enrolFirst, setEnrolFirst] = useState(null); // { kind, pos }
  const [pos, setPos] = useState(null);
  const [reqOpen, setReqOpen] = useState(false);

  useEffect(() => { const i = setInterval(() => setNow(new Date()), 30000); return () => clearInterval(i); }, []);
  useSocketEvent("hr:attendance", reload);

  // field roles: share location every 3 minutes while checked in (Field Tracking)
  const working = !!data?.today?.checkInAt && !data?.today?.checkOutAt;
  const field = !!data?.policy?.anywhere;
  useEffect(() => {
    if (!working || !field) return;
    const send = () => getPosition().then((p) => post("/field/ping", p)).catch(() => {});
    send();
    const i = setInterval(send, 3 * 60 * 1000);
    return () => clearInterval(i);
  }, [working, field]);

  if (!can("my_attendance", "view") || !data || data.error || data.notEmployee) return null;
  const { today, policy = {}, offices = [], face = {} } = data;
  const state = !today?.checkInAt ? "out" : today.checkOutAt ? "done" : "in";
  // admin marked this person on leave (any leave type) → no check-in / check-out / request today
  const onLeave = /^leave/i.test(today?.status || "");
  const office = nearestOffice(pos, offices);
  const worked = state === "in" ? Math.round((now - new Date(today.checkInAt)) / 60000) : today?.workMinutes || 0;
  const needCamera = policy.RequireSelfie || policy.RequireFace || face.enrolled;
  const needsEnrol = policy.RequireFace && !face.enrolled;

  // Forgot to check out on an earlier day → no check-in until the top role approves a request
  const gate = data.gate;
  const blocked = !onLeave && !!gate?.blocked && state === "out";
  const req = gate?.request;
  const waiting = blocked && req?.Status === "Pending";
  const rejected = blocked && req?.Status === "Rejected";
  const approvedHint = !onLeave && !blocked && state === "out" && req?.Status === "Approved" && !req?.Used;
  const leaveNote = "You are marked on leave today, so check-in is not available.";
  const gateNote = onLeave ? leaveNote : blocked
    ? waiting
      ? `Request sent — check-out ${req.PrevCheckOut} on ${req.PrevDate}, check-in ${req.CheckIn} today. Waiting for approval.`
      : rejected
        ? `Your last request was rejected${req.Note ? `: ${req.Note}` : ""}. You can send it again.`
        : `You did not check out on ${new Date(gate.prevDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}. Send a request so the admin can approve it.`
    : approvedHint
      ? `Request approved — your check-in will be saved as ${req.CheckIn}.`
      : null;

  const submit = async (kind, p, shot) => {
    setBusy(true);
    try {
      const fields = { lat: p?.lat, lng: p?.lng, accuracy: p?.accuracy };
      const res = kind === "in" ? await attendanceApi.checkIn(fields, shot?.blob) : await attendanceApi.checkOut(fields, shot?.blob);
      toast.success(res.message);
      reload();
    } catch (e) {
      if (e?.response?.data?.code === "ENROL_REQUIRED") setEnrolFirst({ kind, pos: p });
      toast.error(errMsg(e), { duration: 7000 });
    } finally {
      setBusy(false);
    }
  };

  // first time: enrol the face, then go straight to the check-in camera matched against it
  const enrolThenContinue = async (shot) => {
    const ctx = enrolFirst;
    setEnrolFirst(null);
    try {
      await attendanceApi.enrollFace({}, shot.blob);
      toast.success("Reference photo saved. Now take your check-in selfie.");
      await reload();
      setCamera({ kind: ctx.kind, pos: ctx.pos });
    } catch (e) { toast.error(errMsg(e), { duration: 7000 }); }
  };

  const start = async (kind) => {
    setBusy(true);
    let p = null;
    try {
      p = await getPosition();
      setPos(p);
    } catch (e) {
      if (policy.Geofence === "block" && !policy.anywhere) { toast.error(e.message); setBusy(false); return; }
      toast(e.message, { icon: "📍" });
    }
    setBusy(false);
    if (needsEnrol) setEnrolFirst({ kind, pos: p });
    else if (needCamera) setCamera({ kind, pos: p });
    else submit(kind, p);
  };

  const pill = onLeave ? { cls: "bg-sky-50 text-sky-700 ring-sky-200", text: "On leave" } : {
    out: { cls: "bg-amber-50 text-amber-700 ring-amber-200", text: blocked ? "Check-out missing" : "Not checked in" },
    in: { cls: "bg-emerald-50 text-emerald-700 ring-emerald-200", text: "Working" },
    done: { cls: "bg-slate-100 text-slate-600 ring-slate-200", text: "Day complete" },
  }[state];

  const requestBtn = (
    <button
      onClick={() => setReqOpen(true)}
      disabled={waiting}
      className={`inline-flex items-center justify-center gap-2 ${compact ? "px-4 py-2.5" : "px-6 py-3.5 text-base"} rounded-2xl font-semibold text-white shadow-lg transition-colors disabled:opacity-60 bg-amber-500 hover:bg-amber-600 shadow-amber-500/25`}
    >
      <Send className="w-5 h-5" />
      {waiting ? "Waiting for approval" : rejected ? "Request again" : "Request check-in"}
    </button>
  );

  const action = onLeave ? null : state !== "done" && blocked ? requestBtn : state !== "done" && (
    <button
      onClick={() => start(state === "out" ? "in" : "out")}
      disabled={busy}
      className={`inline-flex items-center justify-center gap-2 ${compact ? "px-4 py-2.5" : "px-6 py-3.5 text-base"} rounded-2xl font-semibold text-white shadow-lg transition-colors disabled:opacity-60 ${state === "out" ? "bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/25" : "bg-rose-600 hover:bg-rose-700 shadow-rose-600/25"}`}
    >
      {busy ? <Loader2 className="w-5 h-5 animate-spin" /> : state === "out" ? <Fingerprint className="w-5 h-5" /> : <LogOutIcon className="w-5 h-5" />}
      {state === "out" ? (needsEnrol ? "Set up face & check in" : "Check in") : "Check out"}
    </button>
  );

  const camModal = (
    <CameraCapture
      open={!!camera}
      title={camera?.kind === "in" ? "Check in — selfie" : "Check out — selfie"}
      requireFace={policy.RequireFace}
      onCancel={() => setCamera(null)}
      onCapture={(shot) => { const c = camera; setCamera(null); submit(c.kind, c.pos, shot); }}
    />
  );
  const enrolModal = (
    <CameraCapture
      open={!!enrolFirst}
      title="First time: set your face reference photo"
      requireFace
      onCancel={() => setEnrolFirst(null)}
      onCapture={enrolThenContinue}
    />
  );

  const requestDialog = <CheckInRequestDialog open={reqOpen} onClose={() => setReqOpen(false)} gate={gate} onSent={reload} />;

  if (compact) {
    return (
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-4 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <span className={`w-11 h-11 rounded-xl flex items-center justify-center ${state === "in" ? "bg-emerald-50 text-emerald-600" : state === "out" ? "bg-amber-50 text-amber-600" : "bg-slate-100 text-slate-500"}`}>
            <Clock className="w-5 h-5" />
          </span>
          <div className="min-w-0">
            <p className="text-sm font-semibold text-slate-900">
              {onLeave ? "You are on leave today" : state === "out" ? (blocked ? "Check-out missing from an earlier day" : "You haven't checked in today") : state === "in" ? `Checked in at ${t(today.checkInAt)} · ${dur(worked)}` : `Checked out at ${t(today.checkOutAt)} · ${dur(worked)}`}
            </p>
            <p className="text-xs text-slate-500">{gateNote || `Shift ${policy.ShiftStart} – ${policy.ShiftEnd}${today?.late ? ` · ${today.lateMinutes} min late` : ""}`}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/dashboard/my-attendance" className="text-sm text-slate-500 hover:text-slate-900 px-2 inline-flex items-center gap-1">History <ArrowRight className="w-3.5 h-3.5" /></Link>
          {action}
        </div>
        {camModal}
        {enrolModal}
        {requestDialog}
      </div>
    );
  }

  return (
    <div className="relative overflow-hidden rounded-3xl brand-gradient text-white p-6 sm:p-8 shadow-xl shadow-indigo-600/20">
      <div className="absolute -right-16 -top-16 w-64 h-64 rounded-full bg-white/10" />
      <div className="absolute right-24 -bottom-20 w-48 h-48 rounded-full bg-white/5" />
      <div className="relative flex flex-col lg:flex-row lg:items-center gap-6">
        <div className="flex-1">
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold ring-1 ${pill.cls}`}>{pill.text}</span>
          <p className="text-5xl font-bold tracking-tight mt-3">{now.toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</p>
          <p className="text-indigo-100 mt-1">{now.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })} · Shift {policy.ShiftStart} – {policy.ShiftEnd}</p>

          <div className="grid grid-cols-3 gap-3 mt-6 max-w-md">
            {[["Check in", t(today?.checkInAt)], ["Check out", t(today?.checkOutAt)], ["Worked", state === "out" ? "—" : dur(worked)]].map(([k, v]) => (
              <div key={k} className="bg-white/10 rounded-2xl px-3 py-2.5">
                <p className="text-xs text-indigo-100">{k}</p>
                <p className="text-lg font-semibold">{v}</p>
              </div>
            ))}
          </div>

          {gateNote && (
            <p className={`mt-4 max-w-md text-sm rounded-xl px-3 py-2 ${blocked && !waiting ? "bg-amber-400/25 text-amber-50" : "bg-white/15 text-white"}`}>{gateNote}</p>
          )}

          <div className="flex flex-wrap gap-2 mt-4 text-xs">
            {today?.late && <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-amber-400/20 text-amber-100"><AlertTriangle className="w-3 h-3" /> {today.lateMinutes} min late</span>}
            {today?.geoStatus && today.geoStatus !== "unknown" && (
              <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full ${today.geoStatus === "inside" ? "bg-emerald-400/20 text-emerald-100" : "bg-rose-400/20 text-rose-100"}`}>
                <MapPin className="w-3 h-3" /> {today.geoStatus === "inside" ? today.officeName : `${today.distanceMeters} m from ${today.officeName}`}
              </span>
            )}
            {today?.faceVerified && <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-emerald-400/20 text-emerald-100"><ShieldCheck className="w-3 h-3" /> Face verified</span>}
            {office && <span className="inline-flex items-center gap-1 px-2 py-1 rounded-full bg-white/10">📍 Now {office.distance <= office.RadiusMeters ? `inside ${office.Name}` : `${office.distance} m from ${office.Name}`}</span>}
          </div>
        </div>

        <div className="flex flex-col items-stretch gap-3 lg:w-64">
          {action || <div className="text-center px-6 py-3.5 rounded-2xl bg-white/10 font-semibold">{onLeave ? "Enjoy your leave 🌴" : "See you tomorrow 👋"}</div>}
          <div className="text-xs text-indigo-100 space-y-1">
            <p className="flex items-center gap-1.5"><MapPin className="w-3.5 h-3.5" /> {policy.Geofence === "off" ? "Location recorded" : policy.anywhere ? "Field role — check in anywhere" : policy.Geofence === "block" ? "Must be inside an office area" : "Location checked against offices"}</p>
            <p className="flex items-center gap-1.5"><ScanFace className="w-3.5 h-3.5" /> {face.enrolled ? (policy.RequireFace ? "Face match required" : "Face checked with selfie") : policy.RequireSelfie ? "Selfie required" : "No selfie needed"}</p>
          </div>
        </div>
      </div>
      {camModal}
      {enrolModal}
      {requestDialog}
    </div>
  );
}
