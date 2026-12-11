import React, { useEffect, useState } from "react";
import { Plug, MessageCircle, Send, GitBranch, Video } from "lucide-react";
import toast from "react-hot-toast";
import { get, put, post } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, Field, inputCls, Spinner, timeAgo } from "../common/ui";

const PROVIDERS = { none: "Not connected", webhook: "Generic webhook (any provider / your server)", twilio: "Twilio (SMS or WhatsApp)", msg91: "MSG91 (Flow / template)", interakt: "Interakt (WhatsApp template)" };

export default function IntegrationsPage() {
  const { can } = useAccess();
  const [s, setS] = useState(null);
  const [logs, setLogs] = useState([]);
  const [test, setTest] = useState("");
  const load = () => get("/integrations/messaging").then((r) => { setS(r.settings); setLogs(r.logs); });
  useEffect(() => { load(); }, []);
  if (!s) return <Spinner />;
  const edit = can("integrations", "edit");
  const F = (k, l, hint, props = {}) => <Field label={l} hint={hint}><input className={inputCls} value={s[k] || ""} disabled={!edit} onChange={(e) => setS({ ...s, [k]: e.target.value })} {...props} /></Field>;
  return (
    <div className="space-y-6 max-w-4xl">
      <PageHeader icon={Plug} title="Integrations" subtitle="WhatsApp / SMS, Git and video calls" />
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-6 space-y-4">
        <h3 className="font-semibold text-slate-900 flex items-center gap-2"><MessageCircle className="w-4 h-4 text-emerald-600" /> WhatsApp / SMS</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Field label="Provider"><select className={inputCls} disabled={!edit} value={s.Provider} onChange={(e) => setS({ ...s, Provider: e.target.value })}>{Object.entries(PROVIDERS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
          <Field label="Channel"><select className={inputCls} disabled={!edit} value={s.Channel} onChange={(e) => setS({ ...s, Channel: e.target.value })}><option value="whatsapp">WhatsApp</option><option value="sms">SMS</option></select></Field>
          {s.Provider === "webhook" && F("WebhookUrl", "Webhook URL", "We POST { to, channel, text, vars } as JSON")}
          {["twilio", "msg91", "interakt"].includes(s.Provider) && F("ApiKey", s.Provider === "twilio" ? "Auth token" : "API key", "Stored on the server, never shown again", { type: "password" })}
          {s.Provider === "twilio" && F("AccountSid", "Account SID")}
          {s.Provider === "twilio" && F("Sender", "From number", "e.g. +14155238886 (WhatsApp sandbox) or your SMS number")}
          {["msg91", "interakt"].includes(s.Provider) && F("TemplateId", s.Provider === "msg91" ? "Flow / template ID" : "Template name", "Variables: name, amount, dpd")}
        </div>
        {F("ReminderTemplate", "Reminder text", "Used for SMS / webhook / Twilio. {name} {amount} {dpd} are filled in")}
        {edit && <div className="flex flex-wrap gap-2"><Btn onClick={async () => { try { await put("/integrations/messaging", s); toast.success("Saved"); load(); } catch (e) { toast.error(errMsg(e)); } }}>Save</Btn>
          <input className={`${inputCls} w-48`} placeholder="Test mobile" value={test} onChange={(e) => setTest(e.target.value)} />
          <Btn variant="light" icon={Send} onClick={async () => { try { const r = await post("/integrations/messaging/test", { to: test }); toast.success(r.message); load(); } catch (e) { toast.error(errMsg(e)); load(); } }}>Send test</Btn></div>}
        {logs.length > 0 && (
          <div className="pt-2"><p className="text-sm font-medium text-slate-700 mb-2">Recent messages</p>
            <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 text-sm">{logs.map((l) => <div key={l._id} className="flex gap-3 py-1.5"><span className={`w-16 text-xs font-semibold ${l.Status === "sent" ? "text-emerald-600" : "text-rose-600"}`}>{l.Status}</span><span className="w-28">{l.To}</span><span className="flex-1 truncate text-slate-500">{l.Error || l.Body}</span><span className="text-xs text-slate-400">{timeAgo(l.createdAt)}</span></div>)}</div>
          </div>
        )}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-6"><h3 className="font-semibold text-slate-900 flex items-center gap-2"><GitBranch className="w-4 h-4" /> GitHub / GitLab</h3><p className="text-sm text-slate-500 mt-2">Per project: open a project → Releases tab → “Show webhook URL” and paste it in the repository's webhook settings.</p></div>
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-6"><h3 className="font-semibold text-slate-900 flex items-center gap-2"><Video className="w-4 h-4" /> Voice & video calls</h3><p className="text-sm text-slate-500 mt-2">Calls and meetings use free Jitsi Meet rooms — no setup. You can paste a Google Meet / Zoom link on any meeting instead.</p></div>
      </div>
    </div>
  );
}
