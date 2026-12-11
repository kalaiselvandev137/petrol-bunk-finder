import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { CalendarRange, Plus, RefreshCw, Pencil, Trash2, ClipboardList, Search, FileCheck2, Clock3 } from "lucide-react";
import toast from "react-hot-toast";
import { auditApi, orgApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, StatCard, Panel, Spinner, Empty, Chip, Avatar, Modal, Field, PeoplePicker, inputCls, fmtDate, toInputDate, fullName, confirmAction } from "../common/ui";

const AREAS = ["Operations", "Software", "HR", "People", "Finance", "Compliance", "IT Security"];
const STATUSES = ["Planned", "Fieldwork", "Reporting", "Completed"];
const STATUS_COLOR = { Planned: "#64748b", Fieldwork: "#2563eb", Reporting: "#7c3aed", Completed: "#0f766e" };
const blank = () => ({ Title: "", Area: "Operations", Period: "", Scope: "", Lead: "", StartDate: "", EndDate: "", Status: "Planned" });
const t = (d) => new Date(d).getTime();

export default function AuditPlanPage() {
  const { can } = useAccess();
  const [rows, setRows] = useState([]);
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { setRows((await auditApi.plan()).engagements || []); } catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); orgApi.people().then((r) => setPeople(r.people || [])).catch(() => {}); }, [load]);

  const count = (s) => rows.filter((r) => r.Status === s).length;
  const shown = useMemo(() => rows.filter((r) => (!status || r.Status === status) && (!q || `${r.Title} ${r.Area} ${r.Period || ""}`.toLowerCase().includes(q.toLowerCase()))), [rows, status, q]);

  // timeline: one bar per audit, positioned between the earliest start and the latest end
  const dated = rows.filter((r) => r.StartDate && r.EndDate);
  const min = dated.length ? Math.min(...dated.map((r) => t(r.StartDate))) : 0;
  const max = dated.length ? Math.max(...dated.map((r) => t(r.EndDate))) : 1;
  const span = Math.max(max - min, 864e5 * 7);
  const nowPct = Math.min(100, Math.max(0, ((Date.now() - min) / span) * 100));

  const save = async () => {
    setSaving(true);
    try { await auditApi.savePlan(form); toast.success("Audit saved"); setForm(null); load(); } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };
  const remove = async (r) => {
    if (!confirmAction(`Remove "${r.Title}" from the plan? Its findings stay, but are unlinked.`)) return;
    try { await auditApi.removePlan(r._id); toast.success("Removed"); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        icon={CalendarRange}
        title="Audit Plan"
        subtitle="What is being audited, by whom and when"
        actions={<><Btn variant="light" icon={RefreshCw} onClick={load}>Refresh</Btn>{can("audit_plan", "create") && <Btn icon={Plus} onClick={() => setForm(blank())}>Plan an audit</Btn>}</>}
      />

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard label="Planned" value={count("Planned")} icon={CalendarRange} color="#64748b" />
        <StatCard label="In fieldwork" value={count("Fieldwork")} icon={Search} color="#2563eb" />
        <StatCard label="Reporting" value={count("Reporting")} icon={Clock3} color="#7c3aed" />
        <StatCard label="Completed" value={count("Completed")} icon={FileCheck2} color="#0f766e" />
      </div>

      {dated.length > 0 && (
        <Panel title="Timeline" icon={CalendarRange} bodyClass="p-4">
          <div className="flex justify-between text-xs text-slate-500 mb-2"><span>{fmtDate(min)}</span><span>{fmtDate(max)}</span></div>
          <div className="relative space-y-2">
            <div className="absolute top-0 bottom-0 w-px bg-rose-400/70 z-10" style={{ left: `${nowPct}%` }} title="Today" />
            {dated.map((r) => (
              <div key={r._id} className="relative h-7 rounded bg-slate-50">
                <div className="absolute top-0 bottom-0 rounded flex items-center px-2 text-xs font-medium text-white truncate" style={{ left: `${((t(r.StartDate) - min) / span) * 100}%`, width: `${Math.max(((t(r.EndDate) - t(r.StartDate)) / span) * 100, 6)}%`, background: STATUS_COLOR[r.Status] }}>{r.Title}</div>
              </div>
            ))}
          </div>
        </Panel>
      )}

      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search audits" className={`${inputCls} pl-9`} /></div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} !w-auto`}><option value="">All statuses</option>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select>
      </div>

      <Panel bodyClass="p-0">
        {loading && !rows.length ? <Spinner /> : !shown.length ? <Empty icon={CalendarRange} title="No audits planned" text="Plan the audits for the year, then link findings to them." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-slate-500 border-b border-slate-100"><th className="px-4 py-2.5 font-medium">Audit</th><th className="px-3 py-2.5 font-medium">Lead</th><th className="px-3 py-2.5 font-medium">Dates</th><th className="px-3 py-2.5 font-medium">Status</th><th className="px-3 py-2.5 font-medium">Findings</th><th className="px-3 py-2.5" /></tr></thead>
              <tbody>
                {shown.map((r) => (
                  <tr key={r._id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                    <td className="px-4 py-2.5 max-w-[360px]"><p className="font-medium text-slate-900 truncate">{r.Title}</p><p className="text-xs text-slate-500 truncate">{r.Area}{r.Period ? ` · ${r.Period}` : ""}{r.Scope ? ` · ${r.Scope}` : ""}</p></td>
                    <td className="px-3 py-2.5">{r.Lead ? <span className="inline-flex items-center gap-2"><Avatar person={r.Lead} size={24} /><span className="text-slate-700">{fullName(r.Lead)}</span></span> : "—"}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-slate-600">{r.StartDate ? fmtDate(r.StartDate) : "—"}{r.EndDate ? ` to ${fmtDate(r.EndDate)}` : ""}</td>
                    <td className="px-3 py-2.5"><Chip color={STATUS_COLOR[r.Status]}>{r.Status}</Chip></td>
                    <td className="px-3 py-2.5">{can("audit_findings", "view") ? <Link to="/dashboard/audit/findings" className="inline-flex items-center gap-1.5 text-slate-700 hover:text-indigo-700"><ClipboardList className="w-3.5 h-3.5 text-slate-400" />{r.Findings?.open || 0} open · {r.Findings?.closed || 0} closed</Link> : <span>{r.Findings?.open || 0} open</span>}</td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      {can("audit_plan", "edit") && <button onClick={() => setForm({ ...r, Lead: r.Lead?._id || "", StartDate: toInputDate(r.StartDate), EndDate: toInputDate(r.EndDate) })} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500" title="Edit"><Pencil className="w-4 h-4" /></button>}
                      {can("audit_plan", "delete") && <button onClick={() => remove(r)} className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600" title="Remove"><Trash2 className="w-4 h-4" /></button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?._id ? "Edit audit" : "Plan an audit"} width="max-w-xl" footer={<><Btn variant="light" onClick={() => setForm(null)}>Cancel</Btn><Btn loading={saving} onClick={save}>Save audit</Btn></>}>
        {form && (
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Title" required className="sm:col-span-2"><input className={inputCls} value={form.Title} onChange={(e) => setForm({ ...form, Title: e.target.value })} placeholder="Q3 collections and DPD review" /></Field>
            <Field label="Area"><select className={inputCls} value={form.Area} onChange={(e) => setForm({ ...form, Area: e.target.value })}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></Field>
            <Field label="Period under audit"><input className={inputCls} value={form.Period || ""} onChange={(e) => setForm({ ...form, Period: e.target.value })} placeholder="Jul to Sep 2026" /></Field>
            <Field label="Lead auditor"><PeoplePicker people={people} value={form.Lead} onChange={(v) => setForm({ ...form, Lead: v })} placeholder="Select a person" /></Field>
            <Field label="Status"><select className={inputCls} value={form.Status} onChange={(e) => setForm({ ...form, Status: e.target.value })}>{STATUSES.map((a) => <option key={a}>{a}</option>)}</select></Field>
            <Field label="Starts"><input type="date" className={inputCls} value={form.StartDate} onChange={(e) => setForm({ ...form, StartDate: e.target.value })} /></Field>
            <Field label="Ends"><input type="date" className={inputCls} value={form.EndDate} onChange={(e) => setForm({ ...form, EndDate: e.target.value })} /></Field>
            <Field label="Scope" className="sm:col-span-2"><textarea rows={2} className={inputCls} value={form.Scope || ""} onChange={(e) => setForm({ ...form, Scope: e.target.value })} placeholder="What will be checked" /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
