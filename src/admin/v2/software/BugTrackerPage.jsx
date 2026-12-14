import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Bug, RefreshCw, Plus, Search, Flame, Clock, CheckCircle2, ShieldAlert } from "lucide-react";
import toast from "react-hot-toast";
import { taskApi, orgApi, projectApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import useLookups from "../../shared/hooks/useLookups";
import { PageHeader, Btn, StatCard, Panel, Tabs, Spinner, Empty, Chip, Avatar, Modal, Field, inputCls, timeAgo } from "../common/ui";
import TaskDrawer from "./TaskDrawer";

const SEVERITY = [
  ["blocker", "Blocker", "#7f1d1d"],
  ["critical", "Critical", "#b91c1c"],
  ["major", "Major", "#d97706"],
  ["minor", "Minor", "#64748b"],
];
const SEV = Object.fromEntries(SEVERITY.map(([k, l, c]) => [k, { label: l, color: c }]));
const sevRank = (s) => SEVERITY.findIndex(([k]) => k === s) + 1 || 9;
const isClosed = (t) => ["done", "closed", "released", "deployed"].includes(String(t.Status).toLowerCase()) || !!t.CompletedAt;
const ageDays = (t) => Math.max(0, Math.floor(((isClosed(t) && t.CompletedAt ? new Date(t.CompletedAt) : new Date()) - new Date(t.createdAt)) / 864e5));

export default function BugTrackerPage() {
  const { can } = useAccess();
  const { labelOf, colorOf } = useLookups(["task_status", "priority"]);
  const [bugs, setBugs] = useState([]);
  const [people, setPeople] = useState([]);
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("open");
  const [sev, setSev] = useState("");
  const [project, setProject] = useState("");
  const [q, setQ] = useState("");
  const [drawer, setDrawer] = useState(null); // {taskId, projectId, defaults}
  const [picker, setPicker] = useState(false);
  const [pickProject, setPickProject] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try { setBugs((await taskApi.list({ type: "bug" })).tasks || []); } catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    orgApi.people({ scope: "mine" }).then((r) => setPeople(r.people || [])).catch(() => {});
    projectApi.list().then((r) => setProjects(r.projects || [])).catch(() => {});
  }, []);

  const open = useMemo(() => bugs.filter((b) => !isClosed(b)), [bugs]);
  const closed = useMemo(() => bugs.filter(isClosed), [bugs]);
  const weekAgo = Date.now() - 7 * 864e5;
  const fixedWeek = closed.filter((b) => b.CompletedAt && new Date(b.CompletedAt) >= weekAgo).length;
  const urgent = open.filter((b) => ["blocker", "critical"].includes(b.Severity)).length;
  const avgAge = open.length ? Math.round(open.reduce((n, b) => n + ageDays(b), 0) / open.length) : 0;
  const unassigned = open.filter((b) => !b.Assignee).length;

  const rows = useMemo(() => {
    const base = tab === "open" ? open : tab === "closed" ? closed : bugs;
    return base
      .filter((b) => (!sev || b.Severity === sev) && (!project || (b.Project?._id || b.Project) === project))
      .filter((b) => !q || `${b.Title} ${b.Key}`.toLowerCase().includes(q.toLowerCase()))
      .sort((a, b) => sevRank(a.Severity) - sevRank(b.Severity) || new Date(a.createdAt) - new Date(b.createdAt));
  }, [bugs, open, closed, tab, sev, project, q]);

  const byProject = useMemo(() => {
    const m = {};
    open.forEach((b) => { const n = b.Project?.Name || "—"; m[n] = (m[n] || 0) + 1; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]).slice(0, 6);
  }, [open]);

  const startReport = () => {
    if (!pickProject) return toast.error("Choose the project first");
    setPicker(false);
    setDrawer({ projectId: pickProject, defaults: { Type: "bug", Severity: "major" } });
  };

  return (
    <div className="space-y-4">
      <PageHeader
        icon={Bug}
        title="Bug Tracker"
        subtitle="Every bug across the projects you can see, worst first"
        actions={<>
          <Btn variant="light" icon={RefreshCw} onClick={load}>Refresh</Btn>
          {can("tasks", "create") && <Btn icon={Plus} onClick={() => setPicker(true)}>Report a bug</Btn>}
        </>}
      />

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard label="Open bugs" value={open.length} icon={Bug} color="#0b6477" sub={`${unassigned} not assigned yet`} />
        <StatCard label="Blocker + critical" value={urgent} icon={Flame} color={urgent ? "#b91c1c" : "#0f766e"} sub="open right now" />
        <StatCard label="Average age (open)" value={`${avgAge} d`} icon={Clock} color="#d97706" />
        <StatCard label="Fixed in 7 days" value={fixedWeek} icon={CheckCircle2} color="#0f766e" sub={`${closed.length} fixed in total`} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-4 gap-4">
        <div className="xl:col-span-3 space-y-3">
          <Tabs value={tab} onChange={setTab} tabs={[{ key: "open", label: "Open", count: open.length }, { key: "closed", label: "Fixed", count: closed.length }, { key: "all", label: "All", count: bugs.length }]} />
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search title or key" className={`${inputCls} pl-9`} />
            </div>
            <select value={sev} onChange={(e) => setSev(e.target.value)} className={`${inputCls} !w-auto`}>
              <option value="">All severities</option>
              {SEVERITY.map(([k, l]) => <option key={k} value={k}>{l}</option>)}
            </select>
            <select value={project} onChange={(e) => setProject(e.target.value)} className={`${inputCls} !w-auto max-w-[200px]`}>
              <option value="">All projects</option>
              {projects.map((p) => <option key={p._id} value={p._id}>{p.Name}</option>)}
            </select>
          </div>

          <Panel bodyClass="p-0">
            {loading ? <Spinner label="Loading bugs…" /> : !rows.length ? (
              <Empty icon={Bug} title={tab === "open" ? "No open bugs" : "Nothing here"} text="Bugs are tasks of type Bug. Report one here or from any project board." />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-slate-500 border-b border-slate-100">
                    <th className="px-4 py-2.5 font-medium">Bug</th><th className="px-3 py-2.5 font-medium">Severity</th><th className="px-3 py-2.5 font-medium">Status</th><th className="px-3 py-2.5 font-medium">Assigned to</th><th className="px-3 py-2.5 font-medium text-right">Age</th>
                  </tr></thead>
                  <tbody>
                    {rows.map((b) => (
                      <tr key={b._id} onClick={() => setDrawer({ taskId: b._id, projectId: b.Project?._id || b.Project })} className="border-b border-slate-50 last:border-0 hover:bg-slate-50 cursor-pointer">
                        <td className="px-4 py-2.5 max-w-[360px]">
                          <p className="font-medium text-slate-900 truncate">{b.Title}</p>
                          <p className="text-xs text-slate-500 truncate">{[b.Key, b.Project?.Name, b.Environment].filter(Boolean).join(" · ")}</p>
                        </td>
                        <td className="px-3 py-2.5">{b.Severity ? <Chip color={SEV[b.Severity]?.color || "#64748b"}>{SEV[b.Severity]?.label || b.Severity}</Chip> : <span className="text-slate-400">—</span>}</td>
                        <td className="px-3 py-2.5"><Chip color={colorOf("task_status", b.Status)}>{labelOf("task_status", b.Status)}</Chip></td>
                        <td className="px-3 py-2.5">{b.Assignee ? <span className="inline-flex items-center gap-2"><Avatar person={b.Assignee} size={22} /><span className="text-slate-700">{b.Assignee.First_Name}</span></span> : <span className="text-amber-700 text-xs font-medium">Unassigned</span>}</td>
                        <td className="px-3 py-2.5 text-right text-slate-600 whitespace-nowrap" title={`Reported ${timeAgo(b.createdAt)}`}>{ageDays(b)} d</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </div>

        <div className="space-y-4">
          <Panel title="Open bugs by project" icon={ShieldAlert}>
            {!byProject.length ? <p className="text-sm text-slate-500">Nothing open.</p> : (
              <div className="space-y-2.5">
                {byProject.map(([name, n]) => (
                  <div key={name} className="text-sm">
                    <div className="flex justify-between mb-1"><span className="text-slate-700 truncate pr-2">{name}</span><b>{n}</b></div>
                    <div className="h-1.5 rounded bg-slate-100"><div className="h-full rounded bg-indigo-600" style={{ width: `${(n / byProject[0][1]) * 100}%` }} /></div>
                  </div>
                ))}
              </div>
            )}
          </Panel>
          <Panel title="Severity guide" icon={Flame}>
            <div className="space-y-2 text-sm">
              {[["blocker", "Release cannot go out"], ["critical", "Core flow broken, no workaround"], ["major", "Feature broken, workaround exists"], ["minor", "Cosmetic or small annoyance"]].map(([k, t]) => (
                <div key={k} className="flex items-start gap-2"><span className="mt-1.5 w-2 h-2 rounded-sm shrink-0" style={{ background: SEV[k].color }} /><span><b className="text-slate-800">{SEV[k].label}</b> <span className="text-slate-500">{t}</span></span></div>
              ))}
            </div>
          </Panel>
        </div>
      </div>

      <Modal open={picker} onClose={() => setPicker(false)} title="Report a bug" width="max-w-md" footer={<><Btn variant="light" onClick={() => setPicker(false)}>Cancel</Btn><Btn onClick={startReport}>Continue</Btn></>}>
        <Field label="Which project is it in?" required>
          <select value={pickProject} onChange={(e) => setPickProject(e.target.value)} className={inputCls}>
            <option value="">Select a project</option>
            {projects.map((p) => <option key={p._id} value={p._id}>{p.Name}</option>)}
          </select>
        </Field>
        <p className="text-xs text-slate-500 mt-3">Next you can add steps to reproduce, expected and actual result, environment and severity.</p>
      </Modal>

      {drawer && (
        <TaskDrawer taskId={drawer.taskId} projectId={drawer.projectId} defaults={drawer.defaults} people={people} onClose={() => setDrawer(null)} onChanged={load} />
      )}
    </div>
  );
}
