import React, { useEffect, useState } from "react";
import { Briefcase, Plus, Pencil, Trash2, ExternalLink, Copy } from "lucide-react";
import toast from "react-hot-toast";
import { get, post, del } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { projectApi } from "../../../shared/services/apiv2/api";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, Modal, Field, inputCls, Empty, Avatar, fmtDate } from "../common/ui";

export default function ClientsPage() {
  const { can } = useAccess();
  const [clients, setClients] = useState([]);
  const [projects, setProjects] = useState([]);
  const [form, setForm] = useState(null);
  const portal = `${window.location.origin}/client`;
  const load = () => get("/clients").then((r) => setClients(r.clients));
  useEffect(() => { load(); projectApi.list({ status: "Active,On_Hold,Completed" }).then((r) => setProjects(r.projects)); }, []);
  const save = async () => { try { await post("/clients", { ...form, Projects: form.Projects.map((p) => p._id || p) }); toast.success("Saved"); setForm(null); load(); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <div className="space-y-6">
      <PageHeader icon={Briefcase} title="Client Portal" subtitle="Give clients a read-only login to see progress, releases and shared files"
        actions={<>
          <Btn variant="light" icon={Copy} onClick={() => { navigator.clipboard.writeText(portal); toast.success("Portal link copied"); }}>Copy portal link</Btn>
          {can("clients", "edit") && <Btn icon={Plus} onClick={() => setForm({ Name: "", Company: "", Email: "", Password: "", Projects: [], Status: "Active" })}>Add client</Btn>}
        </>} />
      <p className="text-sm text-slate-500">Clients log in at <a href={portal} target="_blank" rel="noreferrer" className="text-indigo-600 inline-flex items-center gap-1">{portal} <ExternalLink className="w-3 h-3" /></a>. Share files from a project's Files tab (“Share with client”). Confidential files are never shown.</p>
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm divide-y divide-slate-100">
        {!clients.length ? <Empty icon={Briefcase} title="No client logins yet" /> : clients.map((c) => (
          <div key={c._id} className="flex items-center gap-3 px-5 py-3.5">
            <Avatar person={{ First_Name: c.Name }} size={38} />
            <div className="flex-1 min-w-0"><p className="font-medium text-slate-900">{c.Name}{c.Company ? ` · ${c.Company}` : ""}</p><p className="text-xs text-slate-500">{c.Email} · {c.LastLoginAt ? `last login ${fmtDate(c.LastLoginAt)}` : "never logged in"}</p></div>
            <div className="hidden md:flex flex-wrap gap-1 max-w-sm">{c.Projects.map((p) => <span key={p._id} className="text-xs px-2 py-0.5 rounded-full" style={{ background: `${p.Color}1f`, color: p.Color }}>{p.Code}</span>)}</div>
            <span className={`text-xs px-2 py-0.5 rounded-full ${c.Status === "Active" ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}>{c.Status}</span>
            {can("clients", "edit") && <><button onClick={() => setForm({ ...c, Password: "" })} className="p-2 rounded-lg hover:bg-slate-100"><Pencil className="w-4 h-4" /></button>
              <button onClick={async () => { if (window.confirm("Remove client login?")) { await del(`/clients/${c._id}`); load(); } }} className="p-2 rounded-lg hover:bg-rose-50 text-rose-500"><Trash2 className="w-4 h-4" /></button></>}
          </div>
        ))}
      </div>
      <Modal open={!!form} onClose={() => setForm(null)} title={form?._id ? "Edit client" : "Add client"} width="max-w-lg" footer={<><Btn variant="light" onClick={() => setForm(null)}>Cancel</Btn><Btn onClick={save}>Save</Btn></>}>
        {form && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Name"><input className={inputCls} value={form.Name} onChange={(e) => setForm({ ...form, Name: e.target.value })} /></Field>
              <Field label="Company"><input className={inputCls} value={form.Company || ""} onChange={(e) => setForm({ ...form, Company: e.target.value })} /></Field>
            </div>
            <Field label="Login email"><input type="email" className={inputCls} value={form.Email} onChange={(e) => setForm({ ...form, Email: e.target.value })} /></Field>
            <Field label={form._id ? "New password (leave empty to keep)" : "Password"} hint="8+ characters with letters and a number"><input className={inputCls} value={form.Password} onChange={(e) => setForm({ ...form, Password: e.target.value })} /></Field>
            <Field label="Projects they can see">
              <div className="max-h-48 overflow-y-auto space-y-1 p-2 rounded-xl ring-1 ring-slate-200">
                {projects.map((p) => { const ids = form.Projects.map((x) => x._id || x); const on = ids.includes(p._id); return (
                  <label key={p._id} className="flex items-center gap-2 text-sm px-2 py-1 rounded hover:bg-slate-50"><input type="checkbox" checked={on} onChange={() => setForm({ ...form, Projects: on ? ids.filter((x) => x !== p._id) : [...ids, p._id] })} /><span className="w-2 h-2 rounded-full" style={{ background: p.Color }} />{p.Code} · {p.Name}</label>
                ); })}
              </div>
            </Field>
            <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.Status === "Active"} onChange={(e) => setForm({ ...form, Status: e.target.checked ? "Active" : "Inactive" })} /> Login active</label>
          </div>
        )}
      </Modal>
    </div>
  );
}
