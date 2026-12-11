import React, { useEffect, useState } from "react";
import { IndianRupee, Calculator, CheckCircle, RotateCcw, Download, Settings2, Users, Pencil, Plus, Trash2, Lock } from "lucide-react";
import toast from "react-hot-toast";
import { get, post, put, download, money } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, Modal, Field, inputCls, StatCard, Spinner, Avatar, fullName, Empty } from "../common/ui";

const thisMonth = () => new Date().toLocaleDateString("en-CA").slice(0, 7);
const Tab = ({ on, children, ...p }) => <button {...p} className={`px-4 py-2 rounded-lg text-sm font-medium ${on ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>{children}</button>;

function RunTab({ can }) {
  const [month, setMonth] = useState(thisMonth());
  const [run, setRun] = useState(null);
  const [busy, setBusy] = useState(false);
  const [view, setView] = useState(null);
  const load = () => get(`/payroll/runs/${month}`).then((r) => setRun(r.run)).catch(() => setRun(null));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [month]);
  const act = async (fn, msg) => { setBusy(true); try { const r = await fn(); toast.success(r.message || msg); load(); } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); } };
  const T = run?.Totals || {};
  const final = run?.Status === "Finalized";
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className={`${inputCls} w-auto`} />
        {can("payroll", "create") && !final && <Btn icon={Calculator} loading={busy} onClick={() => act(() => post("/payroll/runs", { month }))}>{run ? "Recalculate" : "Calculate payroll"}</Btn>}
        {run && !final && can("payroll", "approve") && <Btn variant="light" icon={CheckCircle} onClick={() => window.confirm("Finalize and publish payslips to employees?") && act(() => post(`/payroll/runs/${month}/finalize`))}>Finalize & publish</Btn>}
        {final && can("payroll", "approve") && <Btn variant="light" icon={RotateCcw} onClick={() => act(() => post(`/payroll/runs/${month}/reopen`))}>Reopen</Btn>}
        {run && <Btn variant="light" icon={Download} onClick={() => download(`/exports/payroll`, `payroll-${month}.xlsx`, { month })}>Excel</Btn>}
        {run && <span className={`ml-auto text-xs font-semibold px-2.5 py-1 rounded-full ${final ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>{final ? <><Lock className="w-3 h-3 inline" /> Finalized</> : "Draft"}</span>}
      </div>
      {!run ? <div className="bg-white border border-slate-200/80 rounded-2xl"><Empty icon={IndianRupee} title="No payroll for this month yet" text="Set salaries in the Salary tab, then calculate. Attendance, leave, late marks and overtime are applied automatically." /></div> : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <StatCard label="Employees" value={T.Employees} icon={Users} />
            <StatCard label="Gross" value={money(T.Gross)} icon={IndianRupee} color="#0284c7" />
            <StatCard label="Deductions" value={money(T.Deductions)} icon={IndianRupee} color="#e11d48" />
            <StatCard label="Net pay" value={money(T.Net)} icon={IndianRupee} color="#059669" />
          </div>
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-500"><tr>{["Employee", "Paid days", "LOP", "Lates", "OT h", "Gross", "Deductions", "Net", ""].map((h) => <th key={h} className="text-left font-medium px-4 py-2.5">{h}</th>)}</tr></thead>
              <tbody>
                {run.Items.map((i) => (
                  <tr key={i.Employee} className="border-t border-slate-100 hover:bg-slate-50/60">
                    <td className="px-4 py-2.5"><p className="font-medium text-slate-900">{i.Name}</p><p className="text-xs text-slate-500">{i.Code} {i.Designation}</p></td>
                    <td className="px-4 py-2.5">{i.PaidDays}/{i.DaysInMonth}</td>
                    <td className={`px-4 py-2.5 ${i.LopDays ? "text-rose-600 font-medium" : ""}`}>{i.LopDays}</td>
                    <td className="px-4 py-2.5">{i.Lates}</td><td className="px-4 py-2.5">{i.OtHours || "—"}</td>
                    <td className="px-4 py-2.5">{money(i.Gross)}</td><td className="px-4 py-2.5 text-rose-600">{money(i.TotalDeductions)}</td>
                    <td className="px-4 py-2.5 font-semibold text-slate-900">{money(i.Net)}</td>
                    <td className="px-4 py-2.5"><button onClick={() => setView(i)} className="text-indigo-600 text-xs hover:underline">Payslip</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
      <Modal open={!!view} onClose={() => setView(null)} title={`Payslip · ${view?.Name} · ${month}`}>{view && <Payslip p={{ ...view, Month: month }} />}</Modal>
    </div>
  );
}

export function Payslip({ p, bank }) {
  return (
    <div className="payslip text-sm">
      <div className="grid grid-cols-2 gap-x-6 gap-y-1 text-slate-600 mb-4">
        <span>Employee: <b className="text-slate-900">{p.Name}</b></span><span>Month: <b className="text-slate-900">{p.Month}</b></span>
        <span>Code: {p.Code || "—"}</span><span>Designation: {p.Designation || "—"}</span>
        <span>Paid days: {p.PaidDays} / {p.DaysInMonth}</span><span>LOP days: {p.LopDays}</span>
        {bank?.BankName && <span>Bank: {bank.BankName} ••{bank.AccountLast4}</span>}{bank?.UAN && <span>UAN: {bank.UAN}</span>}
      </div>
      <div className="grid grid-cols-2 gap-4">
        {[["Earnings", p.Earnings, p.Gross], ["Deductions", p.DeductionsList, p.TotalDeductions]].map(([t, list, total]) => (
          <div key={t} className="rounded-xl ring-1 ring-slate-200 overflow-hidden">
            <p className="px-3 py-2 bg-slate-50 font-semibold text-slate-900">{t}</p>
            {(list || []).map((x) => <div key={x.Name} className="flex justify-between px-3 py-1.5 border-t border-slate-100"><span>{x.Name}</span><span>{money(x.Amount)}</span></div>)}
            <div className="flex justify-between px-3 py-2 border-t border-slate-200 font-semibold"><span>Total</span><span>{money(total)}</span></div>
          </div>
        ))}
      </div>
      <div className="mt-4 p-4 rounded-xl bg-indigo-50 flex justify-between items-center"><span className="font-semibold text-indigo-900">Net pay</span><span className="text-2xl font-bold text-indigo-700">{money(p.Net)}</span></div>
    </div>
  );
}

function SalaryTab({ can }) {
  const [rows, setRows] = useState(null);
  const [edit, setEdit] = useState(null);
  const [q, setQ] = useState("");
  const load = () => get("/payroll/structures").then((r) => setRows(r.rows));
  useEffect(() => { load(); }, []);
  const save = async () => { try { await post("/payroll/structures", edit); toast.success("Saved"); setEdit(null); load(); } catch (e) { toast.error(errMsg(e)); } };
  const list = (k) => (edit[k] || []);
  const setList = (k, i, f, v) => setEdit({ ...edit, [k]: list(k).map((x, j) => (j === i ? { ...x, [f]: f === "Amount" ? Number(v) : v } : x)) });
  if (!rows) return <Spinner />;
  return (
    <div className="space-y-3">
      <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search employee" className={`${inputCls} max-w-xs`} />
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm divide-y divide-slate-100">
        {rows.filter((r) => fullName(r.employee).toLowerCase().includes(q.toLowerCase())).map(({ employee: e, structure: s }) => (
          <div key={e._id} className="flex items-center gap-3 px-4 py-3">
            <Avatar person={e} size={36} />
            <div className="flex-1 min-w-0"><p className="font-medium text-slate-900 truncate">{fullName(e)}</p><p className="text-xs text-slate-500">{e.Designation} {e.Department?.Name ? `· ${e.Department.Name}` : ""}</p></div>
            <p className={`text-sm font-semibold ${s?.MonthlyGross ? "text-slate-900" : "text-slate-400"}`}>{s?.MonthlyGross ? `${money(s.MonthlyGross)}/mo` : "Not set"}</p>
            {can("payroll", "edit") && <button onClick={() => setEdit({ Employee: e._id, Name: fullName(e), MonthlyGross: 0, Allowances: [], Deductions: [], PfApplicable: true, EsiApplicable: true, PtApplicable: true, ...s })} className="p-2 rounded-lg hover:bg-slate-100"><Pencil className="w-4 h-4" /></button>}
          </div>
        ))}
      </div>
      <Modal open={!!edit} onClose={() => setEdit(null)} title={`Salary · ${edit?.Name}`} footer={<><Btn variant="light" onClick={() => setEdit(null)}>Cancel</Btn><Btn onClick={save}>Save</Btn></>}>
        {edit && (
          <div className="space-y-4">
            <Field label="Monthly gross (₹)" hint="Basic, HRA and special allowance are split automatically by the payroll rules"><input type="number" className={inputCls} value={edit.MonthlyGross} onChange={(e) => setEdit({ ...edit, MonthlyGross: Number(e.target.value) })} /></Field>
            {[["Allowances", "Fixed allowance inside gross (conveyance, phone…)"], ["Deductions", "Fixed monthly deduction (loan, advance…)"]].map(([k, hint]) => (
              <Field key={k} label={k} hint={hint}>
                {list(k).map((x, i) => (
                  <div key={i} className="flex gap-2 mb-2">
                    <input className={inputCls} placeholder="Name" value={x.Name} onChange={(e) => setList(k, i, "Name", e.target.value)} />
                    <input type="number" className={`${inputCls} w-32`} placeholder="₹" value={x.Amount} onChange={(e) => setList(k, i, "Amount", e.target.value)} />
                    <button onClick={() => setEdit({ ...edit, [k]: list(k).filter((_, j) => j !== i) })} className="p-2 text-rose-500"><Trash2 className="w-4 h-4" /></button>
                  </div>
                ))}
                <button onClick={() => setEdit({ ...edit, [k]: [...list(k), { Name: "", Amount: 0 }] })} className="text-sm text-indigo-600 inline-flex items-center gap-1"><Plus className="w-3.5 h-3.5" /> Add</button>
              </Field>
            ))}
            <div className="flex flex-wrap gap-4 text-sm">{[["PfApplicable", "PF"], ["EsiApplicable", "ESI"], ["PtApplicable", "Professional tax"]].map(([k, l]) => <label key={k} className="flex items-center gap-2"><input type="checkbox" checked={!!edit[k]} onChange={(e) => setEdit({ ...edit, [k]: e.target.checked })} />{l}</label>)}</div>
            <div className="grid grid-cols-2 gap-3">
              {[["BankName", "Bank"], ["AccountLast4", "A/c last 4 digits"], ["UAN", "UAN"], ["PAN", "PAN"]].map(([k, l]) => <Field key={k} label={l}><input className={inputCls} maxLength={k === "AccountLast4" ? 4 : 40} value={edit[k] || ""} onChange={(e) => setEdit({ ...edit, [k]: e.target.value })} /></Field>)}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}

function RulesTab({ can }) {
  const [s, setS] = useState(null);
  useEffect(() => { get("/payroll/settings").then((r) => setS(r.settings)); }, []);
  if (!s) return <Spinner />;
  const N = (k) => ({ type: "number", className: inputCls, value: s[k] ?? "", onChange: (e) => setS({ ...s, [k]: Number(e.target.value) }), disabled: !can("payroll", "edit") });
  const B = (k, l) => <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!s[k]} disabled={!can("payroll", "edit")} onChange={(e) => setS({ ...s, [k]: e.target.checked })} />{l}</label>;
  const save = async () => { try { await put("/payroll/settings", s); toast.success("Payroll rules saved"); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-6 space-y-6 max-w-4xl">
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Field label="Basic % of gross"><input {...N("BasicPercent")} /></Field>
        <Field label="HRA % of basic"><input {...N("HraPercent")} /></Field>
        <Field label="Day basis"><select className={inputCls} value={s.DayBasis} onChange={(e) => setS({ ...s, DayBasis: e.target.value })}><option value="actual">Actual days in month</option><option value="30">30 days</option><option value="26">26 days</option></select></Field>
        <Field label="Late marks = ½ day LOP"><input {...N("LatesPerHalfDay")} /></Field>
      </div>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="space-y-2 p-4 rounded-xl ring-1 ring-slate-200">{B("PfEnabled", "Provident Fund")}<Field label="PF %"><input {...N("PfPercent")} /></Field><Field label="PF wage cap ₹"><input {...N("PfWageCap")} /></Field></div>
        <div className="space-y-2 p-4 rounded-xl ring-1 ring-slate-200">{B("EsiEnabled", "ESI")}<Field label="ESI % (employee)"><input {...N("EsiPercent")} /></Field><Field label="Gross limit ₹"><input {...N("EsiGrossLimit")} /></Field></div>
        <div className="space-y-2 p-4 rounded-xl ring-1 ring-slate-200">{B("OtEnabled", "Pay overtime")}<Field label="OT rate × hourly"><input {...N("OtMultiplier")} step="0.25" /></Field>{B("CountAbsentAsLop", "Unmarked working day = LOP")}</div>
      </div>
      <div>
        <div className="flex items-center justify-between">{B("PtEnabled", "Professional tax (monthly slabs on gross)")}</div>
        <div className="mt-2 space-y-2">
          {(s.PtSlabs || []).map((x, i) => (
            <div key={i} className="flex items-center gap-2 text-sm">
              <input type="number" className={`${inputCls} w-32`} value={x.From} onChange={(e) => setS({ ...s, PtSlabs: s.PtSlabs.map((y, j) => (j === i ? { ...y, From: Number(e.target.value) } : y)) })} /> to
              <input type="number" className={`${inputCls} w-36`} value={x.To} onChange={(e) => setS({ ...s, PtSlabs: s.PtSlabs.map((y, j) => (j === i ? { ...y, To: Number(e.target.value) } : y)) })} /> → ₹
              <input type="number" className={`${inputCls} w-24`} value={x.Amount} onChange={(e) => setS({ ...s, PtSlabs: s.PtSlabs.map((y, j) => (j === i ? { ...y, Amount: Number(e.target.value) } : y)) })} />
            </div>
          ))}
        </div>
        <p className="text-xs text-amber-600 mt-2">Defaults are approximate Tamil Nadu monthly amounts — please confirm with your auditor.</p>
      </div>
      {can("payroll", "edit") && <Btn onClick={save}>Save rules</Btn>}
    </div>
  );
}

export default function PayrollPage() {
  const { can } = useAccess();
  const [tab, setTab] = useState("run");
  return (
    <div className="space-y-6">
      <PageHeader icon={IndianRupee} title="Payroll" subtitle="Salaries calculated from attendance, leave, late marks and overtime" />
      <div className="flex gap-1 bg-white border border-slate-200/80 rounded-xl p-1 w-fit">
        <Tab on={tab === "run"} onClick={() => setTab("run")}>Monthly run</Tab>
        <Tab on={tab === "salary"} onClick={() => setTab("salary")}>Salaries</Tab>
        <Tab on={tab === "rules"} onClick={() => setTab("rules")}><Settings2 className="w-4 h-4 inline mr-1" />Rules</Tab>
      </div>
      {tab === "run" && <RunTab can={can} />}
      {tab === "salary" && <SalaryTab can={can} />}
      {tab === "rules" && <RulesTab can={can} />}
    </div>
  );
}
