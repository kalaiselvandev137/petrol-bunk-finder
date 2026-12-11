import React, { useEffect, useState } from "react";
import { Calendar, ChevronLeft, ChevronRight, Plus, Video, MapPin, Trash2, ExternalLink } from "lucide-react";
import toast from "react-hot-toast";
import { get, post, put, del } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { orgApi } from "../../../shared/services/apiv2/api";
import { PageHeader, Btn, Modal, Field, inputCls, PeoplePicker, Avatar, fullName } from "../common/ui";

const pad = (n) => String(n).padStart(2, "0");
const localInput = (d) => { const x = new Date(d); return `${x.getFullYear()}-${pad(x.getMonth() + 1)}-${pad(x.getDate())}T${pad(x.getHours())}:${pad(x.getMinutes())}`; };
const t = (d) => new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit" });
const same = (a, b) => new Date(a).toDateString() === new Date(b).toDateString();

export default function CalendarPage() {
  const [month, setMonth] = useState(new Date().toLocaleDateString("en-CA").slice(0, 7));
  const [data, setData] = useState({ meetings: [], leaves: [], holidays: [], tasks: [] });
  const [people, setPeople] = useState([]);
  const [form, setForm] = useState(null);
  const [day, setDay] = useState(new Date());
  const load = () => get("/calendar", { month }).then(setData);
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [month]);
  useEffect(() => { orgApi.people().then((r) => setPeople(r.people)); }, []);

  const [y, m] = month.split("-").map(Number);
  const first = new Date(y, m - 1, 1);
  const offset = (first.getDay() + 6) % 7;
  const days = new Date(y, m, 0).getDate();
  const shift = (n) => { const x = new Date(y, m - 1 + n, 1); setMonth(`${x.getFullYear()}-${pad(x.getMonth() + 1)}`); };
  const on = (d) => ({
    meetings: data.meetings.filter((x) => same(x.Start, d)),
    holidays: data.holidays.filter((x) => same(x.Date, d)),
    leaves: data.leaves.filter((l) => { const a = new Date(l.From); a.setHours(0, 0, 0, 0); const b = new Date(l.To); b.setHours(23, 59, 59); return d >= a && d <= b; }),
    tasks: data.tasks.filter((x) => same(x.DueDate, d)),
  });
  const save = async () => { try { await (form._id ? put(`/meetings/${form._id}`, form) : post("/meetings", form)); toast.success("Meeting saved · invites sent"); setForm(null); load(); } catch (e) { toast.error(errMsg(e)); } };
  const newMeeting = (d = new Date()) => { const s = new Date(d); s.setHours(Math.max(10, new Date().getHours() + 1), 0, 0, 0); setForm({ Title: "", Agenda: "", Start: localInput(s), End: localInput(new Date(s.getTime() + 30 * 60000)), Attendees: [], Location: "", Online: true }); };
  const sel = on(day);

  return (
    <div className="space-y-6">
      <PageHeader icon={Calendar} title="Calendar" subtitle="Meetings, leave, holidays and your task deadlines" actions={<Btn icon={Plus} onClick={() => newMeeting(day)}>New meeting</Btn>} />
      <div className="grid grid-cols-1 xl:grid-cols-[1fr_340px] gap-6">
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-5">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-lg font-semibold text-slate-900">{first.toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</h2>
            <div className="flex gap-1"><button onClick={() => shift(-1)} className="p-2 rounded-xl hover:bg-slate-100"><ChevronLeft className="w-4 h-4" /></button><button onClick={() => { setMonth(new Date().toLocaleDateString("en-CA").slice(0, 7)); setDay(new Date()); }} className="px-3 text-sm rounded-xl hover:bg-slate-100">Today</button><button onClick={() => shift(1)} className="p-2 rounded-xl hover:bg-slate-100"><ChevronRight className="w-4 h-4" /></button></div>
          </div>
          <div className="grid grid-cols-7 gap-1.5 text-xs">
            {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d) => <div key={d} className="text-center text-slate-400 font-medium pb-1">{d}</div>)}
            {Array.from({ length: offset }).map((_, i) => <div key={`e${i}`} />)}
            {Array.from({ length: days }, (_, i) => {
              const d = new Date(y, m - 1, i + 1);
              const e = on(d);
              const isToday = same(d, new Date()), isSel = same(d, day);
              return (
                <button key={i} onClick={() => setDay(d)} onDoubleClick={() => newMeeting(d)} className={`min-h-[92px] rounded-xl p-1.5 text-left flex flex-col gap-0.5 ring-1 transition-colors ${isSel ? "ring-2 ring-indigo-500" : "ring-slate-100 hover:ring-slate-300"} ${d.getDay() === 0 ? "bg-slate-50" : "bg-white"}`}>
                  <span className={`w-6 h-6 rounded-full flex items-center justify-center font-semibold ${isToday ? "bg-indigo-600 text-white" : "text-slate-700"}`}>{i + 1}</span>
                  {e.holidays.map((h) => <span key={h._id} className="truncate px-1 rounded bg-rose-50 text-rose-700">{h.Name}</span>)}
                  {e.meetings.slice(0, 2).map((x) => <span key={x._id} className="truncate px-1 rounded bg-indigo-50 text-indigo-700">{t(x.Start)} {x.Title}</span>)}
                  {e.tasks.slice(0, 1).map((x) => <span key={x._id} className="truncate px-1 rounded bg-amber-50 text-amber-700">⏰ {x.Key}</span>)}
                  {e.leaves.length > 0 && <span className="truncate px-1 rounded bg-sky-50 text-sky-700">{e.leaves.length} on leave</span>}
                  {e.meetings.length + e.tasks.length > 3 && <span className="text-slate-400">+ more</span>}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-slate-400 mt-3">Tip: double-click a day to schedule a meeting.</p>
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-5 h-fit space-y-4">
          <h3 className="font-semibold text-slate-900">{day.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" })}</h3>
          {sel.holidays.map((h) => <p key={h._id} className="text-sm px-3 py-2 rounded-xl bg-rose-50 text-rose-700">🎉 {h.Name}</p>)}
          {sel.meetings.map((x) => (
            <div key={x._id} className="p-3 rounded-xl ring-1 ring-slate-200">
              <div className="flex items-start gap-2">
                <div className="flex-1"><p className="font-medium text-slate-900">{x.Title}</p><p className="text-xs text-slate-500">{t(x.Start)} – {t(x.End)} · {x.CreatedBy?.Name}</p></div>
                <button onClick={() => setForm({ ...x, Start: localInput(x.Start), End: localInput(x.End), Attendees: x.Attendees.map((a) => a._id) })} className="text-xs text-indigo-600">Edit</button>
              </div>
              {x.Agenda && <p className="text-sm text-slate-600 mt-1">{x.Agenda}</p>}
              <div className="flex -space-x-1.5 mt-2">{x.Attendees.slice(0, 8).map((a) => <Avatar key={a._id} person={a} size={24} ring="#fff" />)}</div>
              <div className="flex gap-2 mt-2">
                {x.Link && <a href={x.Link} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-sm font-medium px-3 py-1.5 rounded-lg bg-indigo-600 text-white"><Video className="w-4 h-4" /> Join</a>}
                {x.Location && <span className="inline-flex items-center gap-1 text-sm text-slate-600"><MapPin className="w-4 h-4" />{x.Location}</span>}
              </div>
            </div>
          ))}
          {sel.tasks.map((x) => <a key={x._id} href={`/dashboard/projects/${x.Project?._id}?task=${x._id}`} className="block text-sm px-3 py-2 rounded-xl bg-amber-50 text-amber-800">⏰ {x.Key} {x.Title} is due</a>)}
          {sel.leaves.length > 0 && <div><p className="text-xs font-medium text-slate-500 mb-1">On leave</p>{sel.leaves.map((l) => <p key={l._id} className="text-sm text-slate-700">{fullName(l.Employee)}</p>)}</div>}
          {!sel.holidays.length && !sel.meetings.length && !sel.tasks.length && !sel.leaves.length && <p className="text-sm text-slate-400">Nothing scheduled.</p>}
        </div>
      </div>
      <Modal open={!!form} onClose={() => setForm(null)} title={form?._id ? "Edit meeting" : "New meeting"} footer={<>
        {form?._id && <Btn variant="light" icon={Trash2} onClick={async () => { if (window.confirm("Cancel this meeting?")) { await del(`/meetings/${form._id}`); setForm(null); load(); } }}>Cancel meeting</Btn>}
        <Btn onClick={save}>{form?._id ? "Save" : "Send invites"}</Btn></>}>
        {form && (
          <div className="space-y-4">
            <Field label="Title"><input className={inputCls} value={form.Title} onChange={(e) => setForm({ ...form, Title: e.target.value })} placeholder="Sprint planning" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Starts"><input type="datetime-local" className={inputCls} value={form.Start} onChange={(e) => setForm({ ...form, Start: e.target.value })} /></Field>
              <Field label="Ends"><input type="datetime-local" className={inputCls} value={form.End} onChange={(e) => setForm({ ...form, End: e.target.value })} /></Field>
            </div>
            <Field label="People"><PeoplePicker multiple people={people} value={form.Attendees} onChange={(v) => setForm({ ...form, Attendees: v })} placeholder="Invite people" /></Field>
            <Field label="Agenda"><textarea rows={3} className={inputCls} value={form.Agenda || ""} onChange={(e) => setForm({ ...form, Agenda: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Room / place"><input className={inputCls} value={form.Location || ""} onChange={(e) => setForm({ ...form, Location: e.target.value })} /></Field>
              <Field label="Video link" hint="Empty = free Jitsi room"><input className={inputCls} value={form.Link || ""} onChange={(e) => setForm({ ...form, Link: e.target.value })} placeholder="Google Meet / Zoom / auto" /></Field>
            </div>
            {form.Link && <a href={form.Link} target="_blank" rel="noreferrer" className="text-sm text-indigo-600 inline-flex items-center gap-1">Open link <ExternalLink className="w-3 h-3" /></a>}
          </div>
        )}
      </Modal>
    </div>
  );
}
