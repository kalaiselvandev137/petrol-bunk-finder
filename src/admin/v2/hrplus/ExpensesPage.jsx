import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Wallet, Plus, RefreshCw, Clock, CheckCircle2, BadgeIndianRupee, CalendarRange, Check, X, Ban, Search } from "lucide-react";
import toast from "react-hot-toast";
import { expenseApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, StatCard, Panel, Tabs, Spinner, Empty, Chip, Avatar, Modal, Field, inputCls, fmtDate, toInputDate, fullName, confirmAction } from "../common/ui";

const STATUS_COLOR = { Pending: "#d97706", Approved: "#2563eb", Paid: "#0f766e", Rejected: "#b91c1c", Cancelled: "#64748b" };
const CAT_COLOR = ["#0b6477", "#2563eb", "#7c3aed", "#d97706", "#0f766e", "#be185d", "#ea580c", "#64748b"];
const rupee = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const blank = () => ({ Title: "", Category: "Travel", Amount: "", ExpenseDate: toInputDate(new Date()), BillNo: "", Description: "" });

export default function ExpensesPage() {
  const { can } = useAccess();
  const viewAll = can("expenses", "view_all"); // HR, approvers and auditors can see everyone's claims
  const approver = can("expenses", "approve") && viewAll; // only approvers can act on them
  const [tab, setTab] = useState("mine");
  const [mine, setMine] = useState({ claims: [], summary: {}, categories: [] });
  const [all, setAll] = useState({ claims: [], summary: {} });
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState("");
  const [q, setQ] = useState("");
  const [form, setForm] = useState(null);
  const [decide, setDecide] = useState(null); // {claim, action, note, amount}
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const jobs = [expenseApi.list().then(setMine)];
      if (viewAll) jobs.push(expenseApi.list({ scope: "all" }).then(setAll));
      await Promise.all(jobs);
    } catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, [viewAll]);
  useEffect(() => { load(); }, [load]);

  const S = mine.summary || {};
  const pendingApprovals = (all.claims || []).filter((c) => c.Status === "Pending");
  const toPay = (all.claims || []).filter((c) => c.Status === "Approved");
  const list = useMemo(() => (tab === "mine" ? mine.claims : (all.claims || [])), [tab, mine.claims, all.claims]);
  const shown = useMemo(() => list.filter((c) => (!status || c.Status === status) && (!q || `${c.Title} ${c.Category} ${fullName(c.Employee)}`.toLowerCase().includes(q.toLowerCase()))), [list, status, q]);
  const cats = mine.categories?.length ? mine.categories : ["Travel", "Fuel", "Food", "Other"];

  const run = async (fn, ok, close) => {
    setSaving(true);
    try { await fn(); toast.success(ok); close?.(); load(); } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  const Row = ({ c, showEmployee }) => (
    <tr className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
      {showEmployee && <td className="px-4 py-2.5"><span className="inline-flex items-center gap-2"><Avatar person={c.Employee} size={26} /><span className="text-slate-800">{fullName(c.Employee)}</span></span></td>}
      <td className={`${showEmployee ? "px-3" : "px-4"} py-2.5`}><p className="font-medium text-slate-900">{c.Title}</p><p className="text-xs text-slate-500">{c.Category}{c.BillNo ? ` · Bill ${c.BillNo}` : ""}</p></td>
      <td className="px-3 py-2.5 whitespace-nowrap text-slate-600">{fmtDate(c.ExpenseDate)}</td>
      <td className="px-3 py-2.5 text-right font-medium whitespace-nowrap">{rupee(c.Amount)}{c.ApprovedAmount != null && c.ApprovedAmount !== c.Amount && <p className="text-xs font-normal text-slate-500">approved {rupee(c.ApprovedAmount)}</p>}</td>
      <td className="px-3 py-2.5"><Chip color={STATUS_COLOR[c.Status]}>{c.Status}</Chip>{c.DecisionNote && <p className="text-xs text-slate-500 mt-1 max-w-[200px] truncate" title={c.DecisionNote}>{c.DecisionNote}</p>}</td>
      <td className="px-3 py-2.5 text-right whitespace-nowrap">
        {showEmployee && approver && c.Status === "Pending" && <>
          <button onClick={() => setDecide({ claim: c, action: "approve", note: "", amount: c.Amount })} className="px-2 py-1 rounded-md text-xs font-medium text-emerald-700 hover:bg-emerald-50 inline-flex items-center gap-1"><Check className="w-3.5 h-3.5" />Approve</button>
          <button onClick={() => setDecide({ claim: c, action: "reject", note: "", amount: c.Amount })} className="px-2 py-1 rounded-md text-xs font-medium text-rose-700 hover:bg-rose-50 inline-flex items-center gap-1"><X className="w-3.5 h-3.5" />Reject</button>
        </>}
        {showEmployee && approver && c.Status === "Approved" && <button onClick={() => confirmAction(`Mark ${rupee(c.ApprovedAmount ?? c.Amount)} as paid to ${fullName(c.Employee)}?`) && run(() => expenseApi.decide(c._id, { action: "paid" }), "Marked as paid")} className="px-2 py-1 rounded-md text-xs font-medium text-indigo-700 hover:bg-indigo-50">Mark paid</button>}
        {!showEmployee && c.Status === "Pending" && <>
          <button onClick={() => setForm({ ...c, ExpenseDate: toInputDate(c.ExpenseDate) })} className="px-2 py-1 rounded-md text-xs font-medium text-slate-600 hover:bg-slate-100">Edit</button>
          <button onClick={() => confirmAction("Cancel this claim?") && run(() => expenseApi.cancel(c._id), "Claim cancelled")} className="px-2 py-1 rounded-md text-xs font-medium text-slate-500 hover:bg-slate-100 inline-flex items-center gap-1"><Ban className="w-3.5 h-3.5" />Cancel</button>
        </>}
      </td>
    </tr>
  );

  const Table = ({ rows, showEmployee }) => !rows.length ? <Empty icon={Wallet} title="No claims here" text={showEmployee ? "Claims from employees will show up here." : "Submit a claim for travel, fuel or any work expense and track it to payment."} /> : (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead><tr className="text-left text-slate-500 border-b border-slate-100">
          {showEmployee && <th className="px-4 py-2.5 font-medium">Employee</th>}<th className={`${showEmployee ? "px-3" : "px-4"} py-2.5 font-medium`}>Expense</th><th className="px-3 py-2.5 font-medium">Date</th><th className="px-3 py-2.5 font-medium text-right">Amount</th><th className="px-3 py-2.5 font-medium">Status</th><th className="px-3 py-2.5" />
        </tr></thead>
        <tbody>{rows.map((c) => <Row key={c._id} c={c} showEmployee={showEmployee} />)}</tbody>
      </table>
    </div>
  );

  return (
    <div className="space-y-4">
      <PageHeader
        icon={Wallet}
        title="Expense Claims"
        subtitle="Claim work expenses and follow them through approval to payment"
        actions={<><Btn variant="light" icon={RefreshCw} onClick={load}>Refresh</Btn>{can("expenses", "create") && <Btn icon={Plus} onClick={() => setForm(blank())}>New claim</Btn>}</>}
      />

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard label="Waiting for approval" value={rupee(S.pendingAmount)} icon={Clock} color="#d97706" sub={`${S.pendingCount || 0} claim${S.pendingCount === 1 ? "" : "s"}`} />
        <StatCard label="Approved, to be paid" value={rupee(S.approvedAmount)} icon={CheckCircle2} color="#2563eb" />
        <StatCard label="Paid to you" value={rupee(S.paidAmount)} icon={BadgeIndianRupee} color="#0f766e" />
        <StatCard label="Claimed this month" value={rupee(S.monthTotal)} icon={CalendarRange} color="#0b6477" />
      </div>

      <Tabs value={tab} onChange={(t) => { setTab(t); setStatus(""); }} tabs={[{ key: "mine", label: "My claims", count: mine.claims?.length }, ...(viewAll ? [{ key: "team", label: approver ? "Approvals" : "All claims", count: approver ? pendingApprovals.length + toPay.length : (all.claims || []).length }] : [])]} />

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
        <div className="xl:col-span-3 space-y-3">
          <div className="flex flex-wrap gap-2">
            {tab === "team" && <div className="relative flex-1 min-w-[200px] max-w-sm"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search employee or expense" className={`${inputCls} pl-9`} /></div>}
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} !w-auto`}>
              <option value="">{tab === "team" ? "All statuses" : "Any status"}</option>
              {Object.keys(STATUS_COLOR).map((s) => <option key={s}>{s}</option>)}
            </select>
          </div>
          <Panel bodyClass="p-0">{loading && !list.length ? <Spinner /> : <Table rows={shown} showEmployee={tab === "team"} />}</Panel>
        </div>

        <Panel title={tab === "team" ? "This month, whole company" : "This month by category"} icon={CalendarRange}>
          {(() => { const by = (tab === "team" ? all.summary?.byCategory : S.byCategory) || []; const mx = Math.max(1, ...by.map((c) => c.total)); return !by.length ? <p className="text-sm text-slate-500">No claims this month.</p> : (
            <div className="space-y-3">{by.map((c, i) => (
              <div key={c.name} className="text-sm"><div className="flex justify-between mb-1"><span className="text-slate-700">{c.name}</span><b className="text-slate-900">{rupee(c.total)}</b></div><div className="h-1.5 rounded bg-slate-100"><div className="h-full rounded" style={{ width: `${(c.total / mx) * 100}%`, background: CAT_COLOR[i % CAT_COLOR.length] }} /></div></div>
            ))}</div>); })()}
        </Panel>
      </div>

      <Modal open={!!form} onClose={() => setForm(null)} title={form?._id ? "Edit claim" : "New expense claim"} footer={<><Btn variant="light" onClick={() => setForm(null)}>Cancel</Btn><Btn loading={saving} onClick={() => run(() => expenseApi.save({ ...form, Amount: Number(form.Amount) }), form._id ? "Claim updated" : "Claim submitted", () => setForm(null))}>{form?._id ? "Save changes" : "Submit claim"}</Btn></>}>
        {form && (
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="What was it for?" required className="sm:col-span-2"><input className={inputCls} value={form.Title} onChange={(e) => setForm({ ...form, Title: e.target.value })} placeholder="Salem dealer visit, bike fuel" /></Field>
            <Field label="Category"><select className={inputCls} value={form.Category} onChange={(e) => setForm({ ...form, Category: e.target.value })}>{cats.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Amount (₹)" required><input type="number" min="1" className={inputCls} value={form.Amount} onChange={(e) => setForm({ ...form, Amount: e.target.value })} /></Field>
            <Field label="Date of expense" required><input type="date" max={toInputDate(new Date())} className={inputCls} value={form.ExpenseDate} onChange={(e) => setForm({ ...form, ExpenseDate: e.target.value })} /></Field>
            <Field label="Bill / receipt number"><input className={inputCls} value={form.BillNo || ""} onChange={(e) => setForm({ ...form, BillNo: e.target.value })} /></Field>
            <Field label="Details" className="sm:col-span-2"><textarea rows={2} className={inputCls} value={form.Description || ""} onChange={(e) => setForm({ ...form, Description: e.target.value })} placeholder="Route, people met, anything the approver should know" /></Field>
          </div>
        )}
      </Modal>

      <Modal open={!!decide} onClose={() => setDecide(null)} width="max-w-md" title={decide?.action === "approve" ? "Approve claim" : "Reject claim"}
        footer={<><Btn variant="light" onClick={() => setDecide(null)}>Cancel</Btn><Btn variant={decide?.action === "reject" ? "danger" : "dark"} loading={saving} onClick={() => run(() => expenseApi.decide(decide.claim._id, { action: decide.action, note: decide.note, amount: decide.amount }), decide.action === "approve" ? "Claim approved" : "Claim rejected", () => setDecide(null))}>{decide?.action === "approve" ? "Approve" : "Reject claim"}</Btn></>}>
        {decide && (
          <div className="space-y-4">
            <div className="text-sm"><p className="font-medium text-slate-900">{decide.claim.Title}</p><p className="text-slate-500">{fullName(decide.claim.Employee)} · {decide.claim.Category} · {fmtDate(decide.claim.ExpenseDate)} · {rupee(decide.claim.Amount)}</p>{decide.claim.Description && <p className="text-slate-600 mt-2 bg-slate-50 rounded-lg px-3 py-2">{decide.claim.Description}</p>}</div>
            {decide.action === "approve" && <Field label="Amount to approve (₹)" hint="Reduce it if only part of the claim is allowed"><input type="number" min="1" max={decide.claim.Amount} className={inputCls} value={decide.amount} onChange={(e) => setDecide({ ...decide, amount: e.target.value })} /></Field>}
            <Field label={decide.action === "reject" ? "Reason (the employee will see this)" : "Note (optional)"} required={decide.action === "reject"}><input className={inputCls} value={decide.note} onChange={(e) => setDecide({ ...decide, note: e.target.value })} /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
