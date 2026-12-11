import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { FileKey, Search, FolderKanban, ExternalLink } from "lucide-react";
import toast from "react-hot-toast";
import { projectApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { PageHeader, Spinner, Empty, inputCls } from "../common/ui";
import VaultBoard from "./VaultBoard";

// v2.14 — every project's access keys (FTP, SFTP, servers, AWS, .ppk / .pem) in one place.
// The same list also lives on each project's "Access keys" tab.
const LAST = "fp_keys_project";

export default function ProjectKeysPage() {
  const [projects, setProjects] = useState(null);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(() => { try { return localStorage.getItem(LAST) || ""; } catch { return ""; } });

  useEffect(() => {
    projectApi.list().then((r) => {
      const list = (r.projects || []).filter((p) => p.Status !== "Archived");
      setProjects(list);
      setSel((s) => (list.some((p) => p._id === s) ? s : list[0]?._id || ""));
    }).catch((e) => { toast.error(errMsg(e)); setProjects([]); });
  }, []);
  useEffect(() => { try { if (sel) localStorage.setItem(LAST, sel); } catch { /* ignore */ } }, [sel]);

  const shown = useMemo(() => (projects || []).filter((p) => `${p.Code} ${p.Name} ${p.Client || ""}`.toLowerCase().includes(q.toLowerCase())), [projects, q]);
  const current = (projects || []).find((p) => p._id === sel);

  return (
    <div className="space-y-5">
      <PageHeader icon={FileKey} title="Project Access Keys" subtitle="FTP, SFTP, server, database, AWS logins and .ppk / .pem files for each project — only the project's members (or the people chosen) can open them, and every open is logged." />
      {!projects ? <Spinner /> : !projects.length ? (
        <Empty icon={FolderKanban} title="No projects" text="You are not a member of any project yet." />
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-[260px_1fr] gap-4">
          <div className="bg-white border border-slate-200/80 rounded-xl p-2 h-fit">
            <div className="relative p-1">
              <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Find a project…" className={`${inputCls} pl-9`} />
            </div>
            <div className="max-h-[65vh] overflow-y-auto mt-1">
              {shown.map((p) => (
                <button key={p._id} type="button" onClick={() => setSel(p._id)} className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center gap-2 ${sel === p._id ? "bg-indigo-50 text-indigo-700 font-medium" : "text-slate-700 hover:bg-slate-50"}`}>
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: p.Color || "#6366f1" }} />
                  <span className="truncate flex-1">{p.Name}</span>
                  <span className="text-[11px] text-slate-400">{p.Code}</span>
                </button>
              ))}
            </div>
          </div>
          <div className="bg-white border border-slate-200/80 rounded-xl p-4 min-w-0">
            {current && (
              <div className="flex items-center gap-2 mb-3 text-sm">
                <span className="w-2.5 h-2.5 rounded-full" style={{ background: current.Color || "#6366f1" }} />
                <span className="font-semibold text-slate-900">{current.Name}</span>
                <Link to={`/dashboard/projects/${current._id}?tab=access`} className="text-indigo-600 hover:underline inline-flex items-center gap-1 ml-auto text-xs">Open project <ExternalLink className="w-3.5 h-3.5" /></Link>
              </div>
            )}
            {sel && <VaultBoard key={sel} projectId={sel} />}
          </div>
        </div>
      )}
    </div>
  );
}
