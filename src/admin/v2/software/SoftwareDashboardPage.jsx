import React, { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Code as Code2Icon, FolderKanban, ListChecks, AlertTriangle, CheckCircle, Eye, Crown, RefreshCw, Plus, CalendarDays } from "lucide-react";
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip, AreaChart, Area, XAxis, YAxis, CartesianGrid } from "recharts";
import toast from "react-hot-toast";
import { projectApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { Spinner, Avatar, fullName, fmtDate, timeAgo } from "../common/ui";
import "./software.css";
import CheckInCard from "../attendance/CheckInCard";
import { StatCard } from "../common/ui";

const Stat = ({ label, value, icon: Icon, bg }) => (
  <div className="stk p-4 flex items-center gap-3">
    <span className="w-10 h-10 rounded-lg flex items-center justify-center text-white" style={{ background: bg }}>
      <Icon className="w-5 h-5" />
    </span>
    <div>
      <p className="text-2xl font-bold leading-none text-slate-900">{value}</p>
      <p className="text-xs text-slate-500 mt-1">{label}</p>
    </div>
  </div>
);

export const ProgressBar = ({ value, color = "#16a34a" }) => (
  <div className="bar"><span style={{ width: `${value || 0}%`, background: color }} /></div>
);

export default function SoftwareDashboardPage() {
  const { can, isTeamLead, user } = useAccess();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState(""); // "" = server picks: team for leads, me for engineers, all for managers

  const load = async (sc = scope) => {
    setLoading(true);
    try {
      setData(await projectApi.dashboard(sc ? { scope: sc } : undefined));
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(scope); /* eslint-disable-next-line */ }, [scope]);

  if (loading && !data) return <div className="sw"><Spinner /></div>;
  const S = data?.summary || {};

  return (
    <div className="sw space-y-5">
      <div className="pb-1 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <span className="w-12 h-12 rounded-2xl brand-gradient text-white flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/20"><Code2Icon className="w-6 h-6" /></span>
          <div>
          <h1 className="sticker-title">Software Dashboard</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {data?.view === "me" ? `Hi ${user?.First_Name || user?.Name || ""}, here's your own work.` : data?.view === "team" ? "Your team's work, pipeline and what needs your review." : "Every project and team you can see."}
          </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          {(data?.scopes || []).length > 1 && (
            <div className="flex p-1 rounded-xl bg-white ring-1 ring-slate-200">
              {data.scopes.map((sc) => (
                <button key={sc} onClick={() => setScope(sc)} className={`px-3 py-1.5 rounded-lg text-sm font-medium ${data.view === sc ? "bg-indigo-600 text-white shadow-sm" : "text-slate-600 hover:bg-slate-50"}`}>
                  {sc === "me" ? "Me" : sc === "team" ? "My team" : "Everyone"}
                </button>
              ))}
            </div>
          )}
          <button className="stk-btn ghost" onClick={() => load()}><RefreshCw className="w-4 h-4" /> Refresh</button>
          {can("projects", "create") && <button className="stk-btn" onClick={() => navigate("/dashboard/projects?new=1")}><Plus className="w-4 h-4" /> New project</button>}
        </div>
      </div>

      <CheckInCard compact />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label={data?.view === "me" ? "My projects" : "Active projects"} value={S.activeProjects || 0} icon={FolderKanban} color="#7c3aed" />
        <StatCard label={data?.view === "me" ? "My open tasks" : "Open tasks"} value={S.openTasks || 0} icon={ListChecks} color="#0284c7" sub={`${S.completion || 0}% of all tasks done`} />
        <StatCard label="Overdue" value={S.overdue || 0} icon={AlertTriangle} color="#e11d48" />
        <StatCard label="Waiting for my review" value={S.pendingReviews || 0} icon={Eye} color="#d97706" sub={S.loggedHours ? `${Math.round(S.loggedHours)}h logged of ${Math.round(S.estimateHours)}h` : undefined} />
      </div>

      {data?.myFocus?.length > 0 && (
        <div className="stk p-5">
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-semibold text-lg">My focus</h2>
            <Link to="/dashboard/my-tasks" className="text-sm font-medium text-indigo-600">All my tasks</Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3">
            {data.myFocus.map((t) => {
              const late = t.DueDate && new Date(t.DueDate) < new Date(new Date().toDateString());
              return (
                <Link key={t._id} to={`/dashboard/projects/${t.Project?._id}?task=${t._id}`} className="stk-sm stk-hover p-3 flex items-start gap-3">
                  <span className="w-1.5 self-stretch rounded-full" style={{ background: t.Project?.Color || "#4f46e5" }} />
                  <span className="flex-1 min-w-0">
                    <span className="block text-[11px] font-semibold text-slate-400">{t.Key} · {t.Project?.Name}</span>
                    <span className="block text-sm font-semibold text-slate-900 truncate">{t.Title}</span>
                    {t.DueDate && <span className={`text-xs ${late ? "text-rose-600 font-semibold" : "text-slate-500"}`}>{late ? "Overdue · " : "Due "}{fmtDate(t.DueDate)}</span>}
                  </span>
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* Pipeline */}
      <div className="stk p-4">
        <div className="flex items-center justify-between mb-3">
          <h2 className="font-semibold text-lg">Project pipeline</h2>
          <Link to="/dashboard/projects" className="text-sm font-semibold underline underline-offset-4">All projects</Link>
        </div>
        <div className="flex gap-3 overflow-x-auto pb-2">
          {(data?.pipeline || []).map((stage) => (
            <div key={stage._id} className="min-w-[190px] flex-1">
              <div className="flex items-center justify-between mb-2">
                <span className="tag" style={{ background: stage.Color }}>{stage.Label}</span>
                <span className="text-xs font-bold">{stage.projects.length}</span>
              </div>
              <div className="space-y-2">
                {stage.projects.map((p) => (
                  <Link key={p._id} to={`/dashboard/projects/${p._id}`} className="block stk-sm stk-hover p-2.5">
                    <p className="text-[11px] font-bold" style={{ color: p.Color }}>{p.Code}</p>
                    <p className="text-sm font-semibold truncate">{p.Name}</p>
                    <div className="mt-1.5"><ProgressBar value={p.Stats?.progress} color={p.Color} /></div>
                    <p className="text-[11px] text-slate-500 mt-1">{p.Stats?.done || 0}/{p.Stats?.total || 0} tasks</p>
                  </Link>
                ))}
                {!stage.projects.length && <div className="h-14 rounded-xl border border-dashed border-slate-300" />}
              </div>
            </div>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Teams & workload */}
        <div className="stk p-4 xl:col-span-2">
          <h2 className="font-semibold text-lg mb-3">Team & workload</h2>
          {!data?.teams?.length && <p className="text-sm text-slate-500">You're not in a team yet. Ask an admin to add you under Departments & Teams.</p>}
          <div className="space-y-5">
            {(data?.teams || []).map((t) => {
              const max = Math.max(5, ...t.members.map((m) => m.load.open));
              return (
                <div key={t._id}>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="w-3 h-3 rounded-lg border border-gray-300" style={{ background: t.Color }} />
                    <p className="font-bold">{t.Name}</p>
                    {t.isLead && <span className="tag" style={{ background: "var(--sun)" }}><Crown className="w-3 h-3" /> You lead</span>}
                    <span className="text-xs text-slate-500">{t.members.length} people</span>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-sm">
                      <thead>
                        <tr className="text-left text-xs text-slate-500">
                          <th className="py-1.5 font-semibold">Member</th>
                          <th className="py-1.5 font-semibold w-1/3">Open tasks</th>
                          <th className="py-1.5 font-semibold text-center">In review</th>
                          <th className="py-1.5 font-semibold text-center">Overdue</th>
                          <th className="py-1.5 font-semibold text-center">Done (30d)</th>
                          <th className="py-1.5 font-semibold text-center">Hours</th>
                        </tr>
                      </thead>
                      <tbody>
                        {t.members.map((m) => (
                          <tr key={m._id} className="border-t border-dashed border-slate-200">
                            <td className="py-2">
                              <span className="flex items-center gap-2">
                                <Avatar person={m} size={28} ring={String(m._id) === String(t.Lead?._id) ? "#f59e0b" : undefined} />
                                <span className="min-w-0">
                                  <span className="block font-semibold truncate">{fullName(m)}</span>
                                  <span className="block text-xs text-slate-500 truncate">{m.Designation || ""}</span>
                                </span>
                              </span>
                            </td>
                            <td className="py-2 pr-4">
                              <div className="flex items-center gap-2">
                                <div className="flex-1"><ProgressBar value={(m.load.open / max) * 100} color={m.load.open > 8 ? "var(--coral)" : "var(--sky)"} /></div>
                                <span className="font-bold w-6 text-right">{m.load.open}</span>
                              </div>
                            </td>
                            <td className="py-2 text-center">{m.load.review}</td>
                            <td className={`py-2 text-center ${m.load.overdue ? "text-[var(--coral)] font-bold" : ""}`}>{m.load.overdue}</td>
                            <td className="py-2 text-center">{m.load.done30}</td>
                            <td className="py-2 text-center">{Math.round(m.load.hours || 0)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Tasks by status */}
        <div className="stk p-4">
          <h2 className="font-semibold text-lg mb-1">Tasks by status</h2>
          <ResponsiveContainer width="100%" height={210}>
            <PieChart>
              <Pie data={(data?.tasksByStatus || []).filter((s) => s.value)} dataKey="value" nameKey="name" innerRadius={52} outerRadius={85} stroke="#fff" strokeWidth={2}>
                {(data?.tasksByStatus || []).filter((s) => s.value).map((s, i) => <Cell key={i} fill={s.color} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="flex flex-wrap gap-1.5">
            {(data?.tasksByStatus || []).map((s) => (
              <span key={s.name} className="tag" style={{ background: s.color }}>{s.name} · {s.value}</span>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        <div className="stk p-4 xl:col-span-2">
          <h2 className="font-semibold text-lg mb-2">Completed — last 14 days</h2>
          <ResponsiveContainer width="100%" height={220}>
            <AreaChart data={data?.trend || []}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" fontSize={11} />
              <YAxis allowDecimals={false} fontSize={11} />
              <Tooltip />
              <Area type="monotone" dataKey="completed" name="Tasks done" stroke="#0284c7" strokeWidth={2} fill="#bae6fd" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        <div className="stk p-4">
          <h2 className="font-semibold text-lg mb-2">Waiting for your review</h2>
          {!data?.myReviews?.length ? <p className="text-sm text-slate-500 flex items-center gap-1.5"><CheckCircle className="w-4 h-4" /> Nothing waiting. Nice.</p> : (
            <div className="space-y-2">
              {data.myReviews.map((t) => (
                <Link key={t._id} to={`/dashboard/projects/${t.Project?._id}?task=${t._id}`} className="block stk-sm stk-hover p-2.5">
                  <p className="text-[11px] font-bold" style={{ color: t.Project?.Color }}>{t.Key}</p>
                  <p className="text-sm font-semibold truncate">{t.Title}</p>
                  <p className="text-xs text-slate-500 mt-0.5">by {fullName(t.Assignee) || "—"}</p>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-5">
        <div className="stk p-4">
          <h2 className="font-semibold text-lg mb-2 flex items-center gap-2"><CalendarDays className="w-5 h-5" /> Due this week</h2>
          {!data?.dueSoon?.length ? <p className="text-sm text-slate-500">No deadlines in the next 7 days.</p> : (
            <div className="divide-y divide-dashed divide-slate-200">
              {data.dueSoon.map((t) => (
                <Link key={t._id} to={`/dashboard/projects/${t.Project?._id}?task=${t._id}`} className="flex items-center gap-3 py-2 hover:bg-slate-50 rounded-lg px-1">
                  <Avatar person={t.Assignee} size={26} />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-semibold truncate">{t.Title}</p>
                    <p className="text-xs text-slate-500">{t.Key} · {t.Project?.Name}</p>
                  </div>
                  <span className="tag" style={{ background: "var(--sun)" }}>{fmtDate(t.DueDate)}</span>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="stk p-4">
          <h2 className="font-semibold text-lg mb-2">What's happening</h2>
          {!data?.recent?.length ? <p className="text-sm text-slate-500">No activity yet.</p> : (
            <div className="space-y-2.5">
              {data.recent.map((a) => (
                <div key={a._id} className="flex items-start gap-2.5">
                  <Avatar person={{ First_Name: a.Actor?.Name }} size={26} />
                  <p className="flex-1 text-sm"><b>{a.Actor?.Name}</b> {a.Message}</p>
                  <span className="text-xs text-slate-400 whitespace-nowrap">{timeAgo(a.createdAt)}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
