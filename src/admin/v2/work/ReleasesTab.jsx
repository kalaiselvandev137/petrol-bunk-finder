import React, { useEffect, useState } from "react";
import { Rocket, Plus, Trash2, GitBranch, Copy, RefreshCw, Pencil } from "lucide-react";
import toast from "react-hot-toast";
import { get, post, del } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import apiendpoint from "../../../shared/services/apiendpoint/apiendpoint";
import { useAccess } from "../../../shared/context/AccessContext";
import { Btn, Modal, Field, inputCls, fmtDate } from "../common/ui";

const Md = ({ text = "" }) => (
  <div className="text-sm text-slate-700 space-y-1">
    {text.split("\n").map((l, i) => l.startsWith("### ") ? <p key={i} className="font-semibold text-slate-900 mt-2">{l.slice(4)}</p> : l.startsWith("- ") ? <p key={i} className="pl-3">• {l.slice(2)}</p> : l ? <p key={i}>{l}</p> : null)}
  </div>
);

export default function ReleasesTab({ projectId, code }) {
  const { can } = useAccess();
  const [list, setList] = useState([]);
  const [form, setForm] = useState(null);
  const [git, setGit] = useState(null);
  const load = () => get(`/projects/${projectId}/releases`).then((r) => setList(r.releases));
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [projectId]);
  const draft = async () => { const r = await get(`/projects/${projectId}/releases/draft`); setForm({ ...r.draft, Status: "Draft" }); };
  const save = async (Status) => { try { await post(`/projects/${projectId}/releases`, { ...form, Status }); toast.success(Status === "Released" ? "Released 🚀" : "Saved"); setForm(null); load(); } catch (e) { toast.error(errMsg(e)); } };
  const loadGit = async (regenerate) => { try { const r = await post(`/projects/${projectId}/git`, { regenerate }); setGit(`${apiendpoint()}${r.path}`); } catch (e) { toast.error(errMsg(e)); } };
  const edit = can("projects", "edit");
  return (
    <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-4">
      <div className="space-y-4">
        {edit && <div><Btn icon={Plus} onClick={draft}>New release (auto notes)</Btn></div>}
        {!list.length && <div className="stk p-10 text-center text-slate-500">No releases yet. Release notes are written for you from the tasks finished since the last release.</div>}
        {list.map((r) => (
          <div key={r._id} className="stk p-5">
            <div className="flex items-center gap-3">
              <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center"><Rocket className="w-5 h-5" /></span>
              <div className="flex-1"><p className="font-semibold text-slate-900">v{r.Version}{r.Title ? ` — ${r.Title}` : ""}</p><p className="text-xs text-slate-500">{r.Status === "Released" ? `Released ${fmtDate(r.Date)}` : "Draft"} · {r.Tasks.length} task(s)</p></div>
              {edit && <button onClick={() => setForm({ ...r, Tasks: r.Tasks.map((t) => t._id) })} className="p-2 rounded-lg hover:bg-slate-100"><Pencil className="w-4 h-4" /></button>}
              {edit && <button onClick={async () => { if (window.confirm("Delete release?")) { await del(`/releases/${r._id}`); load(); } }} className="p-2 rounded-lg hover:bg-rose-50 text-rose-500"><Trash2 className="w-4 h-4" /></button>}
            </div>
            <div className="mt-3"><Md text={r.Notes} /></div>
          </div>
        ))}
      </div>
      <div className="stk p-5 h-fit">
        <h3 className="font-semibold text-slate-900 flex items-center gap-2"><GitBranch className="w-4 h-4" /> GitHub / GitLab</h3>
        <p className="text-sm text-slate-500 mt-1">Mention a task key like <code className="px-1 rounded bg-slate-100">{code}-12</code> in a commit or pull request. Commits are added to the task, an opened PR moves it to review, a merged PR marks it done.</p>
        {edit && (git ? (
          <div className="mt-3 space-y-2">
            <p className="text-xs font-medium text-slate-600">Webhook URL (content type: application/json; events: push + pull requests / merge requests)</p>
            <div className="flex gap-2"><input readOnly value={git} className={`${inputCls} text-xs`} /><button onClick={() => { navigator.clipboard.writeText(git); toast.success("Copied"); }} className="p-2.5 rounded-xl ring-1 ring-slate-200"><Copy className="w-4 h-4" /></button></div>
            <button onClick={() => loadGit(true)} className="text-xs text-rose-600 inline-flex items-center gap-1"><RefreshCw className="w-3 h-3" /> New secret (old URL stops working)</button>
          </div>
        ) : <Btn className="mt-3" variant="light" onClick={() => loadGit(false)}>Show webhook URL</Btn>)}
      </div>
      <Modal open={!!form} onClose={() => setForm(null)} title="Release" footer={<><Btn variant="light" onClick={() => save("Draft")}>Save draft</Btn><Btn icon={Rocket} onClick={() => save("Released")}>Publish release</Btn></>}>
        {form && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Version"><input className={inputCls} value={form.Version} onChange={(e) => setForm({ ...form, Version: e.target.value })} /></Field>
              <Field label="Title"><input className={inputCls} value={form.Title || ""} onChange={(e) => setForm({ ...form, Title: e.target.value })} placeholder="e.g. Leave & payroll" /></Field>
            </div>
            <Field label="Release notes" hint="### heading, - bullet"><textarea rows={12} className={`${inputCls} font-mono text-xs`} value={form.Notes} onChange={(e) => setForm({ ...form, Notes: e.target.value })} /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
