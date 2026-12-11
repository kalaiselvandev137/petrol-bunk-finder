import React, { useEffect, useState } from "react";
import { Zap, Plus, Pencil, CheckCircle, Trash2, ArrowRight } from "lucide-react";
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend } from "recharts";
import toast from "react-hot-toast";
import { get, post, put, del } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { Btn, Modal, Field, inputCls, toInputDate, fmtDate, Avatar } from "../common/ui";

export default function SprintsTab({ projectId, tasks, labelOf, colorOf, onOpenTask, onChanged }) {
  const { can } = useAccess();
  const [sprints, setSprints] = useState([]);
  const [active, setActive] = useState(null);
  const [burn, setBurn] = useState(null);
  const [form, setForm] = useState(null);
  const [pick, setPick] = useState([]);
  const load = () => get(`/projects/${projectId}/sprints`).then((r) => { setSprints(r.sprints); setActive((a) => r.sprints.find((s) => s._id === a?._id) || r.sprints.find((s) => s.Status === "Active") || r.sprints[0] || null); });
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [projectId]);
  useEffect(() => { if (active) get(`/sprints/${active._id}/burndown`).then(setBurn); else setBurn(null); }, [active, tasks]);

  const save = async () => { try { await post(`/projects/${projectId}/sprints`, form); toast.success("Sprint saved"); setForm(null); load(); } catch (e) { toast.error(errMsg(e)); } };
  const move = async (ids, sprint) => { await put("/tasks-sprint", { tasks: ids, sprint }); setPick([]); onChanged(); load(); };
  const inSprint = tasks.filter((t) => active && String(t.Sprint) === String(active._id));
  const backlog = tasks.filter((t) => !t.Sprint && !t.CompletedAt);
  const edit = can("projects", "edit");

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {sprints.map((s) => (
          <button key={s._id} onClick={() => setActive(s)} className={`px-3.5 py-2 rounded-xl text-sm font-medium ring-1 ${active?._id === s._id ? "bg-indigo-600 text-white ring-indigo-600" : "bg-white ring-slate-200 text-slate-700"}`}>
            {s.Name} <span className={`ml-1 text-[11px] ${active?._id === s._id ? "text-indigo-100" : "text-slate-400"}`}>{s.Status === "Active" ? "● active" : s.Status.toLowerCase()}</span>
          </button>
        ))}
        {edit && <Btn variant="light" icon={Plus} onClick={() => setForm({ Name: `Sprint ${sprints.length + 1}`, Goal: "", Start: toInputDate(new Date()), End: toInputDate(new Date(Date.now() + 13 * 864e5)), Status: sprints.some((s) => s.Status === "Active") ? "Planned" : "Active" })}>New sprint</Btn>}
      </div>
      {!active ? <div className="stk p-10 text-center text-slate-500">Plan work in 1–2 week sprints. Create the first sprint to get a burndown chart.</div> : (
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-4">
          <div className="space-y-4">
            <div className="stk p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-lg text-slate-900 flex items-center gap-2"><Zap className="w-5 h-5 text-amber-500" />{active.Name}</h3>
                  <p className="text-sm text-slate-500">{fmtDate(active.Start)} → {fmtDate(active.End)} · {active.Stats.done}/{active.Stats.total} done{active.Goal ? ` · ${active.Goal}` : ""}</p>
                </div>
                {edit && <div className="flex gap-1">
                  <button onClick={() => setForm({ ...active, Start: toInputDate(active.Start), End: toInputDate(active.End) })} className="p-2 rounded-lg hover:bg-slate-100"><Pencil className="w-4 h-4" /></button>
                  {active.Status !== "Completed" && <Btn variant="light" icon={CheckCircle} onClick={async () => { if (window.confirm("Close sprint? Unfinished tasks move to the next sprint.")) { try { const r = await post(`/sprints/${active._id}/complete`); toast.success(r.message); onChanged(); load(); } catch (e) { toast.error(errMsg(e)); } } }}>Close sprint</Btn>}
                  <button onClick={async () => { if (window.confirm("Delete sprint? Tasks go back to the backlog.")) { await del(`/sprints/${active._id}`); setActive(null); onChanged(); load(); } }} className="p-2 rounded-lg hover:bg-rose-50 text-rose-500"><Trash2 className="w-4 h-4" /></button>
                </div>}
              </div>
              {burn && (
                <div className="h-56 mt-4">
                  <ResponsiveContainer>
                    <LineChart data={burn.days}><CartesianGrid strokeDasharray="3 3" vertical={false} /><XAxis dataKey="label" fontSize={11} /><YAxis fontSize={11} /><Tooltip /><Legend />
                      <Line dataKey="ideal" name="Ideal" stroke="#94a3b8" strokeDasharray="5 5" dot={false} />
                      <Line dataKey="remaining" name="Remaining (h)" stroke="var(--brand)" strokeWidth={2.5} connectNulls={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
            <div className="stk divide-y divide-slate-100">
              <p className="px-5 py-3 font-semibold text-slate-900">In this sprint ({inSprint.length})</p>
              {inSprint.map((t) => (
                <div key={t._id} className="flex items-center gap-3 px-5 py-2.5 hover:bg-slate-50 cursor-pointer" onClick={() => onOpenTask(t)}>
                  <span className="text-xs font-semibold text-slate-400 w-16">{t.Key}</span>
                  <span className="flex-1 text-sm text-slate-900 truncate">{t.Title}</span>
                  <span className="tag" style={{ background: colorOf("task_status", t.Status) }}>{labelOf("task_status", t.Status)}</span>
                  <span className="text-xs text-slate-500 w-10 text-right">{t.EstimateHours || 0}h</span>
                  {t.Assignee ? <Avatar person={t.Assignee} size={24} /> : <span className="w-6" />}
                  {edit && <button onClick={(e) => { e.stopPropagation(); move([t._id], null); }} className="text-xs text-slate-400 hover:text-rose-600">remove</button>}
                </div>
              ))}
            </div>
          </div>
          <div className="stk h-fit">
            <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
              <p className="font-semibold text-slate-900">Backlog ({backlog.length})</p>
              {edit && pick.length > 0 && <button onClick={() => move(pick, active._id)} className="text-sm font-medium text-indigo-600 inline-flex items-center gap-1">Add {pick.length} <ArrowRight className="w-3.5 h-3.5" /></button>}
            </div>
            <div className="max-h-[60vh] overflow-y-auto divide-y divide-slate-50">
              {backlog.map((t) => (
                <label key={t._id} className="flex items-center gap-3 px-5 py-2.5 hover:bg-slate-50 cursor-pointer">
                  {edit && <input type="checkbox" checked={pick.includes(t._id)} onChange={(e) => setPick(e.target.checked ? [...pick, t._id] : pick.filter((x) => x !== t._id))} />}
                  <span className="flex-1 min-w-0"><span className="block text-xs text-slate-400">{t.Key} · {t.EstimateHours || 0}h</span><span className="block text-sm text-slate-900 truncate">{t.Title}</span></span>
                </label>
              ))}
              {!backlog.length && <p className="px-5 py-6 text-sm text-slate-400">Backlog is empty.</p>}
            </div>
          </div>
        </div>
      )}
      <Modal open={!!form} onClose={() => setForm(null)} title={form?._id ? "Edit sprint" : "New sprint"} width="max-w-md" footer={<><Btn variant="light" onClick={() => setForm(null)}>Cancel</Btn><Btn onClick={save}>Save</Btn></>}>
        {form && (
          <div className="space-y-4">
            <Field label="Name"><input className={inputCls} value={form.Name} onChange={(e) => setForm({ ...form, Name: e.target.value })} /></Field>
            <Field label="Sprint goal"><input className={inputCls} value={form.Goal || ""} onChange={(e) => setForm({ ...form, Goal: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Start"><input type="date" className={inputCls} value={form.Start} onChange={(e) => setForm({ ...form, Start: e.target.value })} /></Field>
              <Field label="End"><input type="date" className={inputCls} value={form.End} onChange={(e) => setForm({ ...form, End: e.target.value })} /></Field>
            </div>
            <Field label="Status"><select className={inputCls} value={form.Status} onChange={(e) => setForm({ ...form, Status: e.target.value })}>{["Planned", "Active", "Completed"].map((s) => <option key={s}>{s}</option>)}</select></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
