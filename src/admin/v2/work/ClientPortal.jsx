import React, { useEffect, useState } from "react";
import axios from "axios";
import { LogOut, Download, Rocket, CheckCircle2, FileText, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import apiendpoint from "../../../shared/services/apiendpoint/apiendpoint";

// Public client portal (separate login, read-only)
const KEY = "pm.client";
const api = () => axios.create({ baseURL: `${apiendpoint()}/v2`, headers: { Authorization: `Bearer ${localStorage.getItem(KEY) || ""}` } });

function Login({ onDone }) {
  const [f, setF] = useState({ Email: "", Password: "" });
  const [busy, setBusy] = useState(false);
  const go = async () => {
    setBusy(true);
    try { const { data } = await axios.post(`${apiendpoint()}/v2/client/login`, f); localStorage.setItem(KEY, data.token); onDone(); }
    catch (e) { toast.error(e?.response?.data?.message || "Login failed"); } finally { setBusy(false); }
  };
  return (
    <div className="min-h-screen app-bg flex items-center justify-center p-4">
      <div className="w-full max-w-sm bg-white rounded-3xl shadow-xl p-8">
        <img src="/logo.png" alt="" className="h-12 mb-4" />
        <h1 className="text-2xl font-bold text-slate-900">Client portal</h1>
        <p className="text-sm text-slate-500 mb-6">Track your project's progress</p>
        <input className="w-full px-4 py-3 rounded-xl border border-slate-200 mb-3 outline-none focus:border-indigo-500" placeholder="Email" value={f.Email} onChange={(e) => setF({ ...f, Email: e.target.value })} />
        <input type="password" className="w-full px-4 py-3 rounded-xl border border-slate-200 mb-5 outline-none focus:border-indigo-500" placeholder="Password" value={f.Password} onKeyDown={(e) => e.key === "Enter" && go()} onChange={(e) => setF({ ...f, Password: e.target.value })} />
        <button onClick={go} disabled={busy} className="w-full py-3 rounded-xl bg-indigo-600 text-white font-semibold hover:bg-indigo-700 inline-flex justify-center gap-2">{busy && <Loader2 className="w-4 h-4 animate-spin" />}Log in</button>
      </div>
    </div>
  );
}

export default function ClientPortal() {
  const [data, setData] = useState(null);
  const [authed, setAuthed] = useState(!!localStorage.getItem(KEY));
  useEffect(() => {
    if (!authed) return;
    api().get("/client/portal").then((r) => setData(r.data)).catch(() => { localStorage.removeItem(KEY); setAuthed(false); });
  }, [authed]);
  if (!authed) return <Login onDone={() => setAuthed(true)} />;
  if (!data) return <div className="min-h-screen flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin text-slate-400" /></div>;
  const dl = async (d) => {
    const r = await api().get(`/client/docs/${d._id}`, { responseType: "blob" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(r.data); a.download = d.Name; a.click();
  };
  return (
    <div className="min-h-screen app-bg">
      <header className="bg-white border-b border-slate-200">
        <div className="max-w-5xl mx-auto px-4 h-16 flex items-center gap-3">
          <img src="/logo.png" alt="" className="h-9" />
          <div className="flex-1"><p className="font-semibold text-slate-900">{data.client.Company || data.client.Name}</p><p className="text-xs text-slate-500">Project portal</p></div>
          <button onClick={() => { localStorage.removeItem(KEY); setAuthed(false); setData(null); }} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500"><LogOut className="w-5 h-5" /></button>
        </div>
      </header>
      <main className="max-w-5xl mx-auto px-4 py-8 space-y-8">
        {data.projects.map((p) => {
          const idx = p.stages.findIndex((s) => s.Value === p.Stage);
          return (
            <section key={p._id} className="bg-white rounded-3xl shadow-sm ring-1 ring-slate-200/70 overflow-hidden">
              <div className="h-2" style={{ background: p.Color }} />
              <div className="p-6 space-y-6">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex-1"><h2 className="text-2xl font-bold text-slate-900">{p.Name}</h2>{p.Description && <p className="text-slate-500 mt-1">{p.Description}</p>}</div>
                  <div className="text-right"><p className="text-3xl font-bold" style={{ color: p.Color }}>{p.progress}%</p><p className="text-xs text-slate-500">{p.done} of {p.total} items done</p></div>
                </div>
                <div className="flex gap-1">{p.stages.map((s, i) => <div key={s.Value} className="flex-1"><div className="h-2 rounded-full" style={{ background: i <= idx ? p.Color : "#e2e8f0" }} /><p className={`text-[11px] mt-1 ${i === idx ? "font-semibold text-slate-900" : "text-slate-400"}`}>{s.Label}</p></div>)}</div>
                <div className="grid md:grid-cols-3 gap-6">
                  <div><h3 className="font-semibold text-slate-900 mb-2">Recently completed</h3>{p.recent.length ? p.recent.map((t) => <p key={t.Key} className="text-sm text-slate-600 flex gap-2 py-1"><CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />{t.Title}</p>) : <p className="text-sm text-slate-400">Nothing yet</p>}</div>
                  <div><h3 className="font-semibold text-slate-900 mb-2">Releases</h3>{p.releases.length ? p.releases.map((r) => <div key={r._id} className="py-1"><p className="text-sm font-medium text-slate-800 flex items-center gap-1.5"><Rocket className="w-4 h-4 text-indigo-500" />v{r.Version} {r.Title}</p><p className="text-xs text-slate-400 ml-6">{new Date(r.Date).toLocaleDateString("en-IN")}</p></div>) : <p className="text-sm text-slate-400">No releases yet</p>}</div>
                  <div><h3 className="font-semibold text-slate-900 mb-2">Shared files</h3>{p.docs.length ? p.docs.map((d) => <button key={d._id} onClick={() => dl(d)} className="w-full flex items-center gap-2 text-sm text-slate-700 py-1.5 hover:text-indigo-600"><FileText className="w-4 h-4" /><span className="flex-1 truncate text-left">{d.Name}</span><Download className="w-4 h-4" /></button>) : <p className="text-sm text-slate-400">No files shared</p>}</div>
                </div>
              </div>
            </section>
          );
        })}
      </main>
    </div>
  );
}
