import React, { useEffect, useState } from "react";
import { FileSpreadsheet, Download, Plus, Trash2, Send, Mail } from "lucide-react";
import toast from "react-hot-toast";
import { get, post, del, download } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, Modal, Field, inputCls, Empty, fmtDate } from "../common/ui";

const WEEK = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];

export default function ReportsPage() {
  const { can } = useAccess();
  const [entities, setEntities] = useState([]);
  const [month, setMonth] = useState(new Date().toLocaleDateString("en-CA").slice(0, 7));
  const [schedules, setSchedules] = useState([]);
  const [form, setForm] = useState(null);
  const load = () => { get("/exports").then((r) => setEntities(r.entities)); if (can("reports", "view")) get("/reports/schedules").then((r) => setSchedules(r.schedules)); };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);
  const save = async () => { try { await post("/reports/schedules", form); toast.success("Schedule saved"); setForm(null); load(); } catch (e) { toast.error(errMsg(e)); } };
  const label = (k) => entities.find((e) => e.key === k)?.label || k;
  return (
    <div className="space-y-6">
      <PageHeader icon={FileSpreadsheet} title="Reports & Exports" subtitle="Download any list as Excel / CSV, or email it automatically" actions={<input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className={`${inputCls} w-auto`} title="Month for attendance / payroll" />} />
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        {entities.map((e) => (
          <div key={e.key} className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-5">
            <span className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center"><FileSpreadsheet className="w-5 h-5" /></span>
            <p className="font-semibold text-slate-900 mt-3">{e.label}</p>
            <div className="flex gap-2 mt-3">
              <Btn variant="light" icon={Download} onClick={() => download(`/exports/${e.key}`, `${e.key}.xlsx`, { month })}>Excel</Btn>
              <Btn variant="ghost" onClick={() => download(`/exports/${e.key}`, `${e.key}.csv`, { month, format: "csv" })}>CSV</Btn>
            </div>
          </div>
        ))}
      </div>
      {can("reports", "view") && (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h3 className="font-semibold text-slate-900 flex items-center gap-2"><Mail className="w-4 h-4 text-indigo-600" /> Scheduled emails</h3>
            {can("reports", "create") && <Btn icon={Plus} onClick={() => setForm({ Name: "", Entity: entities[0]?.key, Frequency: "weekly", Day: 1, Hour: 9, Recipients: "" })}>New schedule</Btn>}
          </div>
          {!schedules.length ? <Empty icon={Mail} title="No scheduled reports" text="e.g. Attendance every Monday 9 AM to HR." /> : schedules.map((s) => (
            <div key={s._id} className="flex items-center gap-3 px-5 py-3 border-t border-slate-50">
              <div className="flex-1"><p className="font-medium text-slate-900">{s.Name || label(s.Entity)}</p><p className="text-xs text-slate-500">{label(s.Entity)} · {s.Frequency === "daily" ? "every day" : s.Frequency === "weekly" ? `every ${WEEK[s.Day]}` : `day ${s.Day} of each month`} at {s.Hour}:00 · {s.Recipients.join(", ")}{s.LastSentAt ? ` · last sent ${fmtDate(s.LastSentAt)}` : ""}</p></div>
              {can("reports", "create") && <><Btn variant="light" icon={Send} onClick={async () => { try { const r = await post(`/reports/schedules/${s._id}/run`); toast.success(r.message); load(); } catch (e) { toast.error(errMsg(e)); } }}>Send now</Btn>
                <button onClick={async () => { await del(`/reports/schedules/${s._id}`); load(); }} className="p-2 text-rose-500"><Trash2 className="w-4 h-4" /></button></>}
            </div>
          ))}
        </div>
      )}
      <Modal open={!!form} onClose={() => setForm(null)} title="Scheduled report" width="max-w-md" footer={<><Btn variant="light" onClick={() => setForm(null)}>Cancel</Btn><Btn onClick={save}>Save</Btn></>}>
        {form && (
          <div className="space-y-4">
            <Field label="Name"><input className={inputCls} value={form.Name} onChange={(e) => setForm({ ...form, Name: e.target.value })} placeholder="Weekly attendance" /></Field>
            <Field label="Report"><select className={inputCls} value={form.Entity} onChange={(e) => setForm({ ...form, Entity: e.target.value })}>{entities.map((e) => <option key={e.key} value={e.key}>{e.label}</option>)}</select></Field>
            <div className="grid grid-cols-3 gap-3">
              <Field label="How often"><select className={inputCls} value={form.Frequency} onChange={(e) => setForm({ ...form, Frequency: e.target.value })}><option value="daily">Daily</option><option value="weekly">Weekly</option><option value="monthly">Monthly</option></select></Field>
              {form.Frequency === "weekly" && <Field label="Day"><select className={inputCls} value={form.Day} onChange={(e) => setForm({ ...form, Day: Number(e.target.value) })}>{WEEK.map((d, i) => <option key={d} value={i}>{d}</option>)}</select></Field>}
              {form.Frequency === "monthly" && <Field label="Date"><input type="number" min={1} max={28} className={inputCls} value={form.Day} onChange={(e) => setForm({ ...form, Day: Number(e.target.value) })} /></Field>}
              <Field label="Hour (IST)"><input type="number" min={0} max={23} className={inputCls} value={form.Hour} onChange={(e) => setForm({ ...form, Hour: Number(e.target.value) })} /></Field>
            </div>
            <Field label="Email to" hint="Comma separated"><input className={inputCls} value={form.Recipients} onChange={(e) => setForm({ ...form, Recipients: e.target.value })} placeholder="hr@company.com, ceo@company.com" /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
