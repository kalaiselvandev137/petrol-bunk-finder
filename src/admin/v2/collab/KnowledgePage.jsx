import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { BookOpen, Plus, Search, Pin, Pencil, Trash2, Eye, ArrowLeft } from "lucide-react";
import toast from "react-hot-toast";
import { get, post, put, del } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { orgApi } from "../../../shared/services/apiv2/api";
import { useAccess } from "../../../shared/context/AccessContext";
import LookupSelect from "../../shared/utils/LookupSelect";
import { PageHeader, Btn, Modal, Field, inputCls, Empty, timeAgo } from "../common/ui";

// minimal markdown: # headings, - bullets, **bold**, links
const render = (text = "") => text.split("\n").map((l, i) => {
  const html = l.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/\*\*(.+?)\*\*/g, "<b>$1</b>").replace(/(https?:\/\/\S+)/g, '<a href="$1" target="_blank" class="text-indigo-600 underline">$1</a>');
  if (l.startsWith("## ")) return <h3 key={i} className="text-lg font-semibold text-slate-900 mt-4" dangerouslySetInnerHTML={{ __html: html.slice(3) }} />;
  if (l.startsWith("# ")) return <h2 key={i} className="text-xl font-bold text-slate-900 mt-4" dangerouslySetInnerHTML={{ __html: html.slice(2) }} />;
  if (l.startsWith("- ")) return <li key={i} className="ml-5 list-disc" dangerouslySetInnerHTML={{ __html: html.slice(2) }} />;
  return l ? <p key={i} className="leading-relaxed" dangerouslySetInnerHTML={{ __html: html }} /> : <br key={i} />;
});

export default function KnowledgePage() {
  const { can } = useAccess();
  const [params, setParams] = useSearchParams();
  const [list, setList] = useState([]);
  const [cats, setCats] = useState([]);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [open, setOpen] = useState(null);
  const [form, setForm] = useState(null);
  const [depts, setDepts] = useState([]);
  const load = () => get("/kb", { q: q || undefined, category: cat || undefined }).then((r) => { setList(r.articles); setCats(r.categories); });
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [cat]);
  useEffect(() => { const id = params.get("open"); if (id) get(`/kb/${id}`).then((r) => setOpen(r.article)); orgApi.departments().then((r) => setDepts(r.departments)); /* eslint-disable-next-line */ }, []);
  const view = async (a) => { const r = await get(`/kb/${a._id}`); setOpen(r.article); setParams({ open: a._id }); };
  const save = async () => { try { const r = await (form._id ? put(`/kb/${form._id}`, form) : post("/kb", form)); toast.success("Saved"); setForm(null); load(); if (open) setOpen(r.article); } catch (e) { toast.error(errMsg(e)); } };

  if (open) return (
    <div className="space-y-6 max-w-4xl">
      <button onClick={() => { setOpen(null); setParams({}); }} className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900"><ArrowLeft className="w-4 h-4" /> All articles</button>
      <article className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-8">
        <div className="flex items-start gap-3">
          <div className="flex-1"><p className="text-xs font-semibold text-indigo-600">{open.Category}</p><h1 className="text-3xl font-bold tracking-tight text-slate-900 mt-1">{open.Title}</h1><p className="text-sm text-slate-500 mt-2">{open.UpdatedBy?.Name || open.Author?.Name} · updated {timeAgo(open.updatedAt)} · {open.Views} views</p></div>
          {can("knowledge_base", "edit") && <Btn variant="light" icon={Pencil} onClick={() => setForm({ ...open, Department: open.Department?._id || "", Tags: (open.Tags || []).join(", ") })}>Edit</Btn>}
        </div>
        <div className="mt-6 text-slate-700 space-y-2">{render(open.Body)}</div>
        {open.Tags?.length > 0 && <div className="flex gap-2 mt-6">{open.Tags.map((t) => <span key={t} className="text-xs px-2 py-1 rounded-full bg-slate-100 text-slate-600">#{t}</span>)}</div>}
      </article>
      {editModal()}
    </div>
  );

  function editModal() {
    return (
      <Modal open={!!form} onClose={() => setForm(null)} title={form?._id ? "Edit article" : "New article"} width="max-w-3xl" footer={<>
        {form?._id && can("knowledge_base", "delete") && <Btn variant="light" icon={Trash2} onClick={async () => { if (window.confirm("Delete article?")) { await del(`/kb/${form._id}`); setForm(null); setOpen(null); load(); } }}>Delete</Btn>}
        <Btn onClick={save}>Save</Btn></>}>
        {form && (
          <div className="space-y-4">
            <Field label="Title"><input className={inputCls} value={form.Title} onChange={(e) => setForm({ ...form, Title: e.target.value })} /></Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="Category"><LookupSelect category="kb_category" value={form.Category || ""} onChange={(e) => setForm({ ...form, Category: e.target.value })} showColor={false} /></Field>
              <Field label="Visible to"><select className={inputCls} value={form.Department || ""} onChange={(e) => setForm({ ...form, Department: e.target.value })}><option value="">Everyone</option>{depts.map((d) => <option key={d._id} value={d._id}>{d.Name}</option>)}</select></Field>
              <Field label="Tags"><input className={inputCls} value={form.Tags || ""} onChange={(e) => setForm({ ...form, Tags: e.target.value })} placeholder="leave, policy" /></Field>
            </div>
            <Field label="Content" hint="# Heading, ## Sub-heading, - bullet, **bold**, links"><textarea rows={14} className={`${inputCls} font-mono text-sm`} value={form.Body || ""} onChange={(e) => setForm({ ...form, Body: e.target.value })} /></Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!form.Pinned} onChange={(e) => setForm({ ...form, Pinned: e.target.checked })} /> Pin to top</label>
          </div>
        )}
      </Modal>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader icon={BookOpen} title="Knowledge Base" subtitle="Policies, how-tos and onboarding guides" actions={can("knowledge_base", "create") && <Btn icon={Plus} onClick={() => setForm({ Title: "", Category: "", Body: "", Tags: "", Department: "", Pinned: false })}>New article</Btn>} />
      <div className="flex flex-wrap gap-2 items-center">
        <div className="relative w-80"><Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" /><input value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => e.key === "Enter" && load()} placeholder="Search articles, press Enter" className={`${inputCls} pl-9`} /></div>
        {["", ...cats].map((c) => <button key={c || "all"} onClick={() => setCat(c)} className={`px-3.5 py-1.5 rounded-full text-sm ${cat === c ? "bg-indigo-600 text-white" : "bg-white ring-1 ring-slate-200 text-slate-600"}`}>{c || "All"}</button>)}
      </div>
      {!list.length ? <div className="bg-white border border-slate-200/80 rounded-2xl"><Empty icon={BookOpen} title="No articles yet" text="Write your leave policy, expense rules or setup guides here." /></div> : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {list.map((a) => (
            <button key={a._id} onClick={() => view(a)} className="text-left bg-white border border-slate-200/80 rounded-2xl shadow-sm p-5 hover:border-indigo-300 transition-colors">
              <div className="flex items-center gap-2"><span className="text-xs font-semibold text-indigo-600 flex-1">{a.Category || "General"}</span>{a.Pinned && <Pin className="w-4 h-4 text-amber-500" />}</div>
              <p className="font-semibold text-slate-900 mt-1">{a.Title}</p>
              <p className="text-xs text-slate-500 mt-3 flex items-center gap-2">{a.Author?.Name} · {timeAgo(a.updatedAt)} <Eye className="w-3 h-3 ml-auto" />{a.Views}</p>
            </button>
          ))}
        </div>
      )}
      {editModal()}
    </div>
  );
}
