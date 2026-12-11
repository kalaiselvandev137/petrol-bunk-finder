import React, { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Target, Plus, Pencil, Trash2, Star, PlayCircle } from "lucide-react";
import toast from "react-hot-toast";
import { get, post, put, del } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, Modal, Field, inputCls, Empty, Avatar, fullName } from "../common/ui";

const quarter = () => { const d = new Date(); return `${d.getFullYear()}-Q${Math.floor(d.getMonth() / 3) + 1}`; };
const STATUS = { "On track": "bg-emerald-50 text-emerald-700", "At risk": "bg-amber-50 text-amber-700", Behind: "bg-rose-50 text-rose-700", Done: "bg-indigo-50 text-indigo-700" };
const Stars = ({ value, onChange, disabled }) => (
  <div className="flex gap-1">{[1, 2, 3, 4, 5].map((n) => <button key={n} type="button" disabled={disabled} onClick={() => onChange?.(n)}><Star className={`w-6 h-6 ${n <= (value || 0) ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} /></button>)}</div>
);

export default function PerformancePage() {
  const { can, isTeamLead, user } = useAccess();
  const [params] = useSearchParams();
  const manager = isTeamLead || can("performance", "view_all");
  const [tab, setTab] = useState(params.get("tab") || "mine");
  const [period, setPeriod] = useState(quarter());
  const [goals, setGoals] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [goal, setGoal] = useState(null);
  const [review, setReview] = useState(null);
  const me = String(user?._id || user?.id);
  const scope = tab === "team" ? "team" : undefined;

  const load = () => {
    get("/performance/goals", { period, scope }).then((r) => setGoals(r.goals));
    get("/performance/reviews", { period, scope }).then((r) => setReviews(r.reviews));
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [period, tab]);

  const saveGoal = async () => { try { await (goal._id ? put(`/performance/goals/${goal._id}`, goal) : post("/performance/goals", { ...goal, Period: period })); setGoal(null); load(); } catch (e) { toast.error(errMsg(e)); } };
  const saveReview = async (submit) => { try { const r = await put(`/performance/reviews/${review._id}`, { ...review, submit }); toast.success(r.message); setReview(null); load(); } catch (e) { toast.error(errMsg(e)); } };
  const startCycle = async () => { try { const r = await post("/performance/reviews/cycle", { period }); toast.success(r.message); load(); } catch (e) { toast.error(errMsg(e)); } };

  const byPerson = {};
  goals.forEach((g) => { const k = String(g.Employee?._id); (byPerson[k] = byPerson[k] || { person: g.Employee, goals: [] }).goals.push(g); });

  return (
    <div className="space-y-6">
      <PageHeader icon={Target} title="Goals & Reviews" subtitle="Quarterly goals, self review and manager review"
        actions={<>
          <input value={period} onChange={(e) => setPeriod(e.target.value)} className={`${inputCls} w-32`} placeholder="2026-Q4" />
          {can("performance", "edit") && <Btn variant="light" icon={PlayCircle} onClick={startCycle}>Start review cycle</Btn>}
          <Btn icon={Plus} onClick={() => setGoal({ Title: "", Description: "", Progress: 0, Status: "On track", Weight: 1 })}>Add goal</Btn>
        </>} />
      {manager && <div className="flex gap-1 bg-white border border-slate-200/80 rounded-xl p-1 w-fit">{[["mine", "Mine"], ["team", "My team"]].map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={`px-4 py-2 rounded-lg text-sm font-medium ${tab === k ? "bg-indigo-600 text-white" : "text-slate-600"}`}>{l}</button>)}</div>}

      <div className="grid grid-cols-1 xl:grid-cols-[1fr_380px] gap-6">
        <div className="space-y-4">
          {!goals.length && <div className="bg-white border border-slate-200/80 rounded-2xl"><Empty icon={Target} title={`No goals for ${period}`} text="Add 3–5 clear goals for the quarter." /></div>}
          {Object.values(byPerson).map(({ person, goals: gs }) => (
            <div key={person?._id} className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-5">
              {tab === "team" && <div className="flex items-center gap-2 mb-3"><Avatar person={person} size={30} /><p className="font-semibold text-slate-900">{fullName(person)}</p></div>}
              <div className="space-y-3">
                {gs.map((g) => (
                  <div key={g._id} className="p-3 rounded-xl ring-1 ring-slate-100">
                    <div className="flex items-center gap-2">
                      <p className="flex-1 font-medium text-slate-900">{g.Title}</p>
                      <span className={`text-xs px-2 py-0.5 rounded-full ${STATUS[g.Status]}`}>{g.Status}</span>
                      <button onClick={() => setGoal({ ...g, Employee: g.Employee?._id })} className="p-1 text-slate-400 hover:text-slate-700"><Pencil className="w-4 h-4" /></button>
                      <button onClick={async () => { await del(`/performance/goals/${g._id}`); load(); }} className="p-1 text-slate-400 hover:text-rose-600"><Trash2 className="w-4 h-4" /></button>
                    </div>
                    {g.Description && <p className="text-sm text-slate-500 mt-1">{g.Description}</p>}
                    <div className="flex items-center gap-3 mt-2"><div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full bg-indigo-600" style={{ width: `${g.Progress}%` }} /></div><span className="text-xs font-semibold w-10 text-right">{g.Progress}%</span></div>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-5 h-fit">
          <h3 className="font-semibold text-slate-900 mb-3">Reviews · {period}</h3>
          {!reviews.length ? <p className="text-sm text-slate-500">No review started for this period.</p> : reviews.map((r) => {
            const mine = String(r.Employee?._id) === me;
            return (
              <button key={r._id} onClick={() => setReview({ ...r })} className="w-full flex items-center gap-3 p-3 rounded-xl hover:bg-slate-50 text-left">
                <Avatar person={r.Employee} size={34} />
                <span className="flex-1 min-w-0"><span className="block text-sm font-medium text-slate-900 truncate">{mine ? "My review" : fullName(r.Employee)}</span><span className="block text-xs text-slate-500">{r.Status}{r.ManagerRating ? ` · ${r.ManagerRating}/5` : ""}</span></span>
                {((mine && r.Status === "Self review") || (!mine && r.Status === "Manager review")) && <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-700">Your turn</span>}
              </button>
            );
          })}
        </div>
      </div>

      <Modal open={!!goal} onClose={() => setGoal(null)} title={goal?._id ? "Edit goal" : "New goal"} width="max-w-lg" footer={<><Btn variant="light" onClick={() => setGoal(null)}>Cancel</Btn><Btn onClick={saveGoal}>Save</Btn></>}>
        {goal && (
          <div className="space-y-4">
            <Field label="Goal"><input className={inputCls} value={goal.Title} onChange={(e) => setGoal({ ...goal, Title: e.target.value })} placeholder="e.g. Ship leave module with zero critical bugs" /></Field>
            <Field label="Details / how it's measured"><textarea rows={3} className={inputCls} value={goal.Description || ""} onChange={(e) => setGoal({ ...goal, Description: e.target.value })} /></Field>
            <Field label={`Progress: ${goal.Progress}%`}><input type="range" min={0} max={100} step={5} value={goal.Progress} onChange={(e) => setGoal({ ...goal, Progress: Number(e.target.value) })} className="w-full accent-indigo-600" /></Field>
            <Field label="Status"><select className={inputCls} value={goal.Status} onChange={(e) => setGoal({ ...goal, Status: e.target.value })}>{Object.keys(STATUS).map((s) => <option key={s}>{s}</option>)}</select></Field>
          </div>
        )}
      </Modal>

      <Modal open={!!review} onClose={() => setReview(null)} title={`Review · ${review?.Period} · ${fullName(review?.Employee)}`}>
        {review && (() => {
          const mine = String(review.Employee?._id) === me;
          const selfOpen = mine && review.Status === "Self review";
          const mgrOpen = !mine && review.Status === "Manager review";
          return (
            <div className="space-y-5">
              <div className="p-4 rounded-xl bg-slate-50 space-y-3">
                <p className="font-semibold text-slate-900">Self review</p>
                <Stars value={review.SelfRating} disabled={!selfOpen} onChange={(n) => setReview({ ...review, SelfRating: n })} />
                <textarea rows={3} disabled={!selfOpen} className={inputCls} value={review.SelfComment || ""} onChange={(e) => setReview({ ...review, SelfComment: e.target.value })} placeholder="What went well, what you learned, what you need" />
              </div>
              {(review.Status !== "Self review" || !mine) && (
                <div className="p-4 rounded-xl bg-indigo-50/50 space-y-3">
                  <p className="font-semibold text-slate-900">Manager review</p>
                  <Stars value={review.ManagerRating} disabled={!mgrOpen} onChange={(n) => setReview({ ...review, ManagerRating: n })} />
                  {[["Strengths", "Strengths"], ["Improve", "Areas to improve"], ["ManagerComment", "Overall comment"]].map(([k, l]) => <Field key={k} label={l}><textarea rows={2} disabled={!mgrOpen} className={inputCls} value={review[k] || ""} onChange={(e) => setReview({ ...review, [k]: e.target.value })} /></Field>)}
                </div>
              )}
              {(selfOpen || mgrOpen) && <div className="flex justify-end gap-2"><Btn variant="light" onClick={() => saveReview(false)}>Save draft</Btn><Btn onClick={() => saveReview(true)}>Submit</Btn></div>}
            </div>
          );
        })()}
      </Modal>
    </div>
  );
}
