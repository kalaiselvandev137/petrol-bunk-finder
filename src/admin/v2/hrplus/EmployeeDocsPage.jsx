import React, { useEffect, useRef, useState } from "react";
import { FileText, Upload, Download, Trash2, ShieldCheck, AlertTriangle, Pencil } from "lucide-react";
import toast from "react-hot-toast";
import { get, put, del, upload, download } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { orgApi } from "../../../shared/services/apiv2/api";
import { useAccess } from "../../../shared/context/AccessContext";
import LookupSelect from "../../shared/utils/LookupSelect";
import { PageHeader, Btn, Modal, Field, inputCls, Empty, Avatar, fullName, fmtDate, toInputDate, PeoplePicker } from "../common/ui";

const daysLeft = (d) => (d ? Math.ceil((new Date(d) - Date.now()) / 864e5) : null);
const ExpiryChip = ({ d }) => {
  const n = daysLeft(d);
  if (n == null) return <span className="text-xs text-slate-400">No expiry</span>;
  const c = n < 0 ? "bg-rose-50 text-rose-700" : n <= 30 ? "bg-amber-50 text-amber-700" : "bg-slate-100 text-slate-600";
  return <span className={`text-xs px-2 py-0.5 rounded-full ${c}`}>{n < 0 ? `Expired ${fmtDate(d)}` : `Expires ${fmtDate(d)}`}</span>;
};

export default function EmployeeDocsPage() {
  const { can, user } = useAccess();
  const hr = can("employee_docs", "view_all");
  const [employee, setEmployee] = useState("");
  const [people, setPeople] = useState([]);
  const [docs, setDocs] = useState([]);
  const [expiring, setExpiring] = useState([]);
  const [form, setForm] = useState(null);
  const [edit, setEdit] = useState(null);
  const fileRef = useRef(null);
  const target = employee || user?._id || user?.id;

  const load = () => {
    get("/employee-docs", employee ? { employee } : {}).then((r) => setDocs(r.docs)).catch(() => setDocs([]));
    if (hr) get("/employee-docs", { expiring: 45 }).then((r) => setExpiring(r.docs)).catch(() => {});
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [employee]);
  useEffect(() => { if (hr || can("employee_docs", "create")) orgApi.people().then((r) => setPeople(r.people)); /* eslint-disable-next-line */ }, []);

  const send = async () => {
    if (!form.file) return toast.error("Choose a file");
    try { await upload("/employee-docs", { Type: form.Type, Number: form.Number, Expiry: form.Expiry, Employee: employee || undefined }, "file", form.file); toast.success("Uploaded"); setForm(null); load(); }
    catch (e) { toast.error(errMsg(e)); }
  };
  const saveEdit = async () => { try { await put(`/employee-docs/${edit._id}`, edit); toast.success("Saved"); setEdit(null); load(); } catch (e) { toast.error(errMsg(e)); } };

  return (
    <div className="space-y-6">
      <PageHeader icon={FileText} title="Documents" subtitle={hr ? "ID proofs, letters and certificates — with expiry reminders" : "Your ID proofs, letters and certificates"}
        actions={<Btn icon={Upload} onClick={() => setForm({ Type: "Aadhaar", Number: "", Expiry: "", file: null })}>Upload document</Btn>} />
      {hr && (
        <div className="grid grid-cols-1 xl:grid-cols-[1fr_360px] gap-6">
          <Field label="Viewing documents of"><PeoplePicker people={people} value={employee} onChange={setEmployee} placeholder="Me" /></Field>
        </div>
      )}
      {hr && expiring.length > 0 && (
        <div className="bg-amber-50 ring-1 ring-amber-200 rounded-2xl p-4">
          <p className="font-semibold text-amber-800 flex items-center gap-2"><AlertTriangle className="w-4 h-4" /> Expiring in the next 45 days</p>
          <div className="mt-2 flex flex-wrap gap-2">{expiring.map((d) => <button key={d._id} onClick={() => setEmployee(d.Employee?._id)} className="text-sm px-3 py-1.5 rounded-full bg-white ring-1 ring-amber-200">{fullName(d.Employee)} · {d.Type} · {fmtDate(d.Expiry)}</button>)}</div>
        </div>
      )}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm divide-y divide-slate-100">
        {!docs.length ? <Empty icon={FileText} title="No documents yet" /> : docs.map((d) => (
          <div key={d._id} className="flex items-center gap-4 px-5 py-3.5">
            <span className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center"><FileText className="w-5 h-5" /></span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900 flex items-center gap-2">{d.Type}{d.Number && <span className="text-slate-400 font-normal">· {d.Number}</span>}{d.Verified && <ShieldCheck className="w-4 h-4 text-emerald-600" title="Verified by HR" />}</p>
              <p className="text-xs text-slate-500 truncate">{d.Name} · uploaded {fmtDate(d.createdAt)} by {d.UploadedBy?.Name}</p>
            </div>
            <ExpiryChip d={d.Expiry} />
            <button onClick={() => download(`/employee-docs/${d._id}/download`, d.Name)} className="p-2 rounded-lg hover:bg-slate-100"><Download className="w-4 h-4" /></button>
            <button onClick={() => setEdit({ ...d, Expiry: toInputDate(d.Expiry) })} className="p-2 rounded-lg hover:bg-slate-100"><Pencil className="w-4 h-4" /></button>
            <button onClick={async () => { if (window.confirm("Delete this document?")) { try { await del(`/employee-docs/${d._id}`); load(); } catch (e) { toast.error(errMsg(e)); } } }} className="p-2 rounded-lg hover:bg-rose-50 text-rose-500"><Trash2 className="w-4 h-4" /></button>
          </div>
        ))}
      </div>
      <Modal open={!!form} onClose={() => setForm(null)} title="Upload document" width="max-w-md" footer={<><Btn variant="light" onClick={() => setForm(null)}>Cancel</Btn><Btn onClick={send}>Upload</Btn></>}>
        {form && (
          <div className="space-y-4">
            {employee && <p className="text-sm text-slate-600">For: <b>{fullName(people.find((p) => p._id === employee))}</b></p>}
            <Field label="Type"><LookupSelect category="emp_doc_type" value={form.Type} onChange={(e) => setForm({ ...form, Type: e.target.value })} /></Field>
            <Field label="Document number"><input className={inputCls} value={form.Number} onChange={(e) => setForm({ ...form, Number: e.target.value })} /></Field>
            <Field label="Expiry date" hint="We remind 30, 7 and 1 day before"><input type="date" className={inputCls} value={form.Expiry} onChange={(e) => setForm({ ...form, Expiry: e.target.value })} /></Field>
            <input ref={fileRef} type="file" onChange={(e) => setForm({ ...form, file: e.target.files[0] })} className="text-sm" />
          </div>
        )}
      </Modal>
      <Modal open={!!edit} onClose={() => setEdit(null)} title="Edit document" width="max-w-md" footer={<><Btn variant="light" onClick={() => setEdit(null)}>Cancel</Btn><Btn onClick={saveEdit}>Save</Btn></>}>
        {edit && (
          <div className="space-y-4">
            <Field label="Type"><LookupSelect category="emp_doc_type" value={edit.Type} onChange={(e) => setEdit({ ...edit, Type: e.target.value })} /></Field>
            <Field label="Number"><input className={inputCls} value={edit.Number || ""} onChange={(e) => setEdit({ ...edit, Number: e.target.value })} /></Field>
            <Field label="Expiry"><input type="date" className={inputCls} value={edit.Expiry || ""} onChange={(e) => setEdit({ ...edit, Expiry: e.target.value })} /></Field>
            {can("employee_docs", "create") && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={!!edit.Verified} onChange={(e) => setEdit({ ...edit, Verified: e.target.checked })} /> Verified by HR</label>}
          </div>
        )}
      </Modal>
    </div>
  );
}
