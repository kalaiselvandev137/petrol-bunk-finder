import React, { useState } from "react";
import { Plus, MessageSquare, CalendarDays, CheckSquare, Paperclip, Eye } from "lucide-react";
import { Avatar, fmtDate } from "../common/ui";

const REVIEW_COLORS = { Pending: "#f59e0b", Approved: "#16a34a", Changes_Requested: "#dc2626" };

export function TaskCard({ t, labelOf, colorOf, onOpen, draggable, onDragStart, onDragOver, onDrop, showProject }) {
  const done = (t.Checklist || []).filter((c) => c.Done).length;
  const late = t.DueDate && new Date(t.DueDate) < new Date() && !t.CompletedAt;
  return (
    <div
      draggable={draggable}
      onDragStart={onDragStart}
      onDragOver={onDragOver}
      onDrop={onDrop}
      onClick={() => onOpen(t)}
      className="stk-sm stk-hover p-2.5 cursor-pointer bg-white"
      style={{ borderLeft: `3px solid ${colorOf("priority", t.Priority)}` }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-semibold text-slate-500">{t.Key}{showProject && t.Project?.Name ? ` · ${t.Project.Name}` : ""}</span>
        <span className="tag" style={{ background: colorOf("task_type", t.Type) }}>{labelOf("task_type", t.Type)}</span>
      </div>
      <p className="text-sm font-semibold mt-1 leading-snug">{t.Title}</p>
      {t.ReviewStatus && t.ReviewStatus !== "None" && (
        <span className="tag mt-1.5" style={{ background: REVIEW_COLORS[t.ReviewStatus] }}><Eye className="w-3 h-3" /> {t.ReviewStatus.replace("_", " ")}</span>
      )}
      <div className="flex items-center justify-between mt-2">
        <div className="flex items-center gap-2.5 text-[11px] text-slate-500">
          {t.DueDate && <span className={`inline-flex items-center gap-0.5 ${late ? "text-[var(--coral)] font-bold" : ""}`}><CalendarDays className="w-3 h-3" />{fmtDate(t.DueDate).slice(0, 6)}</span>}
          {(t.Checklist || []).length > 0 && <span className="inline-flex items-center gap-0.5"><CheckSquare className="w-3 h-3" />{done}/{t.Checklist.length}</span>}
          {t.CommentCount > 0 && <span className="inline-flex items-center gap-0.5"><MessageSquare className="w-3 h-3" />{t.CommentCount}</span>}
          {(t.Attachments || []).length > 0 && <span className="inline-flex items-center gap-0.5"><Paperclip className="w-3 h-3" />{t.Attachments.length}</span>}
        </div>
        {t.Assignee ? <Avatar person={t.Assignee} size={24} /> : <span className="w-6 h-6 rounded-full border border-dashed border-slate-300" title="Unassigned" />}
      </div>
    </div>
  );
}

export default function KanbanBoard({ tasks, statuses, labelOf, colorOf, onOpen, onMove, onQuickAdd, canEdit, canCreate }) {
  const [over, setOver] = useState(null);
  const [adding, setAdding] = useState(null);
  const [title, setTitle] = useState("");

  const column = (status) => tasks.filter((t) => t.Status === status).sort((a, b) => (a.Order || 0) - (b.Order || 0));

  const drop = (e, status, beforeId) => {
    e.preventDefault();
    e.stopPropagation();
    setOver(null);
    const id = e.dataTransfer.getData("task");
    if (!id) return;
    const ids = column(status).map((t) => t._id).filter((x) => x !== id);
    const at = beforeId ? ids.indexOf(beforeId) : -1;
    if (at >= 0) ids.splice(at, 0, id); else ids.push(id);
    onMove(id, status, ids);
  };

  const submitQuick = (status) => {
    if (title.trim()) onQuickAdd(status, title.trim());
    setTitle("");
    setAdding(null);
  };

  return (
    <div className="flex gap-4 overflow-x-auto pb-3">
      {statuses.map((s) => {
        const list = column(s.Value);
        return (
          <div
            key={s._id}
            onDragOver={(e) => { e.preventDefault(); setOver(s.Value); }}
            onDragLeave={() => setOver(null)}
            onDrop={(e) => drop(e, s.Value)}
            className={`col-drop min-w-[270px] w-[270px] rounded-xl p-2 bg-slate-50 ${over === s.Value ? "over" : ""}`}
          >
            <div className="flex items-center justify-between px-1 mb-2">
              <span className="tag text-sm" style={{ background: s.Color }}>{s.Label}</span>
              <span className="text-sm font-semibold">{list.length}</span>
            </div>
            <div className="space-y-2.5 min-h-[60px]">
              {list.map((t) => (
                <TaskCard
                  key={t._id}
                  t={t}
                  labelOf={labelOf}
                  colorOf={colorOf}
                  onOpen={onOpen}
                  draggable={canEdit}
                  onDragStart={(e) => e.dataTransfer.setData("task", t._id)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={(e) => drop(e, s.Value, t._id)}
                />
              ))}
            </div>
            {canCreate && (adding === s.Value ? (
              <div className="mt-2.5 stk-sm p-2 bg-white">
                <textarea
                  autoFocus
                  rows={2}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); submitQuick(s.Value); } if (e.key === "Escape") setAdding(null); }}
                  placeholder="Task title, press Enter"
                  className="w-full text-sm outline-none resize-none"
                />
                <div className="flex gap-2 justify-end">
                  <button className="stk-btn ghost !py-1 !px-3 !text-xs" onClick={() => setAdding(null)}>Cancel</button>
                  <button className="stk-btn !py-1 !px-3 !text-xs" onClick={() => submitQuick(s.Value)}>Add</button>
                </div>
              </div>
            ) : (
              <button onClick={() => { setAdding(s.Value); setTitle(""); }} className="mt-2.5 w-full flex items-center justify-center gap-1 py-2 rounded-xl border border-dashed border-slate-300 text-sm font-semibold text-slate-500 hover:border-slate-400 hover:text-slate-900">
                <Plus className="w-4 h-4" /> Add task
              </button>
            ))}
          </div>
        );
      })}
    </div>
  );
}
