import React, { useCallback, useEffect, useMemo, useState } from "react";
import { ShoppingCart, Plus, RefreshCw, Upload, Download, Search, Wallet, CalendarClock, Clock, CheckCircle2, Paperclip, Pencil, Trash2, Check, X, BadgeIndianRupee } from "lucide-react";
import toast from "react-hot-toast";
import { purchaseApi } from "../../../shared/services/apiv2/vaultApi";
import { download } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, StatCard, Panel, Spinner, Empty, Chip, Avatar, Modal, Field, inputCls, fmtDate, toInputDate, fullName, confirmAction } from "../common/ui";

// v2.14 — Purchases & subscriptions (AWS, MongoDB, Claude, domains …) with claim tracking.
const STATUS_COLOR = { Unclaimed: "#d97706", Claimed: "#2563eb", Reimbursed: "#16a34a", "Company paid": "#0f766e", Rejected: "#b91c1c" };
const rupee = (n) => `₹${Number(n || 0).toLocaleString("en-IN", { maximumFractionDigits: 2 })}`;
const monthLabel = (m) => (m ? new Date(`${m}-01T00:00:00`).toLocaleDateString("en-IN", { month: "short", year: "2-digit" }) : "");
const blank = () => ({ Name: "", Vendor: "", Category: "Cloud & hosting", Amount: "", PaidOn: toInputDate(new Date()), Billing: "Monthly", NextRenewal: "", PaymentMode: "Card", InvoiceNo: "", Notes: "", Status: "Unclaimed" });

export default function PurchasesPage() {
  const { can } = useAccess();
  const [data, setData] = useState({ purchases: [], summary: {}, categories: [], statuses: [] });
  const [loading, setLoading] = useState(true);
  const [year, setYear] = useState(String(new Date().getFullYear()));
  const [status, setStatus] = useState("");
  const [cat, setCat] = useState("");
  const [q, setQ] = useState("");
  const [mine, setMine] = useState(false);
  const [form, setForm] = useState(null);
  const [file, setFile] = useState(null);
  const [saving, setSaving] = useState(false);
  const [imp, setImp] = useState(null); // { file, year, preview }

  const load = useCallback(async () => {
    setLoading(true);
    try { setData(await purchaseApi.list({ year: year || undefined, status: status || undefined, category: cat || undefined, q: q || undefined, scope: mine ? "mine" : undefined })); }
    catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, [year, status, cat, q, mine]);
  useEffect(() => { const t = setTimeout(load, q ? 300 : 0); return () => clearTimeout(t); }, [load, q]);

  const S = data.summary || {};
  const maxMonth = Math.max(1, ...(S.byMonth || []).map((m) => m.total));
  const years = useMemo(() => { const y = new Date().getFullYear(); return [y, y - 1, y - 2].map(String); }, []);
  const totalShown = (data.purchases || []).reduce((s, p) => s + (p.Amount || 0), 0);

  const save = async () => {
    if (!form.Name?.trim() || !form.Amount) return toast.error("Enter what was bought and the amount");
    setSaving(true);
    try {
      const body = { ...form, PaidBy: form.PaidBy?._id || form.PaidBy, Project: undefined, VaultItem: undefined };
      if (form._id) await purchaseApi.update(form._id, body, file); else await purchaseApi.create(body, file);
      toast.success(form._id ? "Updated" : "Purchase added");
      setForm(null); setFile(null); load();
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };
  const act = async (p, Status) => {
    const note = Status === "Rejected" ? window.prompt("Reason (optional)") ?? "" : "";
    try { await purchaseApi.setStatus(p._id, Status, note); toast.success(`Marked as ${Status}`); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const previewImport = async (f, y) => {
    try { const r = await purchaseApi.importFile(f, y, true); setImp({ file: f, year: y, preview: r }); }
    catch (e) { toast.error(errMsg(e)); }
  };
  const runImport = async () => {
    setSaving(true);
    try { const r = await purchaseApi.importFile(imp.file, imp.year, false); toast.success(r.message); setImp(null); load(); }
    catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  return (
    <div className="space-y-5">
      <PageHeader icon={ShoppingCart} title="Purchases & Subscriptions" subtitle="Cloud, database, AI tools, domains — who paid, what it cost each month and whether it is claimed."
        actions={<>
          <Btn variant="light" icon={RefreshCw} onClick={load}>Refresh</Btn>
          {can("purchases", "export") && <Btn variant="light" icon={Download} onClick={() => download("/purchases/export", `purchases-${year || "all"}.xlsx`, { year: year || undefined }).catch((e) => toast.error(errMsg(e)))}>Export</Btn>}
          {can("purchases", "create") && <Btn variant="light" icon={Upload} onClick={() => setImp({ file: null, year: new Date().getFullYear(), preview: null })}>Import sheet</Btn>}
          {can("purchases", "create") && <Btn icon={Plus} onClick={() => { setForm(blank()); setFile(null); }}>Add purchase</Btn>}
        </>} />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="This month" value={rupee(S.thisMonth)} icon={Wallet} color="#0b6477" />
        <StatCard label="This year" value={rupee(S.thisYear)} icon={BadgeIndianRupee} color="#7c3aed" />
        <StatCard label="Not claimed yet" value={rupee(S.unclaimed)} sub={`${S.unclaimedCount || 0} purchase(s)`} icon={Clock} color="#d97706" />
        <StatCard label="Claimed, waiting" value={rupee(S.claimed)} sub={`${S.claimedCount || 0} purchase(s)`} icon={CheckCircle2} color="#2563eb" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Panel title="Spend by month (last 12)" className="xl:col-span-2">
          {!(S.byMonth || []).length ? <p className="text-sm text-slate-400">No purchases yet.</p> : (
            <div className="flex items-end gap-2 h-48">
              {S.byMonth.map((m) => (
                <div key={m._id} className="flex-1 flex flex-col items-center gap-1 min-w-0" title={`${monthLabel(m._id)} · ${rupee(m.total)} · ${m.n} purchase(s)`}>
                  <span className="text-[10px] text-slate-500 whitespace-nowrap">{m.total >= 1000 ? `${Math.round(m.total / 1000)}k` : Math.round(m.total)}</span>
                  <div className="w-full rounded-t-md bg-indigo-500/80 hover:bg-indigo-600" style={{ height: `${Math.max(4, (m.total / maxMonth) * 150)}px` }} />
                  <span className="text-[10px] text-slate-500 whitespace-nowrap">{monthLabel(m._id)}</span>
                </div>
              ))}
            </div>
          )}
        </Panel>
        <Panel title="Top vendors this year">
          {!(S.byVendor || []).length ? <p className="text-sm text-slate-400">—</p> : (
            <div className="space-y-2">
              {S.byVendor.map((v) => (
                <div key={v._id}>
                  <div className="flex justify-between text-sm"><span className="text-slate-700 truncate">{v._id || "Other"}</span><span className="font-medium">{rupee(v.total)}</span></div>
                  <div className="h-1.5 bg-slate-100 rounded-full"><div className="h-1.5 rounded-full bg-emerald-500" style={{ width: `${(v.total / S.byVendor[0].total) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          )}
          {(S.renewals || []).length > 0 && (
            <div className="mt-4 pt-3 border-t border-slate-100">
              <p className="text-xs font-semibold text-slate-500 uppercase mb-2 flex items-center gap-1"><CalendarClock className="w-3.5 h-3.5" />Renewals in 30 days</p>
              {S.renewals.map((r) => <p key={r._id} className="text-sm flex justify-between"><span className="truncate">{r.Vendor || r.Name}</span><span className="text-slate-500 whitespace-nowrap">{fmtDate(r.NextRenewal)}</span></p>)}
            </div>
          )}
        </Panel>
      </div>

      <Panel bodyClass="p-0">
        <div className="flex flex-wrap gap-2 p-3 border-b border-slate-100 items-center">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, vendor, invoice…" className={`${inputCls} pl-9`} />
          </div>
          <select value={year} onChange={(e) => setYear(e.target.value)} className={`${inputCls} w-auto`}><option value="">All years</option>{years.map((y) => <option key={y}>{y}</option>)}</select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} w-auto`}><option value="">All statuses</option>{(data.statuses || []).map((s) => <option key={s}>{s}</option>)}</select>
          <select value={cat} onChange={(e) => setCat(e.target.value)} className={`${inputCls} w-auto`}><option value="">All categories</option>{(data.categories || []).map((c) => <option key={c}>{c}</option>)}</select>
          {data.viewAll && <label className="text-sm text-slate-600 inline-flex items-center gap-1.5"><input type="checkbox" checked={mine} onChange={(e) => setMine(e.target.checked)} />Only mine</label>}
          <span className="text-sm text-slate-500 ml-auto">{(data.purchases || []).length} · {rupee(totalShown)}</span>
        </div>
        {loading ? <Spinner /> : !(data.purchases || []).length ? <Empty icon={ShoppingCart} title="No purchases" text="Add a purchase, or import your old Purchase sheet (.xlsx / .csv with Name, Price, Month, Status)." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-slate-500 border-b border-slate-100">
                <th className="px-4 py-2.5 font-medium">Purchase</th><th className="px-3 py-2.5 font-medium">Paid on</th><th className="px-3 py-2.5 font-medium text-right">Amount</th>
                <th className="px-3 py-2.5 font-medium">Paid by</th><th className="px-3 py-2.5 font-medium">Status</th><th className="px-3 py-2.5" />
              </tr></thead>
              <tbody>
                {data.purchases.map((p) => (
                  <tr key={p._id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                    <td className="px-4 py-2.5"><p className="font-medium text-slate-900">{p.Name}</p><p className="text-xs text-slate-500">{[p.Vendor, p.Category, p.Billing !== "One-time" ? p.Billing : null, p.InvoiceNo ? `Inv ${p.InvoiceNo}` : null].filter(Boolean).join(" · ")}</p></td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-slate-600">{fmtDate(p.PaidOn)}{p.NextRenewal && <span className="block text-xs text-slate-400">renews {fmtDate(p.NextRenewal)}</span>}</td>
                    <td className="px-3 py-2.5 text-right font-semibold whitespace-nowrap">{rupee(p.Amount)}</td>
                    <td className="px-3 py-2.5">{p.PaidBy ? <span className="inline-flex items-center gap-1.5"><Avatar person={p.PaidBy} size={22} />{fullName(p.PaidBy)}</span> : <span className="text-slate-500">{p.PaidByName || "—"}</span>}<span className="block text-xs text-slate-400">{p.PaymentMode}</span></td>
                    <td className="px-3 py-2.5"><Chip color={STATUS_COLOR[p.Status]}>{p.Status}</Chip>{p.DecisionNote && <p className="text-xs text-slate-500 mt-0.5 max-w-[180px] truncate" title={p.DecisionNote}>{p.DecisionNote}</p>}</td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      {p.Status === "Unclaimed" && <button type="button" onClick={() => act(p, "Claimed")} className="px-2 py-1 rounded-md text-xs font-medium text-indigo-700 hover:bg-indigo-50">Mark claimed</button>}
                      {data.canApprove && ["Unclaimed", "Claimed"].includes(p.Status) && <>
                        <button type="button" onClick={() => act(p, "Reimbursed")} className="px-2 py-1 rounded-md text-xs font-medium text-emerald-700 hover:bg-emerald-50 inline-flex items-center gap-1"><Check className="w-3.5 h-3.5" />Reimbursed</button>
                        <button type="button" onClick={() => act(p, "Rejected")} className="px-2 py-1 rounded-md text-xs font-medium text-rose-700 hover:bg-rose-50 inline-flex items-center gap-1"><X className="w-3.5 h-3.5" />Reject</button>
                      </>}
                      {p.Invoice?.Name && <button type="button" title={p.Invoice.Name} onClick={() => download(`/purchases/${p._id}/invoice`, p.Invoice.Name).catch((e) => toast.error(errMsg(e)))} className="p-1.5 rounded hover:bg-slate-100"><Paperclip className="w-4 h-4 text-slate-500" /></button>}
                      <button type="button" title="Edit" onClick={() => { setForm({ ...p, PaidOn: toInputDate(p.PaidOn), NextRenewal: toInputDate(p.NextRenewal) }); setFile(null); }} className="p-1.5 rounded hover:bg-slate-100"><Pencil className="w-4 h-4 text-slate-500" /></button>
                      {can("purchases", "delete") && <button type="button" title="Delete" onClick={async () => { if (!confirmAction(`Delete "${p.Name}"?`)) return; try { await purchaseApi.remove(p._id); toast.success("Deleted"); load(); } catch (e) { toast.error(errMsg(e)); } }} className="p-1.5 rounded hover:bg-rose-50"><Trash2 className="w-4 h-4 text-rose-600" /></button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      {form && (
        <Modal open onClose={() => setForm(null)} title={form._id ? "Edit purchase" : "Add purchase"} width="max-w-2xl"
          footer={<><Btn variant="light" onClick={() => setForm(null)}>Cancel</Btn><Btn loading={saving} onClick={save}>Save</Btn></>}>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="What was bought" required className="md:col-span-2"><input className={inputCls} value={form.Name} onChange={(e) => setForm({ ...form, Name: e.target.value })} placeholder="AWS – September month" /></Field>
            <Field label="Vendor / service"><input className={inputCls} value={form.Vendor || ""} onChange={(e) => setForm({ ...form, Vendor: e.target.value })} placeholder="AWS, MongoDB, Anthropic, GoDaddy…" /></Field>
            <Field label="Category"><select className={inputCls} value={form.Category} onChange={(e) => setForm({ ...form, Category: e.target.value })}>{(data.categories || []).map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Amount (₹)" required><input type="number" className={inputCls} value={form.Amount} onChange={(e) => setForm({ ...form, Amount: e.target.value })} /></Field>
            <Field label="Paid on" required><input type="date" className={inputCls} value={form.PaidOn} onChange={(e) => setForm({ ...form, PaidOn: e.target.value })} /></Field>
            <Field label="Billing"><select className={inputCls} value={form.Billing} onChange={(e) => setForm({ ...form, Billing: e.target.value })}>{["One-time", "Monthly", "Yearly"].map((b) => <option key={b}>{b}</option>)}</select></Field>
            <Field label="Next renewal" hint="Reminder 7 days before"><input type="date" className={inputCls} value={form.NextRenewal || ""} onChange={(e) => setForm({ ...form, NextRenewal: e.target.value })} /></Field>
            <Field label="Payment mode"><select className={inputCls} value={form.PaymentMode} onChange={(e) => setForm({ ...form, PaymentMode: e.target.value })}>{["Card", "UPI", "Bank transfer", "Company card", "Cash"].map((b) => <option key={b}>{b}</option>)}</select></Field>
            <Field label="Invoice no."><input className={inputCls} value={form.InvoiceNo || ""} onChange={(e) => setForm({ ...form, InvoiceNo: e.target.value })} /></Field>
            {!form._id && <Field label="Status"><select className={inputCls} value={form.Status} onChange={(e) => setForm({ ...form, Status: e.target.value })}>{["Unclaimed", "Claimed", "Company paid"].map((b) => <option key={b}>{b}</option>)}</select></Field>}
            <Field label="Invoice / receipt" hint={form.Invoice?.Name ? `Current: ${form.Invoice.Name}` : "PDF or photo, up to 15 MB"}><input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-sm" /></Field>
            <Field label="Notes" className="md:col-span-2"><textarea rows={2} className={inputCls} value={form.Notes || ""} onChange={(e) => setForm({ ...form, Notes: e.target.value })} /></Field>
          </div>
        </Modal>
      )}

      {imp && (
        <Modal open onClose={() => setImp(null)} title="Import the Purchase sheet" width="max-w-3xl"
          footer={<><Btn variant="light" onClick={() => setImp(null)}>Cancel</Btn>{imp.preview && <Btn icon={Upload} loading={saving} onClick={runImport}>Import {imp.preview.count} purchase(s)</Btn>}</>}>
          <div className="space-y-3">
            <p className="text-sm text-slate-600">Download the sheet from Google Sheets as <b>.xlsx</b> or <b>.csv</b> (File → Download). Columns used: <b>Name</b>, <b>Price</b>, <b>Month</b> (e.g. "May 2", "Aug1", "November 23"), <b>Status</b> ("Claimed" or empty). The vendor and category are guessed from the name; you can edit them later.</p>
            <div className="flex flex-wrap gap-3 items-end">
              <Field label="File"><input type="file" accept=".xlsx,.xls,.csv" onChange={(e) => e.target.files?.[0] && previewImport(e.target.files[0], imp.year)} className="text-sm" /></Field>
              <Field label="Year of these months"><input type="number" className={`${inputCls} w-28`} value={imp.year} onChange={(e) => setImp({ ...imp, year: e.target.value })} onBlur={() => imp.file && previewImport(imp.file, imp.year)} /></Field>
            </div>
            {imp.preview && (
              <div className="border border-slate-100 rounded-lg max-h-72 overflow-y-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-slate-500 bg-slate-50"><th className="px-3 py-1.5">Name</th><th className="px-3 py-1.5">Vendor</th><th className="px-3 py-1.5">Date</th><th className="px-3 py-1.5 text-right">Amount</th><th className="px-3 py-1.5">Status</th></tr></thead>
                  <tbody>{imp.preview.preview.map((p, i) => <tr key={i} className="border-t border-slate-50"><td className="px-3 py-1.5">{p.Name}</td><td className="px-3 py-1.5 text-slate-500">{p.Vendor}</td><td className="px-3 py-1.5 whitespace-nowrap">{fmtDate(p.PaidOn)}</td><td className="px-3 py-1.5 text-right">{rupee(p.Amount)}</td><td className="px-3 py-1.5">{p.Status}</td></tr>)}</tbody>
                </table>
              </div>
            )}
            {imp.preview?.skipped?.length > 0 && <p className="text-xs text-amber-700">{imp.preview.skipped.length} row(s) skipped: {imp.preview.skipped.slice(0, 8).map((s) => `row ${s.row} (${s.reason})`).join(", ")}</p>}
          </div>
        </Modal>
      )}
    </div>
  );
}
