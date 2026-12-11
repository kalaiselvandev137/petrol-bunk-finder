import React, { useEffect, useState } from "react";
import { Zap, Plus, Trash2, Play, Power } from "lucide-react";
import toast from "react-hot-toast";
import { get, post, del } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { rbacApi } from "../../../shared/services/apiv2/api";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, Modal, Field, inputCls, Empty, timeAgo } from "../common/ui";

const ACTIONS = { notify_owner: "Notify the person responsible", notify_lead: "Notify their manager", notify_hr: "Notify HR", notify_role: "Notify everyone with a role", email: "Send an email" };
const NEEDS_DAYS = ["task_overdue", "review_pending", "leave_pending", "doc_expiring"];

export default function AutomationPage() {
  const { can } = useAccess();
  const [rules, setRules] = useState([]);
  const [triggers, setTriggers] = useState({});
  const [roles, setRoles] = useState([]);
  const [form, setForm] = useState(null);
  const load = () => get("/automation").then((r) => { setRules(r.rules); setTriggers(r.triggers); });
  useEffect(() => { load(); rbacApi.roleOptions().then((r) => setRoles(r.roles)); }, []);
  const save = async (r = form) => { try { await post("/automation", r); toast.success("Rule saved"); setForm(null); load(); } catch (e) { toast.error(errMsg(e)); } };
  const edit = can("automation", "edit");
  return (
    <div className="space-y-6">
      <PageHeader icon={Zap} title="Automation" subtitle="When something happens, notify the right people automatically (checked every 10 minutes)"
        actions={edit && <><Btn variant="light" icon={Play} onClick={async () => { const r = await post("/automation/run"); toast.success(r.message); load(); }}>Run now</Btn><Btn icon={Plus} onClick={() => setForm({ Name: "", Trigger: "task_overdue", Params: { days: 2 }, Action: "notify_lead", Target: "", Enabled: true })}>New rule</Btn></>} />
      {!rules.length ? <div className="bg-white border border-slate-200/80 rounded-2xl"><Empty icon={Zap} title="No rules yet" text="Example: when a task is overdue for 2 days, notify the team lead." /></div> : (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          {rules.map((r) => (
            <div key={r._id} className={`bg-white border border-slate-200/80 rounded-2xl shadow-sm p-5 ${r.Enabled ? "" : "opacity-60"}`}>
              <div className="flex items-start gap-3">
                <span className="w-10 h-10 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center"><Zap className="w-5 h-5" /></span>
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-slate-900">{r.Name || triggers[r.Trigger]}</p>
                  <p className="text-sm text-slate-600 mt-1"><b>When</b> {(triggers[r.Trigger] || r.Trigger).replace("N", r.Params?.days ?? r.Params?.minutes ?? "N")} <b>→</b> {ACTIONS[r.Action]}{r.Target ? ` (${r.Target})` : ""}</p>
                  <p className="text-xs text-slate-400 mt-1">Fired {r.FiredCount || 0} times{r.LastRunAt ? ` · checked ${timeAgo(r.LastRunAt)}` : ""}</p>
                </div>
                {edit && <><button onClick={() => save({ ...r, Enabled: !r.Enabled })} className={`p-2 rounded-lg ${r.Enabled ? "text-emerald-600" : "text-slate-400"}`} title={r.Enabled ? "Turn off" : "Turn on"}><Power className="w-4 h-4" /></button>
                  <button onClick={() => setForm({ ...r })} className="text-sm text-indigo-600">Edit</button>
                  <button onClick={async () => { await del(`/automation/${r._id}`); load(); }} className="p-2 text-rose-500"><Trash2 className="w-4 h-4" /></button></>}
              </div>
            </div>
          ))}
        </div>
      )}
      <Modal open={!!form} onClose={() => setForm(null)} title="Automation rule" width="max-w-md" footer={<><Btn variant="light" onClick={() => setForm(null)}>Cancel</Btn><Btn onClick={() => save()}>Save</Btn></>}>
        {form && (
          <div className="space-y-4">
            <Field label="Name"><input className={inputCls} value={form.Name} onChange={(e) => setForm({ ...form, Name: e.target.value })} placeholder="Escalate overdue tasks" /></Field>
            <Field label="When"><select className={inputCls} value={form.Trigger} onChange={(e) => setForm({ ...form, Trigger: e.target.value })}>{Object.entries(triggers).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            {NEEDS_DAYS.includes(form.Trigger) && <Field label="N (days)"><input type="number" min={0} className={inputCls} value={form.Params?.days ?? 1} onChange={(e) => setForm({ ...form, Params: { ...form.Params, days: Number(e.target.value) } })} /></Field>}
            {form.Trigger === "not_checked_in" && <Field label="N (minutes after shift start)"><input type="number" min={0} className={inputCls} value={form.Params?.minutes ?? 30} onChange={(e) => setForm({ ...form, Params: { minutes: Number(e.target.value) } })} /></Field>}
            <Field label="Then"><select className={inputCls} value={form.Action} onChange={(e) => setForm({ ...form, Action: e.target.value, Target: "" })}>{Object.entries(ACTIONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            {form.Action === "notify_role" && <Field label="Role"><select className={inputCls} value={form.Target} onChange={(e) => setForm({ ...form, Target: e.target.value })}><option value="">Select</option>{roles.map((r) => <option key={r.Key} value={r.Key}>{r.Name}</option>)}</select></Field>}
            {form.Action === "email" && <Field label="Email address"><input className={inputCls} value={form.Target} onChange={(e) => setForm({ ...form, Target: e.target.value })} /></Field>}
            <p className="text-xs text-slate-500">Each item is notified at most once per day per rule.</p>
          </div>
        )}
      </Modal>
    </div>
  );
}
