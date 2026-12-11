import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ShieldCheck, KeyRound, LogOut, Eye, EyeOff, Clock } from "lucide-react";
import toast from "react-hot-toast";
import http, { errMsg } from "../../../shared/services/apiv2/http";
import { removetoken } from "../../../shared/services/Token/token";
import { PageHeader, Btn, Field, inputCls } from "../common/ui";

const strength = (p = "") => {
  let s = 0;
  if (p.length >= 8) s++;
  if (p.length >= 12) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return Math.min(s, 4);
};
const LABEL = ["Too weak", "Weak", "Okay", "Good", "Strong"];
const COLOR = ["#e11d48", "#f97316", "#eab308", "#22c55e", "#059669"];
const when = (d) => (d ? new Date(d).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : "—");

export default function SecurityPage() {
  const navigate = useNavigate();
  const [info, setInfo] = useState(null);
  const [form, setForm] = useState({ current: "", next: "", confirm: "" });
  const [show, setShow] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => { http.get("/me/security").then((r) => setInfo(r.data)).catch(() => {}); }, []);

  const relogin = () => { removetoken(); navigate("/"); };

  const change = async () => {
    if (form.next !== form.confirm) return toast.error("New passwords don't match");
    setBusy(true);
    try {
      const { data } = await http.post("/me/password", { current: form.current, next: form.next });
      toast.success(data.message);
      setTimeout(relogin, 1200); // token version changed → log in again
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };

  const logoutAll = async () => {
    if (!window.confirm("Log out from every device, including this one?")) return;
    try { await http.post("/me/logout-all"); toast.success("Logged out everywhere"); setTimeout(relogin, 800); } catch (e) { toast.error(errMsg(e)); }
  };

  const s = strength(form.next);
  return (
    <div className="space-y-6 max-w-3xl">
      <PageHeader icon={ShieldCheck} title="Security" subtitle="Password and sign-in sessions" />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        {[["Last login", when(info?.lastLoginAt)], ["Password changed", when(info?.passwordChangedAt)], ["This session ends", when(info?.tokenExpires)]].map(([k, v]) => (
          <div key={k} className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-4">
            <p className="text-xs text-slate-500 flex items-center gap-1"><Clock className="w-3.5 h-3.5" /> {k}</p>
            <p className="text-sm font-semibold text-slate-900 mt-1">{v}</p>
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-6">
        <h3 className="font-semibold text-slate-900 flex items-center gap-2"><KeyRound className="w-4 h-4 text-indigo-600" /> Change password</h3>
        <div className="grid gap-4 mt-4 max-w-md">
          <Field label="Current password"><input type={show ? "text" : "password"} className={inputCls} value={form.current} onChange={(e) => setForm({ ...form, current: e.target.value })} autoComplete="current-password" /></Field>
          <Field label="New password" hint="At least 8 characters with letters and a number">
            <div className="relative">
              <input type={show ? "text" : "password"} className={`${inputCls} pr-10`} value={form.next} onChange={(e) => setForm({ ...form, next: e.target.value })} autoComplete="new-password" />
              <button type="button" onClick={() => setShow((x) => !x)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">{show ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
            </div>
            {form.next && (
              <div className="mt-2">
                <div className="flex gap-1">{[0, 1, 2, 3].map((i) => <span key={i} className="h-1.5 flex-1 rounded-full" style={{ background: i < s ? COLOR[s] : "var(--color-slate-200)" }} />)}</div>
                <p className="text-xs mt-1" style={{ color: COLOR[s] }}>{LABEL[s]}</p>
              </div>
            )}
          </Field>
          <Field label="Repeat new password"><input type={show ? "text" : "password"} className={inputCls} value={form.confirm} onChange={(e) => setForm({ ...form, confirm: e.target.value })} onKeyDown={(e) => e.key === "Enter" && change()} /></Field>
          <div><Btn loading={busy} onClick={change} disabled={!form.current || !form.next}>Change password</Btn></div>
        </div>
      </div>

      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-6 flex flex-col sm:flex-row sm:items-center gap-4">
        <div className="flex-1">
          <h3 className="font-semibold text-slate-900">Log out everywhere</h3>
          <p className="text-sm text-slate-500">Lost your phone or used a shared computer? This signs you out of every browser and the mobile app.</p>
        </div>
        <Btn variant="danger" icon={LogOut} onClick={logoutAll}>Log out all devices</Btn>
      </div>
    </div>
  );
}
