import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, HardDrive, Download, Settings, Share2, KeyRound, Pause, Play, Trash2, GitBranch, GitCommitHorizontal, FileDiff, Folder, File, ChevronRight, Search, RefreshCw, Monitor, AlertTriangle } from "lucide-react";
import toast from "react-hot-toast";
import { codeApi } from "../../../shared/services/apiv2/vaultApi";
import { download } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { Btn, Modal, Chip, Spinner, Empty, Panel, Tabs, inputCls, timeAgo, confirmAction } from "../common/ui";
import { STATE, bytes, RepoForm, SetupDialog, ShareRepoDialog } from "./CodeBackups";

// v2.14 — one backed-up folder: daily copies, the day's commits and changed files,
// a file browser with a diff against the previous day, and zip download of any day.

const TYPE = { A: { label: "added", color: "#16a34a" }, M: { label: "changed", color: "#d97706" }, D: { label: "deleted", color: "#dc2626" } };
const dayLabel = (d) => new Date(`${d}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "2-digit", month: "short", year: "numeric" });

// line diff: trims the common start / end, LCS on the middle (falls back for very big files)
const lineDiff = (a = "", b = "") => {
  const A = a.split("\n"); const B = b.split("\n");
  let s = 0; while (s < A.length && s < B.length && A[s] === B[s]) s++;
  let e = 0; while (e < A.length - s && e < B.length - s && A[A.length - 1 - e] === B[B.length - 1 - e]) e++;
  const a2 = A.slice(s, A.length - e); const b2 = B.slice(s, B.length - e);
  const out = A.slice(0, s).map((t, i) => ({ t, k: " ", n: i + 1 }));
  if (a2.length * b2.length > 4e6) {
    a2.forEach((t) => out.push({ t, k: "-" })); b2.forEach((t) => out.push({ t, k: "+" }));
  } else {
    const m = a2.length; const n = b2.length;
    const L = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
    for (let i = m - 1; i >= 0; i--) for (let j = n - 1; j >= 0; j--) L[i][j] = a2[i] === b2[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    let i = 0; let j = 0;
    while (i < m && j < n) { if (a2[i] === b2[j]) { out.push({ t: a2[i], k: " " }); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) out.push({ t: a2[i++], k: "-" }); else out.push({ t: b2[j++], k: "+" }); }
    while (i < m) out.push({ t: a2[i++], k: "-" }); while (j < n) out.push({ t: b2[j++], k: "+" });
  }
  A.slice(A.length - e).forEach((t) => out.push({ t, k: " " }));
  return out;
};

export default function CodeRepoPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { can } = useAccess();
  const [repo, setRepo] = useState(null);
  const [snaps, setSnaps] = useState([]);
  const [sel, setSel] = useState(null); // snapshot detail
  const [tab, setTab] = useState("changes");
  const [loading, setLoading] = useState(true);
  const [files, setFiles] = useState(null);
  const [dir, setDir] = useState("");
  const [q, setQ] = useState("");
  const [viewer, setViewer] = useState(null); // { path, mode: 'file'|'diff', data }
  const [edit, setEdit] = useState(false);
  const [setup, setSetup] = useState(null);
  const [share, setShare] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await codeApi.snapshots(id);
      setRepo(r.repo); setSnaps(r.snapshots || []);
      if (r.snapshots?.length) setSel((s) => s || null);
    } catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, [id]);
  useEffect(() => { load(); }, [load]);
  const open = useCallback(async (snapId) => {
    try { const r = await codeApi.snapshot(snapId); setSel(r.snapshot); setFiles(null); setDir(""); } catch (e) { toast.error(errMsg(e)); }
  }, []);
  useEffect(() => { if (snaps.length && !sel) open(snaps[0]._id); }, [snaps, sel, open]);
  useEffect(() => { if (tab === "files" && sel && !files) codeApi.tree(sel._id).then((r) => setFiles(r.files || [])).catch((e) => toast.error(errMsg(e))); }, [tab, sel, files]);

  const listing = useMemo(() => {
    if (!files) return { dirs: [], files: [] };
    if (q) return { dirs: [], files: files.filter((f) => f[0].toLowerCase().includes(q.toLowerCase())).slice(0, 300) };
    const pre = dir ? `${dir}/` : "";
    const dirs = new Map(); const out = [];
    files.forEach((f) => {
      if (!f[0].startsWith(pre)) return;
      const rest = f[0].slice(pre.length);
      const k = rest.indexOf("/");
      if (k >= 0) { const name = rest.slice(0, k); const d = dirs.get(name) || { name, n: 0, size: 0 }; d.n++; d.size += f[2]; dirs.set(name, d); } else out.push(f);
    });
    return { dirs: [...dirs.values()].sort((a, b) => a.name.localeCompare(b.name)), files: out };
  }, [files, dir, q]);

  const showFile = async (path) => { try { const r = await codeApi.file(sel._id, path); setViewer({ path, mode: "file", data: r }); } catch (e) { toast.error(errMsg(e)); } };
  const showDiff = async (path) => { try { const r = await codeApi.diff(sel._id, path); setViewer({ path, mode: "diff", data: r }); } catch (e) { toast.error(errMsg(e)); } };
  const zip = (folder) => download(`/code/snapshots/${sel._id}/download`, `${repo.Name.replace(/[^\w.\- ]+/g, "_")}-${sel.Day}${folder ? `-${folder.split("/").pop()}` : ""}.zip`, folder ? { folder } : undefined).then(() => toast.success("Download started")).catch((e) => toast.error(errMsg(e)));

  if (loading && !repo) return <Spinner />;
  if (!repo) return <Empty icon={HardDrive} title="Not found" text="This backup folder does not exist or you cannot see it." />;
  const st = STATE[repo.State] || STATE.never;

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-start gap-3">
        <button type="button" onClick={() => navigate(-1)} className="p-2 rounded-lg hover:bg-slate-100"><ArrowLeft className="w-5 h-5" /></button>
        <div className="flex-1 min-w-0">
          <h1 className="text-[22px] font-semibold text-slate-900 flex items-center gap-2"><HardDrive className="w-5 h-5 text-indigo-600" />{repo.Name}<Chip color={st.color}>{st.label}</Chip></h1>
          <p className="text-sm text-slate-500">
            {repo.Project ? <Link className="text-indigo-600 hover:underline" to={`/dashboard/projects/${repo.Project._id || repo.Project}`}>{repo.Project.Name || "Project"}</Link> : "No project"}
            {repo.PathHint ? ` · ${repo.PathHint}` : ""} · daily at {repo.Schedule?.Time || "17:40"} ({(repo.Schedule?.Days || []).length === 7 ? "every day" : (repo.Schedule?.Days || []).map((d) => ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"][d]).join(", ")})
            {repo.LastSeenAt ? ` · agent seen ${timeAgo(repo.LastSeenAt)}${repo.LastMachine ? ` on ${repo.LastMachine}` : ""}` : " · agent not connected yet"}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Btn variant="light" icon={RefreshCw} onClick={() => { setSel(null); load(); }}>Refresh</Btn>
          {repo.canManage && <>
            <Btn variant="light" icon={Share2} onClick={() => setShare(true)}>Share{(repo.Access || []).length ? ` (${repo.Access.length})` : ""}</Btn>
            <Btn variant="light" icon={Settings} onClick={() => setEdit(true)}>Settings</Btn>
            <Btn variant="light" icon={KeyRound} onClick={async () => { if (!confirmAction("Create a new agent key? The old key stops working right away; run the add command again on the PC.")) return; try { const r = await codeApi.newKey(repo._id); setSetup({ repo, token: r.token }); } catch (e) { toast.error(errMsg(e)); } }}>New agent key</Btn>
            <Btn variant="light" icon={repo.Status === "Paused" ? Play : Pause} onClick={async () => { try { await codeApi.updateRepo(repo._id, { Status: repo.Status === "Paused" ? "Active" : "Paused" }); load(); } catch (e) { toast.error(errMsg(e)); } }}>{repo.Status === "Paused" ? "Resume" : "Pause"}</Btn>
            {can("code_backups", "delete") && <Btn variant="danger" icon={Trash2} onClick={async () => { if (!confirmAction(`Remove "${repo.Name}" and ALL its daily copies?`)) return; try { await codeApi.removeRepo(repo._id); toast.success("Removed"); navigate("/dashboard/code-backups"); } catch (e) { toast.error(errMsg(e)); } }}>Remove</Btn>}
          </>}
        </div>
      </div>

      {!snaps.length ? (
        <Panel><Empty icon={HardDrive} title="No copies yet" text={repo.canManage ? 'Install the agent on the PC (use "New agent key" to see the setup steps) — the first copy appears here right after you run it.' : "The first copy appears here after the agent runs on the developer's PC."} /></Panel>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-[300px_1fr] gap-4">
          <Panel title={`Daily copies (${snaps.length})`} bodyClass="p-0 max-h-[70vh] overflow-y-auto">
            {snaps.map((s) => (
              <button key={s._id} type="button" onClick={() => { open(s._id); }} className={`w-full text-left px-4 py-2.5 border-b border-slate-50 hover:bg-slate-50 ${sel?._id === s._id ? "bg-indigo-50/60" : ""}`}>
                <div className="flex items-center justify-between"><span className="font-medium text-sm text-slate-900">{dayLabel(s.Day)}</span><span className="text-xs text-slate-500">{new Date(s.TakenAt).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" })}</span></div>
                <div className="text-xs mt-0.5 flex gap-2">
                  <span className="text-emerald-700">+{s.Added}</span><span className="text-amber-700">~{s.Modified}</span><span className="text-rose-700">-{s.Deleted}</span>
                  <span className="text-slate-500">· {s.CommitCount} commit{s.CommitCount === 1 ? "" : "s"}</span>
                  <span className="text-slate-400 ml-auto">{bytes(s.NewBytes)}</span>
                </div>
              </button>
            ))}
          </Panel>

          {sel && (
            <Panel bodyClass="p-0">
              <div className="px-4 pt-4 pb-2 flex flex-wrap items-start gap-3">
                <div className="flex-1 min-w-0">
                  <h2 className="font-semibold text-slate-900">{dayLabel(sel.Day)}</h2>
                  <p className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2">
                    <span>{sel.Files?.toLocaleString("en-IN")} files · {bytes(sel.TotalBytes)}</span>
                    {sel.Branch && <span className="inline-flex items-center gap-1"><GitBranch className="w-3 h-3" />{sel.Branch}{sel.Head ? ` @ ${sel.Head.slice(0, 7)}` : ""}</span>}
                    {sel.Machine && <span className="inline-flex items-center gap-1"><Monitor className="w-3 h-3" />{sel.Machine}</span>}
                    <span>{sel.Trigger === "manual" ? "run by hand" : "scheduled"}{sel.Runs > 1 ? ` · ${sel.Runs} runs that day` : ""}</span>
                    <span>stored {bytes(sel.NewBytes)} new</span>
                  </p>
                  {sel.Uncommitted > 0 && <p className="text-xs text-amber-700 mt-1 flex items-center gap-1"><AlertTriangle className="w-3.5 h-3.5" />{sel.Uncommitted} file(s) were changed but not committed at backup time (they are still in this copy).</p>}
                </div>
                {can("code_backups", "export") && <Btn icon={Download} onClick={() => zip()}>Download this day (.zip)</Btn>}
              </div>
              <div className="px-4"><Tabs value={tab} onChange={setTab} tabs={[{ key: "changes", label: "Changed files", count: (sel.Added || 0) + (sel.Modified || 0) + (sel.Deleted || 0) }, { key: "commits", label: "Commits", count: (sel.Commits || []).length }, { key: "files", label: "Browse files" }]} /></div>
              <div className="p-4">
                {tab === "changes" && (!(sel.Changes || []).length ? <p className="text-sm text-slate-500">Nothing changed since the previous copy.</p> : (
                  <div className="divide-y divide-slate-50 border border-slate-100 rounded-lg">
                    {sel.Changes.map((c) => (
                      <div key={c.p} className="flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-slate-50">
                        <Chip color={TYPE[c.t].color}>{TYPE[c.t].label}</Chip>
                        <span className="flex-1 min-w-0 truncate font-mono text-xs text-slate-800" title={c.p}>{c.p}</span>
                        {c.t !== "D" && <button type="button" onClick={() => showDiff(c.p)} className="text-xs text-indigo-600 hover:underline inline-flex items-center gap-1"><FileDiff className="w-3.5 h-3.5" />{c.t === "M" ? "What changed" : "View"}</button>}
                        {c.t === "D" && <button type="button" onClick={() => showDiff(c.p)} className="text-xs text-slate-500 hover:underline">Last version</button>}
                      </div>
                    ))}
                    {sel.ChangesTruncated && <p className="px-3 py-2 text-xs text-slate-500">Only the first 3 000 changes are listed.</p>}
                  </div>
                ))}
                {tab === "commits" && (!(sel.Commits || []).length ? <p className="text-sm text-slate-500">No git commits recorded for this day{sel.Head ? "" : " (the folder is not a git repository, or git is not installed on that PC)"}.</p> : (
                  <div className="space-y-2">
                    {sel.Commits.map((c) => (
                      <div key={c.h} className="flex gap-3 text-sm border border-slate-100 rounded-lg px-3 py-2">
                        <GitCommitHorizontal className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                        <div className="flex-1 min-w-0">
                          <p className="text-slate-900">{c.m}</p>
                          <p className="text-xs text-slate-500">{c.a} · {c.d ? new Date(c.d).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" }) : ""} · <span className="font-mono">{c.h.slice(0, 7)}</span>{c.f ? ` · ${c.f} file(s)` : ""}{c.ins || c.del ? <> · <span className="text-emerald-700">+{c.ins}</span> <span className="text-rose-700">-{c.del}</span></> : null}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                ))}
                {tab === "files" && (!files ? <Spinner /> : (
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="text-sm flex items-center flex-wrap gap-1 mr-auto">
                        <button type="button" className="text-indigo-600 hover:underline" onClick={() => { setDir(""); setQ(""); }}>{repo.Name}</button>
                        {dir && dir.split("/").map((part, i, arr) => <React.Fragment key={i}><ChevronRight className="w-3.5 h-3.5 text-slate-400" /><button type="button" className="text-indigo-600 hover:underline" onClick={() => setDir(arr.slice(0, i + 1).join("/"))}>{part}</button></React.Fragment>)}
                      </div>
                      <div className="relative w-64"><Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" /><input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a file…" className={`${inputCls} pl-9`} /></div>
                      {dir && can("code_backups", "export") && <Btn variant="light" icon={Download} onClick={() => zip(dir)}>This folder (.zip)</Btn>}
                    </div>
                    <div className="border border-slate-100 rounded-lg divide-y divide-slate-50">
                      {listing.dirs.map((d) => (
                        <button key={d.name} type="button" onClick={() => setDir(dir ? `${dir}/${d.name}` : d.name)} className="w-full flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-slate-50 text-left">
                          <Folder className="w-4 h-4 text-amber-500" /><span className="flex-1 text-slate-800">{d.name}</span><span className="text-xs text-slate-400">{d.n} files · {bytes(d.size)}</span>
                        </button>
                      ))}
                      {listing.files.map((f) => (
                        <button key={f[0]} type="button" onClick={() => showFile(f[0])} className="w-full flex items-center gap-2 px-3 py-1.5 text-sm hover:bg-slate-50 text-left">
                          <File className="w-4 h-4 text-slate-400" /><span className="flex-1 min-w-0 truncate font-mono text-xs text-slate-800">{q ? f[0] : f[0].split("/").pop()}</span><span className="text-xs text-slate-400">{bytes(f[2])}</span>
                        </button>
                      ))}
                      {!listing.dirs.length && !listing.files.length && <p className="px-3 py-4 text-sm text-slate-400 text-center">Empty</p>}
                    </div>
                  </div>
                ))}
              </div>
            </Panel>
          )}
        </div>
      )}

      {viewer && (
        <Modal open onClose={() => setViewer(null)} title={viewer.path} width="max-w-6xl"
          footer={<>
            {viewer.mode === "file" && <Btn variant="light" onClick={() => showDiff(viewer.path)} icon={FileDiff}>Compare with previous day</Btn>}
            {can("code_backups", "export") && <Btn variant="light" icon={Download} onClick={() => download(`/code/snapshots/${sel._id}/file`, viewer.path.split("/").pop(), { path: viewer.path, download: "1" }).catch((e) => toast.error(errMsg(e)))}>Download file</Btn>}
            <Btn onClick={() => setViewer(null)}>Close</Btn>
          </>}>
          {viewer.mode === "file" ? (
            viewer.data?.text === undefined ? <p className="text-sm text-slate-500">This file is binary or large — use Download.</p> : (
              <pre className="text-xs font-mono bg-slate-50 rounded-lg p-3 overflow-auto max-h-[60vh] leading-5">{viewer.data.text.split("\n").map((l, i) => <div key={i}><span className="inline-block w-10 text-right pr-3 text-slate-400 select-none">{i + 1}</span>{l}</div>)}</pre>
            )
          ) : (
            <div>
              <p className="text-xs text-slate-500 mb-2">{viewer.data.previousDay ? `Compared with ${dayLabel(viewer.data.previousDay)}` : "No earlier copy to compare with"} · <span className="text-emerald-700">+ added</span> · <span className="text-rose-700">− removed</span></p>
              {viewer.data.before === null && viewer.data.after === null ? <p className="text-sm text-slate-500">File not found.</p> : (
                <pre className="text-xs font-mono rounded-lg border border-slate-100 overflow-auto max-h-[60vh] leading-5">
                  {(() => {
                    const rows = lineDiff(viewer.data.before ?? "", viewer.data.after ?? "");
                    // show only changed lines with 3 lines of context
                    const keep = new Set();
                    rows.forEach((r, i) => { if (r.k !== " ") for (let k = i - 3; k <= i + 3; k++) keep.add(k); });
                    let last = -1;
                    return rows.map((r, i) => {
                      if (!keep.has(i)) return null;
                      const gap = last >= 0 && i - last > 1;
                      last = i;
                      return (
                        <React.Fragment key={i}>
                          {gap && <div className="bg-slate-50 text-slate-400 px-3">⋯</div>}
                          <div className={`px-3 whitespace-pre ${r.k === "+" ? "bg-emerald-50 text-emerald-900" : r.k === "-" ? "bg-rose-50 text-rose-900" : "text-slate-600"}`}>{r.k === " " ? "  " : `${r.k} `}{r.t}</div>
                        </React.Fragment>
                      );
                    });
                  })()}
                  {viewer.data.before === viewer.data.after && <div className="px-3 py-2 text-slate-500">No difference.</div>}
                </pre>
              )}
            </div>
          )}
        </Modal>
      )}
      {edit && <RepoForm initial={repo} projectFixed={false} onClose={() => setEdit(false)} onSaved={() => { setEdit(false); load(); }} />}
      {setup && <SetupDialog repo={setup.repo} token={setup.token} onClose={() => setSetup(null)} />}
      {share && <ShareRepoDialog repo={repo} onClose={() => setShare(false)} onSaved={() => { setShare(false); load(); }} />}
    </div>
  );
}

