import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Wallet, Fingerprint, HandCoins, Users, RefreshCw, Download, Search, ScanSearch, ChevronDown, ChevronRight, Plus } from "lucide-react";
import toast from "react-hot-toast";
import { auditApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, StatCard, Panel, Spinner, Empty, Chip, inputCls } from "../common/ui";

// One page, four audits. Each audit returns the same shape: kpis, checks and a register table.
const KINDS = {
  expenses: { title: "Expense Audit", subtitle: "Claims for a month, checked for duplicates, splits, missing bills and weak approvals", icon: Wallet, area: "Finance", period: "month", label: "claim" },
  attendance: { title: "Attendance Audit", subtitle: "Check-ins for a month, checked for geo-fence, face and manual-entry exceptions", icon: Fingerprint, area: "HR", period: "month", label: "person" },
  collections: { title: "Collections Audit", subtitle: "Payment promises and field work, checked for quality and follow-up", icon: HandCoins, area: "Operations", period: "days", label: "executive" },
  access: { title: "Access Review", subtitle: "Who can do what: conflicting duties, leavers, admin logins and demo accounts", icon: Users, area: "IT Security", period: null, label: "role" },
};
const SEVERITY = { Critical: "#b91c1c", High: "#ea580c", Medium: "#d97706", Low: "#64748b" };
const STATUS = { Pending: "#d97706", Approved: "#2563eb", Paid: "#0f766e", Rejected: "#b91c1c" };
const rupee = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export default function AuditReviewPage({ kind = "expenses" }) {
  const cfg = KINDS[kind];
  const { can } = useAccess();
  const nav = useNavigate();
  const [data, setData] = useState(null);
  const [period, setPeriod] = useState("");
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState({});
  const [q, setQ] = useState("");
  const [onlyFlagged, setOnlyFlagged] = useState(false);

  const load = useCallback(async (p) => {
    setLoading(true);
    try {
      const params = cfg.period === "month" ? (p ? { month: p } : {}) : cfg.period === "days" ? (p ? { days: p } : {}) : {};
      const r = await auditApi.review(kind, params);
      setData(r); setPeriod(r.period || "");
    } catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, [kind, cfg.period]);
  useEffect(() => { setData(null); setOpen({}); setQ(""); load(""); }, [load]);

  const checks = data?.checks || [];
  const reg = data?.register;
  const periodLabel = data?.periods?.find((x) => x.value === period)?.label || "";
  const rows = useMemo(() => (reg?.rows || []).filter((r) => (!onlyFlagged || r.flags?.length) && (!q || Object.values(r).join(" ").toLowerCase().includes(q.toLowerCase()))), [reg, q, onlyFlagged]);
  const Icon = cfg.icon;

  const raise = (c) => nav("/dashboard/audit/findings", {
    state: { prefill: { Title: `${c.title}${periodLabel ? ` (${periodLabel})` : ""}`, Area: cfg.area, Severity: c.severity, Description: `${c.hint}\n\n${cfg.title}${periodLabel ? `, ${periodLabel}` : ""}: ${c.count} exception${c.count === 1 ? "" : "s"} found.`, Evidence: c.items.join("\n"), Source: `${cfg.title}: ${c.key}${period ? ` ${period}` : ""}` } },
  });

  const exportCsv = () => {
    const cols = reg.columns;
    const lines = (reg.rows || []).map((r) => cols.map((c) => csvCell(c.kind === "flags" ? (r.flags || []).join("; ") : r[c.key])).join(","));
    const blob = new Blob([[cols.map((c) => csvCell(c.label)).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `${kind}-audit${period ? `-${period}` : ""}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };

  const cell = (r, c) => {
    if (c.kind === "flags") return <div className="flex flex-wrap gap-1">{r.flags?.length ? r.flags.map((f) => <Chip key={f} color="#ea580c">{f}</Chip>) : <span className="text-slate-300">—</span>}</div>;
    if (c.kind === "money") return rupee(r[c.key]);
    if (c.kind === "chip") return <Chip color={STATUS[r[c.key]] || "#64748b"}>{r[c.key]}</Chip>;
    return r[c.key] ?? "—";
  };

  return (
    <div className="space-y-4">
      <PageHeader
        icon={Icon}
        title={cfg.title}
        subtitle={cfg.subtitle}
        actions={<>
          {data?.periods && (
            <select value={period} onChange={(e) => load(e.target.value)} className={`${inputCls} !w-auto`}>
              {data.periods.map((p) => <option key={p.value} value={p.value}>{p.label}</option>)}
            </select>
          )}
          <Btn variant="light" icon={RefreshCw} onClick={() => load(period)}>Re-run checks</Btn>
          <Btn variant="light" icon={Download} disabled={!reg?.rows?.length} onClick={exportCsv}>Export</Btn>
        </>}
      />

      {loading && !data ? <Spinner /> : !data ? null : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
            {data.kpis.map((k) => <StatCard key={k.label} label={k.label} value={k.value} sub={k.sub} color={k.tone} />)}
          </div>

          <Panel title="Checks" icon={ScanSearch} bodyClass="p-0">
            <div className="divide-y divide-slate-100">
              {checks.map((c) => {
                const isOpen = !!open[c.key]; const flagged = c.count > 0;
                return (
                  <div key={c.key}>
                    <button type="button" onClick={() => setOpen({ ...open, [c.key]: !isOpen })} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50">
                      {isOpen ? <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" /> : <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />}
                      <span className="flex-1 min-w-0 text-sm font-medium text-slate-900">{c.title}</span>
                      {flagged ? <><Chip color={c.info ? "#2563eb" : SEVERITY[c.severity]}>{c.info ? "For review" : c.severity}</Chip><span className="w-9 text-right text-sm font-semibold text-slate-900">{c.count}</span></> : <Chip color="#0f766e">Clear</Chip>}
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 pl-11 space-y-3">
                        <p className="text-sm text-slate-600">{c.hint}</p>
                        {flagged && <ul className="text-sm text-slate-700 space-y-1">{c.items.map((t, i) => <li key={i} className="before:content-['•'] before:mr-2 before:text-slate-300">{t}</li>)}{c.count > c.items.length && <li className="text-xs text-slate-500">and {c.count - c.items.length} more. Filter the table below to see them all.</li>}</ul>}
                        {flagged && !c.info && can("audit_findings", "create") && <Btn icon={Plus} onClick={() => raise(c)}>Raise a finding</Btn>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Panel>

          <div className="flex flex-wrap gap-2 items-center">
            <h2 className="text-sm font-semibold text-slate-900 mr-2">{reg.title}</h2>
            <div className="relative flex-1 min-w-[200px] max-w-sm"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search the table" className={`${inputCls} pl-9`} /></div>
            <label className="inline-flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={onlyFlagged} onChange={(e) => setOnlyFlagged(e.target.checked)} className="rounded border-slate-300" />Only flagged</label>
          </div>

          <Panel bodyClass="p-0">
            {!rows.length ? <Empty icon={Icon} title="Nothing to show" text="No records for this period, or none match the filter." /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-slate-500 border-b border-slate-100">{reg.columns.map((c) => <th key={c.key} className={`px-3 first:px-4 py-2.5 font-medium ${c.align === "right" ? "text-right" : ""}`}>{c.label}</th>)}</tr></thead>
                  <tbody>
                    {rows.map((r, i) => (
                      <tr key={`${r.id}-${i}`} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                        {reg.columns.map((c, ci) => <td key={c.key} className={`px-3 first:px-4 py-2.5 ${c.align === "right" ? "text-right" : ""} ${ci === 0 ? "font-medium text-slate-900" : "text-slate-700"}`}>{cell(r, c)}</td>)}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}
    </div>
  );
}
