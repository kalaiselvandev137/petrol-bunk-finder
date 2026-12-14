import React, { useEffect, useMemo, useState } from "react";
import { ListChecks, Eye, Crown, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { taskApi, orgApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import useLookups from "../../shared/hooks/useLookups";
import { Spinner, Avatar, fullName } from "../common/ui";
import { TaskCard } from "./KanbanBoard";
import TaskDrawer from "./TaskDrawer";
import "./software.css";

const bucketOf = (t) => {
  if (!t.DueDate) return "No date";
  const d = new Date(t.DueDate); d.setHours(0, 0, 0, 0);
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const diff = (d - today) / 864e5;
  if (diff < 0) return "Overdue";
  if (diff === 0) return "Today";
  if (diff <= 7) return "This week";
  return "Later";
};
const BUCKETS = [["Overdue", "var(--coral)"], ["Today", "var(--sun)"], ["This week", "var(--sky)"], ["Later", "var(--mint)"], ["No date", "#e2e8f0"]];

export default function MyTasksPage() {
  const { isTeamLead } = useAccess();
  const { labelOf, colorOf } = useLookups(["task_status", "priority", "task_type"]);
  const [data, setData] = useState({ assigned: [], reviews: [], team: [] });
  const [people, setPeople] = useState([]);
  const [tab, setTab] = useState("assigned");
  const [includeDone, setIncludeDone] = useState(false);
  const [loading, setLoading] = useState(true);
  const [drawer, setDrawer] = useState(null);
  const [memberFilter, setMemberFilter] = useState("");

  const load = async () => {
    setLoading(true);
    try {
      setData(await taskApi.mine({ includeDone: includeDone ? 1 : undefined }));
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [includeDone]);
  useEffect(() => { orgApi.people({ scope: "mine" }).then((r) => setPeople(r.people || [])).catch(() => {}); }, []);

  const teamMembers = useMemo(() => {
    const m = {};
    (data.team || []).forEach((t) => t.Assignee && (m[t.Assignee._id] = t.Assignee));
    return Object.values(m);
  }, [data.team]);

  const list = tab === "assigned" ? data.assigned : tab === "reviews" ? data.reviews : (data.team || []).filter((t) => !memberFilter || t.Assignee?._id === memberFilter);
  const tabs = [
    ["assigned", `Assigned to me (${data.assigned.length})`, ListChecks],
    ["reviews", `Waiting my review (${data.reviews.length})`, Eye],
    ...(isTeamLead || data.team.length ? [["team", `My team (${data.team.length})`, Crown]] : []),
  ];

  return (
    <div className="sw space-y-5">
      <div className="pb-1 flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-4">
          <span className="w-12 h-12 rounded-2xl brand-gradient text-white flex items-center justify-center shrink-0 shadow-lg shadow-indigo-500/20"><ListChecks className="w-6 h-6" /></span>
          <div>
          <h1 className="sticker-title">My Tasks</h1>
          <p className="text-sm text-slate-500 mt-0.5">Everything on your plate, sorted by when it's due.</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <label className="text-sm font-semibold inline-flex items-center gap-2"><input type="checkbox" checked={includeDone} onChange={(e) => setIncludeDone(e.target.checked)} className="accent-indigo-600" /> Show done</label>
          <button className="stk-btn ghost" onClick={load}><RefreshCw className="w-4 h-4" /> Refresh</button>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        {tabs.map(([k, l, I]) => (
          <button key={k} onClick={() => setTab(k)} className={`stk-btn ${tab === k ? "dark" : "ghost"}`}><I className="w-4 h-4" /> {l}</button>
        ))}
      </div>

      {tab === "team" && teamMembers.length > 0 && (
        <div className="flex flex-wrap gap-2">
          <button onClick={() => setMemberFilter("")} className={`tag !text-sm !py-1 !px-3 ${!memberFilter ? "bg-indigo-600 text-white" : "bg-white"}`}>Everyone</button>
          {teamMembers.map((m) => (
            <button key={m._id} onClick={() => setMemberFilter(m._id)} className={`tag !text-sm !py-0.5 !pl-0.5 !pr-3 ${memberFilter === m._id ? "bg-indigo-600 text-white" : "bg-white"}`}>
              <Avatar person={m} size={22} /> {fullName(m)}
            </button>
          ))}
        </div>
      )}

      {loading ? <Spinner /> : !list.length ? (
        <div className="stk p-10 text-center">
          <p className="font-semibold text-lg">{tab === "reviews" ? "No reviews waiting" : "Nothing here"}</p>
          <p className="text-sm text-slate-600 mt-1">{tab === "assigned" ? "When someone assigns you a task it shows up here." : "All clear."}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
          {BUCKETS.map(([b, color]) => {
            const items = list.filter((t) => bucketOf(t) === b);
            if (!items.length) return null;
            return (
              <div key={b}>
                <div className="flex items-center justify-between mb-2">
                  <span className="tag text-sm" style={{ background: color }}>{b}</span>
                  <span className="text-sm font-semibold">{items.length}</span>
                </div>
                <div className="space-y-2.5">
                  {items.map((t) => (
                    <div key={t._id}>
                      <TaskCard t={t} labelOf={labelOf} colorOf={colorOf} onOpen={() => setDrawer(t)} showProject />
                      <span className="tag mt-1" style={{ background: colorOf("task_status", t.Status) }}>{labelOf("task_status", t.Status)}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {drawer && (
        <TaskDrawer
          taskId={drawer._id}
          projectId={drawer.Project?._id}
          people={people}
          onClose={() => setDrawer(null)}
          onChanged={load}
        />
      )}
    </div>
  );
}
