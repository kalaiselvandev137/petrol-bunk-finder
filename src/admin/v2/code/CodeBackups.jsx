import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { HardDrive, Plus, RefreshCw, Download, CheckCircle2, AlertTriangle, Clock, Pause, Copy, Terminal, KeyRound, FolderOpen, GitBranch, Share2, Lock, Users } from "lucide-react";
import toast from "react-hot-toast";
import { codeApi } from "../../../shared/services/apiv2/vaultApi";
import { projectApi, orgApi } from "../../../shared/services/apiv2/api";
import { download } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import apiendpoint from "../../../shared/services/apiendpoint/apiendpoint";
import { PageHeader, Btn, Modal, Field, inputCls, Chip, Spinner, Empty, Panel, Avatar, PeoplePicker, fullName, timeAgo } from "../common/ui";

// v2.14 — daily code backups: list of backed-up folders (whole company or one project)

export const STATE = {
  ok: { label: "Backed up today", color: "#16a34a", icon: CheckCircle2 },
  missed: { label: "Missed today", color: "#dc2626", icon: AlertTriangle },
  waiting: { label: "Waiting for today", color: "#64748b", icon: Clock },
  never: { label: "No copy yet", color: "#d97706", icon: Clock },
  paused: { label: "Paused", color: "#64748b", icon: Pause },
};
export const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
export const bytes = (b = 0) => (b > 1073741824 ? `${(b / 1073741824).toFixed(2)} GB` : b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : b > 1024 ? `${(b / 1024).toFixed(0)} KB` : `${b} B`);
const blankRepo = (projectId) => ({ Name: "", Project: projectId || "", PathHint: "", Time: "17:40", Days: [1, 2, 3, 4, 5, 6], Excludes: "", IncludeEnv: false, MaxFileMB: 10, KeepDays: 120, Access: [], ShareWithProject: false });

export function RepoForm({ initial, projectFixed, onClose, onSaved }) {
  const [f, setF] = useState({ ...initial, Excludes: Array.isArray(initial.Excludes) ? initial.Excludes.join("\n") : initial.Excludes || "", Time: initial.Time || initial.Schedule?.Time || "17:40", Days: initial.Days || initial.Schedule?.Days || [1, 2, 3, 4, 5, 6], Project: initial.Project?._id || initial.Project || "" });
  const [projects, setProjects] = useState([]);
  const [people, setPeople] = useState([]);
  const [saving, setSaving] = useState(false);
  useEffect(() => { if (!projectFixed) projectApi.list().then((r) => setProjects(r.projects || [])).catch(() => {}); }, [projectFixed]);
  useEffect(() => { if (!f._id) orgApi.people().then((r) => setPeople(r.people || [])).catch(() => {}); }, [f._id]);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e.target.type === "checkbox" ? e.target.checked : e.target.value }));
  const save = async () => {
    setSaving(true);
    try {
      const body = { ...f, Excludes: f.Excludes.split(/\r?\n/).map((x) => x.trim()).filter(Boolean) };
      const r = f._id ? await codeApi.updateRepo(f._id, body) : await codeApi.createRepo(body);
      toast.success(r.message);
      onSaved(r);
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };
  return (
    <Modal open onClose={onClose} title={f._id ? `Settings · ${initial.Name}` : "Back up a project folder"} width="max-w-2xl"
      footer={<><Btn variant="light" onClick={onClose}>Cancel</Btn><Btn loading={saving} onClick={save}>{f._id ? "Save" : "Add and get the agent key"}</Btn></>}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Name" required className="md:col-span-2"><input className={inputCls} value={f.Name} onChange={set("Name")} placeholder="Employee Dashboard – Backend" /></Field>
        {!projectFixed && (
          <Field label="Project" className="md:col-span-2">
            <select className={inputCls} value={f.Project} onChange={set("Project")}><option value="">— none —</option>{projects.map((p) => <option key={p._id} value={p._id}>{p.Code} · {p.Name}</option>)}</select>
          </Field>
        )}
        <Field label="Folder on the PC" hint="Only shown here; the agent is told the real path when it is set up" className="md:col-span-2"><input className={inputCls} value={f.PathHint} onChange={set("PathHint")} placeholder="C:\Petromoney Innovations Projects\Fuelpay-Employee-Dashboard\Backend" /></Field>
        <Field label="Daily time (India)"><input type="time" className={inputCls} value={f.Time} onChange={set("Time")} /></Field>
        <Field label="Days">
          <div className="flex flex-wrap gap-1">{DAYS.map((d, i) => <button key={d} type="button" onClick={() => setF((x) => ({ ...x, Days: x.Days.includes(i) ? x.Days.filter((y) => y !== i) : [...x.Days, i].sort() }))} className={`px-2 py-1 rounded text-xs border ${f.Days.includes(i) ? "bg-indigo-600 text-white border-indigo-600" : "border-slate-200 text-slate-600"}`}>{d}</button>)}</div>
        </Field>
        <Field label="Also skip (one pattern per line)" hint="Already skipped: node_modules, uploads, dist, build, .git, vendor, logs, zip files, .env files and everything in .gitignore. Start a line with ! to include something back." className="md:col-span-2">
          <textarea rows={3} className={`${inputCls} font-mono text-xs`} value={f.Excludes} onChange={set("Excludes")} placeholder={"public/videos/\n*.psd"} />
        </Field>
        <Field label="Skip files bigger than (MB)"><input type="number" min={1} max={50} className={inputCls} value={f.MaxFileMB} onChange={set("MaxFileMB")} /></Field>
        <Field label="Keep daily copies for (days)" hint="Older copies are thinned to 1 per month"><input type="number" min={14} className={inputCls} value={f.KeepDays} onChange={set("KeepDays")} /></Field>
        <label className="md:col-span-2 text-sm text-slate-700 inline-flex items-center gap-2"><input type="checkbox" checked={!!f.IncludeEnv} onChange={set("IncludeEnv")} />Also back up <code>.env</code> files (not recommended — keep secrets in the Vault)</label>
        {!f._id && (
          <Field label="Who else can see these backups" hint="Private by default — only you (and admins with View all). You can change this later with Share." className="md:col-span-2">
            <PeoplePicker multiple people={people} value={f.Access || []} onChange={(v) => setF((x) => ({ ...x, Access: v }))} placeholder="Only me" />
            {f.Project && <label className="mt-2 text-sm text-slate-700 inline-flex items-center gap-2"><input type="checkbox" checked={!!f.ShareWithProject} onChange={set("ShareWithProject")} />Every member of the project can see them</label>}
          </Field>
        )}
      </div>
    </Modal>
  );
}

export function SetupDialog({ repo, token, onClose }) {
  const server = apiendpoint();
  const folder = repo.PathHint || "C:\\path\\to\\project";
  const cmds = [
    `node fuelpay-backup.mjs add --server ${server} --key ${token} --path "${folder}"`,
    "node fuelpay-backup.mjs run",
    "node fuelpay-backup.mjs schedule",
  ];
  const copy = (t) => navigator.clipboard.writeText(t).then(() => toast.success("Copied")).catch(() => toast.error("Copy by hand"));
  return (
    <Modal open onClose={onClose} title={`Set up the backup agent · ${repo.Name}`} width="max-w-3xl" footer={<Btn onClick={onClose}>Done</Btn>}>
      <div className="space-y-4 text-sm text-slate-700">
        <div className="rounded-lg bg-amber-50 border border-amber-200 p-3 flex gap-2 text-amber-800"><KeyRound className="w-4 h-4 shrink-0 mt-0.5" /><span>This agent key is shown <b>only once</b>. It can only upload backups for this folder. Lost it? Create a new key from the folder's page.</span></div>
        <div className="flex items-center gap-2 bg-slate-900 text-emerald-300 rounded-lg px-3 py-2 font-mono text-xs"><span className="flex-1 break-all">{token}</span><button type="button" onClick={() => copy(token)} className="p-1 rounded hover:bg-slate-700"><Copy className="w-4 h-4" /></button></div>
        <ol className="list-decimal pl-5 space-y-3">
          <li>On the PC that has the code, install <b>Node.js 18 or newer</b> (it is already there if you run the project).</li>
          <li>Download the agent and put it in any folder, e.g. <code>C:\fuelpay-backup</code>: <button type="button" className="text-indigo-600 hover:underline inline-flex items-center gap-1" onClick={() => download("/code/agent", "fuelpay-backup.mjs").catch((e) => toast.error(errMsg(e)))}><Download className="w-3.5 h-3.5" />fuelpay-backup.mjs</button></li>
          <li>Open a terminal in that folder and run these three commands (add the folder, take the first copy now, schedule it daily at {repo.Schedule?.Time || "17:40"}):
            <div className="mt-2 space-y-1.5">{cmds.map((c) => (
              <div key={c} className="flex items-center gap-2 bg-slate-900 text-slate-100 rounded-lg px-3 py-2 font-mono text-xs"><Terminal className="w-3.5 h-3.5 text-slate-400 shrink-0" /><span className="flex-1 break-all">{c}</span><button type="button" onClick={() => copy(c)} className="p-1 rounded hover:bg-slate-700"><Copy className="w-4 h-4" /></button></div>
            ))}</div>
          </li>
          <li>Done. Every day at the set time only the changed files and the new git commits are sent. If the PC was off, Windows runs it as soon as the PC is back on. If no copy arrives within an hour of the time, you get a notification.</li>
        </ol>
        <p className="text-xs text-slate-500">Several folders on one PC? Run the <code>add</code> command once per folder with its own key, then <code>schedule</code> once. Log file: <code>%USERPROFILE%\.fuelpay-backup\backup.log</code></p>
      </div>
    </Modal>
  );
}

// owner decides who else can see their backups
export function ShareRepoDialog({ repo, onClose, onSaved }) {
  const [people, setPeople] = useState([]);
  const [access, setAccess] = useState((repo.Access || []).map((a) => String(a?._id || a)));
  const [withProject, setWithProject] = useState(!!repo.ShareWithProject);
  const [saving, setSaving] = useState(false);
  useEffect(() => { orgApi.people().then((r) => setPeople(r.people || [])).catch((e) => toast.error(errMsg(e))); }, []);
  const save = async () => {
    setSaving(true);
    try { const r = await codeApi.setAccess(repo._id, { Access: access, ShareWithProject: withProject }); toast.success(r.message); onSaved(r.repo); }
    catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };
  return (
    <Modal open onClose={onClose} title={`Who can see "${repo.Name}"`} width="max-w-xl"
      footer={<><Btn variant="light" onClick={onClose}>Cancel</Btn><Btn icon={Share2} loading={saving} onClick={save}>Save</Btn></>}>
      <div className="space-y-4 text-sm">
        <p className="text-slate-600">Your backups are private. Only you, the people you pick here and admins with "View all" can see the daily copies, commits and code.</p>
        <Field label="People"><PeoplePicker multiple people={people} value={access} onChange={setAccess} placeholder="Only me" /></Field>
        {repo.Project && <label className="inline-flex items-center gap-2"><input type="checkbox" checked={withProject} onChange={(e) => setWithProject(e.target.checked)} />Every member of the project {repo.Project?.Name ? `"${repo.Project.Name}"` : ""}</label>}
      </div>
    </Modal>
  );
}

const sharedText = (r) => (r.ShareWithProject ? "Shared with project" : (r.Access || []).length ? `Shared with ${(r.Access || []).length}` : "Private");

// list of folders — whole company (no projectId) or one project's tab — grouped by the person who owns them
export function CodeRepoList({ projectId }) {
  const [data, setData] = useState({ repos: [] });
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [setup, setSetup] = useState(null);
  const [share, setShare] = useState(null);
  const [owner, setOwner] = useState("");
  const load = useCallback(async () => {
    setLoading(true);
    try { setData(await codeApi.repos(projectId ? { project: projectId } : undefined)); } catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, [projectId]);
  useEffect(() => { load(); }, [load]);
  const repos = data.repos || [];
  const owners = useMemo(() => {
    const m = new Map();
    repos.forEach((r) => { const id = r.OwnerActor?.id || "?"; if (!m.has(id)) m.set(id, { id, mine: r.mine, name: r.Owner ? fullName(r.Owner) : r.OwnerActor?.Name || "Unknown", person: r.Owner || { First_Name: r.OwnerActor?.Name }, repos: [] }); m.get(id).repos.push(r); });
    return [...m.values()].sort((a, b) => (b.mine ? 1 : 0) - (a.mine ? 1 : 0) || a.name.localeCompare(b.name));
  }, [repos]);
  const groups = owner ? owners.filter((o) => o.id === owner) : owners;

  const Card = ({ r }) => {
    const st = STATE[r.State] || STATE.never;
    const I = st.icon;
    return (
      <div className="bg-white border border-slate-200/80 rounded-xl p-4 hover:shadow-sm hover:border-indigo-200 transition">
        <Link to={`/dashboard/code-backups/${r._id}`} className="block">
          <div className="flex items-start gap-3">
            <span className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${st.color}14`, color: st.color }}><I className="w-[18px] h-[18px]" /></span>
            <div className="flex-1 min-w-0">
              <p className="font-semibold text-slate-900 truncate">{r.Name}</p>
              <p className="text-xs text-slate-500 truncate">{r.Project ? `${r.Project.Code} · ${r.Project.Name}` : "No project"}{r.PathHint ? ` · ${r.PathHint}` : ""}</p>
            </div>
            <Chip color={st.color}>{st.label}</Chip>
          </div>
          <div className="mt-3 grid grid-cols-4 gap-2 text-center">
            <div><p className="text-sm font-semibold text-slate-900">{r.LastSnapshot?.Files?.toLocaleString("en-IN") ?? "—"}</p><p className="text-[11px] text-slate-500">files</p></div>
            <div><p className="text-sm font-semibold text-emerald-700">{r.LastSnapshot ? `+${r.LastSnapshot.Added} ~${r.LastSnapshot.Modified}` : "—"}</p><p className="text-[11px] text-slate-500">last changes</p></div>
            <div><p className="text-sm font-semibold text-slate-900">{r.LastSnapshot?.Commits ?? "—"}</p><p className="text-[11px] text-slate-500">commits</p></div>
            <div><p className="text-sm font-semibold text-slate-900">{r.Schedule?.Time || "17:40"}</p><p className="text-[11px] text-slate-500">daily</p></div>
          </div>
        </Link>
        <div className="mt-2 flex items-center gap-2 text-xs text-slate-500">
          <span className="flex-1 min-w-0 truncate flex items-center gap-1.5">
            {r.LastSnapshot?.At ? <>Last copy {timeAgo(r.LastSnapshot.At)}{r.LastSnapshot.Branch ? <> · <GitBranch className="w-3 h-3" />{r.LastSnapshot.Branch}</> : null}</> : "Waiting for the first copy"}
          </span>
          <span className="inline-flex items-center gap-1" title={(r.Access || []).map((a) => fullName(a)).join(", ")}>
            {sharedText(r) === "Private" ? <Lock className="w-3 h-3" /> : <Users className="w-3 h-3" />}{sharedText(r)}
          </span>
          {r.canManage && <button type="button" onClick={() => setShare(r)} className="px-2 py-1 rounded-md text-xs font-medium text-indigo-700 hover:bg-indigo-50 inline-flex items-center gap-1"><Share2 className="w-3.5 h-3.5" />Share</button>}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {projectId && <h3 className="font-semibold text-slate-900 flex items-center gap-2 mr-auto"><HardDrive className="w-4 h-4 text-indigo-600" />Daily code backups</h3>}
        {!projectId && <span className="text-sm text-slate-500 mr-auto">{data.store ? <>Server storage used: <b>{bytes(data.store.bytes)}</b> for {data.store.files.toLocaleString("en-IN")} unique files</> : "Your own backups, and the ones other people shared with you"}</span>}
        {owners.length > 1 && (
          <select value={owner} onChange={(e) => setOwner(e.target.value)} className={`${inputCls} !w-auto`}>
            <option value="">Everyone ({owners.length})</option>
            {owners.map((o) => <option key={o.id} value={o.id}>{o.mine ? "My backups" : o.name} ({o.repos.length})</option>)}
          </select>
        )}
        <Btn variant="light" icon={Download} onClick={() => download("/code/agent", "fuelpay-backup.mjs").catch((e) => toast.error(errMsg(e)))}>Backup agent</Btn>
        <Btn variant="light" icon={RefreshCw} onClick={load}>Refresh</Btn>
        {data.canCreate && <Btn icon={Plus} onClick={() => setForm(blankRepo(projectId))}>Add folder</Btn>}
      </div>
      {loading ? <Spinner /> : !repos.length ? (
        <Empty icon={HardDrive} title="No backed-up folders yet" text="Add your project folder (frontend, backend…), install the small agent on your PC and a copy is saved here every day at 5:40 PM — only the changed files, with the day's git commits. Nobody else sees it unless you share it." />
      ) : (
        <div className="space-y-5">
          {groups.map((g) => (
            <div key={g.id}>
              <div className="flex items-center gap-2 mb-2">
                <Avatar person={g.person} size={26} />
                <h4 className="font-semibold text-slate-800 text-sm">{g.mine ? "My backups" : `${g.name}'s backups`}</h4>
                <span className="text-xs text-slate-400">{g.repos.length} folder{g.repos.length === 1 ? "" : "s"}{g.mine ? "" : " · shared with you"}</span>
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">{g.repos.map((r) => <Card key={r._id} r={r} />)}</div>
            </div>
          ))}
        </div>
      )}
      {form && <RepoForm initial={form} projectFixed={!!projectId} onClose={() => setForm(null)} onSaved={(r) => { setForm(null); load(); if (r.token) setSetup({ repo: r.repo, token: r.token }); }} />}
      {setup && <SetupDialog repo={setup.repo} token={setup.token} onClose={() => setSetup(null)} />}
      {share && <ShareRepoDialog repo={share} onClose={() => setShare(null)} onSaved={() => { setShare(null); load(); }} />}
    </div>
  );
}

export default function CodeBackupsPage() {
  return (
    <div className="space-y-5">
      <PageHeader icon={HardDrive} title="Code Backups" subtitle="Each person's project folders, copied every day — only changed files, with the day's git commits. Private to the owner unless they share." />
      <Panel bodyClass="p-4"><CodeRepoList /></Panel>
      <p className="text-xs text-slate-500 flex items-center gap-1.5"><FolderOpen className="w-3.5 h-3.5" />Tip: each project also has a "Backups" tab with just its own folders.</p>
    </div>
  );
}
