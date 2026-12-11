import React, { useEffect, useState } from "react";
import { ClipboardList, Plus, Trash2, CheckCircle2, Circle, Pencil, LogIn, LogOut } from "lucide-react";
import toast from "react-hot-toast";
import { get, post, put, del } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { orgApi } from "../../../shared/services/apiv2/api";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, Modal, Field, inputCls, Empty, Avatar, fullName, PeoplePicker, fmtDate } from "../common/ui";

const OWNERS = ["HR", "IT", "Manager", "Employee", "Accounts"];

export default function ChecklistsPage() {
  const { can } = useAccess();
  const hr = can("checklists", "edit");
  const [lists, setLists] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [people, setPeople] = useState([]);
  const [start, setStart] = useState(null);
  const [tpl, setTpl] = useState(null);
  const [status, setStatus] = useState("Open");
  const load = () => {
    get("/checklists", { status: status || undefined }).then((r) => setLists(r.checklists));
    get("/checklists/templates").then((r) => setTemplates(r.templates));
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [status]);
  useEffect(() => { if (hr) orgApi.people().then((r) => setPeople(r.people)); }, [hr]);

  const toggle = async (c, item) => { try { const r = await put(`/checklists/${c._id}/items/${item._id}`, {}); setLists((l) => l.map((x) => (x._id === c._id ? { ...x, ...r.checklist, Employee: x.Employee } : x))); } catch (e) { toast.error(errMsg(e)); } };
  const begin = async () => { try { await post("/checklists", start); toast.success("Checklist started"); setStart(null); load(); } catch (e) { toast.error(errMsg(e)); } };
  const saveTpl = async () => { try { await (tpl._id ? put(`/checklists/templates/${tpl._id}`, tpl) : post("/checklists/templates", tpl)); toast.success("Template saved"); setTpl(null); load(); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <div className="space-y-6">
      <PageHeader icon={ClipboardList} title="Onboarding & Exit" subtitle="Step-by-step checklists for joiners and leavers"
        actions={hr && <><Btn variant="light" icon={Pencil} onClick={() => setTpl({ Name: "", Kind: "onboarding", Items: [{ Title: "", Owner: "HR" }] })}>New template</Btn><Btn icon={Plus} onClick={() => setStart({ employee: "", template: templates[0]?._id, DueDate: "" })}>Start checklist</Btn></>} />
      <div className="flex gap-2">{[["Open", "In progress"], ["Completed", "Completed"], ["", "All"]].map(([v, l]) => <button key={l} onClick={() => setStatus(v)} className={`px-3.5 py-1.5 rounded-full text-sm ${status === v ? "bg-indigo-600 text-white" : "bg-white ring-1 ring-slate-200 text-slate-600"}`}>{l}</button>)}</div>
      {!lists.length ? <div className="bg-white border border-slate-200/80 rounded-2xl"><Empty icon={ClipboardList} title="Nothing here" text={hr ? "Start a checklist when someone joins or leaves." : "You have no checklist right now."} /></div> : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {lists.map((c) => {
            const done = c.Items.filter((i) => i.Done).length;
            return (
              <div key={c._id} className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-5">
                <div className="flex items-center gap-3">
                  <Avatar person={c.Employee} size={40} />
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-slate-900 truncate">{fullName(c.Employee)}</p>
                    <p className="text-xs text-slate-500 flex items-center gap-1">{c.Kind === "exit" ? <LogOut className="w-3 h-3" /> : <LogIn className="w-3 h-3" />}{c.Name}{c.DueDate ? ` · due ${fmtDate(c.DueDate)}` : ""}</p>
                  </div>
                  <span className="text-sm font-semibold text-slate-700">{done}/{c.Items.length}</span>
                  {hr && <button onClick={async () => { if (window.confirm("Delete checklist?")) { await del(`/checklists/${c._id}`); load(); } }} className="p-1.5 text-rose-500"><Trash2 className="w-4 h-4" /></button>}
                </div>
                <div className="h-1.5 rounded-full bg-slate-100 mt-3 overflow-hidden"><div className="h-full bg-emerald-500" style={{ width: `${(done / c.Items.length) * 100}%` }} /></div>
                <div className="mt-3 space-y-1">
                  {c.Items.map((i) => (
                    <button key={i._id} onClick={() => toggle(c, i)} className="w-full flex items-center gap-3 px-2 py-1.5 rounded-lg hover:bg-slate-50 text-left">
                      {i.Done ? <CheckCircle2 className="w-5 h-5 text-emerald-500 shrink-0" /> : <Circle className="w-5 h-5 text-slate-300 shrink-0" />}
                      <span className={`flex-1 text-sm ${i.Done ? "line-through text-slate-400" : "text-slate-800"}`}>{i.Title}</span>
                      <span className="text-[11px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500">{i.Owner}</span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
      <Modal open={!!start} onClose={() => setStart(null)} title="Start checklist" width="max-w-md" footer={<><Btn variant="light" onClick={() => setStart(null)}>Cancel</Btn><Btn onClick={begin}>Start</Btn></>}>
        {start && (
          <div className="space-y-4">
            <Field label="Employee"><PeoplePicker people={people} value={start.employee} onChange={(v) => setStart({ ...start, employee: v })} /></Field>
            <Field label="Template"><select className={inputCls} value={start.template} onChange={(e) => setStart({ ...start, template: e.target.value })}>{templates.map((t) => <option key={t._id} value={t._id}>{t.Kind === "exit" ? "Exit" : "Onboarding"} · {t.Name}</option>)}</select></Field>
            <Field label="Complete by"><input type="date" className={inputCls} value={start.DueDate} onChange={(e) => setStart({ ...start, DueDate: e.target.value })} /></Field>
          </div>
        )}
      </Modal>
      <Modal open={!!tpl} onClose={() => setTpl(null)} title="Checklist template" footer={<><Btn variant="light" onClick={() => setTpl(null)}>Cancel</Btn><Btn onClick={saveTpl}>Save</Btn></>}>
        {tpl && (
          <div className="space-y-4">
            {templates.length > 0 && <Field label="Edit existing"><select className={inputCls} value={tpl._id || ""} onChange={(e) => setTpl(templates.find((t) => t._id === e.target.value) || { Name: "", Kind: "onboarding", Items: [] })}><option value="">— New template —</option>{templates.map((t) => <option key={t._id} value={t._id}>{t.Name}</option>)}</select></Field>}
            <div className="grid grid-cols-2 gap-3">
              <Field label="Name"><input className={inputCls} value={tpl.Name} onChange={(e) => setTpl({ ...tpl, Name: e.target.value })} /></Field>
              <Field label="Kind"><select className={inputCls} value={tpl.Kind} onChange={(e) => setTpl({ ...tpl, Kind: e.target.value })}><option value="onboarding">Onboarding</option><option value="exit">Exit</option></select></Field>
            </div>
            {tpl.Items.map((it, i) => (
              <div key={i} className="flex gap-2">
                <input className={inputCls} value={it.Title} placeholder="Step" onChange={(e) => setTpl({ ...tpl, Items: tpl.Items.map((x, j) => (j === i ? { ...x, Title: e.target.value } : x)) })} />
                <select className={`${inputCls} w-36`} value={it.Owner} onChange={(e) => setTpl({ ...tpl, Items: tpl.Items.map((x, j) => (j === i ? { ...x, Owner: e.target.value } : x)) })}>{OWNERS.map((o) => <option key={o}>{o}</option>)}</select>
                <button onClick={() => setTpl({ ...tpl, Items: tpl.Items.filter((_, j) => j !== i) })} className="p-2 text-rose-500"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
            <button onClick={() => setTpl({ ...tpl, Items: [...tpl.Items, { Title: "", Owner: "HR" }] })} className="text-sm text-indigo-600"><Plus className="w-3.5 h-3.5 inline" /> Add step</button>
            {tpl._id && <button onClick={async () => { await del(`/checklists/templates/${tpl._id}`); setTpl(null); load(); }} className="block text-sm text-rose-600">Delete template</button>}
          </div>
        )}
      </Modal>
    </div>
  );
}
