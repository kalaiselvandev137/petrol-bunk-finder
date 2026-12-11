import React, { useCallback, useEffect, useState } from "react";
import { Award, Heart, Send, Trash2, Trophy, Sparkles, HeartHandshake, Lightbulb, Rocket, Smile } from "lucide-react";
import toast from "react-hot-toast";
import { kudoApi, orgApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, Panel, Spinner, Empty, Avatar, Field, PeoplePicker, inputCls, fullName, timeAgo, confirmAction } from "../common/ui";

const BADGES = {
  "Thank you": { icon: Smile, color: "#0b6477" },
  "Team player": { icon: HeartHandshake, color: "#2563eb" },
  "Problem solver": { icon: Lightbulb, color: "#d97706" },
  "Above and beyond": { icon: Rocket, color: "#7c3aed" },
  "Customer first": { icon: Sparkles, color: "#0f766e" },
};

export default function RecognitionPage() {
  const { can, user } = useAccess();
  const [data, setData] = useState({ kudos: [], top: [], canModerate: false });
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState({ To: "", Badge: "Thank you", Message: "" });
  const [sending, setSending] = useState(false);

  const load = useCallback(async () => {
    try { setData(await kudoApi.list()); } catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); orgApi.people().then((r) => setPeople(r.people || [])).catch(() => {}); }, [load]);

  const send = async () => {
    setSending(true);
    try { await kudoApi.give(form); toast.success("Recognition sent"); setForm({ ...form, To: "", Message: "" }); load(); } catch (e) { toast.error(errMsg(e)); } finally { setSending(false); }
  };
  const like = async (k) => {
    setData((d) => ({ ...d, kudos: d.kudos.map((x) => (x._id === k._id ? { ...x, Liked: !x.Liked, LikeCount: x.LikeCount + (x.Liked ? -1 : 1) } : x)) }));
    try { await kudoApi.like(k._id); } catch (e) { toast.error(errMsg(e)); load(); }
  };
  const remove = async (k) => {
    if (!confirmAction("Remove this recognition?")) return;
    try { await kudoApi.remove(k._id); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const others = people.filter((p) => p._id !== user?._id && p._id !== user?.id);

  return (
    <div className="space-y-4">
      <PageHeader icon={Award} title="Recognition" subtitle="Say thank you to a colleague. Everyone in the company can see it." />
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 space-y-4">
          {can("kudos", "create") && (
            <Panel title="Recognise someone" icon={Award}>
              <div className="space-y-4">
                <Field label="Who?"><PeoplePicker people={others} value={form.To} onChange={(v) => setForm({ ...form, To: v })} placeholder="Choose a colleague" /></Field>
                <div>
                  <p className="text-sm font-medium text-slate-700 mb-2">For being</p>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(BADGES).map(([name, b]) => { const I = b.icon; const on = form.Badge === name; return (
                      <button key={name} type="button" onClick={() => setForm({ ...form, Badge: name })} className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-sm transition-colors ${on ? "font-medium" : "text-slate-600 border-slate-200 hover:bg-slate-50"}`} style={on ? { borderColor: b.color, color: b.color, background: `${b.color}12` } : undefined}><I className="w-4 h-4" />{name}</button>
                    ); })}
                  </div>
                </div>
                <Field label="What did they do?"><textarea rows={2} maxLength={400} className={inputCls} value={form.Message} onChange={(e) => setForm({ ...form, Message: e.target.value })} placeholder="Stayed back to close the month-end DPD upload and helped three of us finish ours." /></Field>
                <div className="flex justify-end"><Btn icon={Send} loading={sending} onClick={send}>Send recognition</Btn></div>
              </div>
            </Panel>
          )}

          {loading ? <Spinner /> : !data.kudos.length ? <Panel><Empty icon={Award} title="No recognition yet" text="Be the first to thank someone." /></Panel> : (
            <div className="space-y-3">
              {data.kudos.map((k) => { const b = BADGES[k.Badge] || BADGES["Thank you"]; const I = b.icon; const mine = String(k.From?._id) === String(user?._id || user?.id); return (
                <div key={k._id} className="bg-white border border-slate-200/80 rounded-xl p-4">
                  <div className="flex items-start gap-3">
                    <Avatar person={k.To} size={40} />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm text-slate-700"><b className="text-slate-900">{fullName(k.To)}</b> <span className="text-slate-500">was recognised by</span> <b className="text-slate-900">{fullName(k.From)}</b></p>
                      <span className="inline-flex items-center gap-1.5 mt-1 text-xs font-medium rounded-md px-2 py-0.5" style={{ color: b.color, background: `${b.color}14` }}><I className="w-3.5 h-3.5" />{k.Badge}</span>
                      <p className="text-slate-800 mt-2 leading-relaxed">{k.Message}</p>
                      <div className="flex items-center gap-3 mt-3 text-xs text-slate-500">
                        <button onClick={() => like(k)} className={`inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-slate-100 ${k.Liked ? "text-rose-600 font-medium" : ""}`}><Heart className={`w-3.5 h-3.5 ${k.Liked ? "fill-rose-500" : ""}`} />{k.LikeCount || 0}</button>
                        <span>{timeAgo(k.createdAt)}</span>
                        {(mine || data.canModerate) && <button onClick={() => remove(k)} className="ml-auto p-1 rounded hover:bg-rose-50 hover:text-rose-600" title="Remove"><Trash2 className="w-3.5 h-3.5" /></button>}
                      </div>
                    </div>
                  </div>
                </div>
              ); })}
            </div>
          )}
        </div>

        <div className="space-y-4">
          <Panel title="Most recognised, last 30 days" icon={Trophy}>
            {!data.top.length ? <p className="text-sm text-slate-500">Nothing yet this month.</p> : (
              <div className="space-y-3">{data.top.map((t, i) => (
                <div key={t.person._id} className="flex items-center gap-3"><span className="w-5 text-sm font-semibold text-slate-400">{i + 1}</span><Avatar person={t.person} size={32} /><div className="flex-1 min-w-0"><p className="text-sm font-medium text-slate-900 truncate">{fullName(t.person)}</p><p className="text-xs text-slate-500 truncate">{t.person.Designation}</p></div><b className="text-sm text-slate-900">{t.count}</b></div>
              ))}</div>
            )}
          </Panel>
          <Panel title="What the badges mean" icon={Sparkles}>
            <div className="space-y-2.5 text-sm">{[["Thank you", "A simple, sincere thanks"], ["Team player", "Helped the team win together"], ["Problem solver", "Fixed something hard"], ["Above and beyond", "Went well past the brief"], ["Customer first", "Made a borrower or dealer's day"]].map(([n, t]) => { const b = BADGES[n]; const I = b.icon; return <div key={n} className="flex items-start gap-2.5"><I className="w-4 h-4 mt-0.5 shrink-0" style={{ color: b.color }} /><span><b className="text-slate-800">{n}</b> <span className="text-slate-500">{t}</span></span></div>; })}</div>
          </Panel>
        </div>
      </div>
    </div>
  );
}
