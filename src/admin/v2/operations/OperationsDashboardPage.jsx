import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Gauge, RefreshCw, Landmark, AlertTriangle, Percent, Users, MapPinned, ClipboardCheck, Store, PhoneCall } from "lucide-react";
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Cell } from "recharts";
import toast from "react-hot-toast";
import { opsApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useSocketEvent } from "../../../shared/context/SocketContext";
import CheckInCard from "../attendance/CheckInCard";
import { PageHeader, Btn, StatCard, Panel, Spinner, Chip, Empty, inrShort, fmtDate } from "../common/ui";

const STATUS_COLOR = { Approved: "#0f766e", Submitted: "#2563eb", "In Review": "#d97706", "Needs Clarification": "#b91c1c" };

export default function OperationsDashboardPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try { setData(await opsApi.dashboard()); } catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useSocketEvent("hr:attendance", load);

  if (loading && !data) return <Spinner />;
  const S = data?.summary || {};
  const buckets = data?.buckets || [];
  const maxAmt = Math.max(1, ...buckets.map((b) => b.amount));

  return (
    <div className="space-y-4">
      <PageHeader
        icon={Gauge}
        title="Operations Dashboard"
        subtitle="Portfolio quality, field coverage and dealer follow-ups"
        actions={<>
          <Btn variant="light" icon={RefreshCw} onClick={load}>Refresh</Btn>
          <Link to="/dashboard/dpd-collection"><Btn icon={PhoneCall}>Open DPD collection</Btn></Link>
        </>}
      />

      <CheckInCard compact />

      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-3">
        <StatCard label="Active exposure" value={inrShort(S.exposure)} icon={Landmark} color="#0b6477" sub={`${S.activeBorrowers || 0} of ${S.borrowers || 0} borrowers active`} />
        <StatCard label="Overdue amount" value={inrShort(S.overdueAmt)} icon={AlertTriangle} color="#b45309" sub="any DPD above zero" />
        <StatCard label="PAR 30+" value={`${S.par30 || 0}%`} icon={Percent} color={S.par30 > 10 ? "#b91c1c" : "#0f766e"} sub="share of exposure over 30 days" />
        <StatCard label="Visits today" value={S.visitsToday || 0} icon={MapPinned} color="#2563eb" sub={`${S.visits30 || 0} in the last 30 days`} />
        <StatCard label="Visits to review" value={S.pendingReview || 0} icon={ClipboardCheck} color="#7c3aed" sub="submitted or in review" />
        <StatCard label="Dealers to follow up" value={data?.dealers?.followUpsDue || 0} icon={Store} color="#be185d" sub={`${data?.dealers?.notVisited30 || 0} not visited in 30 days`} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-5 gap-4">
        <Panel title="Portfolio by days past due" icon={Landmark} className="xl:col-span-3" action={<Link to="/dashboard/borrowers" className="text-sm text-indigo-700 hover:underline">Borrowers</Link>}>
          <div className="space-y-3">
            {buckets.map((b) => (
              <div key={b.name} className="grid grid-cols-[88px_1fr_auto] items-center gap-3 text-sm">
                <span className="text-slate-600">{b.name}</span>
                <div className="h-2.5 rounded bg-slate-100 overflow-hidden"><div className="h-full rounded" style={{ width: `${(b.amount / maxAmt) * 100}%`, background: b.color }} /></div>
                <span className="text-right whitespace-nowrap"><b className="text-slate-900">{inrShort(b.amount)}</b><span className="text-slate-400 ml-2">{b.count} a/c</span></span>
              </div>
            ))}
            {!buckets.some((b) => b.count) && <p className="text-sm text-slate-500">No borrower data uploaded yet.</p>}
          </div>
        </Panel>

        <Panel title="Field visits, last 14 days" icon={MapPinned} className="xl:col-span-2" action={<Link to="/dashboard/field-updates" className="text-sm text-indigo-700 hover:underline">Field updates</Link>}>
          <ResponsiveContainer width="100%" height={210}>
            <BarChart data={data?.trend || []} margin={{ left: -18, right: 4 }}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="day" fontSize={11} interval={1} tickLine={false} />
              <YAxis allowDecimals={false} fontSize={11} tickLine={false} axisLine={false} />
              <Tooltip cursor={{ fill: "rgba(15,23,42,.04)" }} />
              <Bar dataKey="visits" name="Visits" fill="#0b6477" radius={[3, 3, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Panel>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Panel title="Call these accounts first" icon={AlertTriangle} className="xl:col-span-2" bodyClass="p-0">
          {!data?.watchlist?.length ? <Empty title="Nothing above 30 days" text="Accounts past 30 days due will be listed here, highest first." /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-slate-500 border-b border-slate-100"><th className="px-4 py-2 font-medium">Account</th><th className="px-4 py-2 font-medium">Owner</th><th className="px-4 py-2 font-medium text-right">Exposure</th><th className="px-4 py-2 font-medium text-right">DPD</th></tr></thead>
                <tbody>
                  {data.watchlist.map((w) => (
                    <tr key={w._id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                      <td className="px-4 py-2.5 font-medium text-slate-900">{w.Name || "—"}</td>
                      <td className="px-4 py-2.5 text-slate-600">{w.Owner || "—"}</td>
                      <td className="px-4 py-2.5 text-right">{inrShort(w.Amount)}</td>
                      <td className="px-4 py-2.5 text-right"><Chip color={w.DPD > 90 ? "#b91c1c" : w.DPD > 60 ? "#ea580c" : "#d97706"}>{w.DPD} days</Chip></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="Field visit status" icon={ClipboardCheck}>
          {!data?.statusMix?.length ? <p className="text-sm text-slate-500">No visits in the last 30 days.</p> : (
            <div className="space-y-2.5">
              {data.statusMix.map((s) => (
                <div key={s.name} className="flex items-center gap-2.5 text-sm">
                  <span className="w-2.5 h-2.5 rounded-sm" style={{ background: STATUS_COLOR[s.name] || "#64748b" }} />
                  <span className="flex-1 text-slate-700">{s.name}</span>
                  <b className="text-slate-900">{s.value}</b>
                </div>
              ))}
            </div>
          )}
          <p className="text-xs font-medium text-slate-500 mt-5 mb-2">Most visits, last 30 days</p>
          {!data?.leaderboard?.length ? <p className="text-sm text-slate-500">—</p> : (
            <ResponsiveContainer width="100%" height={Math.max(120, data.leaderboard.length * 30)}>
              <BarChart data={data.leaderboard} layout="vertical" margin={{ left: 0, right: 8 }}>
                <XAxis type="number" hide />
                <YAxis type="category" dataKey="name" width={96} fontSize={11} tickLine={false} axisLine={false} />
                <Tooltip cursor={{ fill: "rgba(15,23,42,.04)" }} />
                <Bar dataKey="visits" name="Visits" radius={[0, 3, 3, 0]}>{data.leaderboard.map((_, i) => <Cell key={i} fill={i === 0 ? "#0b6477" : "#7aa7b0"} />)}</Bar>
              </BarChart>
            </ResponsiveContainer>
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Panel title="Dealer follow-ups due" icon={Store} action={<Link to="/dashboard/dealers" className="text-sm text-indigo-700 hover:underline">Dealers</Link>}>
          {!data?.followUps?.length ? <p className="text-sm text-slate-500">No follow-ups due. {data?.dealers?.total || 0} dealers on record, {data?.dealers?.active || 0} active.</p> : (
            <div className="divide-y divide-slate-100 -my-2">
              {data.followUps.map((f) => (
                <div key={f._id} className="flex items-center gap-3 py-2.5 text-sm">
                  <div className="flex-1 min-w-0"><p className="font-medium text-slate-900 truncate">{f.Name}</p><p className="text-xs text-slate-500 truncate">{[f.Locality, f.Owner].filter(Boolean).join(" · ")}</p></div>
                  <Chip color={f.Due < new Date().toISOString().slice(0, 10) ? "#b91c1c" : "#d97706"}>{f.Due < new Date().toISOString().slice(0, 10) ? "Overdue " : "Today "}{fmtDate(f.Due)}</Chip>
                </div>
              ))}
            </div>
          )}
        </Panel>

        <Panel title="Recent DPD uploads" icon={Users} action={<Link to="/dashboard/dpd-collection" className="text-sm text-indigo-700 hover:underline">All uploads</Link>}>
          {!data?.dpdRecent?.length ? <p className="text-sm text-slate-500">No DPD sheets uploaded yet.</p> : (
            <div className="divide-y divide-slate-100 -my-2">
              {data.dpdRecent.map((x) => (
                <div key={x._id} className="flex items-center gap-3 py-2.5 text-sm">
                  <div className="flex-1 min-w-0"><p className="font-medium text-slate-900 truncate">{x.Employee || "Unassigned"}</p><p className="text-xs text-slate-500">{fmtDate(x.Date)} · {x.Rows} rows{x.Method ? ` · ${x.Method}` : ""}</p></div>
                  <Chip color={x.Status === "Approved" ? "#0f766e" : "#d97706"}>{x.Status || "Pending"}</Chip>
                </div>
              ))}
            </div>
          )}
        </Panel>
      </div>
    </div>
  );
}
