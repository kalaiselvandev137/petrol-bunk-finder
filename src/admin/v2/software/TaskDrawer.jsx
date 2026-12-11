import React, { useEffect, useRef, useState } from "react";
import { X, Trash2, Save, Send, Paperclip, Plus, CheckCircle, RotateCcw, Eye, Loader2, Settings2 } from "lucide-react";
import toast from "react-hot-toast";
import { taskApi } from "../../../shared/services/apiv2/api";
import { errMsg, fileUrl } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import LookupSelect from "../../shared/utils/LookupSelect";
import { Avatar, PeoplePicker, timeAgo, toInputDate, confirmAction } from "../common/ui";
import TaskTimer from "../work/TaskTimer";
import { get as rget } from "../../../shared/services/apiv2/rest";

const blankTask = { Title: "", Description: "", Type: "feature", Status: "todo", Priority: "medium", Assignee: "", Reviewer: "", StartDate: "", DueDate: "", EstimateHours: 0, LoggedHours: 0, Checklist: [], Sprint: "" };
const lbl = "block text-xs font-bold text-slate-600 mb-1";
const box = "w-full px-3 py-2 rounded-lg border border-gray-300 text-sm bg-white outline-none";

export default function TaskDrawer({ taskId, projectId, defaults, people = [], onClose, onChanged }) {
  const { can, user } = useAccess();
  const isNew = !taskId;
  const [task, setTask] = useState(null);
  const [form, setForm] = useState({ ...blankTask, ...defaults });
  const [comments, setComments] = useState([]);
  const [comment, setComment] = useState("");
  const [reviewNote, setReviewNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(!isNew);
  const [uploading, setUploading] = useState(false);
  const [checkText, setCheckText] = useState("");
  const fileRef = useRef(null);
  const [sprints, setSprints] = useState([]);
  useEffect(() => { if (projectId) rget(`/projects/${projectId}/sprints`).then((r) => setSprints(r.sprints.filter((x) => x.Status !== "Completed"))).catch(() => {}); }, [projectId]);
  const endRef = useRef(null);

  const hydrate = (t) => {
    setTask(t);
    setForm({
      ...blankTask, ...t,
      Assignee: t.Assignee?._id || "", Reviewer: t.Reviewer?._id || "",
      StartDate: toInputDate(t.StartDate), DueDate: toInputDate(t.DueDate),
    });
  };

  const load = async () => {
    if (isNew) return;
    try {
      const res = await taskApi.get(taskId);
      hydrate(res.task);
      setComments(res.comments || []);
    } catch (e) {
      toast.error(errMsg(e));
      onClose();
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [taskId]);
  useEffect(() => { endRef.current?.scrollIntoView({ block: "nearest" }); }, [comments.length]);

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e?.target ? e.target.value : e }));
  const editable = isNew ? can("tasks", "create") : can("tasks", "edit");

  const save = async () => {
    if (!form.Title.trim()) return toast.error("Title is required");
    setSaving(true);
    try {
      const body = {
        ...form,
        Assignee: form.Assignee || null, Reviewer: form.Reviewer || null, Sprint: form.Sprint || null,
        StartDate: form.StartDate || null, DueDate: form.DueDate || null,
        EstimateHours: Number(form.EstimateHours) || 0, LoggedHours: Number(form.LoggedHours) || 0,
      };
      ["_id", "Key", "Reporter", "CompletedAt", "Attachments", "ReviewStatus", "Project", "createdAt", "updatedAt", "__v", "CommentCount"].forEach((k) => delete body[k]);
      if (isNew) {
        const res = await taskApi.create({ ...body, Project: projectId });
        toast.success(`${res.task.Key} created`);
        onChanged?.(res.task);
        onClose();
      } else {
        const res = await taskApi.update(taskId, body);
        hydrate(res.task);
        toast.success("Saved");
        onChanged?.(res.task);
        load();
      }
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const remove = async () => {
    if (!confirmAction(`Delete ${task.Key}?`)) return;
    try {
      await taskApi.remove(taskId);
      toast.success("Task deleted");
      onChanged?.(null);
      onClose();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const addComment = async () => {
    if (!comment.trim()) return;
    try {
      const res = await taskApi.comment(taskId, comment.trim());
      setComments((c) => [...c, res.comment]);
      setComment("");
    } catch (e) { toast.error(errMsg(e)); }
  };

  const review = async (decision) => {
    try {
      const res = await taskApi.review(taskId, { decision, Reviewer: form.Reviewer || undefined, Body: reviewNote || undefined });
      toast.success(res.message);
      setReviewNote("");
      hydrate(res.task);
      onChanged?.(res.task);
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const upload = async (files) => {
    if (!files?.length) return;
    setUploading(true);
    try {
      await taskApi.upload(taskId, files);
      await load();
      onChanged?.();
    } catch (e) { toast.error(errMsg(e)); } finally { setUploading(false); }
  };

  const toggleCheck = (i) => setForm((f) => ({ ...f, Checklist: f.Checklist.map((c, k) => (k === i ? { ...c, Done: !c.Done } : c)) }));
  const addCheck = () => {
    if (!checkText.trim()) return;
    setForm((f) => ({ ...f, Checklist: [...(f.Checklist || []), { Text: checkText.trim(), Done: false }] }));
    setCheckText("");
  };

  const isReviewer = task?.Reviewer?._id && String(task.Reviewer._id) === String(user?._id || user?.id);
  const canDecide = can("tasks", "review") && task?.ReviewStatus === "Pending";

  return (
    <div className="fixed inset-0 z-[70] flex justify-end bg-black/40" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div className="sw w-full max-w-2xl h-full bg-slate-50 border-l border-gray-200 flex flex-col">
        {/* header */}
        <div className="flex items-center gap-2 px-5 py-3 bg-white border-b border-gray-200">
          <span className="tag" style={{ background: "var(--sun)" }}>{isNew ? "New task" : task?.Key || "…"}</span>
          {task?.Reporter?.Name && <span className="text-xs text-slate-500">reported by {task.Reporter.Name} · {timeAgo(task.createdAt)}</span>}
          <div className="flex-1" />
          {!isNew && can("tasks", "delete") && <button onClick={remove} className="p-2 rounded-lg hover:bg-red-50 text-[var(--coral)]" title="Delete"><Trash2 className="w-4 h-4" /></button>}
          <button onClick={onClose} className="p-2 rounded-lg hover:bg-slate-100"><X className="w-5 h-5" /></button>
        </div>

        {loading ? <div className="flex-1 flex items-center justify-center"><Loader2 className="w-6 h-6 animate-spin" /></div> : (
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            <input
              value={form.Title}
              disabled={!editable}
              onChange={set("Title")}
              placeholder="What needs to be done?"
              className="w-full text-xl font-semibold bg-transparent outline-none border-b-2 border-dashed border-slate-300 focus:border-gray-300 pb-1"
            />

            <div className="stk p-4 grid grid-cols-2 md:grid-cols-3 gap-3">
              <div><span className={lbl}>Status</span><LookupSelect category="task_status" value={form.Status} onChange={set("Status")} disabled={!editable} quickAdd={false} /></div>
              <div><span className={lbl}>Priority</span><LookupSelect category="priority" value={form.Priority} onChange={set("Priority")} disabled={!editable} quickAdd={false} /></div>
              <div><span className={lbl}>Type</span><LookupSelect category="task_type" value={form.Type} onChange={set("Type")} disabled={!editable} /></div>
              <div className="col-span-2 md:col-span-1"><span className={lbl}>Assignee</span><PeoplePicker people={people} value={form.Assignee} onChange={set("Assignee")} placeholder="Unassigned" /></div>
              <div><span className={lbl}>Start</span><input type="date" className={box} value={form.StartDate} onChange={set("StartDate")} disabled={!editable} /></div>
              <div><span className={lbl}>Due</span><input type="date" className={box} value={form.DueDate} onChange={set("DueDate")} disabled={!editable} /></div>
              <div><span className={lbl}>Estimate (h)</span><input type="number" min={0} step={0.5} className={box} value={form.EstimateHours} onChange={set("EstimateHours")} disabled={!editable} /></div>
              <div><span className={lbl}>Logged (h)</span><input type="number" min={0} step={0.5} className={box} value={form.LoggedHours} onChange={set("LoggedHours")} disabled={!editable} /></div>
              <div className="col-span-2 md:col-span-1"><span className={lbl}>Reviewer</span><PeoplePicker people={people} value={form.Reviewer} onChange={set("Reviewer")} placeholder="Nobody" /></div>
            </div>

            {sprints.length > 0 && (
              <div className="stk p-4"><span className={lbl}>Sprint</span>
                <select className={box} value={form.Sprint || ""} onChange={set("Sprint")} disabled={!editable}><option value="">Backlog (no sprint)</option>{sprints.map((x) => <option key={x._id} value={x._id}>{x.Name}{x.Status === "Active" ? " · active" : ""}</option>)}</select>
              </div>
            )}

            {form.Type === "bug" && (
              <div className="stk p-4 grid grid-cols-1 md:grid-cols-2 gap-3 border-l-4 !border-l-rose-400">
                <div><span className={lbl}>Severity</span><select className={box} value={form.Severity || ""} onChange={set("Severity")} disabled={!editable}><option value="">Select</option>{["minor", "major", "critical", "blocker"].map((x) => <option key={x}>{x}</option>)}</select></div>
                <div><span className={lbl}>Environment</span><input className={box} value={form.Environment || ""} onChange={set("Environment")} disabled={!editable} placeholder="Android 13 / Chrome 130 / v1.4.2" /></div>
                <div className="md:col-span-2"><span className={lbl}>Steps to reproduce</span><textarea rows={3} className={box} value={form.Steps || ""} onChange={set("Steps")} disabled={!editable} placeholder={"1. Open payments\n2. Tap Pay\n3. App closes"} /></div>
                <div><span className={lbl}>Expected</span><textarea rows={2} className={box} value={form.Expected || ""} onChange={set("Expected")} disabled={!editable} /></div>
                <div><span className={lbl}>Actual</span><textarea rows={2} className={box} value={form.Actual || ""} onChange={set("Actual")} disabled={!editable} /></div>
                <p className="md:col-span-2 text-xs text-slate-500">Add screenshots under Attachments below.</p>
              </div>
            )}

            <div>
              <span className={lbl}>Description</span>
              <textarea rows={5} className={box} value={form.Description || ""} onChange={set("Description")} disabled={!editable} placeholder="Details, acceptance criteria, links…" />
            </div>

            {/* checklist */}
            <div className="stk p-4">
              <p className="font-semibold mb-2">Checklist {form.Checklist?.length > 0 && <span className="text-xs text-slate-500">({form.Checklist.filter((c) => c.Done).length}/{form.Checklist.length})</span>}</p>
              <div className="space-y-1.5">
                {(form.Checklist || []).map((c, i) => (
                  <label key={i} className="flex items-center gap-2 text-sm group">
                    <input type="checkbox" checked={c.Done} disabled={!editable} onChange={() => toggleCheck(i)} className="w-4 h-4 accent-indigo-600" />
                    <span className={`flex-1 ${c.Done ? "line-through text-slate-400" : ""}`}>{c.Text}</span>
                    {editable && <button type="button" onClick={() => setForm((f) => ({ ...f, Checklist: f.Checklist.filter((_, k) => k !== i) }))} className="opacity-0 group-hover:opacity-100 text-slate-400 hover:text-[var(--coral)]"><X className="w-3.5 h-3.5" /></button>}
                  </label>
                ))}
              </div>
              {editable && (
                <div className="flex gap-2 mt-2">
                  <input value={checkText} onChange={(e) => setCheckText(e.target.value)} onKeyDown={(e) => e.key === "Enter" && addCheck()} placeholder="Add an item" className={box} />
                  <button className="stk-btn ghost" onClick={addCheck}><Plus className="w-4 h-4" /></button>
                </div>
              )}
            </div>

            <div className="flex justify-end">
              {editable && <button className="stk-btn dark" onClick={save} disabled={saving}>{saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />} {isNew ? "Create task" : "Save changes"}</button>}
            </div>

            {!isNew && (
              <>
                {/* review */}
                <div className="stk p-4" style={{ background: task?.ReviewStatus === "Pending" ? "#fffbd6" : undefined }}>
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-semibold flex items-center gap-1.5"><Eye className="w-4 h-4" /> Review</p>
                    <span className="tag" style={{ background: { Pending: "var(--sun)", Approved: "var(--mint)", Changes_Requested: "var(--coral)" }[task?.ReviewStatus] || "#e2e8f0" }}>
                      {(task?.ReviewStatus || "None").replace("_", " ")}
                    </span>
                  </div>
                  <textarea rows={2} className={box} value={reviewNote} onChange={(e) => setReviewNote(e.target.value)} placeholder={canDecide ? "Review comment (optional)" : "Note for the reviewer (optional)"} />
                  <div className="flex flex-wrap gap-2 mt-2 justify-end">
                    {can("tasks", "edit") && task?.ReviewStatus !== "Pending" && (
                      <button className="stk-btn" onClick={() => review("request")} disabled={!form.Reviewer}><Send className="w-4 h-4" /> Request review{!form.Reviewer && " (pick reviewer)"}</button>
                    )}
                    {canDecide && (
                      <>
                        <button className="stk-btn danger" onClick={() => review("changes")}><RotateCcw className="w-4 h-4" /> Request changes</button>
                        <button className="stk-btn success" onClick={() => review("approve")}><CheckCircle className="w-4 h-4" /> Approve</button>
                      </>
                    )}
                  </div>
                  {task?.ReviewStatus === "Pending" && !isReviewer && canDecide && <p className="text-xs text-slate-500 mt-1">You can decide as team lead.</p>}
                </div>

                <TaskTimer taskId={taskId} onChanged={onChanged} />

                {/* attachments */}
                <div className="stk p-4">
                  <div className="flex items-center justify-between mb-2">
                    <p className="font-semibold">Attachments</p>
                    {can("tasks", "edit") && (
                      <>
                        <input ref={fileRef} type="file" multiple hidden onChange={(e) => upload(e.target.files)} />
                        <button className="stk-btn ghost !py-1" onClick={() => fileRef.current?.click()} disabled={uploading}>{uploading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Paperclip className="w-4 h-4" />} Upload</button>
                      </>
                    )}
                  </div>
                  {!task?.Attachments?.length ? <p className="text-sm text-slate-500">No files yet.</p> : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {task.Attachments.map((a) => (
                        <div key={a} className="stk-sm p-2 text-xs relative group">
                          {/\.(png|jpe?g|gif|webp)$/i.test(a) ? <img src={fileUrl(a)} alt="" className="w-full h-20 object-cover rounded-lg mb-1" /> : null}
                          <a href={fileUrl(a)} target="_blank" rel="noreferrer" className="underline break-all">{a.split("/").pop().replace(/^\d+_/, "")}</a>
                          {can("tasks", "edit") && (
                            <button onClick={async () => { await taskApi.removeAttachment(taskId, a); load(); }} className="absolute top-1 right-1 bg-white rounded-full p-0.5 opacity-0 group-hover:opacity-100"><X className="w-3 h-3" /></button>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* comments & history */}
                <div className="stk p-4">
                  <p className="font-semibold mb-3">Comments & history</p>
                  <div className="space-y-3">
                    {comments.map((c) => c.Kind === "system" ? (
                      <p key={c._id} className="text-xs text-slate-500 flex items-center gap-1.5"><Settings2 className="w-3 h-3" /><b>{c.Author?.Name}</b> {c.Body} · {timeAgo(c.createdAt)}</p>
                    ) : (
                      <div key={c._id} className="flex gap-2.5 group">
                        <Avatar person={{ First_Name: c.Author?.Name }} size={30} />
                        <div className="flex-1 min-w-0">
                          <div className={`rounded-xl px-3 py-2 border border-gray-200 ${c.Kind === "review" ? (c.ReviewDecision === "Approved" ? "bg-[#d6fff6]" : c.ReviewDecision === "Changes_Requested" ? "bg-[#ffe0e6]" : "bg-[#fffbd6]") : "bg-white"}`}>
                            <p className="text-xs font-bold">{c.Author?.Name} {c.Kind === "review" && <span className="tag ml-1" style={{ background: "var(--sun)" }}>review</span>}</p>
                            <p className="text-sm whitespace-pre-wrap break-words">{c.Body}</p>
                          </div>
                          <p className="text-[11px] text-slate-400 mt-0.5 flex gap-2">
                            {timeAgo(c.createdAt)}
                            {String(c.Author?.id) === String(user?._id || user?.id) && (
                              <button className="opacity-0 group-hover:opacity-100 hover:text-[var(--coral)]" onClick={async () => { await taskApi.deleteComment(taskId, c._id); setComments((x) => x.filter((y) => y._id !== c._id)); }}>delete</button>
                            )}
                          </p>
                        </div>
                      </div>
                    ))}
                    <div ref={endRef} />
                  </div>
                  <div className="flex gap-2 mt-3">
                    <textarea rows={2} value={comment} onChange={(e) => setComment(e.target.value)} onKeyDown={(e) => { if (e.key === "Enter" && (e.ctrlKey || e.metaKey)) addComment(); }} placeholder="Write a comment… (Ctrl+Enter to send)" className={box} />
                    <button className="stk-btn self-end" onClick={addComment}><Send className="w-4 h-4" /></button>
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

