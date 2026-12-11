import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { Users, Network, Wallet, TrendingUp, AlertTriangle, FolderKanban, ListChecks, Clock, Megaphone, CalendarHeart, CalendarCheck, Eye, ArrowRight, Sparkles } from "lucide-react";
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip, BarChart, Bar, XAxis, YAxis, CartesianGrid } from "recharts";
import toast from "react-hot-toast";
import { homeApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { useSocket } from "../../../shared/context/SocketContext";
import { StatCard, Spinner, inrShort, timeAgo, Avatar, fullName } from "../common/ui";
import CheckInCard from "../attendance/CheckInCard";

const greet = () => { const h = new Date().getHours(); return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening"; };
const Card = ({ title, icon: Icon, link, children, className = "" }) => (
  <div className={`bg-white border border-slate-200/80 rounded-2xl shadow-sm ${className}`}>
    <div className="flex items-center justify-between px-5 pt-4 pb-3">
      <h3 className="font-semibold text-slate-900 flex items-center gap-2">{Icon && <Icon className="w-4 h-4 text-indigo-500" />}{title}</h3>
      {link && <Link to={link} className="text-sm text-indigo-600 hover:text-indigo-700 inline-flex items-center gap-1">View <ArrowRight className="w-3.5 h-3.5" /></Link>}
    </div>
    <div className="px-5 pb-5">{children}</div>
  </div>
);
const short = (d) => new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short" });

export default function HomeDashboardPage() {
  const { user, role } = useAccess();
  const { online } = useSocket();
  const [data, setData] = useState(null);

  useEffect(() => { homeApi.home().then(setData).catch((e) => toast.error(errMsg(e))); }, []);
  if (!data) return <Spinner />;
  const W = data.widgets || {};
  const me = W.me;
  const name = user?.First_Name || user?.Name || "";

  return (
    <div className="space-y-6">
      {/* hero */}
      <div className="relative overflow-hidden rounded-3xl brand-gradient text-white p-6 sm:p-8 shadow-xl shadow-indigo-600/20">
        <div className="absolute -right-10 -top-10 w-56 h-56 rounded-full bg-white/10" />
        <div className="absolute right-32 -bottom-24 w-56 h-56 rounded-full bg-white/5" />
        <div className="relative">
          <p className="text-indigo-100 text-sm flex items-center gap-1.5"><Sparkles className="w-4 h-4" /> {new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1 className="text-3xl font-bold tracking-tight mt-1">{greet()}, {name} 👋</h1>
          <p className="text-indigo-100 mt-1">{role?.Name}{me ? ` · ${me.myOpen} open task${me.myOpen === 1 ? "" : "s"}${me.reviews ? ` · ${me.reviews} review${me.reviews === 1 ? "" : "s"} waiting` : ""}` : ""}</p>
        </div>
      </div>

      <CheckInCard compact />

      {me && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <StatCard label="My open tasks" value={me.myOpen} icon={ListChecks} color="#4f46e5" />
          <StatCard label="Overdue" value={me.myOverdue} icon={AlertTriangle} color="#e11d48" />
          <StatCard label="Reviews waiting" value={me.reviews} icon={Eye} color="#d97706" />
          <StatCard label="Leave requests" value={me.pendingLeave} icon={CalendarCheck} color="#0284c7" sub="pending approval" />
        </div>
      )}

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          {me?.dueSoon?.length > 0 && (
            <Card title="Due soon" icon={Clock} link="/dashboard/my-tasks">
              <div className="divide-y divide-slate-100">
                {me.dueSoon.map((t) => {
                  const late = new Date(t.DueDate) < new Date(new Date().toDateString());
                  return (
                    <Link key={t._id} to={`/dashboard/projects/${t.Project?._id}?task=${t._id}`} className="flex items-center gap-3 py-2.5 hover:bg-slate-50 -mx-2 px-2 rounded-xl">
                      <span className="w-1.5 h-8 rounded-full" style={{ background: t.Project?.Color || "#4f46e5" }} />
                      <span className="flex-1 min-w-0">
                        <span className="block text-sm font-medium text-slate-900 truncate">{t.Title}</span>
                        <span className="block text-xs text-slate-500">{t.Key} · {t.Project?.Name}</span>
                      </span>
                      <span className={`text-xs font-medium px-2 py-1 rounded-full ${late ? "bg-rose-50 text-rose-700" : "bg-amber-50 text-amber-700"}`}>{late ? "Overdue" : short(t.DueDate)}</span>
                    </Link>
                  );
                })}
              </div>
            </Card>
          )}

          {W.announcements?.length > 0 && (
            <Card title="Announcements" icon={Megaphone} link="/dashboard/hr/announcements">
              <div className="space-y-3">
                {W.announcements.map((a) => (
                  <div key={a._id} className={`p-4 rounded-2xl ${a.Pinned ? "bg-amber-50 ring-1 ring-amber-100" : "bg-slate-50"}`}>
                    <p className="text-sm font-semibold text-slate-900">{a.Pinned && "📌 "}{a.Title}</p>
                    {a.Body && <p className="text-sm text-slate-600 line-clamp-2 mt-1">{a.Body}</p>}
                    <p className="text-xs text-slate-400 mt-2">{a.CreatedBy?.Name} · {timeAgo(a.createdAt)}</p>
                  </div>
                ))}
              </div>
            </Card>
          )}

          {W.people && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card title="People by department" icon={Network}>
                <ResponsiveContainer width="100%" height={220}>
                  <PieChart>
                    <Pie data={W.people.byDepartment} dataKey="value" nameKey="name" innerRadius={55} outerRadius={88} paddingAngle={3} stroke="none">
                      {W.people.byDepartment.map((d, i) => <Cell key={i} fill={d.color} />)}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="flex flex-wrap gap-3 justify-center text-xs">{W.people.byDepartment.map((d) => <span key={d.name} className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />{d.name} ({d.value})</span>)}</div>
              </Card>
              <Card title="People by role" icon={Users}>
                <ResponsiveContainer width="100%" height={260}>
                  <BarChart data={W.people.byRole.slice(0, 8)} layout="vertical" margin={{ left: 20 }}>
                    <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#eef2f7" />
                    <XAxis type="number" allowDecimals={false} fontSize={12} />
                    <YAxis type="category" dataKey="name" width={120} fontSize={12} />
                    <Tooltip />
                    <Bar dataKey="value" radius={[0, 8, 8, 0]}>{W.people.byRole.map((d, i) => <Cell key={i} fill={d.color} />)}</Bar>
                  </BarChart>
                </ResponsiveContainer>
              </Card>
            </div>
          )}
        </div>

        <div className="space-y-6">
          {me?.teams?.map((t) => {
            const members = [t.Lead, ...(t.Members || []).filter((m) => String(m?._id) !== String(t.Lead?._id))].filter(Boolean);
            return (
              <Card key={t._id} title={t.Name} icon={Users}>
                <div className="space-y-2.5">
                  {members.map((m) => (
                    <div key={m._id} className="flex items-center gap-3">
                      <span className="relative"><Avatar person={m} size={34} />{online.has(String(m._id)) && <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-emerald-500 ring-2 ring-white" />}</span>
                      <span className="flex-1 min-w-0"><span className="block text-sm font-medium text-slate-900 truncate">{fullName(m)}</span><span className="block text-xs text-slate-500 truncate">{m.Designation}</span></span>
                      {String(m._id) === String(t.Lead?._id) && <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">Lead</span>}
                    </div>
                  ))}
                </div>
              </Card>
            );
          })}

          {W.borrowers && (
            <Card title="Portfolio" icon={Wallet} link="/dashboard/sales-dashboard">
              <div className="grid grid-cols-2 gap-3">
                {[["Borrowers", W.borrowers.total], ["Active", W.borrowers.active], ["Approved", inrShort(W.borrowers.approved)], ["At risk", W.borrowers.atRisk]].map(([k, v]) => (
                  <div key={k} className="rounded-2xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{k}</p><p className="text-lg font-bold text-slate-900">{v}</p></div>
                ))}
              </div>
            </Card>
          )}

          {W.software && (
            <Card title="Software" icon={FolderKanban} link="/dashboard/software">
              <div className="grid grid-cols-2 gap-3">
                {[["Projects", W.software.projects], ["Open tasks", W.software.openTasks], ["Overdue", W.software.overdue], ["Mine", W.software.myOpen]].map(([k, v]) => (
                  <div key={k} className="rounded-2xl bg-slate-50 p-3"><p className="text-xs text-slate-500">{k}</p><p className="text-lg font-bold text-slate-900">{v}</p></div>
                ))}
              </div>
            </Card>
          )}

          {W.myLeaves?.length > 0 && (
            <Card title="My upcoming leave" icon={CalendarCheck} link="/dashboard/hr/leaves">
              {W.myLeaves.map((l) => (
                <div key={l._id} className="flex justify-between text-sm py-1.5">
                  <span>{short(l.From)}{l.Days > 1 ? ` – ${short(l.To)}` : ""}</span>
                  <span className={l.Status === "Approved" ? "text-emerald-600" : "text-amber-600"}>{l.Status}</span>
                </div>
              ))}
            </Card>
          )}

          {W.holidays?.length > 0 && (
            <Card title="Upcoming holidays" icon={CalendarHeart} link="/dashboard/hr/holidays">
              {W.holidays.map((h) => (
                <div key={h._id} className="flex items-center gap-3 py-1.5">
                  <span className="w-11 h-11 rounded-xl bg-rose-50 text-rose-600 flex flex-col items-center justify-center leading-none"><span className="text-base font-bold">{new Date(h.Date).getDate()}</span><span className="text-[10px]">{new Date(h.Date).toLocaleDateString("en-IN", { month: "short" })}</span></span>
                  <span className="text-sm text-slate-800 flex-1 truncate">{h.Name}</span>
                  <span className="text-xs text-slate-400">{new Date(h.Date).toLocaleDateString("en-IN", { weekday: "short" })}</span>
                </div>
              ))}
            </Card>
          )}

          {W.activity?.length > 0 && (
            <Card title="Recent activity" link="/dashboard/master/activity">
              <div className="space-y-3">
                {W.activity.slice(0, 6).map((a) => (
                  <div key={a._id} className="flex items-start gap-2.5">
                    <Avatar person={{ First_Name: a.Actor?.Name }} size={26} />
                    <p className="flex-1 text-xs text-slate-600"><span className="font-semibold text-slate-800">{a.Actor?.Name}</span> {a.Message}<span className="block text-slate-400">{timeAgo(a.createdAt)}</span></p>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
