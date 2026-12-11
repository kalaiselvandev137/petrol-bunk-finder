import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { IndianRupee, RefreshCw, Download, Search, ScanSearch, ChevronDown, ChevronRight, Plus, Users, Wallet, MinusCircle, FileWarning, Lock, Unlock } from "lucide-react";
import toast from "react-hot-toast";
import { auditApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, StatCard, Panel, Spinner, Empty, Chip, Modal, inputCls, fmtDate } from "../common/ui";

const SEVERITY = { Critical: "#b91c1c", High: "#ea580c", Medium: "#d97706", Low: "#64748b" };
const rupee = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const monthLabel = (m) => (m ? new Date(`${m}-01T12:00:00`).toLocaleDateString("en-IN", { month: "long", year: "numeric" }) : "");
const csvCell = (v) => `"${String(v ?? "").replace(/"/g, '""')}"`;

export default function PayrollAuditPage() {
  const { can } = useAccess();
  const nav = useNavigate();
  const [month, setMonth] = useState("");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [open, setOpen] = useState({});
  const [q, setQ] = useState("");
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  const [slip, setSlip] = useState(null);

  const load = useCallback(async (m) => {
    setLoading(true);
    try { const r = await auditApi.payroll(m ? { month: m } : {}); setData(r); setMonth(r.month || ""); } catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(""); }, [load]);

  const checks = data?.checks || [];
  const S = data?.summary || {};
  const run = data?.run;
  const slips = useMemo(() => (data?.payslips || []).filter((p) => (!onlyFlagged || p.Flags.length) && (!q || `${p.Name} ${p.Code || ""} ${p.Department || ""}`.toLowerCase().includes(q.toLowerCase()))), [data, q, onlyFlagged]);

  const raise = (c) => nav("/dashboard/audit/findings", {
    state: { prefill: { Title: `${c.title} (${monthLabel(month)})`, Area: "Finance", Severity: c.severity, Description: `${c.hint}\n\nPayroll for ${monthLabel(month)}: ${c.count} exception${c.count === 1 ? "" : "s"} found by the payroll audit.`, Evidence: c.items.join("\n"), Source: `Payroll check: ${c.key} ${month}` } },
  });

  const exportCsv = () => {
    const head = ["Code", "Name", "Department", "Paid days", "Unpaid days", "Gross", "Deductions", "Net", "Flags"];
    const lines = (data?.payslips || []).map((p) => [p.Code, p.Name, p.Department, p.PaidDays, p.LopDays, p.Gross, p.TotalDeductions, p.Net, p.Flags.join("; ")].map(csvCell).join(","));
    const blob = new Blob([[head.map(csvCell).join(","), ...lines].join("\n")], { type: "text/csv;charset=utf-8" });
    const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = `payroll-register-${month}.csv`; a.click(); URL.revokeObjectURL(a.href);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        icon={IndianRupee}
        title="Payroll Audit"
        subtitle="Check a month's payroll run and every payslip. Read-only"
        actions={<>
          <select value={month} onChange={(e) => load(e.target.value)} className={`${inputCls} !w-auto`} disabled={!data?.months?.length}>
            {(data?.months || []).map((m) => <option key={m.Month} value={m.Month}>{monthLabel(m.Month)} · {m.Status}</option>)}
            {!data?.months?.length && <option>No payroll yet</option>}
          </select>
          <Btn variant="light" icon={RefreshCw} onClick={() => load(month)}>Re-run checks</Btn>
          <Btn variant="light" icon={Download} disabled={!run} onClick={exportCsv}>Export register</Btn>
        </>}
      />

      {loading && !data ? <Spinner /> : !run ? (
        <Panel><Empty icon={IndianRupee} title="No payroll run to audit" text="Once HR calculates a month's payroll it appears here, with every check run against it." /></Panel>
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
            <StatCard label="Employees paid" value={S.employees} icon={Users} color="#0b6477" sub={monthLabel(month)} />
            <StatCard label="Gross pay" value={rupee(S.gross)} icon={Wallet} color="#2563eb" />
            <StatCard label="Deductions" value={rupee(S.deductions)} icon={MinusCircle} color="#d97706" />
            <StatCard label="Net pay" value={rupee(S.net)} icon={IndianRupee} color="#0f766e" />
            <StatCard label="Checks flagged" value={`${S.flaggedChecks} / ${checks.length - 1}`} icon={ScanSearch} color={S.flaggedChecks ? "#b91c1c" : "#0f766e"} sub="out of the checks that apply" />
            <StatCard label="Payslips flagged" value={S.flaggedPayslips} icon={FileWarning} color={S.flaggedPayslips ? "#ea580c" : "#0f766e"} />
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-1 text-sm text-slate-600 bg-white border border-slate-200/80 rounded-xl px-4 py-3">
            <span className="inline-flex items-center gap-2">{run.Status === "Finalized" ? <Lock className="w-4 h-4 text-emerald-600" /> : <Unlock className="w-4 h-4 text-amber-600" />}<b className="text-slate-900">{run.Status === "Finalized" ? "Finalised" : "Still a draft"}</b>{run.FinalizedAt && <span>on {fmtDate(run.FinalizedAt)}</span>}</span>
            <span>Calculated by <b className="text-slate-900">{run.CreatedBy?.Name || "—"}</b></span>
            <span>Finalised by <b className="text-slate-900">{run.FinalizedBy?.Name || "—"}</b></span>
          </div>

          <Panel title="Payroll checks" icon={ScanSearch} bodyClass="p-0">
            <div className="divide-y divide-slate-100">
              {checks.map((c) => {
                const isOpen = !!open[c.key]; const flagged = c.count > 0; const info = c.key === "salary_changes";
                return (
                  <div key={c.key}>
                    <button type="button" onClick={() => setOpen({ ...open, [c.key]: !isOpen })} className="w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-slate-50">
                      {isOpen ? <ChevronDown className="w-4 h-4 text-slate-400 shrink-0" /> : <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />}
                      <span className="flex-1 min-w-0 text-sm font-medium text-slate-900">{c.title}</span>
                      {flagged ? <><Chip color={info ? "#2563eb" : SEVERITY[c.severity]}>{info ? "For review" : c.severity}</Chip><span className="w-9 text-right text-sm font-semibold text-slate-900">{c.count}</span></> : <Chip color="#0f766e">Clear</Chip>}
                    </button>
                    {isOpen && (
                      <div className="px-4 pb-4 pl-11 space-y-3">
                        <p className="text-sm text-slate-600">{c.hint}</p>
                        {flagged && <ul className="text-sm text-slate-700 space-y-1">{c.items.map((t, i) => <li key={i} className="before:content-['•'] before:mr-2 before:text-slate-300">{t}</li>)}{c.count > c.items.length && <li className="text-xs text-slate-500">and {c.count - c.items.length} more. Filter the register below to see them all.</li>}</ul>}
                        {flagged && !info && can("audit_findings", "create") && <Btn icon={Plus} onClick={() => raise(c)}>Raise a finding</Btn>}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Panel>

          <div className="flex flex-wrap gap-2 items-center">
            <h2 className="text-sm font-semibold text-slate-900 mr-2">Payslip register</h2>
            <div className="relative flex-1 min-w-[200px] max-w-sm"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, code or department" className={`${inputCls} pl-9`} /></div>
            <label className="inline-flex items-center gap-2 text-sm text-slate-600"><input type="checkbox" checked={onlyFlagged} onChange={(e) => setOnlyFlagged(e.target.checked)} className="rounded border-slate-300" />Only flagged</label>
          </div>

          <Panel bodyClass="p-0">
            {!slips.length ? <Empty icon={IndianRupee} title="No payslips match" text="Clear the search or the flagged filter." /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-slate-500 border-b border-slate-100"><th className="px-4 py-2.5 font-medium">Employee</th><th className="px-3 py-2.5 font-medium text-right">Paid days</th><th className="px-3 py-2.5 font-medium text-right">Gross</th><th className="px-3 py-2.5 font-medium text-right">Deductions</th><th className="px-3 py-2.5 font-medium text-right">Net</th><th className="px-3 py-2.5 font-medium">Flags</th></tr></thead>
                  <tbody>
                    {slips.map((p, i) => (
                      <tr key={`${p.Employee}-${i}`} onClick={() => setSlip(p)} className="border-b border-slate-50 last:border-0 hover:bg-slate-50 cursor-pointer">
                        <td className="px-4 py-2.5"><p className="font-medium text-slate-900">{p.Name}</p><p className="text-xs text-slate-500">{[p.Code, p.Department].filter(Boolean).join(" · ")}</p></td>
                        <td className="px-3 py-2.5 text-right text-slate-700">{p.PaidDays}{p.LopDays ? <span className="text-xs text-slate-400"> / {p.DaysInMonth}</span> : null}</td>
                        <td className="px-3 py-2.5 text-right">{rupee(p.Gross)}</td>
                        <td className="px-3 py-2.5 text-right text-slate-600">{rupee(p.TotalDeductions)}</td>
                        <td className="px-3 py-2.5 text-right font-semibold text-slate-900">{rupee(p.Net)}</td>
                        <td className="px-3 py-2.5"><div className="flex flex-wrap gap-1">{p.Flags.length ? p.Flags.map((f) => <Chip key={f} color="#ea580c">{f}</Chip>) : <span className="text-slate-300">—</span>}</div></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      )}

      <Modal open={!!slip} onClose={() => setSlip(null)} title={slip ? `Payslip · ${slip.Name}` : ""} width="max-w-lg">
        {slip && (
          <div className="space-y-4">
            <p className="text-sm text-slate-500">{[slip.Code, slip.Designation, slip.Department].filter(Boolean).join(" · ")} · {monthLabel(month)}</p>
            {!!slip.Flags.length && <div className="flex flex-wrap gap-1.5">{slip.Flags.map((f) => <Chip key={f} color="#ea580c">{f}</Chip>)}</div>}
            <div className="grid grid-cols-3 gap-2 text-center">
              {[["Paid days", slip.PaidDays], ["Unpaid days", slip.LopDays], ["Late marks", slip.Lates || 0]].map(([l, v]) => <div key={l} className="bg-slate-50 rounded-lg py-2"><p className="text-lg font-semibold text-slate-900">{v}</p><p className="text-xs text-slate-500">{l}</p></div>)}
            </div>
            <div className="grid sm:grid-cols-2 gap-4 text-sm">
              <div><p className="text-xs font-semibold text-slate-500 mb-2">Earnings</p>{(slip.Earnings || []).map((e, i) => <div key={i} className="flex justify-between py-1 border-b border-slate-50"><span className="text-slate-700">{e.Name}</span><span>{rupee(e.Amount)}</span></div>)}<div className="flex justify-between pt-2 font-semibold"><span>Gross</span><span>{rupee(slip.Gross)}</span></div></div>
              <div><p className="text-xs font-semibold text-slate-500 mb-2">Deductions</p>{(slip.Deductions || []).map((e, i) => <div key={i} className="flex justify-between py-1 border-b border-slate-50"><span className="text-slate-700">{e.Name}</span><span>{rupee(e.Amount)}</span></div>)}{!slip.Deductions?.length && <p className="text-slate-400 py-1">None</p>}<div className="flex justify-between pt-2 font-semibold"><span>Total</span><span>{rupee(slip.TotalDeductions)}</span></div></div>
            </div>
            <div className="flex justify-between items-center bg-slate-900 text-white rounded-lg px-4 py-3"><span className="text-sm">Net pay</span><span className="text-lg font-semibold">{rupee(slip.Net)}</span></div>
          </div>
        )}
      </Modal>
    </div>
  );
}
