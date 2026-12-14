import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Gauge, RefreshCw, Users, AlertTriangle, UserX, Flame, ChevronDown, ChevronRight } from "lucide-react";
import toast from "react-hot-toast";
import { taskApi, orgApi, projectApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import useLookups from "../../shared/hooks/useLookups";
import { PageHeader, Btn, StatCard, Panel, Spinner, Empty, Chip, Avatar, inputCls, fullName } from "../common/ui";
import TaskDrawer from "./TaskDrawer";
import { useAccess } from "../../../shared/context/AccessContext";

const isDone = (t) => String(t.Status).toLowerCase() === "done" || !!t.CompletedAt;
const weekStart = (d) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const remaining = (t) => Math.max(0, (t.EstimateHours || 0) - (t.LoggedHours || 0));
const COLS = ["Overdue", "This week", "Next week", "In 2 weeks", "In 3 weeks"];

// which column does a task fall in
const colOf = (t, w0) => {
  if (!t.DueDate) return -1;
  const due = new Date(t.DueDate); due.setHours(0, 0, 0, 0);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  if (due < today) return 0;
  const w = Math.floor((weekStart(due) - w0) / (7 * 864e5));
  return w >= 0 && w <= 3 ? w + 1 : -1;
};

const cellStyle = (load) => {
  if (!load) return { background: "transparent", color: "#94a3b8" };
  const a = Math.min(1, load);
  if (load > 1) return { background: "#fee2e2", color: "#991b1b", fontWeight: 600 };
  return { background: `rgba(11,100,119,${0.08 + a * 0.32})`, color: a > 0.7 ? "#0a3f4a" : "#334155", fontWeight: 500 };
};

export default function TeamWorkloadPage() {
  const { labelOf, colorOf } = useLookups(["task_status", "priority"]);
  const [tasks, setTasks] = useState([]);
  const [projects, setProjects] = useState([]);
  const [people, setPeople] = useState([]);
  const [project, setProject] = useState("");
  const [capacity, setCapacity] = useState(30); // productive hours per person per week
  const [open, setOpen] = useState({});
  const [drawer, setDrawer] = useState(null);
  const [loading, setLoading] = useState(true);
  const { can } = useAccess();
  const seeAll = can("tasks", "view_all");
  const [scope, setScope] = useState(seeAll ? "all" : "team"); // team leads only see their own team

  const load = useCallback(async () => {
    setLoading(true);
    try { setTasks((await taskApi.list({ ...(project ? { project } : {}), scope })).tasks || []); } catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, [project, scope]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    projectApi.list().then((r) => setProjects(r.projects || [])).catch(() => {});
    orgApi.people({ scope: "mine" }).then((r) => setPeople(r.people || [])).catch(() => {});
  }, []);

  const w0 = useMemo(() => weekStart(new Date()), []);
  const openTasks = useMemo(() => tasks.filter((t) => !isDone(t)), [tasks]);

  const rows = useMemo(() => {
    const m = {};
    openTasks.forEach((t) => {
      if (!t.Assignee) return;
      const id = t.Assignee._id;
      const r = (m[id] ||= { person: t.Assignee, tasks: [], cols: COLS.map(() => ({ n: 0, h: 0 })), later: 0, blocked: 0 });
      r.tasks.push(t);
      const c = colOf(t, w0);
      if (c >= 0) { r.cols[c].n += 1; r.cols[c].h += remaining(t); } else r.later += 1;
      if (t.Status === "blocked") r.blocked += 1;
    });
    return Object.values(m).map((r) => ({ ...r, overdue: r.cols[0].n, thisWeekHours: r.cols[0].h + r.cols[1].h, thisWeekN: r.cols[0].n + r.cols[1].n }))
      .sort((a, b) => (b.thisWeekHours || b.thisWeekN) - (a.thisWeekHours || a.thisWeekN));
  }, [openTasks, w0]);

  const unassigned = openTasks.filter((t) => !t.Assignee);
  const overdueAll = openTasks.filter((t) => t.DueDate && new Date(t.DueDate) < new Date(new Date().setHours(0, 0, 0, 0))).length;
  const overloaded = rows.filter((r) => r.thisWeekHours > capacity).length;
  const idle = people.filter((p) => ["Software_Engineer", "Senior_Software_Engineer", "QA_Engineer", "Software_Team_Lead"].includes(p.Role) && !rows.some((r) => r.person._id === p._id));
  const loadOf = (c) => (c.h ? c.h / capacity : c.n / 6);

  return (
    <div className="space-y-4">
      <PageHeader
        icon={Gauge}
        title="Team Workload"
        subtitle="Who is carrying what over the next four weeks"
        actions={<>
          {seeAll && (
            <select value={scope} onChange={(e) => setScope(e.target.value)} className={`${inputCls} !w-auto`}>
              <option value="team">My team</option>
              <option value="all">Everyone</option>
            </select>
          )}
          <select value={project} onChange={(e) => setProject(e.target.value)} className={`${inputCls} !w-auto max-w-[220px]`}>
            <option value="">All projects</option>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.Name}</option>)}
          </select>
          <Btn variant="light" icon={RefreshCw} onClick={load}>Refresh</Btn>
        </>}
      />

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard label="People with open work" value={rows.length} icon={Users} color="#0b6477" sub={idle.length ? `${idle.length} engineer${idle.length > 1 ? "s" : ""} with nothing assigned` : "everyone has work"} />
        <StatCard label="Over capacity this week" value={overloaded} icon={Flame} color={overloaded ? "#b91c1c" : "#0f766e"} sub={`more than ${capacity} h due`} />
        <StatCard label="Overdue tasks" value={overdueAll} icon={AlertTriangle} color={overdueAll ? "#d97706" : "#0f766e"} />
        <StatCard label="Open, not assigned" value={unassigned.length} icon={UserX} color={unassigned.length ? "#7c3aed" : "#0f766e"} />
      </div>

      <Panel
        title="Workload by week"
        icon={Gauge}
        bodyClass="p-0"
        action={<label className="flex items-center gap-2 text-xs text-slate-500">Capacity per week<input type="number" min="5" max="80" value={capacity} onChange={(e) => setCapacity(Math.max(5, Number(e.target.value) || 30))} className="w-16 px-2 py-1 border border-slate-300/80 rounded-lg text-sm text-slate-800" />hours</label>}
      >
        {loading && !tasks.length ? <Spinner /> : !rows.length ? <Empty icon={Users} title="No assigned open tasks" text="Assign tasks with a due date and estimate to see the load build up here." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-slate-500 border-b border-slate-100">
                <th className="px-4 py-2.5 font-medium">Person</th>
                {COLS.map((c, i) => <th key={c} className={`px-2 py-2.5 font-medium text-center ${i === 0 ? "text-rose-700" : ""}`}>{c}</th>)}
                <th className="px-3 py-2.5 font-medium text-right">No date</th>
              </tr></thead>
              <tbody>
                {rows.map((r) => {
                  const isOpen = !!open[r.person._id];
                  return (
                    <React.Fragment key={r.person._id}>
                      <tr onClick={() => setOpen({ ...open, [r.person._id]: !isOpen })} className="border-b border-slate-50 hover:bg-slate-50 cursor-pointer">
                        <td className="px-4 py-2.5">
                          <div className="flex items-center gap-2.5">
                            {isOpen ? <ChevronDown className="w-4 h-4 text-slate-400" /> : <ChevronRight className="w-4 h-4 text-slate-400" />}
                            <Avatar person={r.person} size={28} />
                            <div className="min-w-0"><p className="font-medium text-slate-900 truncate">{fullName(r.person)}</p><p className="text-xs text-slate-500">{r.tasks.length} open{r.blocked ? ` · ${r.blocked} blocked` : ""}</p></div>
                          </div>
                        </td>
                        {r.cols.map((c, i) => (
                          <td key={i} className="px-1.5 py-1.5">
                            <div className="rounded-md text-center py-2 text-xs leading-tight min-w-[76px]" style={i === 0 && c.n ? { background: "#fee2e2", color: "#991b1b", fontWeight: 600 } : cellStyle(loadOf(c))}>
                              {c.n ? <>{c.h ? `${Math.round(c.h * 10) / 10} h` : `${c.n} task${c.n > 1 ? "s" : ""}`}{c.h ? <span className="block opacity-70 font-normal">{c.n} task{c.n > 1 ? "s" : ""}</span> : null}</> : "—"}
                            </div>
                          </td>
                        ))}
                        <td className="px-3 py-2.5 text-right text-slate-500">{r.later || "—"}</td>
                      </tr>
                      {isOpen && (
                        <tr className="bg-slate-50/70">
                          <td colSpan={COLS.length + 2} className="px-4 py-2">
                            <div className="divide-y divide-slate-100">
                              {[...r.tasks].sort((a, b) => (a.DueDate ? new Date(a.DueDate) : 9e15) - (b.DueDate ? new Date(b.DueDate) : 9e15)).slice(0, 8).map((t) => (
                                <button key={t._id} onClick={() => setDrawer({ taskId: t._id, projectId: t.Project?._id || t.Project })} className="w-full flex items-center gap-3 py-2 text-left hover:bg-white rounded px-2">
                                  <span className="text-xs text-slate-400 w-16 shrink-0">{t.Key}</span>
                                  <span className="flex-1 text-sm text-slate-800 truncate">{t.Title}</span>
                                  <span className="text-xs text-slate-500 hidden sm:inline">{t.Project?.Name}</span>
                                  <Chip color={colorOf("task_status", t.Status)}>{labelOf("task_status", t.Status)}</Chip>
                                  <span className={`text-xs w-20 text-right ${t.DueDate && new Date(t.DueDate) < new Date(new Date().setHours(0, 0, 0, 0)) ? "text-rose-700 font-medium" : "text-slate-500"}`}>{t.DueDate ? new Date(t.DueDate).toLocaleDateString("en-IN", { day: "numeric", month: "short" }) : "No date"}</span>
                                </button>
                              ))}
                              {r.tasks.length > 8 && <p className="text-xs text-slate-500 py-2 px-2">and {r.tasks.length - 8} more</p>}
                            </div>
                          </td>
                        </tr>
                      )}
                    </React.Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        <Panel title="Open tasks nobody owns" icon={UserX} bodyClass="p-0">
          {!unassigned.length ? <p className="text-sm text-slate-500 p-4">Every open task has an owner.</p> : (
            <div className="divide-y divide-slate-100">
              {unassigned.slice(0, 7).map((t) => (
                <button key={t._id} onClick={() => setDrawer({ taskId: t._id, projectId: t.Project?._id || t.Project })} className="w-full flex items-center gap-3 px-4 py-2.5 text-left hover:bg-slate-50">
                  <span className="flex-1 min-w-0"><span className="block text-sm text-slate-900 truncate">{t.Title}</span><span className="block text-xs text-slate-500">{t.Key} · {t.Project?.Name}</span></span>
                  <Chip color={colorOf("priority", t.Priority)}>{labelOf("priority", t.Priority)}</Chip>
                </button>
              ))}
            </div>
          )}
        </Panel>
        <Panel title="Available to take work" icon={Users}>
          {!idle.length ? <p className="text-sm text-slate-500">Everyone in the engineering team has open work.</p> : (
            <div className="flex flex-wrap gap-2">{idle.map((p) => <span key={p._id} className="inline-flex items-center gap-2 border border-slate-200 rounded-lg pl-1.5 pr-3 py-1 text-sm text-slate-700"><Avatar person={p} size={22} />{fullName(p)}</span>)}</div>
          )}
        </Panel>
      </div>

      {drawer && <TaskDrawer taskId={drawer.taskId} projectId={drawer.projectId} people={people} onClose={() => setDrawer(null)} onChanged={load} />}
    </div>
  );
}
