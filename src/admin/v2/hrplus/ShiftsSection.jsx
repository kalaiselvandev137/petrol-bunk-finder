import React, { useEffect, useState } from "react";
import { Clock, Plus, Pencil, Trash2, Users } from "lucide-react";
import toast from "react-hot-toast";
import { get, post, put, del } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { Btn, Modal, Field, inputCls, PeoplePicker } from "../common/ui";

const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function ShiftsSection({ edit }) {
  const [shifts, setShifts] = useState([]);
  const [people, setPeople] = useState([]);
  const [form, setForm] = useState(null);
  const [assign, setAssign] = useState(null);
  const load = () => { get("/shifts").then((r) => setShifts(r.shifts)); get("/shifts/people").then((r) => setPeople(r.people)).catch(() => {}); };
  useEffect(() => { load(); }, []);
  const save = async () => { try { await (form._id ? put(`/shifts/${form._id}`, form) : post("/shifts", form)); toast.success("Shift saved"); setForm(null); load(); } catch (e) { toast.error(errMsg(e)); } };
  const doAssign = async () => { try { const r = await put("/shifts/assign", { employees: assign.employees, shift: assign.shift._id }); toast.success(r.message); setAssign(null); load(); } catch (e) { toast.error(errMsg(e)); } };
  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-6">
      <div className="flex items-center justify-between">
        <div><h3 className="font-semibold text-slate-900 flex items-center gap-2"><Clock className="w-4 h-4 text-indigo-600" /> Shifts & week-offs</h3><p className="text-sm text-slate-500">People without a shift follow the company shift above. Overtime counts after the shift ends.</p></div>
        {edit && <Btn variant="light" icon={Plus} onClick={() => setForm({ Name: "", Start: "09:30", End: "18:30", GraceMinutes: 15, WeekOffs: [0], OtAfterMinutes: 30, Color: "#6366f1" })}>Add shift</Btn>}
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-3 mt-4">
        {shifts.map((s) => (
          <div key={s._id} className="p-4 rounded-xl ring-1 ring-slate-200">
            <div className="flex items-center gap-2"><span className="w-3 h-3 rounded-full" style={{ background: s.Color }} /><p className="font-semibold text-slate-900 flex-1">{s.Name}</p>
              {edit && <><button onClick={() => setForm({ ...s })} className="p-1 text-slate-400"><Pencil className="w-4 h-4" /></button><button onClick={async () => { if (window.confirm("Delete shift?")) { await del(`/shifts/${s._id}`); load(); } }} className="p-1 text-rose-400"><Trash2 className="w-4 h-4" /></button></>}</div>
            <p className="text-sm text-slate-600 mt-1">{s.Start} – {s.End} · grace {s.GraceMinutes}m</p>
            <p className="text-xs text-slate-500">Off: {s.WeekOffs.map((d) => DAYS[d]).join(", ") || "none"} · OT after {s.OtAfterMinutes}m</p>
            {edit && <button onClick={() => setAssign({ shift: s, employees: people.filter((p) => String(p.Shift) === String(s._id)).map((p) => p._id) })} className="mt-2 text-sm text-indigo-600 inline-flex items-center gap-1"><Users className="w-3.5 h-3.5" /> {s.People} people · assign</button>}
          </div>
        ))}
      </div>
      <Modal open={!!form} onClose={() => setForm(null)} title={form?._id ? "Edit shift" : "New shift"} width="max-w-md" footer={<><Btn variant="light" onClick={() => setForm(null)}>Cancel</Btn><Btn onClick={save}>Save</Btn></>}>
        {form && (
          <div className="space-y-4">
            <Field label="Name"><input className={inputCls} value={form.Name} onChange={(e) => setForm({ ...form, Name: e.target.value })} placeholder="e.g. Night shift" /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Start"><input type="time" className={inputCls} value={form.Start} onChange={(e) => setForm({ ...form, Start: e.target.value })} /></Field>
              <Field label="End"><input type="time" className={inputCls} value={form.End} onChange={(e) => setForm({ ...form, End: e.target.value })} /></Field>
              <Field label="Grace (min)"><input type="number" className={inputCls} value={form.GraceMinutes} onChange={(e) => setForm({ ...form, GraceMinutes: Number(e.target.value) })} /></Field>
              <Field label="OT after (min)"><input type="number" className={inputCls} value={form.OtAfterMinutes} onChange={(e) => setForm({ ...form, OtAfterMinutes: Number(e.target.value) })} /></Field>
            </div>
            <Field label="Week-offs"><div className="flex gap-1.5">{DAYS.map((d, i) => { const on = form.WeekOffs.includes(i); return <button key={d} type="button" onClick={() => setForm({ ...form, WeekOffs: on ? form.WeekOffs.filter((x) => x !== i) : [...form.WeekOffs, i] })} className={`w-11 py-1.5 rounded-lg text-xs font-medium ${on ? "bg-indigo-600 text-white" : "ring-1 ring-slate-200 text-slate-600"}`}>{d}</button>; })}</div></Field>
            <Field label="Colour"><input type="color" value={form.Color} onChange={(e) => setForm({ ...form, Color: e.target.value })} className="w-16 h-9 rounded" /></Field>
          </div>
        )}
      </Modal>
      <Modal open={!!assign} onClose={() => setAssign(null)} title={`People on ${assign?.shift.Name}`} width="max-w-md" footer={<><Btn variant="light" onClick={() => setAssign(null)}>Cancel</Btn><Btn onClick={doAssign}>Save</Btn></>}>
        {assign && <PeoplePicker multiple people={people} value={assign.employees} onChange={(v) => setAssign({ ...assign, employees: v })} placeholder="Choose people" />}
      </Modal>
    </div>
  );
}
