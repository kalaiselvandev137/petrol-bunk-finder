import React, { useState } from "react";
import axios from "axios";
import { X, Mail, KeyRound, Lock, Loader2, CheckCircle } from "lucide-react";
import toast from "react-hot-toast";
import apiendpoint from "../services/apiendpoint/apiendpoint";

// v2.5 — reset password with a 6-digit code sent by email
const api = (path, body) => axios.post(`${apiendpoint()}/v2/auth/${path}`, body).then((r) => r.data);
const input = "w-full pl-11 pr-4 py-3 rounded-xl border border-slate-200 bg-white text-sm outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10";

export default function ForgotPasswordModal({ open, onClose, defaultEmail = "" }) {
  const [step, setStep] = useState("email"); // email | code | done
  const [Email, setEmail] = useState(defaultEmail);
  const [Otp, setOtp] = useState("");
  const [Password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  if (!open) return null;

  const close = () => { setStep("email"); setOtp(""); setPassword(""); setConfirm(""); onClose(); };
  const err = (e) => toast.error(e?.response?.data?.message || "Something went wrong");

  const send = async () => {
    if (!/^\S+@\S+\.\S+$/.test(Email)) return toast.error("Enter your login email");
    setBusy(true);
    try { const r = await api("forgot", { Email }); toast.success(r.message); setStep("code"); } catch (e) { err(e); } finally { setBusy(false); }
  };
  const reset = async () => {
    if (Otp.length !== 6) return toast.error("Enter the 6-digit code");
    if (Password !== confirm) return toast.error("Passwords don't match");
    setBusy(true);
    try { const r = await api("reset", { Email, Otp, Password }); toast.success(r.message); setStep("done"); } catch (e) { err(e); } finally { setBusy(false); }
  };

  return (
    <div className="fixed inset-0 z-[90] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4" onMouseDown={(e) => e.target === e.currentTarget && close()}>
      <div className="w-full max-w-md bg-white rounded-3xl shadow-2xl p-7 relative">
        <button onClick={close} className="absolute right-4 top-4 p-2 rounded-full hover:bg-slate-100"><X className="w-5 h-5 text-slate-500" /></button>
        {step === "done" ? (
          <div className="text-center py-4">
            <CheckCircle className="w-14 h-14 text-emerald-500 mx-auto" />
            <h2 className="text-xl font-bold text-slate-900 mt-3">Password changed</h2>
            <p className="text-sm text-slate-500 mt-1">Log in with your new password.</p>
            <button onClick={close} className="mt-6 w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700">Back to login</button>
          </div>
        ) : (
          <>
            <span className="w-12 h-12 rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center"><KeyRound className="w-6 h-6" /></span>
            <h2 className="text-xl font-bold text-slate-900 mt-4">{step === "email" ? "Forgot your password?" : "Check your email"}</h2>
            <p className="text-sm text-slate-500 mt-1">{step === "email" ? "We'll email you a 6-digit code to set a new one." : `Enter the code sent to ${Email} and choose a new password.`}</p>
            <div className="space-y-3 mt-6">
              {step === "email" ? (
                <div className="relative"><Mail className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" /><input autoFocus type="email" value={Email} onChange={(e) => setEmail(e.target.value)} onKeyDown={(e) => e.key === "Enter" && send()} placeholder="you@company.com" className={input} /></div>
              ) : (
                <>
                  <input autoFocus inputMode="numeric" maxLength={6} value={Otp} onChange={(e) => setOtp(e.target.value.replace(/\D/g, ""))} placeholder="••••••" className="w-full text-center tracking-[0.6em] text-2xl font-bold py-3 rounded-xl border border-slate-200 outline-none focus:border-indigo-500 focus:ring-4 focus:ring-indigo-500/10" />
                  <div className="relative"><Lock className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" /><input type="password" value={Password} onChange={(e) => setPassword(e.target.value)} placeholder="New password (8+ chars, letters & a number)" className={input} /></div>
                  <div className="relative"><Lock className="w-5 h-5 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" /><input type="password" value={confirm} onChange={(e) => setConfirm(e.target.value)} onKeyDown={(e) => e.key === "Enter" && reset()} placeholder="Repeat new password" className={input} /></div>
                </>
              )}
            </div>
            <button onClick={step === "email" ? send : reset} disabled={busy} className="mt-6 w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 disabled:opacity-60 inline-flex items-center justify-center gap-2">
              {busy && <Loader2 className="w-4 h-4 animate-spin" />}{step === "email" ? "Send code" : "Set new password"}
            </button>
            {step === "code" && <button onClick={send} disabled={busy} className="mt-3 w-full text-sm text-indigo-600 hover:underline">Send a new code</button>}
          </>
        )}
      </div>
    </div>
  );
}
