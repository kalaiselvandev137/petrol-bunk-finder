import React, { useCallback, useEffect, useRef, useState } from "react";
import { UploadCloud, FileText, FileImage, FileArchive, FileCode, FileKey, FileSpreadsheet, File, Download, Eye, Trash2, Lock, Search, Loader2, Pencil, X, Share2 } from "lucide-react";
import { put as rput } from "../../../shared/services/apiv2/rest";
import { useAccess } from "../../../shared/context/AccessContext";
import toast from "react-hot-toast";
import { projectApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import useLookups from "../../shared/hooks/useLookups";
import LookupSelect from "../../shared/utils/LookupSelect";
import { Modal, Btn, Field, inputCls, Avatar, timeAgo, confirmAction } from "../common/ui";

const ext = (n = "") => n.split(".").pop().toLowerCase();
const size = (b = 0) => (b > 1048576 ? `${(b / 1048576).toFixed(1)} MB` : b > 1024 ? `${Math.round(b / 1024)} KB` : `${b} B`);
const ICON = (name) => {
  const e = ext(name);
  if (["png", "jpg", "jpeg", "gif", "webp", "svg"].includes(e)) return [FileImage, "#8b5cf6"];
  if (["pdf", "doc", "docx", "txt", "md", "rtf"].includes(e)) return [FileText, "#0ea5e9"];
  if (["xls", "xlsx", "csv"].includes(e)) return [FileSpreadsheet, "#16a34a"];
  if (["zip", "rar", "7z", "tar", "gz", "apk", "aab", "ipa"].includes(e)) return [FileArchive, "#f59e0b"];
  if (["pem", "key", "p12", "pfx", "jks", "keystore", "cer", "crt", "env", "ppk", "pub"].includes(e)) return [FileKey, "#dc2626"];
  if (["js", "jsx", "ts", "json", "html", "css", "sql", "java", "kt", "py", "dart", "xml", "yml", "yaml"].includes(e)) return [FileCode, "#6366f1"];
  return [File, "#64748b"];
};
const previewable = (n) => ["png", "jpg", "jpeg", "gif", "webp", "pdf", "txt", "md", "json", "csv", "svg"].includes(ext(n));

export default function ProjectFiles({ projectId, onCount }) {
  const { options, labelOf, colorOf } = useLookups(["project_doc_type"]);
  const [data, setData] = useState({ docs: [], canSeeConfidential: false });
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [pending, setPending] = useState(null); // { files, Category, Description, Confidential }
  const [progress, setProgress] = useState(null);
  const [drag, setDrag] = useState(false);
  const [preview, setPreview] = useState(null);
  const [edit, setEdit] = useState(null);
  const inputRef = useRef(null);
  const { can } = useAccess();
  const share = async (d) => { try { const r = await rput(`/projects/${projectId}/docs/${d._id}/share`, { shared: !d.SharedWithClient }); toast.success(r.message); load(); } catch (e) { toast.error(errMsg(e)); } };

  const load = useCallback(() => projectApi.docs(projectId).then((r) => { setData(r); onCount?.(r.docs.length); }).catch((e) => toast.error(errMsg(e))).finally(() => setLoading(false)), [projectId, onCount]);
  useEffect(() => { load(); }, [load]);

  const pick = (files) => {
    if (!files?.length) return;
    const list = [...files];
    const keyLike = list.some((f) => ICON(f.name)[0] === FileKey);
    setPending({ files: list, Category: keyLike ? "key" : "other", Description: "", Confidential: keyLike && data.canSeeConfidential });
  };

  const upload = async () => {
    setProgress(0);
    try {
      const res = await projectApi.uploadDocs(projectId, pending.files, { Category: pending.Category, Description: pending.Description, Confidential: pending.Confidential }, setProgress);
      toast.success(res.message);
      setPending(null);
      load();
    } catch (e) { toast.error(errMsg(e)); } finally { setProgress(null); }
  };

  const download = async (doc, view = false) => {
    try {
      const blob = await projectApi.docBlob(projectId, doc._id, view);
      const url = URL.createObjectURL(blob);
      if (view) { setPreview({ doc, url, type: blob.type }); return; }
      const a = document.createElement("a");
      a.href = url; a.download = doc.Name; a.click();
      setTimeout(() => URL.revokeObjectURL(url), 2000);
    } catch (e) { toast.error(errMsg(e, "Download failed")); }
  };

  const remove = async (doc) => {
    if (!confirmAction(`Delete ${doc.Name}?`)) return;
    try { await projectApi.deleteDoc(projectId, doc._id); toast.success("Deleted"); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  const saveEdit = async () => {
    try { await projectApi.updateDoc(projectId, edit._id, { Category: edit.Category, Description: edit.Description, Confidential: edit.Confidential }); toast.success("Saved"); setEdit(null); load(); }
    catch (e) { toast.error(errMsg(e)); }
  };

  const docs = data.docs.filter((d) => (!cat || d.Category === cat) && `${d.Name} ${d.Description || ""}`.toLowerCase().includes(q.toLowerCase()));
  const cats = (options.project_doc_type || []).filter((o) => data.docs.some((d) => d.Category === o.Value));

  return (
    <div className="space-y-4">
      {/* drop zone */}
      <div
        onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
        onDragLeave={() => setDrag(false)}
        onDrop={(e) => { e.preventDefault(); setDrag(false); pick(e.dataTransfer.files); }}
        onClick={() => inputRef.current?.click()}
        className={`stk cursor-pointer border-2 border-dashed p-8 text-center transition-colors ${drag ? "!border-indigo-400 bg-indigo-50/50" : "!border-slate-200 hover:!border-indigo-300"}`}
      >
        <input ref={inputRef} type="file" multiple hidden onChange={(e) => { pick(e.target.files); e.target.value = ""; }} />
        <span className="w-12 h-12 mx-auto rounded-2xl bg-indigo-50 text-indigo-600 flex items-center justify-center"><UploadCloud className="w-6 h-6" /></span>
        <p className="mt-3 font-semibold text-slate-900">Drop files here or click to upload</p>
        <p className="text-sm text-slate-500">Documents, designs, builds, key files (.pem, .jks, .env…) — up to 50 MB each. Same name = new version.</p>
      </div>

      {/* toolbar */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search files" className={`${inputCls} pl-9`} />
        </div>
        <button onClick={() => setCat("")} className={`px-3 py-1.5 rounded-full text-sm ${!cat ? "bg-indigo-600 text-white" : "bg-white ring-1 ring-slate-200 text-slate-600"}`}>All {data.docs.length}</button>
        {cats.map((c) => (
          <button key={c._id} onClick={() => setCat(c.Value)} className={`px-3 py-1.5 rounded-full text-sm inline-flex items-center gap-1.5 ${cat === c.Value ? "bg-indigo-600 text-white" : "bg-white ring-1 ring-slate-200 text-slate-600"}`}>
            <span className="w-2 h-2 rounded-full" style={{ background: c.Color }} />{c.Label} {data.docs.filter((d) => d.Category === c.Value).length}
          </button>
        ))}
        {data.totalSize > 0 && <span className="ml-auto text-xs text-slate-400">{size(data.totalSize)} total{data.hiddenCount ? ` · ${data.hiddenCount} confidential hidden` : ""}</span>}
      </div>

      {/* list */}
      <div className="stk overflow-hidden">
        {loading ? <div className="py-12 flex justify-center"><Loader2 className="w-5 h-5 animate-spin text-slate-400" /></div> : !docs.length ? (
          <p className="py-12 text-center text-sm text-slate-400">{data.docs.length ? "No files match." : "No files yet — upload the first one."}</p>
        ) : (
          <div className="divide-y divide-slate-100">
            {docs.map((d) => {
              const [I, color] = ICON(d.Name);
              return (
                <div key={d._id} className="flex items-center gap-4 px-5 py-3.5 hover:bg-slate-50/60 group">
                  <span className="w-11 h-11 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${color}14`, color }}><I className="w-5 h-5" /></span>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2 flex-wrap">
                      <p className="text-sm font-semibold text-slate-900 truncate max-w-[22rem]">{d.Name}</p>
                      {d.Version > 1 && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-slate-100 text-slate-600">v{d.Version}</span>}
                      {d.SharedWithClient && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-sky-50 text-sky-700">Client can see</span>}
                      {d.Confidential && <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-rose-50 text-rose-700 inline-flex items-center gap-1"><Lock className="w-3 h-3" /> Confidential</span>}
                      <span className="tag" style={{ background: colorOf("project_doc_type", d.Category) }}>{labelOf("project_doc_type", d.Category)}</span>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5 truncate">{size(d.Size)} · {d.UploadedBy?.Name} · {timeAgo(d.createdAt)}{d.Downloads ? ` · ${d.Downloads} download${d.Downloads === 1 ? "" : "s"}` : ""}{d.Description ? ` · ${d.Description}` : ""}</p>
                  </div>
                  <div className="flex items-center gap-1 opacity-70 group-hover:opacity-100">
                    {previewable(d.Name) && <button onClick={() => download(d, true)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500" title="Preview"><Eye className="w-4 h-4" /></button>}
                    <button onClick={() => download(d)} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500" title="Download"><Download className="w-4 h-4" /></button>
                    {can("projects", "edit") && !d.Confidential && <button onClick={() => share(d)} className={`p-2 rounded-lg hover:bg-slate-100 ${d.SharedWithClient ? "text-sky-600" : "text-slate-500"}`} title={d.SharedWithClient ? "Stop sharing with client" : "Share with client"}><Share2 className="w-4 h-4" /></button>}
                    <button onClick={() => setEdit({ ...d })} className="p-2 rounded-lg hover:bg-slate-100 text-slate-500" title="Edit"><Pencil className="w-4 h-4" /></button>
                    <button onClick={() => remove(d)} className="p-2 rounded-lg hover:bg-rose-50 text-rose-500" title="Delete"><Trash2 className="w-4 h-4" /></button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* upload details */}
      <Modal open={!!pending} onClose={() => progress == null && setPending(null)} title={`Upload ${pending?.files.length || 0} file${pending?.files.length === 1 ? "" : "s"}`} width="max-w-lg"
        footer={<><Btn variant="light" disabled={progress != null} onClick={() => setPending(null)}>Cancel</Btn><Btn loading={progress != null} onClick={upload}>{progress != null ? `Uploading ${progress}%` : "Upload"}</Btn></>}>
        {pending && (
          <div className="space-y-4">
            <div className="max-h-36 overflow-y-auto space-y-1.5">
              {pending.files.map((f) => { const [I, c] = ICON(f.name); return (
                <div key={f.name} className="flex items-center gap-2 text-sm"><I className="w-4 h-4 shrink-0" style={{ color: c }} /><span className="flex-1 truncate">{f.name}</span><span className="text-xs text-slate-400">{size(f.size)}</span>
                  <button onClick={() => setPending((p) => ({ ...p, files: p.files.filter((x) => x !== f) }))} className="p-0.5 text-slate-400 hover:text-rose-500"><X className="w-3.5 h-3.5" /></button></div>
              ); })}
            </div>
            <Field label="Type"><LookupSelect category="project_doc_type" value={pending.Category} onChange={(e) => setPending({ ...pending, Category: e.target.value })} /></Field>
            <Field label="Note"><input className={inputCls} value={pending.Description} onChange={(e) => setPending({ ...pending, Description: e.target.value })} placeholder="e.g. Play Store upload key — do not share" /></Field>
            {data.canSeeConfidential && (
              <label className="flex items-start gap-3 p-3 rounded-xl ring-1 ring-rose-100 bg-rose-50/40">
                <input type="checkbox" className="mt-0.5 w-4 h-4 accent-rose-600" checked={pending.Confidential} onChange={(e) => setPending({ ...pending, Confidential: e.target.checked })} />
                <span><span className="block text-sm font-medium text-slate-900 flex items-center gap-1"><Lock className="w-3.5 h-3.5" /> Confidential</span><span className="block text-xs text-slate-500">Only the project manager, team lead and admins can see and download it. Every download is logged.</span></span>
              </label>
            )}
            {progress != null && <div className="h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-indigo-600 transition-all" style={{ width: `${progress}%` }} /></div>}
          </div>
        )}
      </Modal>

      <Modal open={!!edit} onClose={() => setEdit(null)} title="Edit file" width="max-w-md" footer={<><Btn variant="light" onClick={() => setEdit(null)}>Cancel</Btn><Btn onClick={saveEdit}>Save</Btn></>}>
        {edit && (
          <div className="space-y-4">
            <p className="text-sm font-medium text-slate-900 break-all">{edit.Name}</p>
            <Field label="Type"><LookupSelect category="project_doc_type" value={edit.Category} onChange={(e) => setEdit({ ...edit, Category: e.target.value })} /></Field>
            <Field label="Note"><input className={inputCls} value={edit.Description || ""} onChange={(e) => setEdit({ ...edit, Description: e.target.value })} /></Field>
            {data.canSeeConfidential && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!edit.Confidential} onChange={(e) => setEdit({ ...edit, Confidential: e.target.checked })} /> Confidential</label>}
          </div>
        )}
      </Modal>

      <Modal open={!!preview} onClose={() => { URL.revokeObjectURL(preview?.url); setPreview(null); }} title={preview?.doc.Name} width="max-w-4xl"
        footer={<Btn icon={Download} onClick={() => download(preview.doc)}>Download</Btn>}>
        {preview && (preview.type.startsWith("image/") ? <img src={preview.url} alt="" className="max-h-[65vh] mx-auto rounded-xl" /> : <iframe title="preview" src={preview.url} className="w-full h-[65vh] rounded-xl bg-white" />)}
      </Modal>
    </div>
  );
}
