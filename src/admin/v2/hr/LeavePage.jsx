import React, { useCallback, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { CalendarCheck, Plus, Check, X, Ban, ChevronLeft, ChevronRight } from "lucide-react";
import toast from "react-hot-toast";
import { hrApi, orgApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { useSocketEvent } from "../../../shared/context/SocketContext";
import useLookups from "../../shared/hooks/useLookups";
import LookupSelect from "../../shared/utils/LookupSelect";
import { PageHeader, Btn, Modal, Field, inputCls, Spinner, Empty, Avatar, Chip, PeoplePicker, fullName, confirmAction } from "../common/ui";
import { LimitWarning, UsageNote, RequestNumber, usedThisMonth, REQUEST_LIMIT } from "../common/requestLimit";

const STATUS_COLOR = { Pending: "#f59e0b", Approved: "#16a34a", Rejected: "#dc2626", Cancelled: "#94a3b8" };
const d = (x) => new Date(x).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
const range = (l) => (l.HalfDay ? `${d(l.From)} · half day` : d(l.From) === d(l.To) ? d(l.From) : `${d(l.From)} → ${d(l.To)}`);

function LeaveTable({ leaves, labelOf, colorOf, showEmployee, actions }) {
  if (!leaves.length) return <Empty icon={CalendarCheck} title="No leave records" />;
  return (
    <div className="overflow-x-auto">
      <table className="w-full text-sm">
        <thead className="bg-slate-50 text-slate-600">
          <tr>
            {showEmployee && <th className="text-left px-4 py-2.5 font-medium">Employee</th>}
            <th className="text-left px-4 py-2.5 font-medium">Type</th>
            <th className="text-left px-4 py-2.5 font-medium">Dates</th>
            <th className="text-left px-4 py-2.5 font-medium">Days</th>
            <th className="text-left px-4 py-2.5 font-medium">Reason</th>
            <th className="text-left px-4 py-2.5 font-medium">Status</th>
            <th className="px-4 py-2.5" />
          </tr>
        </thead>
        <tbody>
          {leaves.map((l) => (
            <tr key={l._id} className="border-t border-gray-100 align-top">
              {showEmployee && (
                <td className="px-4 py-3"><span className="inline-flex items-center gap-2 whitespace-nowrap"><Avatar person={l.Employee} size={26} />{fullName(l.Employee)}</span></td>
              )}
              <td className="px-4 py-3"><Chip color={colorOf("leave_type", l.Type)}>{labelOf("leave_type", l.Type)}</Chip></td>
              <td className="px-4 py-3 whitespace-nowrap">{range(l)}</td>
              <td className="px-4 py-3">{l.Days}</td>
              <td className="px-4 py-3 text-slate-600 max-w-xs">{l.Reason || "—"}<RequestNumber request={l} /></td>
              <td className="px-4 py-3">
                <Chip color={STATUS_COLOR[l.Status]}>{l.Status}</Chip>
                {l.Approver?.Name && <p className="text-xs text-slate-400 mt-1">by {l.Approver.Name}{l.ApproverNote ? ` — ${l.ApproverNote}` : ""}</p>}
              </td>
              <td className="px-4 py-3 text-right whitespace-nowrap">{actions?.(l)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LeaveCalendar({ labelOf, colorOf }) {
  const [month, setMonth] = useState(new Date().toLocaleDateString("en-CA").slice(0, 7));
  const [data, setData] = useState({ leaves: [], holidays: [] });
  useEffect(() => { hrApi.calendar(month).then(setData).catch(() => {}); }, [month]);

  const [y, m] = month.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const days = new Date(y, m, 0).getDate();
  const offset = (first.getDay() + 6) % 7; // Monday first
  const cells = [...Array(offset).fill(null), ...Array.from({ length: days }, (_, i) => new Date(y, m - 1, i + 1))];
  const shift = (n) => { const x = new Date(y, m - 1 + n, 1); setMonth(`${x.getFullYear()}-${String(x.getMonth() + 1).padStart(2, "0")}`); };
  const same = (a, b) => a.toDateString() === b.toDateString();
  const inRange = (day, l) => { const f = new Date(l.From); f.setHours(0, 0, 0, 0); const t = new Date(l.To); t.setHours(23, 59, 59); return day >= f && day <= t; };

  return (
    <div className="p-4">
      <div className="flex items-center justify-between mb-3">
        <button onClick={() => shift(-1)} className="p-2 rounded-lg hover:bg-slate-100"><ChevronLeft className="w-4 h-4" /></button>
        <p className="font-semibold text-slate-900">{first.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</p>
        <button onClick={() => shift(1)} className="p-2 rounded-lg hover:bg-slate-100"><ChevronRight className="w-4 h-4" /></button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-xs">
        {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((x) => <div key={x} className="text-center font-medium text-slate-500 py-1">{x}</div>)}
        {cells.map((day, i) => {
          if (!day) return <div key={i} />;
          const hol = data.holidays.find((h) => same(new Date(h.Date), day));
          const off = data.leaves.filter((l) => inRange(day, l));
          const today = same(day, new Date());
          return (
            <div key={i} className={`min-h-[84px] rounded-lg border p-1.5 ${day.getDay() === 0 ? "bg-slate-50" : "bg-white"} ${today ? "border-slate-900" : "border-gray-200"}`}>
              <p className={`text-right font-medium ${today ? "text-slate-900" : "text-slate-500"}`}>{day.getDate()}</p>
              {hol && <p className="truncate rounded px-1 bg-red-50 text-red-700 mb-0.5" title={hol.Name}>{hol.Name}</p>}
              {off.slice(0, 3).map((l) => (
                <p key={l._id} className="truncate rounded px-1 mb-0.5" style={{ background: `${colorOf("leave_type", l.Type)}1f`, color: colorOf("leave_type", l.Type) }} title={`${fullName(l.Employee)} · ${labelOf("leave_type", l.Type)}`}>
                  {l.Employee?.First_Name}
                </p>
              ))}
              {off.length > 3 && <p className="text-slate-400">+{off.length - 3} more</p>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function LeavePage() {
  const { can, user } = useAccess();
  const [params, setParams] = useSearchParams();
  const { labelOf, colorOf } = useLookups(["leave_type"]);
  const [tab, setTab] = useState(params.get("tab") || "mine");
  const [mine, setMine] = useState([]);
  const [balances, setBalances] = useState([]);
  const [approvals, setApprovals] = useState([]);
  const [all, setAll] = useState([]);
  const [filters, setFilters] = useState({ status: "", employee: "", year: new Date().getFullYear() });
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [apply, setApply] = useState(null);
  const [saving, setSaving] = useState(false);
  const [decision, setDecision] = useState(null);

  const isEmployee = user?.Source !== "admin";

  const load = useCallback(async () => {
    try {
      const jobs = [hrApi.leaves({ scope: "approvals" }).then((r) => setApprovals(r.leaves || []))];
      if (isEmployee) {
        jobs.push(hrApi.leaves({ scope: "mine" }).then((r) => setMine(r.leaves || [])));
        jobs.push(hrApi.balance().then((r) => setBalances(r.balances || [])));
      }
      if (can("leaves", "view_all")) jobs.push(hrApi.leaves({ scope: "all", ...filters, employee: filters.employee || undefined, status: filters.status || undefined }).then((r) => setAll(r.leaves || [])));
      await Promise.all(jobs);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line
  }, [filters, isEmployee]);

  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (can("leaves", "approve") || can("leaves", "view_all")) orgApi.people().then((r) => setPeople(r.people || [])).catch(() => {}); /* eslint-disable-next-line */ }, []);
  useSocketEvent("hr:leave", load);

  const tabs = useMemo(() => [
    ...(isEmployee ? [["mine", "My leave"]] : []),
    ["approvals", `Approvals${approvals.length ? ` (${approvals.length})` : ""}`],
    ...(can("leaves", "view_all") ? [["all", "All leave"]] : []),
    ["calendar", "Calendar"],
  ], [isEmployee, approvals.length, can]);

  useEffect(() => { if (!tabs.some(([k]) => k === tab)) setTab(tabs[0][0]); }, [tabs, tab]);

  const submit = async () => {
    if (!apply.Type || !apply.From) return toast.error("Choose leave type and date");
    setSaving(true);
    try {
      const res = await hrApi.apply({ ...apply, To: apply.HalfDay ? apply.From : apply.To || apply.From, Employee: apply.Employee || undefined });
      if (res.warning) toast(res.message, { icon: "⚠️", duration: 6000 });
      else toast.success(res.message);
      setApply(null);
      load();
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  const decide = async () => {
    try {
      await hrApi.decide(decision.leave._id, decision.decision, decision.note);
      toast.success(`Leave ${decision.decision.toLowerCase()}`);
      setDecision(null);
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const cancel = async (l) => {
    if (!confirmAction("Cancel this leave?")) return;
    try { await hrApi.cancel(l._id); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  const switchTab = (k) => { setTab(k); setParams(k === "mine" ? {} : { tab: k }); };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <PageHeader
        icon={CalendarCheck}
        title="Leave"
        subtitle="Apply, approve and track leave"
        actions={can("leaves", "create") && <Btn icon={Plus} onClick={() => setApply({ Type: "", From: "", To: "", HalfDay: false, Reason: "", Employee: "" })}>Apply leave</Btn>}
      />

      <div className="flex gap-1 bg-white border border-slate-200/80 rounded-2xl shadow-sm p-1 w-fit overflow-x-auto">
        {tabs.map(([k, l]) => (
          <button key={k} onClick={() => switchTab(k)} className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap ${tab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>{l}</button>
        ))}
      </div>

      {tab === "mine" && (
        <>
          <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-5 gap-3">
            {balances.map((b) => (
              <div key={b.Type} className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-4">
                <p className="text-sm text-slate-500 flex items-center gap-1.5"><span className="w-2 h-2 rounded-full" style={{ background: b.Color }} />{b.Label}</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{b.remaining ?? b.approved}<span className="text-sm font-normal text-slate-400">{b.allowance ? ` / ${b.allowance}` : " taken"}</span></p>
                <p className="text-xs text-slate-500 mt-0.5">{b.approved} used{b.pending ? ` · ${b.pending} pending` : ""}</p>
              </div>
            ))}
          </div>
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm">
            <LeaveTable leaves={mine} labelOf={labelOf} colorOf={colorOf} actions={(l) => ["Pending", "Approved"].includes(l.Status) && (
              <button onClick={() => cancel(l)} className="text-xs text-slate-500 hover:text-red-600 inline-flex items-center gap-1"><Ban className="w-3.5 h-3.5" /> Cancel</button>
            )} />
          </div>
        </>
      )}

      {tab === "approvals" && (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm">
          <LeaveTable leaves={approvals} labelOf={labelOf} colorOf={colorOf} showEmployee actions={(l) => (
            <div className="flex gap-1.5 justify-end">
              <button onClick={() => setDecision({ leave: l, decision: "Rejected", note: "" })} className="px-2.5 py-1.5 rounded-lg border border-gray-200 text-red-600 hover:bg-red-50 inline-flex items-center gap-1 text-xs"><X className="w-3.5 h-3.5" /> Reject</button>
              <button onClick={() => setDecision({ leave: l, decision: "Approved", note: "" })} className="px-2.5 py-1.5 rounded-lg bg-green-600 text-white hover:bg-green-700 inline-flex items-center gap-1 text-xs"><Check className="w-3.5 h-3.5" /> Approve</button>
            </div>
          )} />
        </div>
      )}

      {tab === "all" && (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm">
          <div className="p-3 border-b border-gray-100 flex flex-wrap gap-2">
            <select className={`${inputCls} w-auto`} value={filters.status} onChange={(e) => setFilters({ ...filters, status: e.target.value })}>
              <option value="">All statuses</option>
              {Object.keys(STATUS_COLOR).map((s) => <option key={s}>{s}</option>)}
            </select>
            <select className={`${inputCls} w-auto`} value={filters.employee} onChange={(e) => setFilters({ ...filters, employee: e.target.value })}>
              <option value="">Everyone</option>
              {people.map((p) => <option key={p._id} value={p._id}>{fullName(p)}</option>)}
            </select>
            <select className={`${inputCls} w-auto`} value={filters.year} onChange={(e) => setFilters({ ...filters, year: e.target.value })}>
              {[0, 1, 2].map((i) => new Date().getFullYear() - i).map((yr) => <option key={yr}>{yr}</option>)}
            </select>
          </div>
          <LeaveTable leaves={all} labelOf={labelOf} colorOf={colorOf} showEmployee actions={(l) => can("leaves", "delete") && ["Pending", "Approved"].includes(l.Status) && (
            <button onClick={() => cancel(l)} className="text-xs text-slate-500 hover:text-red-600">Cancel</button>
          )} />
        </div>
      )}

      {tab === "calendar" && <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm"><LeaveCalendar labelOf={labelOf} colorOf={colorOf} /></div>}

      <Modal open={!!apply} onClose={() => setApply(null)} title="Apply for leave" width="max-w-lg"
        footer={<><Btn variant="light" onClick={() => setApply(null)}>Cancel</Btn><Btn loading={saving} onClick={submit}>Send request</Btn></>}>
        {apply && (
          <div className="space-y-4">
            {can("leaves", "approve") && (
              <Field label="On behalf of" hint="Leave empty to apply for yourself">
                <PeoplePicker people={people} value={apply.Employee} onChange={(v) => setApply({ ...apply, Employee: v })} placeholder="Myself" />
              </Field>
            )}
            {isEmployee && !apply.Employee && <UsageNote used={usedThisMonth(mine)} kind="leave" />}
            <Field label="Leave type" required>
              <LookupSelect category="leave_type" value={apply.Type} onChange={(e) => setApply({ ...apply, Type: e.target.value })} quickAdd={false} />
            </Field>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={apply.HalfDay} onChange={(e) => setApply({ ...apply, HalfDay: e.target.checked })} /> Half day
            </label>
            <div className="grid grid-cols-2 gap-3">
              <Field label={apply.HalfDay ? "Date" : "From"} required><input type="date" className={inputCls} value={apply.From} onChange={(e) => setApply({ ...apply, From: e.target.value, To: apply.To && apply.To < e.target.value ? e.target.value : apply.To })} /></Field>
              {!apply.HalfDay && <Field label="To"><input type="date" min={apply.From} className={inputCls} value={apply.To} onChange={(e) => setApply({ ...apply, To: e.target.value })} /></Field>}
            </div>
            <Field label="Reason"><textarea rows={3} className={inputCls} value={apply.Reason} onChange={(e) => setApply({ ...apply, Reason: e.target.value })} /></Field>
            <p className="text-xs text-slate-500">Sundays and holidays are not counted. Your reporting manager gets notified.</p>
          </div>
        )}
      </Modal>

      <Modal open={!!decision} onClose={() => setDecision(null)} title={`${decision?.decision === "Approved" ? "Approve" : "Reject"} leave`} width="max-w-md"
        footer={<><Btn variant="light" onClick={() => setDecision(null)}>Cancel</Btn><Btn variant={decision?.decision === "Approved" ? "dark" : "danger"} onClick={decide}>{decision?.decision === "Approved" ? "Approve" : "Reject"}</Btn></>}>
        {decision && (
          <div className="space-y-3">
            <p className="text-sm text-slate-700"><b>{fullName(decision.leave.Employee)}</b> · {labelOf("leave_type", decision.leave.Type)} · {range(decision.leave)} ({decision.leave.Days} day{decision.leave.Days === 1 ? "" : "s"})</p>
            {decision.leave.OverLimit && <LimitWarning>This is request no. {decision.leave.RequestNo} from this employee this month (limit {REQUEST_LIMIT}).</LimitWarning>}
            <Field label="Note (optional)"><textarea rows={2} className={inputCls} value={decision.note} onChange={(e) => setDecision({ ...decision, note: e.target.value })} /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
