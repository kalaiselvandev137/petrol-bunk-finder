import React, { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Search, User, FolderKanban, ListChecks, FileText, Wallet, Target, BookOpen, Loader2, CornerDownLeft } from "lucide-react";
import { get } from "../../../shared/services/apiv2/rest";
import { useAccess } from "../../../shared/context/AccessContext";

const ICON = { Person: User, Project: FolderKanban, Task: ListChecks, File: FileText, Borrower: Wallet, Lead: Target, Article: BookOpen };

// Ctrl+K / ⌘K anywhere — people, projects, tasks, borrowers, leads, files, articles, menu pages
export default function SearchPalette() {
  const navigate = useNavigate();
  const { menus } = useAccess();
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [res, setRes] = useState([]);
  const [busy, setBusy] = useState(false);
  const [idx, setIdx] = useState(0);
  const timer = useRef(null);

  useEffect(() => {
    const key = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setOpen(true); } if (e.key === "Escape") setOpen(false); };
    window.addEventListener("keydown", key);
    return () => window.removeEventListener("keydown", key);
  }, []);
  useEffect(() => {
    clearTimeout(timer.current);
    if (q.trim().length < 2) { setRes([]); return; }
    setBusy(true);
    timer.current = setTimeout(() => get("/search", { q }).then((r) => { setRes(r.results); setIdx(0); }).finally(() => setBusy(false)), 250);
  }, [q]);

  const pages = q ? (menus || []).filter((m) => m.Label.toLowerCase().includes(q.toLowerCase())).slice(0, 4).map((m) => ({ type: "Page", title: m.Label, sub: m.Section, link: m.Path })) : [];
  const all = [...pages, ...res];
  const go = (r) => { setOpen(false); setQ(""); navigate(r.link); };

  return (
    <>
      <button onClick={() => setOpen(true)} className="hidden md:flex items-center gap-2 w-64 px-3 py-2 rounded-xl bg-slate-100/80 hover:bg-slate-100 text-sm text-slate-400">
        <Search className="w-4 h-4" /> Search everything <kbd className="ml-auto text-[10px] px-1.5 py-0.5 rounded bg-white ring-1 ring-slate-200 text-slate-500">Ctrl K</kbd>
      </button>
      <button onClick={() => setOpen(true)} className="md:hidden p-2.5 rounded-xl hover:bg-slate-100 text-slate-500"><Search className="w-5 h-5" /></button>
      {open && (
        <div className="fixed inset-0 z-[95] bg-black/40 backdrop-blur-sm flex items-start justify-center pt-[12vh] px-4" onMouseDown={(e) => e.target === e.currentTarget && setOpen(false)}>
          <div className="w-full max-w-xl bg-white rounded-2xl shadow-2xl ring-1 ring-slate-900/5 overflow-hidden">
            <div className="flex items-center gap-3 px-4 border-b border-slate-100">
              {busy ? <Loader2 className="w-5 h-5 text-slate-400 animate-spin" /> : <Search className="w-5 h-5 text-slate-400" />}
              <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search people, projects, tasks, borrowers, leads…" className="flex-1 py-4 text-base outline-none bg-transparent"
                onKeyDown={(e) => { if (e.key === "ArrowDown") { e.preventDefault(); setIdx((i) => Math.min(i + 1, all.length - 1)); } if (e.key === "ArrowUp") { e.preventDefault(); setIdx((i) => Math.max(i - 1, 0)); } if (e.key === "Enter" && all[idx]) go(all[idx]); }} />
            </div>
            <div className="max-h-[50vh] overflow-y-auto py-2">
              {q.length >= 2 && !busy && !all.length && <p className="px-4 py-8 text-center text-sm text-slate-400">No results for “{q}”</p>}
              {q.length < 2 && <p className="px-4 py-6 text-center text-sm text-slate-400">Type at least 2 letters</p>}
              {all.map((r, i) => { const I = ICON[r.type] || CornerDownLeft; return (
                <button key={`${r.type}${r.link}${i}`} onMouseEnter={() => setIdx(i)} onClick={() => go(r)} className={`w-full flex items-center gap-3 px-4 py-2.5 text-left ${i === idx ? "bg-indigo-50" : ""}`}>
                  <span className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500" style={r.color ? { background: `${r.color}1f`, color: r.color } : undefined}><I className="w-4 h-4" /></span>
                  <span className="flex-1 min-w-0"><span className="block text-sm font-medium text-slate-900 truncate">{r.title}</span>{r.sub && <span className="block text-xs text-slate-500 truncate">{r.sub}</span>}</span>
                  <span className="text-[11px] text-slate-400">{r.type}</span>
                </button>
              ); })}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
