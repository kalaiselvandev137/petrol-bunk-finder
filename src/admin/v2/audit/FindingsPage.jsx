import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ClipboardList, ClipboardCheck, Plus, RefreshCw, Search, Download, AlertTriangle, Clock, ShieldCheck, CircleDot, Pencil, Trash2, CheckCircle2, RotateCcw, MessageSquare } from "lucide-react";
import toast from "react-hot-toast";
import { auditApi, orgApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, StatCard, Panel, Tabs, Spinner, Empty, Chip, Avatar, Modal, Field, PeoplePicker, inputCls, fmtDate, toInputDate, timeAgo, fullName, confirmAction } from "../common/ui";

const AREAS = ["Operations", "Software", "HR", "People", "Finance", "Compliance", "IT Security"];
const SEVERITY = { Critical: "#b91c1c", High: "#ea580c", Medium: "#d97706", Low: "#64748b" };
const STATUS = { Open: "#2563eb", "In progress": "#7c3aed", Fixed: "#0f766e", Closed: "#64748b" };
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const isLate = (f) => f.Status !== "Closed" && f.DueDate && new Date(f.DueDate) < today0();
const blank = (prefill = {}) => ({ Title: "", Area: "Operations", Severity: "Medium", Owner: "", DueDate: "", Engagement: "", Description: "", Evidence: "", Recommendation: "", ...prefill });
const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export default function FindingsPage({ mine = false }) {
  const { can, user } = useAccess();
  const nav = useNavigate();
  const loc = useLocation();
  const meId = String(user?.id || user?._id || "");
  const [data, setData] = useState({ findings: [], canClose: false, canEdit: false, canCreate: false, canDelete: false });
  const [people, setPeople] = useState([]);
  const [plans, setPlans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("open");
  const [q, setQ] = useState("");
  const [sev, setSev] = useState("");
  const [area, setArea] = useState("");
  const [form, setForm] = useState(null);
  const [view, setView] = useState(null);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await (mine ? auditApi.myActions() : auditApi.findings());
      setData(r);
      setView((v) => (v ? r.findings.find((x) => x._id === v._id) || null : v));
    } catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, [mine]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    if (mine) return;
    orgApi.people().then((r) => setPeople(r.people || [])).catch(() => {});
    if (can("audit_plan", "view")) auditApi.plan().then((r) => setPlans(r.engagements || [])).catch(() => {});
  }, [mine]); // eslint-disable-line react-hooks/exhaustive-deps

  // "Raise a finding" from a dashboard check arrives with the form already filled in
  useEffect(() => {
    const pre = loc.state?.prefill;
    if (pre && !mine && data.canCreate !== undefined) { setForm(blank(pre)); nav(loc.pathname, { replace: true, state: null }); }
  }, [loc.state]); // eslint-disable-line react-hooks/exhaustive-deps

  const all = data.findings || [];
  const open = all.filter((f) => f.Status !== "Closed");
  const awaiting = all.filter((f) => f.Status === "Fixed");
  const closed = all.filter((f) => f.Status === "Closed");
  const late = all.filter(isLate);

  const groups = mine
    ? { open, closed }
    : { open: open.filter((f) => f.Status !== "Fixed"), awaiting, closed };
  const tabs = mine
    ? [{ key: "open", label: "To do", count: open.length }, { key: "closed", label: "Closed", count: closed.length }, { key: "all", label: "All", count: all.length }]
    : [{ key: "open", label: "Open", count: groups.open.length }, { key: "awaiting", label: "Awaiting verification", count: awaiting.length }, { key: "closed", label: "Closed", count: closed.length }, { key: "all", label: "All", count: all.length }];
  const rows = useMemo(() => (tab === "all" ? all : groups[tab] || []).filter((f) => (!sev || f.Severity === sev) && (!area || f.Area === area) && (!q || `${f.Ref} ${f.Title}`.toLowerCase().includes(q.toLowerCase()))), [data.findings, tab, sev, area, q]); // eslint-disable-line react-hooks/exhaustive-deps

  const run = async (fn, ok, after) => {
    setSaving(true);
    try { const r = await fn(); toast.success(ok); after?.(r); load(); } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  const exportCsv = () => {
    const head = ["Ref", "Title", "Area", "Severity", "Status", "Owner", "Due date", "Raised", "Description", "Recommendation"];
    const lines = rows.map((f) => [f.Ref, f.Title, f.Area, f.Severity, f.Status, f.Owner ? fullName(f.Owner) : "", f.DueDate ? fmtDate(f.DueDate) : "", fmtDate(f.createdAt), f.Description, f.Recommendation].map(csvCell).join(","));
    const blob = new Blob([[head.map(csvCell).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `audit-findings-${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };

  const iAmOwner = view && String(view.Owner?._id) === meId;
  const canRespond = view && view.Status !== "Closed" && (iAmOwner || data.canEdit);

  return (
    <div className="space-y-4">
      <PageHeader
        icon={mine ? ClipboardCheck : ClipboardList}
        title={mine ? "My Audit Actions" : "Audit Findings"}
        subtitle={mine ? "Audit findings assigned to you to fix" : "Every finding raised, who owns it and where it stands"}
        actions={<>
          <Btn variant="light" icon={RefreshCw} onClick={load}>Refresh</Btn>
          {!mine && <Btn variant="light" icon={Download} disabled={!rows.length} onClick={exportCsv}>Export CSV</Btn>}
          {!mine && data.canCreate && <Btn icon={Plus} onClick={() => setForm(blank())}>Raise a finding</Btn>}
        </>}
      />

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard label={mine ? "To do" : "Open findings"} value={open.length} icon={CircleDot} color="#2563eb" sub={`${all.filter((f) => ["Critical", "High"].includes(f.Severity) && f.Status !== "Closed").length} high or critical`} />
        <StatCard label="Overdue" value={late.length} icon={AlertTriangle} color={late.length ? "#b91c1c" : "#0f766e"} sub="past the due date" />
        <StatCard label={mine ? "Waiting for the auditor" : "Awaiting verification"} value={awaiting.length} icon={Clock} color="#7c3aed" sub="owner says it is fixed" />
        <StatCard label="Closed" value={closed.length} icon={ShieldCheck} color="#0f766e" />
      </div>

      <Tabs value={tab} onChange={setTab} tabs={tabs} />
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search reference or title" className={`${inputCls} pl-9`} /></div>
        <select value={sev} onChange={(e) => setSev(e.target.value)} className={`${inputCls} !w-auto`}><option value="">All severities</option>{Object.keys(SEVERITY).map((s) => <option key={s}>{s}</option>)}</select>
        <select value={area} onChange={(e) => setArea(e.target.value)} className={`${inputCls} !w-auto`}><option value="">All areas</option>{AREAS.map((s) => <option key={s}>{s}</option>)}</select>
      </div>

      <Panel bodyClass="p-0">
        {loading && !all.length ? <Spinner /> : !rows.length ? (
          <Empty icon={ClipboardList} title={mine ? "Nothing assigned to you" : "No findings here"} text={mine ? "When an auditor assigns a finding to you it will show up here." : "Raise a finding from an audit check or from your own review."} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-slate-500 border-b border-slate-100">
                <th className="px-4 py-2.5 font-medium">Finding</th><th className="px-3 py-2.5 font-medium">Severity</th><th className="px-3 py-2.5 font-medium">Status</th><th className="px-3 py-2.5 font-medium">Owner</th><th className="px-3 py-2.5 font-medium">Due</th>
              </tr></thead>
              <tbody>
                {rows.map((f) => (
                  <tr key={f._id} onClick={() => { setView(f); setNote(""); }} className="border-b border-slate-50 last:border-0 hover:bg-slate-50 cursor-pointer">
                    <td className="px-4 py-2.5 max-w-[420px]"><p className="font-medium text-slate-900 truncate">{f.Title}</p><p className="text-xs text-slate-500 truncate">{f.Ref} · {f.Area}{f.Engagement?.Title ? ` · ${f.Engagement.Title}` : ""}</p></td>
                    <td className="px-3 py-2.5"><Chip color={SEVERITY[f.Severity]}>{f.Severity}</Chip></td>
                    <td className="px-3 py-2.5"><Chip color={STATUS[f.Status]}>{f.Status}</Chip></td>
                    <td className="px-3 py-2.5">{f.Owner ? <span className="inline-flex items-center gap-2"><Avatar person={f.Owner} size={24} /><span className="text-slate-700">{f.Owner.First_Name}</span></span> : <span className="text-amber-700 text-xs font-medium">Unassigned</span>}</td>
                    <td className={`px-3 py-2.5 whitespace-nowrap ${isLate(f) ? "text-rose-700 font-medium" : "text-slate-600"}`}>{f.DueDate ? fmtDate(f.DueDate) : "—"}{isLate(f) && <p className="text-xs font-normal">overdue</p>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {/* raise / edit */}
      <Modal open={!!form} onClose={() => setForm(null)} title={form?._id ? `Edit ${form.Ref}` : "Raise a finding"} width="max-w-2xl"
        footer={<><Btn variant="light" onClick={() => setForm(null)}>Cancel</Btn><Btn loading={saving} onClick={() => run(() => auditApi.saveFinding(form), form._id ? "Finding updated" : "Finding raised", () => setForm(null))}>{form?._id ? "Save changes" : "Raise finding"}</Btn></>}>
        {form && (
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Title" required className="sm:col-span-2"><input className={inputCls} value={form.Title} onChange={(e) => setForm({ ...form, Title: e.target.value })} placeholder="What is wrong, in one line" /></Field>
            <Field label="Area"><select className={inputCls} value={form.Area} onChange={(e) => setForm({ ...form, Area: e.target.value })}>{AREAS.map((a) => <option key={a}>{a}</option>)}</select></Field>
            <Field label="Severity"><select className={inputCls} value={form.Severity} onChange={(e) => setForm({ ...form, Severity: e.target.value })}>{Object.keys(SEVERITY).map((a) => <option key={a}>{a}</option>)}</select></Field>
            <Field label="Owner (who fixes it)"><PeoplePicker people={people} value={form.Owner?._id || form.Owner || ""} onChange={(v) => setForm({ ...form, Owner: v })} placeholder="Select a person" /></Field>
            <Field label="Fix by"><input type="date" className={inputCls} value={toInputDate(form.DueDate)} onChange={(e) => setForm({ ...form, DueDate: e.target.value })} /></Field>
            {plans.length > 0 && <Field label="Part of audit" className="sm:col-span-2"><select className={inputCls} value={form.Engagement?._id || form.Engagement || ""} onChange={(e) => setForm({ ...form, Engagement: e.target.value })}><option value="">Not linked</option>{plans.map((p) => <option key={p._id} value={p._id}>{p.Title}</option>)}</select></Field>}
            <Field label="What was found" className="sm:col-span-2"><textarea rows={3} className={inputCls} value={form.Description || ""} onChange={(e) => setForm({ ...form, Description: e.target.value })} /></Field>
            <Field label="Evidence" className="sm:col-span-2"><textarea rows={2} className={inputCls} value={form.Evidence || ""} onChange={(e) => setForm({ ...form, Evidence: e.target.value })} placeholder="Where you saw it: screen, report, record numbers" /></Field>
            <Field label="Recommendation" className="sm:col-span-2"><textarea rows={2} className={inputCls} value={form.Recommendation || ""} onChange={(e) => setForm({ ...form, Recommendation: e.target.value })} /></Field>
          </div>
        )}
      </Modal>

      {/* detail */}
      <Modal open={!!view} onClose={() => setView(null)} title={view ? `${view.Ref}  ·  ${view.Title}` : ""} width="max-w-2xl"
        footer={view && !mine ? <>
          {data.canDelete && <Btn variant="light" icon={Trash2} onClick={() => confirmAction(`Delete ${view.Ref}?`) && run(() => auditApi.removeFinding(view._id), "Finding deleted", () => setView(null))}>Delete</Btn>}
          {data.canEdit && view.Status !== "Closed" && <Btn variant="light" icon={Pencil} onClick={() => { setForm({ ...view, Owner: view.Owner?._id || "", Engagement: view.Engagement?._id || "" }); setView(null); }}>Edit</Btn>}
        </> : null}>
        {view && (
          <div className="space-y-5">
            <div className="flex flex-wrap items-center gap-2">
              <Chip color={SEVERITY[view.Severity]}>{view.Severity}</Chip><Chip color={STATUS[view.Status]}>{view.Status}</Chip>
              <span className="text-sm text-slate-500">{view.Area}{view.Engagement?.Title ? ` · ${view.Engagement.Title}` : ""}</span>
              <span className={`ml-auto text-sm ${isLate(view) ? "text-rose-700 font-medium" : "text-slate-500"}`}>{view.DueDate ? `Fix by ${fmtDate(view.DueDate)}${isLate(view) ? " (overdue)" : ""}` : "No due date"}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-slate-600">{view.Owner ? <><Avatar person={view.Owner} size={26} /><span>Owner: <b className="text-slate-900">{fullName(view.Owner)}</b></span></> : "No owner assigned"}<span className="text-slate-400">·</span><span>Raised {timeAgo(view.createdAt)}{view.CreatedBy?.Name ? ` by ${view.CreatedBy.Name}` : ""}</span></div>
            {[["What was found", view.Description], ["Evidence", view.Evidence], ["Recommendation", view.Recommendation]].filter(([, t]) => t).map(([h, t]) => (
              <div key={h}><p className="text-xs font-semibold text-slate-500 mb-1">{h}</p><p className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">{t}</p></div>
            ))}

            <div>
              <p className="text-xs font-semibold text-slate-500 mb-2">History</p>
              <div className="space-y-2.5 border-l-2 border-slate-100 pl-4">
                {[...(view.Thread || [])].reverse().map((t, i) => (
                  <div key={i} className="relative">
                    <span className={`absolute -left-[22px] top-1.5 w-2.5 h-2.5 rounded-full ring-2 ring-white ${t.Kind === "response" ? "bg-emerald-500" : t.Kind === "status" ? "bg-slate-400" : "bg-indigo-500"}`} />
                    <p className="text-sm text-slate-800">{t.Text}</p>
                    <p className="text-xs text-slate-500">{t.By?.Name} · {timeAgo(t.At)}</p>
                  </div>
                ))}
              </div>
            </div>

            {canRespond && (
              <div className="rounded-lg border border-slate-200 p-3 space-y-3">
                <p className="text-sm font-medium text-slate-800 flex items-center gap-2"><MessageSquare className="w-4 h-4 text-slate-400" />{iAmOwner ? "Update your progress" : "Add a note"}</p>
                <textarea rows={2} className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder={iAmOwner ? "What has been done, or what is blocking you" : "Add a note to the history"} />
                <div className="flex flex-wrap gap-2">
                  <Btn variant="light" loading={saving} onClick={() => run(() => auditApi.respond(view._id, { Text: note }), "Note added", () => setNote(""))}>Add note</Btn>
                  {iAmOwner && view.Status === "Open" && <Btn variant="light" loading={saving} onClick={() => run(() => auditApi.respond(view._id, { Status: "In progress", Text: note }), "Marked in progress", () => setNote(""))}>Start work</Btn>}
                  {iAmOwner && <Btn icon={CheckCircle2} loading={saving} disabled={!note.trim()} onClick={() => run(() => auditApi.respond(view._id, { Status: "Fixed", Text: note }), "Sent to the auditor for verification", () => setNote(""))}>Mark as fixed</Btn>}
                </div>
              </div>
            )}

            {data.canClose && !mine && ["Fixed", "Closed"].includes(view.Status) && (
              <div className="rounded-lg border border-slate-200 p-3 space-y-3">
                <p className="text-sm font-medium text-slate-800">{view.Status === "Fixed" ? "Verify the fix" : "Closed finding"}</p>
                <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} placeholder={view.Status === "Fixed" ? "Verification note (needed to reopen)" : "Reason for reopening"} />
                <div className="flex gap-2">
                  {view.Status === "Fixed" && <Btn icon={CheckCircle2} loading={saving} onClick={() => run(() => auditApi.verify(view._id, { action: "close", Text: note }), "Finding closed", () => setNote(""))}>Verified, close it</Btn>}
                  <Btn variant="light" icon={RotateCcw} loading={saving} disabled={!note.trim()} onClick={() => run(() => auditApi.verify(view._id, { action: "reopen", Text: note }), "Finding reopened", () => setNote(""))}>Reopen</Btn>
                </div>
              </div>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
