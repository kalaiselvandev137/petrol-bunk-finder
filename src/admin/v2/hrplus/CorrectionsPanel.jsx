import React, { useEffect, useState } from "react";
import { Clock, Check, X, Plus } from "lucide-react";
import toast from "react-hot-toast";
import { get, post, put } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { Btn, Modal, Field, inputCls, Avatar, fullName, fmtDate } from "../common/ui";

const CLS = { Pending: "bg-amber-50 text-amber-700", Approved: "bg-emerald-50 text-emerald-700", Rejected: "bg-rose-50 text-rose-700" };

// scope="mine" → my requests + "Request correction"; scope="team" → approvals for managers / HR
export default function CorrectionsPanel({ scope = "mine", onChange }) {
  const [list, setList] = useState([]);
  const [form, setForm] = useState(null);
  const load = () => get("/attendance/corrections", { scope }).then((r) => setList(r.corrections)).catch(() => {});
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [scope]);
  const send = async () => { try { const r = await post("/attendance/corrections", form); toast.success(r.message); setForm(null); load(); } catch (e) { toast.error(errMsg(e)); } };
  const decide = async (c, decision) => {
    const note = decision === "Rejected" ? window.prompt("Reason (optional)") ?? "" : "";
    try { await put(`/attendance/corrections/${c._id}`, { decision, note }); toast.success(`Request ${decision.toLowerCase()}`); load(); onChange?.(); } catch (e) { toast.error(errMsg(e)); }
  };
  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
        <h3 className="font-semibold text-slate-900 flex items-center gap-2"><Clock className="w-4 h-4 text-indigo-600" /> {scope === "team" ? "Correction requests" : "Attendance corrections"}</h3>
        {scope === "mine" && <Btn variant="light" icon={Plus} onClick={() => setForm({ Date: "", CheckIn: "", CheckOut: "", Reason: "" })}>Request correction</Btn>}
      </div>
      {!list.length ? <p className="px-5 py-6 text-sm text-slate-500">{scope === "team" ? "No pending requests." : "Forgot to check in or out? Request a correction and your manager will approve it."}</p> : (
        <div className="divide-y divide-slate-100">
          {list.map((c) => (
            <div key={c._id} className="flex items-center gap-3 px-5 py-3">
              {scope === "team" && <Avatar person={c.Employee} size={32} />}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900">{scope === "team" ? `${fullName(c.Employee)} · ` : ""}{fmtDate(c.Date)} · {c.CheckIn || "—"} → {c.CheckOut || "—"}</p>
                <p className="text-xs text-slate-500 truncate">{c.Reason}{c.Note ? ` · ${c.Approver?.Name}: ${c.Note}` : ""}</p>
              </div>
              {scope === "team" && c.Status === "Pending" ? (
                <div className="flex gap-1.5">
                  <button onClick={() => decide(c, "Rejected")} className="p-2 rounded-lg ring-1 ring-slate-200 text-rose-600 hover:bg-rose-50"><X className="w-4 h-4" /></button>
                  <button onClick={() => decide(c, "Approved")} className="p-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"><Check className="w-4 h-4" /></button>
                </div>
              ) : <span className={`text-xs px-2 py-0.5 rounded-full ${CLS[c.Status]}`}>{c.Status}</span>}
            </div>
          ))}
        </div>
      )}
      <Modal open={!!form} onClose={() => setForm(null)} title="Request attendance correction" width="max-w-md" footer={<><Btn variant="light" onClick={() => setForm(null)}>Cancel</Btn><Btn onClick={send}>Send</Btn></>}>
        {form && (
          <div className="space-y-4">
            <Field label="Date"><input type="date" max={new Date().toLocaleDateString("en-CA")} className={inputCls} value={form.Date} onChange={(e) => setForm({ ...form, Date: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Check-in time"><input type="time" className={inputCls} value={form.CheckIn} onChange={(e) => setForm({ ...form, CheckIn: e.target.value })} /></Field>
              <Field label="Check-out time"><input type="time" className={inputCls} value={form.CheckOut} onChange={(e) => setForm({ ...form, CheckOut: e.target.value })} /></Field>
            </div>
            <Field label="Reason"><textarea rows={3} className={inputCls} value={form.Reason} onChange={(e) => setForm({ ...form, Reason: e.target.value })} placeholder="e.g. Phone battery died, forgot to check out" /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
