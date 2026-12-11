import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { HeartHandshake, Users, UserCheck, CalendarCheck, Clock, UserPlus, Cake, Award, CalendarHeart, Megaphone, RefreshCw, Check, X } from "lucide-react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import toast from "react-hot-toast";
import CheckInCard from "../attendance/CheckInCard";
import { hrApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { useSocketEvent } from "../../../shared/context/SocketContext";
import { PageHeader, Btn, StatCard, Spinner, Avatar, fullName, fmtDate } from "../common/ui";

const Card = ({ title, icon: Icon, action, children, className = "" }) => (
  <div className={`bg-white border border-slate-200/80 rounded-2xl shadow-sm ${className}`}>
    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
      <h3 className="font-semibold text-slate-900 flex items-center gap-2">{Icon && <Icon className="w-4 h-4 text-slate-500" />}{title}</h3>
      {action}
    </div>
    <div className="p-4">{children}</div>
  </div>
);

const shortDate = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });
const dayRange = (l) => (l.HalfDay ? `${shortDate(l.From)} (half day)` : shortDate(l.From) === shortDate(l.To) ? shortDate(l.From) : `${shortDate(l.From)} – ${shortDate(l.To)}`);

export default function HrDashboardPage() {
  const { can } = useAccess();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setData(await hrApi.dashboard());
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setLoading(false);
    }
  }, []);
  useEffect(() => { load(); }, [load]);
  useSocketEvent("hr:leave", load); // live refresh when leave changes
  useSocketEvent("hr:attendance", load); // …and when someone checks in / out

  const decide = async (l, decision) => {
    try {
      await hrApi.decide(l._id, decision);
      toast.success(`Leave ${decision.toLowerCase()}`);
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };

  if (loading && !data) return <Spinner />;
  const S = data?.summary || {};

  return (
    <div className="space-y-4">
      <PageHeader
        icon={HeartHandshake}
        title="HR Dashboard"
        subtitle={new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        actions={<>
          <Btn variant="light" icon={RefreshCw} onClick={load}>Refresh</Btn>
          <Link to="/dashboard/employee"><Btn icon={UserPlus}>Add employee</Btn></Link>
        </>}
      />

      <CheckInCard compact />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard label="Headcount" value={S.headcount || 0} icon={Users} color="#1d4ed8" sub={`${S.inactive || 0} inactive`} />
        <StatCard label="Present today" value={S.presentToday || 0} icon={UserCheck} color="#16a34a" sub={`${S.notMarked || 0} not marked`} />
        <StatCard label="On leave today" value={S.onLeaveToday || 0} icon={CalendarCheck} color="#f59e0b" />
        <StatCard label="Leave requests" value={S.pendingLeaves || 0} icon={Clock} color="#dc2626" sub="waiting for approval" />
        <StatCard label="Joined this month" value={S.joinersThisMonth || 0} icon={UserPlus} color="#7c3aed" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card title="Today's attendance" icon={UserCheck} action={<Link to="/dashboard/attendance" className="text-sm text-blue-600 hover:underline">Open</Link>}>
          <ResponsiveContainer width="100%" height={200}>
            <PieChart>
              <Pie data={(data?.attendance || []).filter((a) => a.value)} dataKey="value" nameKey="name" innerRadius={55} outerRadius={85} paddingAngle={2}>
                {(data?.attendance || []).filter((a) => a.value).map((a, i) => <Cell key={i} fill={a.color} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-2 text-sm">
            {(data?.attendance || []).map((a) => (
              <span key={a.name} className="inline-flex items-center gap-2"><span className="w-2.5 h-2.5 rounded-full" style={{ background: a.color }} />{a.name}<b className="ml-auto">{a.value}</b></span>
            ))}
          </div>
        </Card>

        <Card title="Leave requests" icon={Clock} className="xl:col-span-2" action={<Link to="/dashboard/hr/leaves?tab=approvals" className="text-sm text-blue-600 hover:underline">All requests</Link>}>
          {!data?.pending?.length ? <p className="text-sm text-slate-500">No pending requests.</p> : (
            <div className="divide-y divide-gray-100 -my-2">
              {data.pending.map((l) => (
                <div key={l._id} className="flex items-center gap-3 py-2.5">
                  <Avatar person={l.Employee} size={34} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{fullName(l.Employee)}</p>
                    <p className="text-xs text-slate-500 truncate">{l.TypeLabel} · {dayRange(l)} · {l.Days} day{l.Days === 1 ? "" : "s"}{l.Reason ? ` · ${l.Reason}` : ""}</p>
                  </div>
                  {can("leaves", "approve") && (
                    <div className="flex gap-1.5">
                      <button onClick={() => decide(l, "Rejected")} className="p-2 rounded-lg border border-gray-200 text-red-600 hover:bg-red-50" title="Reject"><X className="w-4 h-4" /></button>
                      <button onClick={() => decide(l, "Approved")} className="p-2 rounded-lg bg-green-600 text-white hover:bg-green-700" title="Approve"><Check className="w-4 h-4" /></button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <Card title="Headcount by department" icon={Users} className="xl:col-span-2">
          <ResponsiveContainer width="100%" height={Math.max(200, (data?.byDepartment?.length || 0) * 38)}>
            <BarChart data={data?.byDepartment || []} layout="vertical" margin={{ left: 10 }}>
              <CartesianGrid strokeDasharray="3 3" horizontal={false} />
              <XAxis type="number" allowDecimals={false} fontSize={12} />
              <YAxis type="category" dataKey="name" width={110} fontSize={12} />
              <Tooltip />
              <Bar dataKey="value" name="People" radius={[0, 6, 6, 0]}>
                {(data?.byDepartment || []).map((d, i) => <Cell key={i} fill={d.color} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title="On leave today" icon={CalendarCheck}>
          {!data?.onLeave?.length ? <p className="text-sm text-slate-500">Everyone is in today.</p> : (
            <div className="space-y-2.5">
              {data.onLeave.map((l) => (
                <div key={l._id} className="flex items-center gap-2.5">
                  <Avatar person={l.Employee} size={28} />
                  <span className="text-sm flex-1 truncate">{fullName(l.Employee)}</span>
                  <span className="text-xs text-slate-500">{l.TypeLabel}</span>
                </div>
              ))}
            </div>
          )}
        </Card>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        <Card title="Birthdays" icon={Cake}>
          {!data?.birthdays?.length ? <p className="text-sm text-slate-500">None in the next 30 days.</p> : data.birthdays.map((e) => (
            <div key={e._id} className="flex items-center gap-2.5 mb-2.5 last:mb-0">
              <Avatar person={e} size={28} />
              <span className="text-sm flex-1 truncate">{fullName(e)}</span>
              <span className="text-xs font-medium text-pink-600">{shortDate(e.next)}</span>
            </div>
          ))}
        </Card>
        <Card title="Work anniversaries" icon={Award}>
          {!data?.anniversaries?.length ? <p className="text-sm text-slate-500">None in the next 30 days.</p> : data.anniversaries.map((e) => (
            <div key={e._id} className="flex items-center gap-2.5 mb-2.5 last:mb-0">
              <Avatar person={e} size={28} />
              <span className="text-sm flex-1 truncate">{fullName(e)}</span>
              <span className="text-xs text-slate-500">{e.years} yr · {shortDate(e.next)}</span>
            </div>
          ))}
        </Card>
        <Card title="New joiners" icon={UserPlus}>
          {!data?.newJoiners?.length ? <p className="text-sm text-slate-500">No one joined this month.</p> : data.newJoiners.map((e) => (
            <div key={e._id} className="flex items-center gap-2.5 mb-2.5 last:mb-0">
              <Avatar person={e} size={28} />
              <span className="min-w-0 flex-1">
                <span className="block text-sm truncate">{fullName(e)}</span>
                <span className="block text-xs text-slate-500 truncate">{e.Designation || e.Department?.Name}</span>
              </span>
              <span className="text-xs text-slate-500">{shortDate(e.Joining_Date)}</span>
            </div>
          ))}
        </Card>
        <Card title="Upcoming holidays" icon={CalendarHeart} action={<Link to="/dashboard/hr/holidays" className="text-sm text-blue-600 hover:underline">All</Link>}>
          {!data?.holidays?.length ? <p className="text-sm text-slate-500">No holidays added.</p> : data.holidays.map((h) => (
            <div key={h._id} className="flex items-center justify-between mb-2.5 last:mb-0 text-sm">
              <span className="truncate">{h.Name}</span>
              <span className="text-xs text-slate-500 whitespace-nowrap">{fmtDate(h.Date)}</span>
            </div>
          ))}
        </Card>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Card title="Leave days taken (last 6 months)" icon={CalendarCheck}>
          <ResponsiveContainer width="100%" height={220}>
            <BarChart data={data?.leaveTrend || []}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="month" fontSize={12} />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip />
              <Bar dataKey="days" name="Days" fill="#f59e0b" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </Card>
        <Card title="Announcements" icon={Megaphone} action={<Link to="/dashboard/hr/announcements" className="text-sm text-blue-600 hover:underline">Manage</Link>}>
          {!data?.announcements?.length ? <p className="text-sm text-slate-500">Nothing posted yet.</p> : data.announcements.map((a) => (
            <div key={a._id} className="mb-3 last:mb-0">
              <p className="text-sm font-medium text-slate-900">{a.Pinned && "📌 "}{a.Title}</p>
              <p className="text-sm text-slate-600 line-clamp-2">{a.Body}</p>
            </div>
          ))}
        </Card>
      </div>
    </div>
  );
}
