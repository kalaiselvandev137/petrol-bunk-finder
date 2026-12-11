import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { HandCoins, Plus, RefreshCw, Search, CalendarClock, AlertTriangle, TrendingUp, Percent, Phone, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { ptpApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, StatCard, Panel, Tabs, Spinner, Empty, Chip, Modal, Field, inputCls, fmtDate, timeAgo, inrShort, toInputDate, confirmAction } from "../common/ui";

const MODES = ["UPI", "Cash", "Bank transfer", "Cheque"];
const STATUS_COLOR = { Pending: "#2563eb", Kept: "#0f766e", Partial: "#d97706", Broken: "#b91c1c" };
const rupee = (n) => `₹${Number(n || 0).toLocaleString("en-IN")}`;
const today0 = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const daysFrom = (d) => Math.round((new Date(d).setHours(0, 0, 0, 0) - today0()) / 864e5);
const dueLabel = (d) => { const n = daysFrom(d); return n === 0 ? "Today" : n === 1 ? "Tomorrow" : n < 0 ? `${-n} day${n === -1 ? "" : "s"} overdue` : `In ${n} days`; };
const blank = () => ({ Borrower: "", BorrowerName: "", Mobile: "", DPD: 0, Amount: "", PromiseDate: toInputDate(new Date(Date.now() + 864e5)), Mode: "UPI", Note: "" });

// borrower search box: pick from the portfolio or just type a name
function BorrowerSearch({ value, onPick, onType }) {
  const [list, setList] = useState([]);
  const [open, setOpen] = useState(false);
  const timer = useRef(null);
  const search = (q) => {
    onType(q);
    clearTimeout(timer.current);
    if (q.trim().length < 2) { setList([]); return; }
    timer.current = setTimeout(() => ptpApi.borrowers(q.trim()).then((r) => { setList(r.borrowers || []); setOpen(true); }).catch(() => {}), 250);
  };
  return (
    <div className="relative">
      <input className={inputCls} value={value} onChange={(e) => search(e.target.value)} onFocus={() => list.length && setOpen(true)} onBlur={() => setTimeout(() => setOpen(false), 150)} placeholder="Type business name, mobile or lead ID" />
      {open && list.length > 0 && (
        <div className="absolute z-20 mt-1 w-full bg-white border border-slate-200 rounded-lg shadow-lg max-h-60 overflow-auto">
          {list.map((b) => (
            <button key={b._id} type="button" onMouseDown={() => { onPick(b); setOpen(false); }} className="w-full text-left px-3 py-2 hover:bg-slate-50 border-b border-slate-50 last:border-0">
              <p className="text-sm font-medium text-slate-900">{b.Business_Name}</p>
              <p className="text-xs text-slate-500">{[b.Primary_Mobile, b.DPD ? `${b.DPD} days past due` : "Current", b.Active_Line_Amount ? `exposure ${inrShort(b.Active_Line_Amount)}` : null].filter(Boolean).join(" · ")}</p>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function PtpTrackerPage() {
  const { can } = useAccess();
  const [data, setData] = useState({ ptps: [], summary: {}, canSeeAll: false });
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("due");
  const [q, setQ] = useState("");
  const [form, setForm] = useState(null);
  const [outcome, setOutcome] = useState(null); // {ptp, Status, CollectedAmount, Note, PromiseDate}
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try { setData(await ptpApi.list()); } catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);

  const S = data.summary || {};
  const rows = data.ptps || [];
  const pending = rows.filter((p) => p.Status === "Pending");
  const groups = useMemo(() => ({
    due: pending.filter((p) => daysFrom(p.PromiseDate) <= 0),
    upcoming: pending.filter((p) => daysFrom(p.PromiseDate) > 0),
    closed: rows.filter((p) => p.Status !== "Pending").sort((a, b) => new Date(b.ClosedAt || b.updatedAt) - new Date(a.ClosedAt || a.updatedAt)),
  }), [rows]); // eslint-disable-line react-hooks/exhaustive-deps
  const visible = (groups[tab] || []).filter((p) => !q || `${p.BorrowerName} ${p.Mobile || ""} ${p.OwnerName || ""}`.toLowerCase().includes(q.toLowerCase()));

  const save = async () => {
    setSaving(true);
    try {
      const { Note, ...body } = form;
      const r = await ptpApi.save({ ...body, Amount: Number(body.Amount) });
      if (Note?.trim() && r.ptp?._id) await ptpApi.note(r.ptp._id, Note.trim());
      toast.success("Promise recorded"); setForm(null); load();
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };
  const close = async () => {
    setSaving(true);
    try {
      await ptpApi.close(outcome.ptp._id, { Status: outcome.Status, CollectedAmount: outcome.CollectedAmount, Note: outcome.Note, PromiseDate: outcome.PromiseDate });
      toast.success("Updated"); setOutcome(null); load();
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };
  const addNote = async () => {
    if (!note.trim()) return;
    try { const r = await ptpApi.note(outcome.ptp._id, note); setOutcome((o) => ({ ...o, ptp: r.ptp })); setNote(""); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async (p) => {
    if (!confirmAction(`Delete the promise from ${p.BorrowerName}?`)) return;
    try { await ptpApi.remove(p._id); setOutcome(null); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const openOutcome = (p) => { setNote(""); setOutcome({ ptp: p, Status: p.Status === "Pending" ? "Kept" : p.Status, CollectedAmount: "", Note: "", PromiseDate: toInputDate(new Date(Date.now() + 2 * 864e5)) }); };

  return (
    <div className="space-y-4">
      <PageHeader
        icon={HandCoins}
        title="Promise to Pay"
        subtitle={data.canSeeAll ? "Every payment promise taken from borrowers, across the team" : "Payment promises you have taken from borrowers"}
        actions={<>
          <Btn variant="light" icon={RefreshCw} onClick={load}>Refresh</Btn>
          {can("ptp_tracker", "create") && <Btn icon={Plus} onClick={() => setForm(blank())}>Record a promise</Btn>}
        </>}
      />

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard label="Due today" value={S.dueToday || 0} icon={CalendarClock} color="#2563eb" sub={`${rupee(S.dueTodayAmount)} promised`} />
        <StatCard label="Overdue promises" value={S.overdue || 0} icon={AlertTriangle} color={S.overdue ? "#b91c1c" : "#0f766e"} sub={`${rupee(S.overdueAmount)} not yet updated`} />
        <StatCard label="Promised, next 7 days" value={inrShort(S.thisWeekAmount || 0)} icon={TrendingUp} color="#0b6477" />
        <StatCard label="Promises kept (30 days)" value={S.keptRate == null ? "—" : `${S.keptRate}%`} icon={Percent} color="#0f766e" sub={S.promised30 ? `${inrShort(S.collected30)} collected of ${inrShort(S.promised30)}` : "no closed promises yet"} />
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[{ key: "due", label: "Due and overdue", count: groups.due.length }, { key: "upcoming", label: "Upcoming", count: groups.upcoming.length }, { key: "closed", label: "Closed", count: groups.closed.length }]} />
      <div className="relative max-w-sm">
        <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search borrower, mobile or owner" className={`${inputCls} pl-9`} />
      </div>

      <Panel bodyClass="p-0">
        {loading && !rows.length ? <Spinner /> : !visible.length ? (
          <Empty icon={HandCoins} title={tab === "due" ? "Nothing due" : "No promises here"} text={tab === "due" ? "When a borrower promises to pay, record it here so it is followed up on the day." : "Promises will appear here as they are recorded."} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-slate-500 border-b border-slate-100">
                <th className="px-4 py-2.5 font-medium">Borrower</th><th className="px-3 py-2.5 font-medium text-right">Promised</th><th className="px-3 py-2.5 font-medium">Pay by</th>{data.canSeeAll && <th className="px-3 py-2.5 font-medium">Owner</th>}<th className="px-3 py-2.5 font-medium">Status</th><th className="px-3 py-2.5" />
              </tr></thead>
              <tbody>
                {visible.map((p) => {
                  const late = p.Status === "Pending" && daysFrom(p.PromiseDate) < 0;
                  return (
                    <tr key={p._id} onClick={() => openOutcome(p)} className="border-b border-slate-50 last:border-0 hover:bg-slate-50 cursor-pointer">
                      <td className="px-4 py-2.5">
                        <p className="font-medium text-slate-900">{p.BorrowerName}</p>
                        <p className="text-xs text-slate-500">{[p.Mobile, p.DPD ? `${p.DPD} days past due` : null, p.Mode].filter(Boolean).join(" · ")}</p>
                      </td>
                      <td className="px-3 py-2.5 text-right font-medium">{rupee(p.Amount)}{p.Status === "Partial" || p.Status === "Kept" ? <p className="text-xs font-normal text-slate-500">got {rupee(p.CollectedAmount)}</p> : null}</td>
                      <td className="px-3 py-2.5 whitespace-nowrap"><span className={late ? "text-rose-700 font-medium" : "text-slate-700"}>{p.Status === "Pending" ? dueLabel(p.PromiseDate) : fmtDate(p.PromiseDate)}</span>{p.Status === "Pending" && <p className="text-xs text-slate-500">{fmtDate(p.PromiseDate)}</p>}</td>
                      {data.canSeeAll && <td className="px-3 py-2.5 text-slate-600">{p.OwnerName || "—"}</td>}
                      <td className="px-3 py-2.5"><Chip color={STATUS_COLOR[p.Status]}>{p.Status}</Chip></td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap" onClick={(e) => e.stopPropagation()}>
                        {p.Mobile && <a href={`tel:${p.Mobile}`} className="inline-flex p-1.5 rounded-lg hover:bg-slate-100 text-slate-500" title="Call"><Phone className="w-4 h-4" /></a>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Modal open={!!form} onClose={() => setForm(null)} title="Record a promise" footer={<><Btn variant="light" onClick={() => setForm(null)}>Cancel</Btn><Btn loading={saving} onClick={save}>Save promise</Btn></>}>
        {form && (
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Borrower" required className="sm:col-span-2">
              <BorrowerSearch value={form.BorrowerName} onType={(v) => setForm({ ...form, BorrowerName: v, Borrower: "" })} onPick={(b) => setForm({ ...form, Borrower: b._id, BorrowerName: b.Business_Name, Mobile: b.Primary_Mobile || form.Mobile, DPD: b.DPD || 0 })} />
            </Field>
            <Field label="Mobile"><input className={inputCls} value={form.Mobile} onChange={(e) => setForm({ ...form, Mobile: e.target.value })} /></Field>
            <Field label="Days past due now"><input type="number" min="0" className={inputCls} value={form.DPD} onChange={(e) => setForm({ ...form, DPD: Number(e.target.value) })} /></Field>
            <Field label="Promised amount (₹)" required><input type="number" min="1" className={inputCls} value={form.Amount} onChange={(e) => setForm({ ...form, Amount: e.target.value })} /></Field>
            <Field label="Will pay on" required><input type="date" className={inputCls} value={form.PromiseDate} onChange={(e) => setForm({ ...form, PromiseDate: e.target.value })} /></Field>
            <Field label="Payment mode"><select className={inputCls} value={form.Mode} onChange={(e) => setForm({ ...form, Mode: e.target.value })}>{MODES.map((m) => <option key={m}>{m}</option>)}</select></Field>
            <Field label="What did they say?" className="sm:col-span-2"><input className={inputCls} value={form.Note} onChange={(e) => setForm({ ...form, Note: e.target.value })} placeholder="Waiting for dealer payment, will pay after Friday…" /></Field>
          </div>
        )}
      </Modal>

      <Modal open={!!outcome} onClose={() => setOutcome(null)} title={outcome?.ptp?.BorrowerName || ""} width="max-w-lg"
        footer={outcome && outcome.ptp.Status === "Pending" ? <>
          {can("ptp_tracker", "delete") && <Btn variant="light" icon={Trash2} onClick={() => remove(outcome.ptp)}>Delete</Btn>}
          <Btn loading={saving} onClick={close}>Save outcome</Btn>
        </> : can("ptp_tracker", "delete") ? <Btn variant="light" icon={Trash2} onClick={() => remove(outcome.ptp)}>Delete</Btn> : null}>
        {outcome && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
              <Chip color={STATUS_COLOR[outcome.ptp.Status]}>{outcome.ptp.Status}</Chip>
              <span><b className="text-slate-900">{rupee(outcome.ptp.Amount)}</b> by {fmtDate(outcome.ptp.PromiseDate)} via {outcome.ptp.Mode}</span>
              {outcome.ptp.Mobile && <a href={`tel:${outcome.ptp.Mobile}`} className="text-indigo-700 hover:underline">{outcome.ptp.Mobile}</a>}
            </div>

            {outcome.ptp.Status === "Pending" && (
              <div className="space-y-3 rounded-lg border border-slate-200 p-3">
                <p className="text-sm font-medium text-slate-800">How did it go?</p>
                <div className="grid grid-cols-2 gap-2">
                  {[["Kept", "Paid in full"], ["Partial", "Part payment"], ["Broken", "Did not pay"], ["Reschedule", "Asked for more time"]].map(([k, l]) => (
                    <button key={k} type="button" onClick={() => setOutcome({ ...outcome, Status: k })} className={`text-left px-3 py-2 rounded-lg border text-sm transition-colors ${outcome.Status === k ? "border-indigo-600 bg-indigo-50 text-indigo-800 font-medium" : "border-slate-200 hover:bg-slate-50 text-slate-700"}`}>{l}</button>
                  ))}
                </div>
                {["Kept", "Partial"].includes(outcome.Status) && <Field label={outcome.Status === "Kept" ? "Amount received (₹), blank means the full amount" : "Amount received (₹)"}><input type="number" min="0" className={inputCls} value={outcome.CollectedAmount} onChange={(e) => setOutcome({ ...outcome, CollectedAmount: e.target.value })} /></Field>}
                {outcome.Status === "Reschedule" && <Field label="New date"><input type="date" className={inputCls} value={outcome.PromiseDate} onChange={(e) => setOutcome({ ...outcome, PromiseDate: e.target.value })} /></Field>}
                <Field label="Note"><input className={inputCls} value={outcome.Note} onChange={(e) => setOutcome({ ...outcome, Note: e.target.value })} placeholder="Optional" /></Field>
              </div>
            )}

            <div>
              <p className="text-sm font-medium text-slate-800 mb-2">Conversation notes</p>
              <div className="flex gap-2 mb-3"><input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addNote()} placeholder="Add a note" /><Btn variant="light" onClick={addNote}>Add</Btn></div>
              {!outcome.ptp.Notes?.length ? <p className="text-sm text-slate-500">No notes yet.</p> : (
                <div className="space-y-2">{[...outcome.ptp.Notes].reverse().map((n, i) => <div key={i} className="text-sm bg-slate-50 rounded-lg px-3 py-2"><p className="text-slate-800">{n.Text}</p><p className="text-xs text-slate-500 mt-0.5">{n.By} · {timeAgo(n.At)}</p></div>)}</div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
