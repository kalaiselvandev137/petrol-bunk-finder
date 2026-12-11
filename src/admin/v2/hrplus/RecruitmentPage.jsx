import React, { useCallback, useEffect, useMemo, useState } from "react";
import { UserPlus, Plus, RefreshCw, Search, Briefcase, Pencil, Trash2, Phone, Mail, CalendarClock, Star, MapPin } from "lucide-react";
import toast from "react-hot-toast";
import { recruitApi, orgApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, StatCard, Panel, Tabs, Spinner, Empty, Chip, Modal, Field, PeoplePicker, inputCls, fmtDate, timeAgo, inrShort, confirmAction, fullName } from "../common/ui";

const STAGES = ["Applied", "Screening", "Interview", "Offer", "Hired", "Rejected"];
const STAGE_COLOR = { Applied: "#64748b", Screening: "#2563eb", Interview: "#7c3aed", Offer: "#d97706", Hired: "#0f766e", Rejected: "#b91c1c" };
const SOURCES = ["Direct", "Referral", "Job portal", "Walk-in", "Agency", "Campus"];
const TYPES = ["Full-time", "Contract", "Intern"];
const JOB_COLOR = { Open: "#0f766e", "On hold": "#d97706", Closed: "#64748b" };

const blankJob = { Title: "", Department: "", Location: "", EmploymentType: "Full-time", Openings: 1, Status: "Open", Description: "", Owner: "" };
const blankCand = { Name: "", Phone: "", Email: "", Source: "Direct", ExperienceYears: 0, CurrentCompany: "", ExpectedCTC: "", Job: "", Stage: "Applied" };

const Stars = ({ value = 0, onChange, readOnly }) => (
  <span className="inline-flex gap-0.5">
    {[1, 2, 3, 4, 5].map((n) => (
      <button key={n} type="button" disabled={readOnly} onClick={() => onChange?.(value === n ? 0 : n)} className={readOnly ? "cursor-default" : "hover:scale-110 transition-transform"} aria-label={`${n} star`}>
        <Star className={`w-4 h-4 ${n <= value ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
      </button>
    ))}
  </span>
);

export default function RecruitmentPage() {
  const { can } = useAccess();
  const canEdit = can("recruitment", "edit");
  const [jobs, setJobs] = useState([]);
  const [cands, setCands] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState("pipeline");
  const [jobFilter, setJobFilter] = useState("");
  const [q, setQ] = useState("");
  const [jobForm, setJobForm] = useState(null);
  const [candForm, setCandForm] = useState(null);
  const [view, setView] = useState(null); // candidate being viewed
  const [note, setNote] = useState("");
  const [dragId, setDragId] = useState(null);
  const [overStage, setOverStage] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [j, c] = await Promise.all([recruitApi.jobs(), recruitApi.candidates()]);
      setJobs(j.jobs || []); setCands(c.candidates || []);
      setView((v) => (v ? (c.candidates || []).find((x) => x._id === v._id) || null : v));
    } catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, []);
  useEffect(() => { load(); }, [load]);
  useEffect(() => {
    orgApi.departments().then((r) => setDepartments(r.departments || [])).catch(() => {});
    orgApi.people().then((r) => setPeople(r.people || [])).catch(() => {});
  }, []);

  const openJobs = jobs.filter((j) => j.Status === "Open");
  const active = cands.filter((c) => !["Hired", "Rejected"].includes(c.Stage));
  const hiredMonth = cands.filter((c) => c.Stage === "Hired" && new Date(c.updatedAt) >= new Date(new Date().getFullYear(), new Date().getMonth(), 1)).length;
  const interviewsWeek = cands.filter((c) => c.InterviewAt && new Date(c.InterviewAt) >= new Date(new Date().setHours(0, 0, 0, 0)) && new Date(c.InterviewAt) <= new Date(Date.now() + 7 * 864e5)).length;
  const seatsOpen = openJobs.reduce((n, j) => n + Math.max(0, (j.Openings || 1) - (j.Pipeline?.Hired || 0)), 0);

  const visible = useMemo(() => cands.filter((c) => (!jobFilter || (c.Job?._id || c.Job) === jobFilter) && (!q || `${c.Name} ${c.Phone || ""} ${c.Email || ""}`.toLowerCase().includes(q.toLowerCase()))), [cands, jobFilter, q]);
  const byStage = (s) => visible.filter((c) => c.Stage === s);

  const move = async (c, Stage, extra = {}) => {
    if (!canEdit || c.Stage === Stage) return;
    setCands((l) => l.map((x) => (x._id === c._id ? { ...x, Stage } : x))); // optimistic
    try { await recruitApi.move(c._id, { Stage, ...extra }); load(); } catch (e) { toast.error(errMsg(e)); load(); }
  };

  const saveJob = async () => {
    setSaving(true);
    try { await recruitApi.saveJob(jobForm); toast.success("Position saved"); setJobForm(null); load(); } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };
  const removeJob = async (j) => {
    if (!confirmAction(`Delete "${j.Title}" and all its candidates?`)) return;
    try { await recruitApi.deleteJob(j._id); toast.success("Deleted"); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const saveCand = async () => {
    setSaving(true);
    try { await recruitApi.saveCandidate({ ...candForm, ExpectedCTC: candForm.ExpectedCTC === "" ? undefined : Number(candForm.ExpectedCTC) }); toast.success("Candidate saved"); setCandForm(null); load(); } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };
  const removeCand = async (c) => {
    if (!confirmAction(`Remove ${c.Name}?`)) return;
    try { await recruitApi.deleteCandidate(c._id); setView(null); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const addNote = async () => {
    if (!note.trim()) return;
    try { await recruitApi.move(view._id, { Stage: view.Stage, Note: note }); setNote(""); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const setRating = async (c, Rating) => {
    try { await recruitApi.saveCandidate({ _id: c._id, Name: c.Name, Rating }); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const setInterview = async (c, v) => {
    try { await recruitApi.move(c._id, { Stage: c.Stage, InterviewAt: v || undefined }); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  return (
    <div className="space-y-4">
      <PageHeader
        icon={UserPlus}
        title="Recruitment"
        subtitle="Open positions and the candidates moving through hiring"
        actions={<>
          <Btn variant="light" icon={RefreshCw} onClick={load}>Refresh</Btn>
          {can("recruitment", "create") && <Btn variant="light" icon={Briefcase} onClick={() => setJobForm({ ...blankJob })}>New position</Btn>}
          {can("recruitment", "create") && <Btn icon={Plus} disabled={!jobs.length} onClick={() => setCandForm({ ...blankCand, Job: jobFilter || openJobs[0]?._id || "" })}>Add candidate</Btn>}
        </>}
      />

      <div className="grid grid-cols-2 xl:grid-cols-4 gap-3">
        <StatCard label="Open positions" value={openJobs.length} icon={Briefcase} color="#0b6477" sub={`${seatsOpen} seats to fill`} />
        <StatCard label="Candidates in process" value={active.length} icon={UserPlus} color="#2563eb" sub={`${cands.length} on record`} />
        <StatCard label="Interviews, next 7 days" value={interviewsWeek} icon={CalendarClock} color="#7c3aed" />
        <StatCard label="Hired this month" value={hiredMonth} icon={Star} color="#0f766e" />
      </div>

      <Tabs value={tab} onChange={setTab} tabs={[{ key: "pipeline", label: "Pipeline", count: active.length }, { key: "positions", label: "Positions", count: jobs.length }]} />

      {loading && !jobs.length ? <Spinner /> : tab === "pipeline" ? (
        <>
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, phone or email" className={`${inputCls} pl-9`} />
            </div>
            <select value={jobFilter} onChange={(e) => setJobFilter(e.target.value)} className={`${inputCls} !w-auto max-w-[260px]`}>
              <option value="">All positions</option>
              {jobs.map((j) => <option key={j._id} value={j._id}>{j.Title}{j.Status !== "Open" ? ` (${j.Status})` : ""}</option>)}
            </select>
          </div>

          {!jobs.length ? <Panel><Empty icon={Briefcase} title="No positions yet" text="Create a position first, then add candidates against it." /></Panel> : (
            <div className="flex gap-3 overflow-x-auto pb-2 -mx-1 px-1">
              {STAGES.map((s) => {
                const list = byStage(s);
                return (
                  <div
                    key={s}
                    onDragOver={(e) => { if (canEdit) { e.preventDefault(); setOverStage(s); } }}
                    onDragLeave={() => setOverStage((x) => (x === s ? null : x))}
                    onDrop={() => { const c = cands.find((x) => x._id === dragId); setOverStage(null); setDragId(null); if (c) move(c, s); }}
                    className={`w-[250px] shrink-0 rounded-xl border bg-slate-50/70 transition-colors ${overStage === s ? "border-indigo-500 bg-indigo-50/50" : "border-slate-200/80"}`}
                  >
                    <div className="flex items-center gap-2 px-3 py-2.5 border-b border-slate-200/70">
                      <span className="w-2.5 h-2.5 rounded-sm" style={{ background: STAGE_COLOR[s] }} />
                      <span className="text-sm font-semibold text-slate-800 flex-1">{s}</span>
                      <span className="text-xs text-slate-500 bg-white border border-slate-200 rounded px-1.5">{list.length}</span>
                    </div>
                    <div className="p-2 space-y-2 min-h-[120px]">
                      {list.map((c) => (
                        <div key={c._id} draggable={canEdit} onDragStart={() => setDragId(c._id)} onDragEnd={() => { setDragId(null); setOverStage(null); }} onClick={() => { setView(c); setNote(""); }}
                          className={`bg-white border border-slate-200/80 rounded-lg p-3 cursor-pointer hover:border-indigo-400 ${dragId === c._id ? "opacity-40" : ""}`}>
                          <p className="text-sm font-semibold text-slate-900 truncate">{c.Name}</p>
                          <p className="text-xs text-slate-500 truncate">{c.Job?.Title}</p>
                          <div className="flex items-center justify-between mt-2 text-xs text-slate-500">
                            <span>{c.ExperienceYears || 0} yr · {c.Source}</span>
                            {c.Rating > 0 && <span className="inline-flex items-center gap-0.5 text-amber-600"><Star className="w-3 h-3 fill-amber-400 text-amber-400" />{c.Rating}</span>}
                          </div>
                          {c.InterviewAt && <p className="mt-1.5 text-xs text-violet-700 inline-flex items-center gap-1"><CalendarClock className="w-3 h-3" />{new Date(c.InterviewAt).toLocaleString("en-IN", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })}</p>}
                        </div>
                      ))}
                      {!list.length && <p className="text-xs text-slate-400 text-center py-6">{canEdit ? "Drop a card here" : "Empty"}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </>
      ) : (
        <Panel bodyClass="p-0">
          {!jobs.length ? <Empty icon={Briefcase} title="No positions yet" text="Create the first position to start hiring." /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead><tr className="text-left text-slate-500 border-b border-slate-100">
                  <th className="px-4 py-2.5 font-medium">Position</th><th className="px-3 py-2.5 font-medium">Hiring manager</th><th className="px-3 py-2.5 font-medium">Status</th><th className="px-3 py-2.5 font-medium text-right">Seats</th><th className="px-3 py-2.5 font-medium">Pipeline</th><th className="px-3 py-2.5" />
                </tr></thead>
                <tbody>
                  {jobs.map((j) => (
                    <tr key={j._id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                      <td className="px-4 py-2.5">
                        <button onClick={() => { setJobFilter(j._id); setTab("pipeline"); }} className="font-medium text-slate-900 hover:text-indigo-700 text-left">{j.Title}</button>
                        <p className="text-xs text-slate-500 flex items-center gap-1.5">{j.Department?.Name}{j.Location && <><MapPin className="w-3 h-3" />{j.Location}</>} · {j.EmploymentType}</p>
                      </td>
                      <td className="px-3 py-2.5 text-slate-600">{j.Owner ? fullName(j.Owner) : "—"}</td>
                      <td className="px-3 py-2.5"><Chip color={JOB_COLOR[j.Status]}>{j.Status}</Chip></td>
                      <td className="px-3 py-2.5 text-right">{j.Pipeline?.Hired || 0} / {j.Openings}</td>
                      <td className="px-3 py-2.5">
                        <div className="flex gap-1 flex-wrap">{STAGES.filter((s) => j.Pipeline?.[s]).map((s) => <span key={s} className="text-xs rounded px-1.5 py-0.5" style={{ background: `${STAGE_COLOR[s]}1a`, color: STAGE_COLOR[s] }}>{s} {j.Pipeline[s]}</span>)}{!Object.keys(j.Pipeline || {}).length && <span className="text-xs text-slate-400">No candidates</span>}</div>
                      </td>
                      <td className="px-3 py-2.5 text-right whitespace-nowrap">
                        {canEdit && <button onClick={() => setJobForm({ ...j, Department: j.Department?._id || "", Owner: j.Owner?._id || "" })} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500" title="Edit"><Pencil className="w-4 h-4" /></button>}
                        {can("recruitment", "delete") && <button onClick={() => removeJob(j)} className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600" title="Delete"><Trash2 className="w-4 h-4" /></button>}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      )}

      {/* position form */}
      <Modal open={!!jobForm} onClose={() => setJobForm(null)} title={jobForm?._id ? "Edit position" : "New position"} footer={<><Btn variant="light" onClick={() => setJobForm(null)}>Cancel</Btn><Btn loading={saving} onClick={saveJob}>Save position</Btn></>}>
        {jobForm && (
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Job title" required className="sm:col-span-2"><input className={inputCls} value={jobForm.Title} onChange={(e) => setJobForm({ ...jobForm, Title: e.target.value })} placeholder="e.g. Field Sales Executive – Salem" /></Field>
            <Field label="Department"><select className={inputCls} value={jobForm.Department} onChange={(e) => setJobForm({ ...jobForm, Department: e.target.value })}><option value="">Select</option>{departments.map((d) => <option key={d._id} value={d._id}>{d.Name}</option>)}</select></Field>
            <Field label="Location"><input className={inputCls} value={jobForm.Location || ""} onChange={(e) => setJobForm({ ...jobForm, Location: e.target.value })} /></Field>
            <Field label="Type"><select className={inputCls} value={jobForm.EmploymentType} onChange={(e) => setJobForm({ ...jobForm, EmploymentType: e.target.value })}>{TYPES.map((t) => <option key={t}>{t}</option>)}</select></Field>
            <Field label="Seats"><input type="number" min="1" className={inputCls} value={jobForm.Openings} onChange={(e) => setJobForm({ ...jobForm, Openings: Number(e.target.value) })} /></Field>
            <Field label="Hiring manager"><PeoplePicker people={people} value={jobForm.Owner} onChange={(v) => setJobForm({ ...jobForm, Owner: v })} placeholder="Select manager" /></Field>
            <Field label="Status"><select className={inputCls} value={jobForm.Status} onChange={(e) => setJobForm({ ...jobForm, Status: e.target.value })}>{Object.keys(JOB_COLOR).map((t) => <option key={t}>{t}</option>)}</select></Field>
            <Field label="Description" className="sm:col-span-2"><textarea rows={3} className={inputCls} value={jobForm.Description || ""} onChange={(e) => setJobForm({ ...jobForm, Description: e.target.value })} placeholder="Responsibilities, must-have skills, salary band" /></Field>
          </div>
        )}
      </Modal>

      {/* candidate form */}
      <Modal open={!!candForm} onClose={() => setCandForm(null)} title={candForm?._id ? "Edit candidate" : "Add candidate"} footer={<><Btn variant="light" onClick={() => setCandForm(null)}>Cancel</Btn><Btn loading={saving} onClick={saveCand}>Save candidate</Btn></>}>
        {candForm && (
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Full name" required><input className={inputCls} value={candForm.Name} onChange={(e) => setCandForm({ ...candForm, Name: e.target.value })} /></Field>
            {!candForm._id && <Field label="Position" required><select className={inputCls} value={candForm.Job} onChange={(e) => setCandForm({ ...candForm, Job: e.target.value })}><option value="">Select</option>{jobs.filter((j) => j.Status !== "Closed").map((j) => <option key={j._id} value={j._id}>{j.Title}</option>)}</select></Field>}
            <Field label="Phone"><input className={inputCls} value={candForm.Phone || ""} onChange={(e) => setCandForm({ ...candForm, Phone: e.target.value })} /></Field>
            <Field label="Email"><input type="email" className={inputCls} value={candForm.Email || ""} onChange={(e) => setCandForm({ ...candForm, Email: e.target.value })} /></Field>
            <Field label="Source"><select className={inputCls} value={candForm.Source} onChange={(e) => setCandForm({ ...candForm, Source: e.target.value })}>{SOURCES.map((t) => <option key={t}>{t}</option>)}</select></Field>
            <Field label="Experience (years)"><input type="number" min="0" step="0.5" className={inputCls} value={candForm.ExperienceYears} onChange={(e) => setCandForm({ ...candForm, ExperienceYears: Number(e.target.value) })} /></Field>
            <Field label="Current company"><input className={inputCls} value={candForm.CurrentCompany || ""} onChange={(e) => setCandForm({ ...candForm, CurrentCompany: e.target.value })} /></Field>
            <Field label="Expected CTC (₹ per year)"><input type="number" min="0" className={inputCls} value={candForm.ExpectedCTC ?? ""} onChange={(e) => setCandForm({ ...candForm, ExpectedCTC: e.target.value })} /></Field>
          </div>
        )}
      </Modal>

      {/* candidate detail */}
      <Modal open={!!view} onClose={() => setView(null)} title={view?.Name || ""} width="max-w-xl"
        footer={view && canEdit ? <>
          {can("recruitment", "delete") && <Btn variant="light" icon={Trash2} onClick={() => removeCand(view)}>Remove</Btn>}
          <Btn variant="light" icon={Pencil} onClick={() => { setCandForm({ ...view, Job: view.Job?._id }); setView(null); }}>Edit details</Btn>
        </> : null}>
        {view && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center gap-2">
              <Chip color={STAGE_COLOR[view.Stage]}>{view.Stage}</Chip>
              <span className="text-sm text-slate-600">{view.Job?.Title}</span>
              <span className="ml-auto"><Stars value={view.Rating} readOnly={!canEdit} onChange={(n) => setRating(view, n)} /></span>
            </div>
            <div className="grid sm:grid-cols-2 gap-2 text-sm text-slate-700">
              {view.Phone && <a href={`tel:${view.Phone}`} className="inline-flex items-center gap-2 hover:text-indigo-700"><Phone className="w-4 h-4 text-slate-400" />{view.Phone}</a>}
              {view.Email && <a href={`mailto:${view.Email}`} className="inline-flex items-center gap-2 hover:text-indigo-700 truncate"><Mail className="w-4 h-4 text-slate-400" />{view.Email}</a>}
              <span>{view.ExperienceYears || 0} years experience{view.CurrentCompany ? ` · ${view.CurrentCompany}` : ""}</span>
              <span>{view.ExpectedCTC ? `Expects ${inrShort(view.ExpectedCTC)} a year` : "Expected pay not noted"} · via {view.Source}</span>
            </div>
            {canEdit && (
              <div className="grid sm:grid-cols-2 gap-3">
                <Field label="Move to stage"><select className={inputCls} value={view.Stage} onChange={(e) => move(view, e.target.value)}>{STAGES.map((s) => <option key={s}>{s}</option>)}</select></Field>
                <Field label="Interview date & time"><input type="datetime-local" className={inputCls} value={view.InterviewAt ? new Date(new Date(view.InterviewAt).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : ""} onChange={(e) => setInterview(view, e.target.value)} /></Field>
              </div>
            )}
            <div>
              <p className="text-sm font-medium text-slate-800 mb-2">Interview notes</p>
              {canEdit && (
                <div className="flex gap-2 mb-3">
                  <input className={inputCls} value={note} onChange={(e) => setNote(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addNote()} placeholder="Add feedback after a round" />
                  <Btn variant="light" onClick={addNote}>Add</Btn>
                </div>
              )}
              {!view.Notes?.length ? <p className="text-sm text-slate-500">No notes yet.</p> : (
                <div className="space-y-2">{[...view.Notes].reverse().map((n, i) => (
                  <div key={i} className="text-sm bg-slate-50 rounded-lg px-3 py-2"><p className="text-slate-800">{n.Text}</p><p className="text-xs text-slate-500 mt-0.5">{n.By} · {timeAgo(n.At)}</p></div>
                ))}</div>
              )}
            </div>
            {!!view.StageHistory?.length && (
              <p className="text-xs text-slate-500">{view.StageHistory.map((h) => `${h.Stage} (${fmtDate(h.At)})`).join("  →  ")}</p>
            )}
          </div>
        )}
      </Modal>
    </div>
  );
}
