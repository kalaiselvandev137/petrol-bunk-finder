import React, { useEffect, useState } from "react";
import { Timer, ChevronLeft, ChevronRight, Download } from "lucide-react";
import { get, download } from "../../../shared/services/apiv2/rest";
import { orgApi } from "../../../shared/services/apiv2/api";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, PeoplePicker, Spinner } from "../common/ui";

const monday = (d = new Date()) => { const x = new Date(d); x.setHours(0, 0, 0, 0); x.setDate(x.getDate() - ((x.getDay() + 6) % 7)); return x; };
const ymd = (d) => d.toLocaleDateString("en-CA");
const hm = (m) => (m ? `${Math.floor(m / 60)}:${String(m % 60).padStart(2, "0")}` : "");

export default function TimesheetPage() {
  const { can, isTeamLead } = useAccess();
  const [week, setWeek] = useState(monday());
  const [employee, setEmployee] = useState("");
  const [people, setPeople] = useState([]);
  const [data, setData] = useState(null);
  useEffect(() => { if (isTeamLead || can("timesheets", "view_all")) orgApi.people({ scope: "mine" }).then((r) => setPeople(r.people)); /* eslint-disable-next-line */ }, []);
  useEffect(() => { setData(null); get("/time/sheet", { week: ymd(week), employee: employee || undefined }).then(setData).catch(() => setData({ rows: [], daily: Array(7).fill(0), total: 0 })); }, [week, employee]);
  const days = Array.from({ length: 7 }, (_, i) => new Date(week.getTime() + i * 864e5));
  const shift = (n) => setWeek(new Date(week.getTime() + n * 7 * 864e5));
  return (
    <div className="space-y-6">
      <PageHeader icon={Timer} title="Timesheet" subtitle="Hours from task timers and manual entries" actions={<>
        {can("timesheets", "view_all") && <Btn variant="light" icon={Download} onClick={() => download("/exports/timesheets", "timesheets.xlsx", { days: 31 })}>Export 30 days</Btn>}
      </>} />
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-1 bg-white ring-1 ring-slate-200 rounded-xl p-1">
          <button onClick={() => shift(-1)} className="p-2 rounded-lg hover:bg-slate-50"><ChevronLeft className="w-4 h-4" /></button>
          <span className="px-2 text-sm font-medium">{days[0].toLocaleDateString("en-IN", { day: "numeric", month: "short" })} – {days[6].toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" })}</span>
          <button onClick={() => shift(1)} className="p-2 rounded-lg hover:bg-slate-50"><ChevronRight className="w-4 h-4" /></button>
        </div>
        {people.length > 0 && <div className="w-64"><PeoplePicker people={people} value={employee} onChange={setEmployee} placeholder="My timesheet" /></div>}
      </div>
      {!data ? <Spinner /> : (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-500"><tr><th className="text-left font-medium px-4 py-2.5 min-w-[260px]">Task</th>{days.map((d) => <th key={d} className={`font-medium px-3 py-2.5 text-center ${ymd(d) === ymd(new Date()) ? "text-indigo-600" : ""}`}>{d.toLocaleDateString("en-IN", { weekday: "short", day: "numeric" })}</th>)}<th className="font-medium px-4 py-2.5 text-right">Total</th></tr></thead>
            <tbody>
              {data.rows.map((r) => (
                <tr key={r.task?._id} className="border-t border-slate-100">
                  <td className="px-4 py-2.5"><p className="text-xs" style={{ color: r.project?.Color }}>{r.project?.Code} · {r.project?.Name}</p><p className="font-medium text-slate-900">{r.task?.Key} {r.task?.Title}</p></td>
                  {r.days.map((m, i) => <td key={i} className={`px-3 py-2.5 text-center ${m ? "text-slate-900 font-medium" : "text-slate-300"}`}>{hm(m) || "·"}</td>)}
                  <td className="px-4 py-2.5 text-right font-semibold">{hm(r.total)}</td>
                </tr>
              ))}
              {!data.rows.length && <tr><td colSpan={9} className="px-4 py-10 text-center text-slate-400">No time logged this week. Start a timer from any task.</td></tr>}
            </tbody>
            <tfoot className="border-t-2 border-slate-200 bg-slate-50/60"><tr><td className="px-4 py-2.5 font-semibold">Total</td>{data.daily.map((m, i) => <td key={i} className="px-3 py-2.5 text-center font-semibold">{hm(m)}</td>)}<td className="px-4 py-2.5 text-right font-bold text-indigo-600">{hm(data.total)}</td></tr></tfoot>
          </table>
        </div>
      )}
    </div>
  );
}
