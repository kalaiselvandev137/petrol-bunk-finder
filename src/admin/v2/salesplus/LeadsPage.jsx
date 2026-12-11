import React, { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Target, Plus, Search, Phone, CalendarClock, ArrowRightCircle, Trash2, Send, Kanban, List } from "lucide-react";
import toast from "react-hot-toast";
import { get, post, put, del, money } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { orgApi } from "../../../shared/services/apiv2/api";
import { useAccess } from "../../../shared/context/AccessContext";
import useLookups from "../../shared/hooks/useLookups";
import LookupSelect from "../../shared/utils/LookupSelect";
import { PageHeader, Btn, Modal, Field, inputCls, Avatar, fullName, PeoplePicker, timeAgo, fmtDate } from "../common/ui";

const toLocal = (d) => (d ? new Date(new Date(d).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : "");

export default function LeadsPage() {
  const { can } = useAccess();
  const [params, setParams] = useSearchParams();
  const { options, labelOf, colorOf } = useLookups(["lead_stage", "lead_source"]);
  const [leads, setLeads] = useState([]);
  const [people, setPeople] = useState([]);
  const [q, setQ] = useState("");
  const [view, setView] = useState("board");
  const [dueOnly, setDueOnly] = useState(false);
  const [open, setOpen] = useState(null);
  const [note, setNote] = useState("");
  const [over, setOver] = useState(null);
  const load = () => get("/leads", { q: q || undefined, due: dueOnly ? 1 : undefined }).then((r) => {
    setLeads(r.leads);
    const id = params.get("open");
    if (id && !open) { const l = r.leads.find((x) => x._id === id); if (l) setOpen(l); }
  });
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [dueOnly]);
  useEffect(() => { orgApi.people().then((r) => setPeople(r.people)); }, []);

  const save = async () => {
    try {
      const body = { ...open, Owner: open.Owner?._id || open.Owner || undefined };
      const r = open._id ? await put(`/leads/${open._id}`, body) : await post("/leads", body);
      toast.success(r.message); setOpen(null); setParams({}); load();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const moveStage = async (lead, Stage) => {
    setLeads((l) => l.map((x) => (x._id === lead._id ? { ...x, Stage } : x)));
    try { await put(`/leads/${lead._id}`, { ...lead, Stage, Owner: lead.Owner?._id }); } catch (e) { toast.error(errMsg(e)); load(); }
  };
  const addNote = async () => { if (!note.trim()) return; const r = await post(`/leads/${open._id}/notes`, { Body: note }); setOpen(r.lead); setNote(""); };
  const convert = async () => { if (!window.confirm("Create a borrower from this lead?")) return; try { const r = await post(`/leads/${open._id}/convert`); toast.success(r.message); setOpen(null); load(); } catch (e) { toast.error(errMsg(e)); } };

  const stages = options.lead_stage || [];
  const shown = useMemo(() => leads.filter((l) => `${l.Name} ${l.Business} ${l.Phone} ${l.City}`.toLowerCase().includes(q.toLowerCase())), [leads, q]);
  const due = (l) => l.NextFollowUp && new Date(l.NextFollowUp) <= new Date() && !["won", "lost"].includes(l.Stage);
  const pipelineValue = shown.filter((l) => !["won", "lost"].includes(l.Stage)).reduce((s, l) => s + (l.Value || 0), 0);

  return (
    <div className="space-y-6">
      <PageHeader icon={Target} title="Leads" subtitle={`${shown.length} leads · ${money(pipelineValue)} in pipeline · ${leads.filter(due).length} follow-ups due`}
        actions={can("leads", "create") && <Btn icon={Plus} onClick={() => setOpen({ Name: "", Business: "", Phone: "", City: "", Source: "", Stage: "new", Value: 0, NextFollowUp: "" })}>New lead</Btn>} />
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative w-72"><Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone, city" className={`${inputCls} pl-9`} /></div>
        <button onClick={() => setDueOnly(!dueOnly)} className={`px-3.5 py-2 rounded-full text-sm ${dueOnly ? "bg-amber-500 text-white" : "bg-white ring-1 ring-slate-200 text-slate-600"}`}><CalendarClock className="w-4 h-4 inline mr-1" />Follow-ups due</button>
        <div className="ml-auto flex p-1 rounded-xl bg-white ring-1 ring-slate-200">{[["board", Kanban], ["list", List]].map(([k, I]) => <button key={k} onClick={() => setView(k)} className={`p-2 rounded-lg ${view === k ? "bg-indigo-600 text-white" : "text-slate-500"}`}><I className="w-4 h-4" /></button>)}</div>
      </div>

      {view === "board" ? (
        <div className="flex gap-4 overflow-x-auto pb-3">
          {stages.map((s) => {
            const list = shown.filter((l) => l.Stage === s.Value);
            return (
              <div key={s._id} onDragOver={(e) => { e.preventDefault(); setOver(s.Value); }} onDragLeave={() => setOver(null)} onDrop={(e) => { e.preventDefault(); setOver(null); const l = leads.find((x) => x._id === e.dataTransfer.getData("lead")); if (l && l.Stage !== s.Value) moveStage(l, s.Value); }}
                className={`min-w-[270px] w-[270px] rounded-2xl p-2 transition-colors ${over === s.Value ? "bg-indigo-50" : "bg-slate-100/60"}`}>
                <div className="flex items-center justify-between px-2 py-1.5"><span className="text-sm font-semibold inline-flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: s.Color }} />{s.Label}</span><span className="text-xs text-slate-500">{list.length} · {money(list.reduce((t, l) => t + (l.Value || 0), 0))}</span></div>
                <div className="space-y-2 mt-1 min-h-[60px]">
                  {list.map((l) => (
                    <div key={l._id} draggable onDragStart={(e) => e.dataTransfer.setData("lead", l._id)} onClick={() => setOpen({ ...l, NextFollowUp: toLocal(l.NextFollowUp) })} className="bg-white rounded-xl p-3 ring-1 ring-slate-200/80 shadow-sm cursor-pointer hover:ring-indigo-300">
                      <p className="font-medium text-slate-900 truncate">{l.Name}</p>
                      <p className="text-xs text-slate-500 truncate">{l.Business}{l.City ? ` · ${l.City}` : ""}</p>
                      <div className="flex items-center justify-between mt-2">
                        <span className="text-sm font-semibold text-slate-700">{l.Value ? money(l.Value) : ""}</span>
                        {l.NextFollowUp && <span className={`text-[11px] px-2 py-0.5 rounded-full ${due(l) ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-500"}`}>{fmtDate(l.NextFollowUp)}</span>}
                        {l.Owner && <Avatar person={l.Owner} size={22} />}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500"><tr>{["Lead", "Phone", "Stage", "Value", "Owner", "Follow-up", "Updated"].map((h) => <th key={h} className="text-left font-medium px-4 py-2.5">{h}</th>)}</tr></thead>
            <tbody>{shown.map((l) => (
              <tr key={l._id} onClick={() => setOpen({ ...l, NextFollowUp: toLocal(l.NextFollowUp) })} className="border-t border-slate-100 hover:bg-slate-50 cursor-pointer">
                <td className="px-4 py-2.5"><p className="font-medium text-slate-900">{l.Name}</p><p className="text-xs text-slate-500">{l.Business}</p></td>
                <td className="px-4 py-2.5">{l.Phone}</td>
                <td className="px-4 py-2.5"><span className="text-xs px-2 py-0.5 rounded-full" style={{ background: `${colorOf("lead_stage", l.Stage)}1f`, color: colorOf("lead_stage", l.Stage) }}>{labelOf("lead_stage", l.Stage)}</span></td>
                <td className="px-4 py-2.5">{money(l.Value)}</td><td className="px-4 py-2.5">{fullName(l.Owner)}</td>
                <td className={`px-4 py-2.5 ${due(l) ? "text-amber-600 font-medium" : ""}`}>{fmtDate(l.NextFollowUp)}</td><td className="px-4 py-2.5 text-slate-500">{timeAgo(l.updatedAt)}</td>
              </tr>
            ))}</tbody>
          </table>
        </div>
      )}

      <Modal open={!!open} onClose={() => { setOpen(null); setParams({}); }} title={open?._id ? open.Name : "New lead"} width="max-w-3xl"
        footer={<>
          {open?._id && can("leads", "delete") && <Btn variant="light" icon={Trash2} onClick={async () => { if (window.confirm("Delete lead?")) { await del(`/leads/${open._id}`); setOpen(null); load(); } }}>Delete</Btn>}
          {open?._id && open.Stage !== "won" && <Btn variant="light" icon={ArrowRightCircle} onClick={convert}>Convert to borrower</Btn>}
          <Btn onClick={save}>Save</Btn>
        </>}>
        {open && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-3">
              <Field label="Contact name"><input className={inputCls} value={open.Name} onChange={(e) => setOpen({ ...open, Name: e.target.value })} /></Field>
              <Field label="Business"><input className={inputCls} value={open.Business || ""} onChange={(e) => setOpen({ ...open, Business: e.target.value })} /></Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Phone"><div className="flex gap-1"><input className={inputCls} value={open.Phone || ""} onChange={(e) => setOpen({ ...open, Phone: e.target.value })} />{open.Phone && <a href={`tel:${open.Phone}`} className="p-2.5 rounded-xl ring-1 ring-slate-200"><Phone className="w-4 h-4" /></a>}</div></Field>
                <Field label="City"><input className={inputCls} value={open.City || ""} onChange={(e) => setOpen({ ...open, City: e.target.value })} /></Field>
                <Field label="Stage"><LookupSelect category="lead_stage" value={open.Stage} onChange={(e) => setOpen({ ...open, Stage: e.target.value })} quickAdd={false} /></Field>
                <Field label="Source"><LookupSelect category="lead_source" value={open.Source || ""} onChange={(e) => setOpen({ ...open, Source: e.target.value })} showColor={false} /></Field>
                <Field label="Expected value ₹"><input type="number" className={inputCls} value={open.Value} onChange={(e) => setOpen({ ...open, Value: Number(e.target.value) })} /></Field>
                <Field label="Next follow-up"><input type="datetime-local" className={inputCls} value={open.NextFollowUp || ""} onChange={(e) => setOpen({ ...open, NextFollowUp: e.target.value })} /></Field>
              </div>
              {open.Stage === "lost" && <Field label="Lost reason"><input className={inputCls} value={open.LostReason || ""} onChange={(e) => setOpen({ ...open, LostReason: e.target.value })} /></Field>}
              <Field label="Owner"><PeoplePicker people={people} value={open.Owner?._id || open.Owner} onChange={(v) => setOpen({ ...open, Owner: v })} placeholder="Me" /></Field>
            </div>
            <div>
              <p className="text-sm font-medium text-slate-700 mb-2">Notes & history</p>
              {open._id ? (
                <>
                  <div className="flex gap-2 mb-3"><input value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addNote()} placeholder="Called, will send documents Monday…" className={inputCls} /><button onClick={addNote} className="p-2.5 rounded-xl bg-indigo-600 text-white"><Send className="w-4 h-4" /></button></div>
                  <div className="space-y-2 max-h-80 overflow-y-auto">{[...(open.Notes || [])].reverse().map((n) => <div key={n._id} className="p-2.5 rounded-xl bg-slate-50 text-sm"><p className="text-slate-800">{n.Body}</p><p className="text-xs text-slate-400 mt-0.5">{n.By?.Name} · {timeAgo(n.At)}</p></div>)}</div>
                </>
              ) : <p className="text-sm text-slate-400">Save the lead to add notes.</p>}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
