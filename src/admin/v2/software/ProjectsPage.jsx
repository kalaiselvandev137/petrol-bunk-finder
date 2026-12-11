import React, { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { FolderKanban, Plus, Search, Kanban, LayoutGrid, AlertTriangle, CalendarDays } from "lucide-react";
import toast from "react-hot-toast";
import { projectApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import useLookups from "../../shared/hooks/useLookups";
import { Spinner, Avatar, fmtDate } from "../common/ui";
import { ProgressBar } from "./SoftwareDashboardPage";
import ProjectFormModal from "./ProjectFormModal";
import "./software.css";

function ProjectCard({ p, labelOf, colorOf, draggable, onDragStart }) {
  const late = p.DueDate && new Date(p.DueDate) < new Date() && p.Status !== "Completed";
  return (
    <Link to={`/dashboard/projects/${p._id}`} draggable={draggable} onDragStart={onDragStart} className="block stk-sm stk-hover p-3 bg-white">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold" style={{ color: p.Color }}>{p.Code}</span>
        <span className="tag" style={{ background: colorOf("priority", p.Priority) }}>{labelOf("priority", p.Priority)}</span>
      </div>
      <p className="font-bold mt-1 leading-snug">{p.Name}</p>
      {p.Client && <p className="text-xs text-slate-500">{p.Client}</p>}
      <div className="mt-2"><ProgressBar value={p.Stats?.progress} color={p.Color} /></div>
      <div className="flex items-center justify-between mt-2 text-xs">
        <span className="font-semibold">{p.Stats?.progress || 0}% · {p.Stats?.done}/{p.Stats?.total}</span>
        {p.Stats?.overdue > 0 && <span className="inline-flex items-center gap-1 text-[var(--coral)] font-bold"><AlertTriangle className="w-3 h-3" />{p.Stats.overdue}</span>}
      </div>
      <div className="flex items-center justify-between mt-2">
        <div className="flex -space-x-2">
          {(p.Members || []).slice(0, 5).map((m) => <Avatar key={m._id} person={m} size={24} ring="#fff" />)}
          {(p.Members || []).length > 5 && <span className="w-6 h-6 rounded-full bg-slate-200 text-[10px] font-bold flex items-center justify-center">+{p.Members.length - 5}</span>}
        </div>
        {p.DueDate && <span className={`text-[11px] inline-flex items-center gap-1 ${late ? "text-[var(--coral)] font-bold" : "text-slate-500"}`}><CalendarDays className="w-3 h-3" />{fmtDate(p.DueDate)}</span>}
      </div>
      {p.Status !== "Active" && <span className="tag mt-2" style={{ background: "#e2e8f0" }}>{p.Status.replace("_", " ")}</span>}
    </Link>
  );
}

export default function ProjectsPage() {
  const { can } = useAccess();
  const [params, setParams] = useSearchParams();
  const { options, labelOf, colorOf } = useLookups(["project_stage", "priority"]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [view, setView] = useState("pipeline");
  const [q, setQ] = useState("");
  const [status, setStatus] = useState("Active,On_Hold");
  const [formOpen, setFormOpen] = useState(params.get("new") === "1");
  const [overStage, setOverStage] = useState(null);

  const load = async () => {
    try {
      const res = await projectApi.list({ q: q || undefined, status });
      setProjects(res.projects || []);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [status]);

  const dropOnStage = async (e, stage) => {
    e.preventDefault();
    setOverStage(null);
    const id = e.dataTransfer.getData("project");
    const p = projects.find((x) => x._id === id);
    if (!p || p.Stage === stage) return;
    if (!can("projects", "edit")) return toast.error("You can't move projects");
    setProjects((list) => list.map((x) => (x._id === id ? { ...x, Stage: stage } : x)));
    try {
      await projectApi.update(id, { Stage: stage });
      toast.success(`${p.Code} moved to ${labelOf("project_stage", stage)}`);
    } catch (err) {
      toast.error(errMsg(err));
      load();
    }
  };

  const stages = options.project_stage || [];

  return (
    <div className="sw space-y-5">
      <div className="pb-1 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <span className="w-12 h-12 rounded-2xl brand-gradient text-white flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/20"><FolderKanban className="w-6 h-6" /></span>
          <div>
          <h1 className="sticker-title">Projects</h1>
          <p className="text-sm text-slate-500 mt-0.5">Drag a project between stages to move it along the pipeline.</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2 items-center">
          <div className="relative">
            <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load()} placeholder="Search, press Enter" className="pl-9 pr-3 py-2 rounded-lg border border-gray-300 text-sm bg-white" />
          </div>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white">
            <option value="Active,On_Hold">Running</option>
            <option value="Active">Active</option>
            <option value="On_Hold">On hold</option>
            <option value="Completed">Completed</option>
            <option value="Archived">Archived</option>
          </select>
          <div className="flex stk-sm overflow-hidden">
            <button onClick={() => setView("pipeline")} className={`px-3 py-2 ${view === "pipeline" ? "bg-indigo-600 text-white" : ""}`} title="Pipeline"><Kanban className="w-4 h-4" /></button>
            <button onClick={() => setView("grid")} className={`px-3 py-2 ${view === "grid" ? "bg-indigo-600 text-white" : ""}`} title="Cards"><LayoutGrid className="w-4 h-4" /></button>
          </div>
          {can("projects", "create") && <button className="stk-btn" onClick={() => setFormOpen(true)}><Plus className="w-4 h-4" /> New project</button>}
        </div>
      </div>

      {loading ? <Spinner /> : !projects.length ? (
        <div className="stk p-10 text-center">
          <p className="font-semibold text-lg">No projects here yet</p>
          <p className="text-sm text-slate-600 mt-1">{can("projects", "create") ? "Create the first one and start allocating tasks." : "You'll see projects once you're added as a member."}</p>
        </div>
      ) : view === "pipeline" ? (
        <div className="flex gap-4 overflow-x-auto pb-3">
          {stages.map((s) => {
            const list = projects.filter((p) => p.Stage === s.Value);
            return (
              <div
                key={s._id}
                onDragOver={(e) => { e.preventDefault(); setOverStage(s.Value); }}
                onDragLeave={() => setOverStage(null)}
                onDrop={(e) => dropOnStage(e, s.Value)}
                className={`col-drop min-w-[260px] w-[260px] rounded-xl p-2 ${overStage === s.Value ? "over" : ""}`}
              >
                <div className="flex items-center justify-between px-1 mb-2">
                  <span className="tag text-sm" style={{ background: s.Color }}>{s.Label}</span>
                  <span className="text-sm font-semibold">{list.length}</span>
                </div>
                <div className="space-y-3 min-h-[80px]">
                  {list.map((p) => (
                    <ProjectCard key={p._id} p={p} labelOf={labelOf} colorOf={colorOf} draggable={can("projects", "edit")} onDragStart={(e) => e.dataTransfer.setData("project", p._id)} />
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
          {projects.map((p) => (
            <div key={p._id}>
              <span className="tag mb-1.5" style={{ background: colorOf("project_stage", p.Stage) }}>{labelOf("project_stage", p.Stage)}</span>
              <ProjectCard p={p} labelOf={labelOf} colorOf={colorOf} />
            </div>
          ))}
        </div>
      )}

      <ProjectFormModal
        open={formOpen}
        onClose={() => { setFormOpen(false); if (params.get("new")) setParams({}); }}
        onSaved={() => { setFormOpen(false); setParams({}); load(); }}
      />
    </div>
  );
}
