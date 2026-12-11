import React, { useEffect, useState } from "react";
import { PhoneCall, Phone, MessageCircle, Search, Check, X, History } from "lucide-react";
import toast from "react-hot-toast";
import { get, post, put, money } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import useLookups from "../../shared/hooks/useLookups";
import LookupSelect from "../../shared/utils/LookupSelect";
import { PageHeader, Btn, Modal, Field, inputCls, StatCard, Spinner, timeAgo, fmtDate } from "../common/ui";

const DPD = (d) => (d > 60 ? "bg-rose-50 text-rose-700" : d > 30 ? "bg-orange-50 text-orange-700" : "bg-amber-50 text-amber-700");

export default function CollectionsPage() {
  const { labelOf } = useLookups(["collection_outcome"]);
  const [data, setData] = useState(null);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState("all");
  const [log, setLog] = useState(null);
  const [hist, setHist] = useState(null);
  const load = () => get("/collections").then(setData);
  useEffect(() => { load(); }, []);
  const save = async () => { try { await post(`/collections/${log.b._id}`, log.f); toast.success("Saved"); setLog(null); load(); } catch (e) { toast.error(errMsg(e)); } };
  const remind = async (b) => { try { const r = await post(`/collections/${b._id}/remind`, {}); toast.success(r.message); load(); } catch (e) { toast.error(errMsg(e)); } };
  const showHist = async (b) => { const r = await get(`/collections/${b._id}`); setHist({ b, actions: r.actions }); };
  const kept = async (a, k) => { await put(`/collections/actions/${a._id}`, { kept: k }); load(); };
  if (!data) return <Spinner />;
  const rows = data.rows.filter((r) => `${r.Name} ${r.Business_Name} ${r.Primary_Mobile}`.toLowerCase().includes(q.toLowerCase()) && (filter === "all" || (filter === "promise" ? r.promiseDue : filter === "untouched" ? !r.last || new Date(r.last.createdAt) < new Date(Date.now() - 7 * 864e5) : r.DPD > 60)));
  const S = data.summary;
  return (
    <div className="space-y-6">
      <PageHeader icon={PhoneCall} title="Collections" subtitle="Today's follow-up list for overdue accounts" />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Overdue accounts" value={S.accounts} icon={PhoneCall} color="#e11d48" sub={`${S.buckets.d30} · ${S.buckets.d60} · ${S.buckets.d90} by bucket`} />
        <StatCard label="Promises due" value={S.promisesDue} icon={Check} color="#0284c7" />
        <StatCard label="Not contacted 7 days" value={S.untouched7} icon={History} color="#d97706" />
        <StatCard label="DPD 60+" value={S.buckets.d90} icon={X} color="#7c3aed" />
      </div>
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative w-72"><Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search borrower" className={`${inputCls} pl-9`} /></div>
        {[["all", "All"], ["promise", "Promises due"], ["untouched", "Not contacted"], ["d60", "DPD 60+"]].map(([k, l]) => <button key={k} onClick={() => setFilter(k)} className={`px-3.5 py-2 rounded-full text-sm ${filter === k ? "bg-indigo-600 text-white" : "bg-white ring-1 ring-slate-200 text-slate-600"}`}>{l}</button>)}
      </div>
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm divide-y divide-slate-100">
        {rows.map((b) => (
          <div key={b._id} className="flex flex-wrap items-center gap-3 px-5 py-3.5">
            <span className={`text-xs font-bold px-2 py-1 rounded-lg ${DPD(b.DPD)}`}>{b.DPD}d</span>
            <div className="flex-1 min-w-[200px]"><p className="font-medium text-slate-900">{b.Business_Name || b.Name}</p><p className="text-xs text-slate-500">{b.Name} · {b.Sales_Man} · active {money(b.Active_Line_Amount)}</p></div>
            <div className="text-xs text-slate-500 min-w-[180px]">
              {b.last ? <>Last: <b>{labelOf("collection_outcome", b.last.Outcome) || b.last.Outcome}</b> {timeAgo(b.last.createdAt)}{b.last.PromiseDate && <span className={`block ${b.promiseDue ? "text-sky-700 font-semibold" : ""}`}>Promise {fmtDate(b.last.PromiseDate)} {b.last.PromiseAmount ? money(b.last.PromiseAmount) : ""}</span>}</> : <span className="text-amber-600">Never contacted</span>}
            </div>
            {b.promiseDue && <div className="flex gap-1"><button onClick={() => kept(b.last, true)} className="text-xs px-2 py-1 rounded-lg bg-emerald-50 text-emerald-700">Paid</button><button onClick={() => kept(b.last, false)} className="text-xs px-2 py-1 rounded-lg bg-rose-50 text-rose-700">Broken</button></div>}
            <div className="flex gap-1">
              {b.Primary_Mobile && <a href={`tel:${b.Primary_Mobile}`} className="p-2 rounded-lg ring-1 ring-slate-200 hover:bg-slate-50" title="Call"><Phone className="w-4 h-4" /></a>}
              <button onClick={() => remind(b)} className="p-2 rounded-lg ring-1 ring-slate-200 hover:bg-slate-50 text-emerald-600" title="Send WhatsApp / SMS reminder"><MessageCircle className="w-4 h-4" /></button>
              <button onClick={() => showHist(b)} className="p-2 rounded-lg ring-1 ring-slate-200 hover:bg-slate-50" title="History"><History className="w-4 h-4" /></button>
              <Btn onClick={() => setLog({ b, f: { Outcome: "", Notes: "", PromiseDate: "", PromiseAmount: "" } })}>Log call</Btn>
            </div>
          </div>
        ))}
        {!rows.length && <p className="px-5 py-10 text-center text-sm text-slate-400">Nothing to follow up 🎉</p>}
      </div>
      <Modal open={!!log} onClose={() => setLog(null)} title={`Log follow-up · ${log?.b.Business_Name || log?.b.Name}`} width="max-w-md" footer={<><Btn variant="light" onClick={() => setLog(null)}>Cancel</Btn><Btn onClick={save}>Save</Btn></>}>
        {log && (
          <div className="space-y-4">
            <Field label="Outcome"><LookupSelect category="collection_outcome" value={log.f.Outcome} onChange={(e) => setLog({ ...log, f: { ...log.f, Outcome: e.target.value } })} /></Field>
            {["promised", "partial"].includes(log.f.Outcome) && <div className="grid grid-cols-2 gap-3">
              <Field label="Promise date"><input type="date" className={inputCls} value={log.f.PromiseDate} onChange={(e) => setLog({ ...log, f: { ...log.f, PromiseDate: e.target.value } })} /></Field>
              <Field label="Amount ₹"><input type="number" className={inputCls} value={log.f.PromiseAmount} onChange={(e) => setLog({ ...log, f: { ...log.f, PromiseAmount: e.target.value } })} /></Field>
            </div>}
            <Field label="Notes"><textarea rows={3} className={inputCls} value={log.f.Notes} onChange={(e) => setLog({ ...log, f: { ...log.f, Notes: e.target.value } })} /></Field>
          </div>
        )}
      </Modal>
      <Modal open={!!hist} onClose={() => setHist(null)} title={`History · ${hist?.b.Business_Name || hist?.b.Name}`} width="max-w-md">
        {hist && (hist.actions.length ? hist.actions.map((a) => <div key={a._id} className="py-2 border-b border-slate-100 text-sm"><p className="font-medium">{labelOf("collection_outcome", a.Outcome) || a.Outcome}{a.PromiseDate ? ` · promise ${fmtDate(a.PromiseDate)}` : ""}{a.PromiseKept != null ? (a.PromiseKept ? " ✔ kept" : " ✖ broken") : ""}</p>{a.Notes && <p className="text-slate-600">{a.Notes}</p>}<p className="text-xs text-slate-400">{a.By?.Name} · {timeAgo(a.createdAt)}</p></div>) : <p className="text-sm text-slate-500">No history yet.</p>)}
      </Modal>
    </div>
  );
}
