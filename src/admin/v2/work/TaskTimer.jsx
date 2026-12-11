import React, { useEffect, useState } from "react";
import { Play, Square, Plus, Trash2, Timer } from "lucide-react";
import toast from "react-hot-toast";
import { get, post, del } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { Avatar, fullName, fmtDate } from "../common/ui";

const hm = (m) => `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;

// start / stop timer + manual entry + log list (inside the task drawer)
export default function TaskTimer({ taskId, onChanged }) {
  const [running, setRunning] = useState(null);
  const [logs, setLogs] = useState([]);
  const [now, setNow] = useState(Date.now());
  const [manual, setManual] = useState({ hours: "", date: new Date().toLocaleDateString("en-CA"), note: "" });
  const load = () => { get("/time/running").then((r) => setRunning(r.timer)); get(`/time/task/${taskId}`).then((r) => setLogs(r.logs)); };
  useEffect(() => { load(); const i = setInterval(() => setNow(Date.now()), 30000); return () => clearInterval(i); /* eslint-disable-next-line */ }, [taskId]);
  const here = running && String(running.Task?._id || running.Task) === String(taskId);
  const act = async (fn) => { try { const r = await fn(); toast.success(r.message); load(); onChanged?.(); } catch (e) { toast.error(errMsg(e)); } };
  const total = logs.reduce((t, l) => t + (l.Minutes || 0), 0);
  return (
    <div className="stk p-4">
      <div className="flex items-center justify-between">
        <p className="font-semibold flex items-center gap-2"><Timer className="w-4 h-4 text-indigo-600" /> Time · {hm(total)}</p>
        {here ? (
          <button onClick={() => act(() => post("/time/stop"))} className="stk-btn danger !py-1.5"><Square className="w-4 h-4" /> Stop {hm(Math.round((now - new Date(running.Start)) / 60000))}</button>
        ) : (
          <button onClick={() => act(() => post(`/time/start/${taskId}`))} className="stk-btn !py-1.5"><Play className="w-4 h-4" /> Start timer</button>
        )}
      </div>
      {running && !here && <p className="text-xs text-amber-600 mt-1">Timer running on {running.Task?.Key} — starting here stops that one.</p>}
      <div className="flex gap-2 mt-3">
        <input type="number" step="0.25" min="0" placeholder="Hours" value={manual.hours} onChange={(e) => setManual({ ...manual, hours: e.target.value })} className="w-20 px-2 py-1.5 rounded-lg border border-slate-200 text-sm" />
        <input type="date" value={manual.date} onChange={(e) => setManual({ ...manual, date: e.target.value })} className="px-2 py-1.5 rounded-lg border border-slate-200 text-sm" />
        <input placeholder="Note" value={manual.note} onChange={(e) => setManual({ ...manual, note: e.target.value })} className="flex-1 px-2 py-1.5 rounded-lg border border-slate-200 text-sm" />
        <button onClick={() => act(() => post(`/time/manual/${taskId}`, manual)).then(() => setManual({ ...manual, hours: "", note: "" }))} className="stk-btn ghost !py-1.5"><Plus className="w-4 h-4" /></button>
      </div>
      {logs.length > 0 && (
        <div className="mt-3 max-h-40 overflow-y-auto space-y-1">
          {logs.map((l) => (
            <div key={l._id} className="flex items-center gap-2 text-xs text-slate-600">
              <Avatar person={l.Employee} size={18} /><span className="flex-1 truncate">{fullName(l.Employee)} · {fmtDate(l.Start)}{l.Note ? ` · ${l.Note}` : ""}</span>
              <span className="font-medium">{l.End ? hm(l.Minutes) : "running"}</span>
              <button onClick={() => act(() => del(`/time/${l._id}`))} className="text-slate-300 hover:text-rose-500"><Trash2 className="w-3 h-3" /></button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
