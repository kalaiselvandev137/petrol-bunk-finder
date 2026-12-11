import React, { useCallback, useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ShieldCheck, RefreshCw, ClipboardList, AlertTriangle, Flame, Clock, CheckCircle2, ScanSearch, ChevronDown, ChevronRight, History, CalendarRange, Plus, IndianRupee, Wallet, Fingerprint, HandCoins, Users } from "lucide-react";
import toast from "react-hot-toast";
import { auditApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, StatCard, Panel, Spinner, Empty, Chip, Avatar, fmtDate, timeAgo, fullName } from "../common/ui";

const SEVERITY = { Critical: "#b91c1c", High: "#ea580c", Medium: "#d97706", Low: "#64748b" };
const STATUS = { Open: "#2563eb", "In progress": "#7c3aed", Fixed: "#0f766e", Closed: "#64748b" };
const REVIEWS = [
  { to: "/dashboard/audit/payroll", module: "payroll_audit", icon: IndianRupee, title: "Payroll Audit", text: "Payroll run and every payslip" },
  { to: "/dashboard/audit/expenses", module: "expense_audit", icon: Wallet, title: "Expense Audit", text: "Claims, bills and approvals" },
  { to: "/dashboard/audit/attendance", module: "attendance_audit", icon: Fingerprint, title: "Attendance Audit", text: "Geo-fence, face and manual marks" },
  { to: "/dashboard/audit/collections", module: "collections_audit", icon: HandCoins, title: "Collections Audit", text: "Promises, visits and follow-up" },
  { to: "/dashboard/audit/access", module: "access_review", icon: Users, title: "Access Review", text: "Roles, leavers and admin logins" },
];
const ENG = { Planned: "#64748b", Fieldwork: "#2563eb", Reporting: "#7c3aed", Completed: "#0f766e" };

export default function AuditDashboardPage() {
  const { can } = useAccess();
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState({});

  const load = useCallback(async () => {
    setLoading(true);
    try { setData(await auditApi.dashboard()); } catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  if (loading && !data) return <Spinner />;
  const S = data?.summary || {};
  const checks = data?.checks || [];
  const sev = data?.bySeverity || {};
  const maxSev = Math.max(1, ...Object.values(sev));
  const maxArea = Math.max(1, ...(data?.byArea || []).map((a) => a.n));

  const raise = (c) => nav("/dashboard/audit/findings", {
    state: { prefill: { Title: c.title, Area: c.area, Severity: c.severity, Description: `${c.hint}\n\nThe automated check found ${c.count} record${c.count === 1 ? "" : "s"}.`, Evidence: c.items.join("\n"), Source: `Check: ${c.key}` } },
  });

  return (
    <div className="space-y-4">
      <PageHeader
        icon={ShieldCheck}
        title="Audit Dashboard"
        subtitle="Automated checks on live data, open findings and the audit plan"
        actions={<>
          <Btn variant="light" icon={RefreshCw} onClick={load}>Run checks again</Btn>
          {can("activity_logs", "view") && <Link to="/dashboard/master/activity"><Btn variant="light" icon={History}>Audit trail</Btn></Link>}
          {can("audit_findings", "view") && <Link to="/dashboard/audit/findings"><Btn icon={ClipboardList}>All findings</Btn></Link>}
        </>}
      />

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        <StatCard label="Open findings" value={S.open || 0} icon={ClipboardList} color="#2563eb" sub={`${S.total || 0} raised in total`} />
        <StatCard label="Critical and high" value={(S.critical || 0) + (S.high || 0)} icon={Flame} color={(S.critical || 0) + (S.high || 0) ? "#b91c1c" : "#0f766e"} sub={`${S.critical || 0} critical`} />
        <StatCard label="Overdue" value={S.overdue || 0} icon={AlertTriangle} color={S.overdue ? "#b45309" : "#0f766e"} sub="past the fix date" />
        <StatCard label="Awaiting verification" value={S.awaitingVerification || 0} icon={Clock} color="#7c3aed" sub="owner says it is fixed" />
        <StatCard label="Closed, last 90 days" value={S.closed90 || 0} icon={CheckCircle2} color="#0f766e" />
        <StatCard label="Checks flagged" value={`${S.checksFlagged || 0} / ${S.checksTotal || 0}`} icon={ScanSearch} color={S.checksFlagged ? "#d97706" : "#0f766e"} sub="automated risk checks" />
      </div>

      {REVIEWS.some((r) => can(r.module, "view")) && (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-3">
          {REVIEWS.filter((r) => can(r.module, "view")).map((r) => { const I = r.icon; return (
            <Link key={r.to} to={r.to} className="bg-white border border-slate-200/80 rounded-xl p-4 hover:border-indigo-400 transition-colors group">
              <div className="flex items-center gap-2.5"><span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 group-hover:bg-indigo-50 group-hover:text-indigo-700 flex items-center justify-center"><I className="w-4 h-4" /></span><p className="text-sm font-semibold text-slate-900">{r.title}</p></div>
              <p className="text-xs text-slate-500 mt-2">{r.text}</p>
            </Link>
          ); })}
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Panel title="Automated risk checks" icon={ScanSearch} className="xl:col-span-2" bodyClass="p-0">
          <div className="divide-y divide-slate-100">
            {checks.map((c) => {
              const isOpen = !!open[c.key]; const flagged = c.count > 0;
              return (
                <div key={c.key}>
                  <button type="button" onClick={() => setOpen({ ...open, [c.key]: !isOpen })} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50">
                    {isOpen ? <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" /> : <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />}
                    <div className="flex-1 min-w-0"><p className="text-sm font-medium text-slate-900">{c.title}</p><p className="text-xs text-slate-500 truncate">{c.area}</p></div>
                    {c.error ? <Chip color="#64748b">Could not run</Chip> : flagged ? <><Chip color={SEVERITY[c.severity]}>{c.severity}</Chip><span className="w-9 text-right text-sm font-semibold text-slate-900">{c.count}</span></> : <Chip color="#0f766e">Clear</Chip>}
                  </button>
                  {isOpen && (
                    <div className="px-4 pb-4 pl-11 space-y-3">
                      <p className="text-sm text-slate-600">{c.hint}</p>
                      {flagged && <ul className="text-sm text-slate-700 space-y-1">{c.items.map((t, i) => <li key={i} className="truncate before:content-['•'] before:mr-2 before:text-slate-300">{t}</li>)}{c.count > c.items.length && <li className="text-xs text-slate-500">and {c.count - c.items.length} more</li>}</ul>}
                      <div className="flex flex-wrap gap-2">
                        <Link to={c.link}><Btn variant="light">View records</Btn></Link>
                        {flagged && can("audit_findings", "create") && <Btn icon={Plus} onClick={() => raise(c)}>Raise a finding</Btn>}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </Panel>

        <div className="space-y-4">
          <Panel title="Open findings by severity" icon={Flame}>
            <div className="space-y-3">
              {Object.keys(SEVERITY).map((k) => (
                <div key={k} className="grid grid-cols-[70px_1fr_24px] items-center gap-3 text-sm">
                  <span className="text-slate-600">{k}</span>
                  <div className="h-2.5 rounded bg-slate-100 overflow-hidden"><div className="h-full rounded" style={{ width: `${((sev[k] || 0) / maxSev) * 100}%`, background: SEVERITY[k] }} /></div>
                  <b className="text-right text-slate-900">{sev[k] || 0}</b>
                </div>
              ))}
            </div>
            {!!data?.byArea?.length && <>
              <p className="text-xs font-medium text-slate-500 mt-5 mb-2">By area</p>
              <div className="space-y-2">{data.byArea.map((a) => (
                <div key={a.name} className="grid grid-cols-[90px_1fr_24px] items-center gap-3 text-sm"><span className="text-slate-600 truncate">{a.name}</span><div className="h-1.5 rounded bg-slate-100"><div className="h-full rounded bg-indigo-600" style={{ width: `${(a.n / maxArea) * 100}%` }} /></div><b className="text-right text-slate-900">{a.n}</b></div>
              ))}</div>
            </>}
          </Panel>

          <Panel title="Audits in progress" icon={CalendarRange} action={can("audit_plan", "view") && <Link to="/dashboard/audit/plan" className="text-sm text-indigo-700 hover:underline">Audit plan</Link>}>
            {!data?.engagements?.length ? <p className="text-sm text-slate-500">No audits planned yet.</p> : (
              <div className="space-y-3">{data.engagements.map((e) => (
                <div key={e._id} className="flex items-start gap-3 text-sm"><div className="flex-1 min-w-0"><p className="font-medium text-slate-900 truncate">{e.Title}</p><p className="text-xs text-slate-500 truncate">{e.Area}{e.EndDate ? ` · ends ${fmtDate(e.EndDate)}` : ""}</p></div><Chip color={ENG[e.Status]}>{e.Status}</Chip></div>
              ))}</div>
            )}
          </Panel>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Panel title="Recently raised findings" icon={ClipboardList} bodyClass="p-0">
          {!data?.recent?.length ? <Empty icon={ClipboardList} title="No findings yet" text="Raise a finding from a check above or from your own review." /> : (
            <div className="divide-y divide-slate-100">{data.recent.map((f) => (
              <Link key={f._id} to="/dashboard/audit/findings" className="flex items-center gap-3 px-4 py-2.5 hover:bg-slate-50">
                <div className="flex-1 min-w-0"><p className="text-sm font-medium text-slate-900 truncate">{f.Title}</p><p className="text-xs text-slate-500 truncate">{f.Ref} · {f.Owner ? fullName(f.Owner) : "Unassigned"} · {timeAgo(f.createdAt)}</p></div>
                <Chip color={SEVERITY[f.Severity]}>{f.Severity}</Chip><Chip color={STATUS[f.Status]}>{f.Status}</Chip>
              </Link>
            ))}</div>
          )}
        </Panel>
        <Panel title="Latest activity in the system" icon={History} action={can("activity_logs", "view") && <Link to="/dashboard/master/activity" className="text-sm text-indigo-700 hover:underline">Full audit trail</Link>}>
          {!data?.activity?.length ? <p className="text-sm text-slate-500">No recorded activity yet.</p> : (
            <div className="space-y-3">{data.activity.map((a) => (
              <div key={a._id} className="flex items-start gap-3"><Avatar person={{ First_Name: a.Actor || "?" }} size={26} /><div className="min-w-0"><p className="text-sm text-slate-800"><b>{a.Actor || "System"}</b> {a.Message}</p><p className="text-xs text-slate-500">{a.Module} · {timeAgo(a.At)}</p></div></div>
            ))}</div>
          )}
        </Panel>
      </div>
    </div>
  );
}
