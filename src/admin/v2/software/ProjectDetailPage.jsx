import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Kanban, List, MessagesSquare, History, Pencil, Trash2, Plus, Search, ExternalLink, CalendarDays, Users, FolderOpen } from "lucide-react";
import ProjectFiles from "./ProjectFiles";
import SprintsTab from "../work/SprintsTab";
import ReleasesTab from "../work/ReleasesTab";
import { Zap, Rocket, KeyRound, HardDrive } from "lucide-react";
import VaultBoard from "../vault/VaultBoard";
import { CodeRepoList } from "../code/CodeBackups";
import toast from "react-hot-toast";
import { projectApi, taskApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import useLookups from "../../shared/hooks/useLookups";
import { Spinner, Avatar, fullName, fmtDate, timeAgo, confirmAction } from "../common/ui";
import KanbanBoard from "./KanbanBoard";
import TaskDrawer from "./TaskDrawer";
import ProjectFormModal from "./ProjectFormModal";
import ChatPanel from "../chat/ChatPanel";
import { ProgressBar } from "./SoftwareDashboardPage";
import "./software.css";

const TABS = [["board", "Board", Kanban], ["list", "List", List], ["sprints", "Sprints", Zap], ["files", "Files", FolderOpen], ["releases", "Releases", Rocket], ["chat", "Chat", MessagesSquare], ["activity", "Activity", History], ["team", "Team", Users], ["access", "Access keys", KeyRound, "project_secrets"], ["backups", "Backups", HardDrive, "code_backups"]];

export default function ProjectDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const { can, user } = useAccess();
  const { options, labelOf, colorOf } = useLookups(["task_status", "priority", "task_type", "project_stage"]);
  const [project, setProject] = useState(null);
  const [tasks, setTasks] = useState([]);
  const [activity, setActivity] = useState([]);
  const [tab, setTab] = useState(params.get("tab") || "board");
  const [filters, setFilters] = useState({ q: "", assignee: "", type: "", priority: "" });
  const [drawer, setDrawer] = useState(params.get("task") ? { taskId: params.get("task") } : null);
  const [editOpen, setEditOpen] = useState(false);
  const [loading, setLoading] = useState(true);
  const [docCount, setDocCount] = useState(0);

  const loadProject = useCallback(async () => {
    try {
      const res = await projectApi.get(id);
      setProject(res.project);
    } catch (e) {
      toast.error(errMsg(e));
      navigate("/dashboard/projects");
    }
  }, [id, navigate]);

  const loadTasks = useCallback(async () => {
    try {
      const res = await taskApi.list({ project: id });
      setTasks(res.tasks || []);
    } catch (e) { toast.error(errMsg(e)); }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    Promise.all([loadProject(), loadTasks()]).finally(() => setLoading(false));
  }, [loadProject, loadTasks]);

  useEffect(() => {
    if (tab === "activity") projectApi.activity(id).then((r) => setActivity(r.activity || [])).catch(() => {});
  }, [tab, id]);

  const me = String(user?._id || user?.id || "");
  const shown = useMemo(() => tasks.filter((t) => {
    if (filters.q && !`${t.Key} ${t.Title}`.toLowerCase().includes(filters.q.toLowerCase())) return false;
    if (filters.assignee === "me" && String(t.Assignee?._id) !== me) return false;
    if (filters.assignee === "none" && t.Assignee) return false;
    if (filters.assignee && !["me", "none"].includes(filters.assignee) && String(t.Assignee?._id) !== filters.assignee) return false;
    if (filters.type && t.Type !== filters.type) return false;
    if (filters.priority && t.Priority !== filters.priority) return false;
    return true;
  }), [tasks, filters, me]);

  const move = async (taskId, Status, orderedIds) => {
    setTasks((list) => list.map((t) => {
      if (t._id === taskId) return { ...t, Status, Order: orderedIds.indexOf(taskId) + 1 };
      const i = orderedIds.indexOf(t._id);
      return i >= 0 ? { ...t, Order: i + 1 } : t;
    }));
    try {
      await taskApi.move(taskId, { Status, orderedIds });
      loadProject();
    } catch (e) {
      toast.error(errMsg(e));
      loadTasks();
    }
  };

  const quickAdd = async (Status, Title) => {
    try {
      const res = await taskApi.create({ Project: id, Title, Status });
      setTasks((t) => [...t, res.task]);
      loadProject();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const openTask = (t) => { setDrawer({ taskId: t._id }); setParams({ task: t._id }); };
  const closeDrawer = () => { setDrawer(null); setParams({}); };

  const changeStage = async (Stage) => {
    try {
      await projectApi.update(id, { Stage });
      setProject((p) => ({ ...p, Stage }));
      toast.success(`Moved to ${labelOf("project_stage", Stage)}`);
    } catch (e) { toast.error(errMsg(e)); }
  };

  const remove = async () => {
    if (!confirmAction(`Delete ${project.Name}? All its tasks, comments and chat will be removed.`)) return;
    try {
      await projectApi.remove(id);
      toast.success("Project deleted");
      navigate("/dashboard/projects");
    } catch (e) { toast.error(errMsg(e)); }
  };

  if (loading || !project) return <div className="sw"><Spinner /></div>;
  const people = project.Members || [];
  const statuses = options.task_status || [];
  const S = project.Stats || {};

  const sel = "px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm bg-white focus:border-indigo-400 focus:ring-4 focus:ring-indigo-500/10 outline-none";
  const counts = { board: tasks.length, list: tasks.length, team: people.length, files: docCount };
  const R = 26, C = 2 * Math.PI * R;

  return (
    <div className="sw space-y-6">
      <Link to="/dashboard/projects" className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-slate-900"><ArrowLeft className="w-4 h-4" /> All projects</Link>

      {/* ── Project header ── */}
      <div className="stk overflow-hidden">
        <div className="h-2" style={{ background: `linear-gradient(90deg, ${project.Color}, color-mix(in oklab, ${project.Color} 40%, white))` }} />
        <div className="p-6 flex flex-col xl:flex-row xl:items-center gap-6">
          <div className="flex items-start gap-4 min-w-0 flex-1">
            <span className="w-14 h-14 rounded-2xl flex items-center justify-center text-white font-bold text-lg shrink-0 shadow-lg" style={{ background: project.Color, boxShadow: `0 10px 20px -8px ${project.Color}` }}>{project.Code?.slice(0, 3)}</span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">{project.Name}</h1>
                <span className="tag" style={{ background: colorOf("priority", project.Priority) }}>{labelOf("priority", project.Priority)}</span>
                {project.Status !== "Active" && <span className="tag" style={{ background: "#94a3b8" }}>{project.Status.replace("_", " ")}</span>}
              </div>
              {project.Description && <p className="text-sm text-slate-500 mt-1 max-w-3xl">{project.Description}</p>}
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 mt-3 text-sm text-slate-600">
                {project.Manager && <span className="inline-flex items-center gap-2"><Avatar person={project.Manager} size={24} /> {fullName(project.Manager)} <span className="text-slate-400">· manager</span></span>}
                {project.Team && <span className="inline-flex items-center gap-1.5"><Users className="w-4 h-4 text-slate-400" /> {project.Team.Name}</span>}
                {project.DueDate && <span className="inline-flex items-center gap-1.5"><CalendarDays className="w-4 h-4 text-slate-400" /> Due {fmtDate(project.DueDate)}</span>}
                {project.RepoUrl && <a href={project.RepoUrl} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-indigo-600 hover:underline"><ExternalLink className="w-4 h-4" /> Repository</a>}
                <span className="flex -space-x-2">{people.slice(0, 6).map((m) => <Avatar key={m._id} person={m} size={26} ring="#fff" />)}{people.length > 6 && <span className="w-[26px] h-[26px] rounded-full bg-slate-100 text-[10px] font-semibold flex items-center justify-center ring-2 ring-white">+{people.length - 6}</span>}</span>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-5 shrink-0">
            <div className="relative w-16 h-16">
              <svg viewBox="0 0 64 64" className="w-16 h-16 -rotate-90">
                <circle cx="32" cy="32" r={R} fill="none" stroke="var(--color-slate-100)" strokeWidth="7" />
                <circle cx="32" cy="32" r={R} fill="none" stroke={project.Color} strokeWidth="7" strokeLinecap="round" strokeDasharray={C} strokeDashoffset={C - (C * (S.progress || 0)) / 100} />
              </svg>
              <span className="absolute inset-0 flex items-center justify-center text-sm font-bold text-slate-900">{S.progress || 0}%</span>
            </div>
            <div className="text-sm">
              <p className="text-slate-900 font-semibold">{S.done || 0} of {S.total || 0} tasks</p>
              <p className={S.overdue ? "text-rose-600" : "text-slate-500"}>{S.overdue ? `${S.overdue} overdue` : "Nothing overdue"}</p>
            </div>
            <div className="flex flex-col gap-2">
              <select disabled={!can("projects", "edit")} value={project.Stage} onChange={(e) => changeStage(e.target.value)} className={`${sel} font-medium`}>
                {(options.project_stage || []).map((s) => <option key={s._id} value={s.Value}>● {s.Label}</option>)}
              </select>
              <div className="flex gap-2">
                {can("projects", "edit") && <button className="stk-btn ghost flex-1 justify-center" onClick={() => setEditOpen(true)}><Pencil className="w-4 h-4" /> Edit</button>}
                {can("projects", "delete") && <button className="stk-btn ghost !text-rose-600" onClick={remove} title="Delete project"><Trash2 className="w-4 h-4" /></button>}
              </div>
            </div>
          </div>
        </div>

        {/* tabs */}
        <div className="px-6 border-t border-slate-100 flex gap-1 overflow-x-auto">
          {TABS.filter(([, , , mod]) => !mod || can(mod, "view")).map(([k, l, I]) => (
            <button key={k} onClick={() => setTab(k)} className={`relative inline-flex items-center gap-2 px-3 py-3.5 text-sm font-medium whitespace-nowrap transition-colors ${tab === k ? "text-indigo-600" : "text-slate-500 hover:text-slate-900"}`}>
              <I className="w-4 h-4" /> {l}
              {counts[k] > 0 && <span className={`text-[11px] px-1.5 rounded-full ${tab === k ? "bg-indigo-50 text-indigo-600" : "bg-slate-100 text-slate-500"}`}>{counts[k]}</span>}
              {tab === k && <span className="absolute left-2 right-2 bottom-0 h-0.5 rounded-full bg-indigo-600" />}
            </button>
          ))}
        </div>
      </div>

      {(tab === "board" || tab === "list") && (
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} placeholder="Search tasks" className={`${sel} w-full pl-9`} />
          </div>
          <select value={filters.assignee} onChange={(e) => setFilters({ ...filters, assignee: e.target.value })} className={sel}>
            <option value="">Everyone</option>
            <option value="me">Only mine</option>
            <option value="none">Unassigned</option>
            {people.map((p) => <option key={p._id} value={p._id}>{fullName(p)}</option>)}
          </select>
          <select value={filters.type} onChange={(e) => setFilters({ ...filters, type: e.target.value })} className={sel}>
            <option value="">All types</option>
            {(options.task_type || []).map((o) => <option key={o._id} value={o.Value}>{o.Label}</option>)}
          </select>
          <select value={filters.priority} onChange={(e) => setFilters({ ...filters, priority: e.target.value })} className={sel}>
            <option value="">Any priority</option>
            {(options.priority || []).map((o) => <option key={o._id} value={o.Value}>{o.Label}</option>)}
          </select>
          {can("tasks", "create") && <button className="stk-btn ml-auto" onClick={() => setDrawer({ taskId: null })}><Plus className="w-4 h-4" /> New task</button>}
        </div>
      )}

      {tab === "files" && <ProjectFiles projectId={id} onCount={setDocCount} />}
      {tab === "access" && can("project_secrets", "view") && <div className="bg-white border border-slate-200/80 rounded-xl p-4"><VaultBoard projectId={id} title="Access keys — FTP, SFTP, servers, AWS, .ppk / .pem files" /></div>}
      {tab === "backups" && can("code_backups", "view") && <div className="bg-white border border-slate-200/80 rounded-xl p-4"><CodeRepoList projectId={id} /></div>}
      {tab === "sprints" && <SprintsTab projectId={id} tasks={tasks} labelOf={labelOf} colorOf={colorOf} onOpenTask={openTask} onChanged={() => { loadTasks(); loadProject(); }} />}
      {tab === "releases" && <ReleasesTab projectId={id} code={project.Code} />}

      {tab === "board" && (
        <KanbanBoard tasks={shown} statuses={statuses} labelOf={labelOf} colorOf={colorOf} onOpen={openTask} onMove={move} onQuickAdd={quickAdd} canEdit={can("tasks", "edit")} canCreate={can("tasks", "create")} />
      )}

      {tab === "list" && (
        <div className="stk overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b border-gray-200">
              <tr className="text-left">
                {["Key", "Title", "Status", "Priority", "Type", "Assignee", "Due", "Hours", "Review"].map((h) => <th key={h} className="px-3 py-2.5 font-bold whitespace-nowrap">{h}</th>)}
              </tr>
            </thead>
            <tbody>
              {shown.map((t) => (
                <tr key={t._id} onClick={() => openTask(t)} className="border-t border-dashed border-slate-200 hover:bg-slate-50 cursor-pointer">
                  <td className="px-3 py-2 font-bold text-slate-500 whitespace-nowrap">{t.Key}</td>
                  <td className="px-3 py-2 font-semibold">{t.Title}</td>
                  <td className="px-3 py-2"><span className="tag" style={{ background: colorOf("task_status", t.Status) }}>{labelOf("task_status", t.Status)}</span></td>
                  <td className="px-3 py-2"><span className="tag" style={{ background: colorOf("priority", t.Priority) }}>{labelOf("priority", t.Priority)}</span></td>
                  <td className="px-3 py-2">{labelOf("task_type", t.Type)}</td>
                  <td className="px-3 py-2">{t.Assignee ? <span className="inline-flex items-center gap-1.5 whitespace-nowrap"><Avatar person={t.Assignee} size={22} />{t.Assignee.First_Name}</span> : <span className="text-slate-400">—</span>}</td>
                  <td className={`px-3 py-2 whitespace-nowrap ${t.DueDate && new Date(t.DueDate) < new Date() && !t.CompletedAt ? "text-rose-600 font-semibold" : ""}`}>{fmtDate(t.DueDate)}</td>
                  <td className="px-3 py-2 whitespace-nowrap">{t.LoggedHours || 0}/{t.EstimateHours || 0}</td>
                  <td className="px-3 py-2">{t.ReviewStatus !== "None" ? t.ReviewStatus.replace("_", " ") : "—"}</td>
                </tr>
              ))}
              {!shown.length && <tr><td colSpan={9} className="px-3 py-10 text-center text-slate-500">No tasks match.</td></tr>}
            </tbody>
          </table>
        </div>
      )}

      {tab === "chat" && <ChatPanel channel={`project:${id}`} title={`# ${project.Code} · ${project.Name}`} height="65vh" />}

      {tab === "activity" && (
        <div className="stk p-4 space-y-3">
          {!activity.length && <p className="text-sm text-slate-500">No activity yet.</p>}
          {activity.map((a) => (
            <div key={a._id} className="flex items-start gap-2.5">
              <Avatar person={{ First_Name: a.Actor?.Name }} size={28} />
              <p className="flex-1 text-sm"><b>{a.Actor?.Name}</b> {a.Message}</p>
              <span className="text-xs text-slate-400 whitespace-nowrap">{timeAgo(a.createdAt)}</span>
            </div>
          ))}
        </div>
      )}

      {tab === "team" && (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {people.map((p) => {
            const mine = tasks.filter((t) => String(t.Assignee?._id) === String(p._id));
            const open = mine.filter((t) => !t.CompletedAt);
            const byStatus = statuses.map((s) => ({ ...s, n: mine.filter((t) => t.Status === s.Value).length })).filter((s) => s.n);
            return (
              <div key={p._id} className="stk p-4">
                <div className="flex items-center gap-3">
                  <Avatar person={p} size={40} />
                  <div className="min-w-0">
                    <p className="font-bold truncate">{fullName(p)}</p>
                    <p className="text-xs text-slate-500 truncate">{p.Designation || p.Role}{String(project.Manager?._id) === String(p._id) ? " · Manager" : ""}</p>
                  </div>
                  <span className="ml-auto text-2xl font-semibold">{open.length}</span>
                </div>
                <div className="flex flex-wrap gap-1.5 mt-3">
                  {byStatus.map((s) => <span key={s._id} className="tag" style={{ background: s.Color }}>{s.Label} · {s.n}</span>)}
                  {!byStatus.length && <span className="text-xs text-slate-500">No tasks yet</span>}
                </div>
                {can("tasks", "create") && (
                  <button className="stk-btn ghost w-full justify-center mt-3 !text-xs" onClick={() => setDrawer({ taskId: null, defaults: { Assignee: p._id } })}>
                    <Plus className="w-3.5 h-3.5" /> Assign a task
                  </button>
                )}
              </div>
            );
          })}
        </div>
      )}

      {drawer && (
        <TaskDrawer
          taskId={drawer.taskId}
          projectId={id}
          defaults={drawer.defaults}
          people={people}
          onClose={closeDrawer}
          onChanged={() => { loadTasks(); loadProject(); }}
        />
      )}

      <ProjectFormModal open={editOpen} project={project} onClose={() => setEditOpen(false)} onSaved={() => { setEditOpen(false); loadProject(); }} />
    </div>
  );
}
