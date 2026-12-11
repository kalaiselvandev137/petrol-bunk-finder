import React, { useEffect, useState } from "react";
import { History, Search, RefreshCw } from "lucide-react";
import toast from "react-hot-toast";
import { homeApi, rbacApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { PageHeader, Btn, Spinner, Empty, Avatar, Chip, inputCls } from "../common/ui";

const ACTION_COLOR = { created: "#16a34a", updated: "#0284c7", deleted: "#dc2626", moved: "#7c3aed", stage_changed: "#9333ea", review_approved: "#16a34a", review_changes: "#ea580c", review_requested: "#f59e0b", commented: "#64748b", saved: "#0284c7" };

export default function ActivityLogPage() {
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [modules, setModules] = useState([]);
  const [filters, setFilters] = useState({ module: "", q: "" });
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);
  const rows = 30;

  const load = async () => {
    setLoading(true);
    try {
      const res = await homeApi.activity({ ...filters, first: page * rows, rows });
      setItems(res.items || []);
      setTotal(res.total || 0);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { rbacApi.modules().then((m) => setModules(m.modules || [])).catch(() => {}); }, []);
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [page, filters.module]);

  return (
    <div className="space-y-4">
      <PageHeader icon={History} title="Activity Log" subtitle="Who changed what, and when" actions={<Btn variant="light" icon={RefreshCw} onClick={load}>Refresh</Btn>} />
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-3 flex flex-col sm:flex-row gap-2">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input className={`${inputCls} pl-9`} placeholder="Search message or person, press Enter" value={filters.q} onChange={(e) => setFilters({ ...filters, q: e.target.value })} onKeyDown={(e) => e.key === "Enter" && (setPage(0), load())} />
        </div>
        <select className={`${inputCls} sm:w-60`} value={filters.module} onChange={(e) => { setPage(0); setFilters({ ...filters, module: e.target.value }); }}>
          <option value="">All modules</option>
          {modules.map((m) => <option key={m.key} value={m.key}>{m.label}</option>)}
        </select>
      </div>
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm divide-y divide-gray-100">
        {loading ? <Spinner /> : !items.length ? <Empty icon={History} title="Nothing logged yet" /> : items.map((a) => (
          <div key={a._id} className="flex items-start gap-3 px-4 py-3">
            <Avatar person={{ First_Name: a.Actor?.Name }} size={32} />
            <div className="flex-1 min-w-0">
              <p className="text-sm text-slate-800"><span className="font-semibold">{a.Actor?.Name}</span> {a.Message}</p>
              <div className="flex flex-wrap items-center gap-2 mt-1">
                <Chip color={ACTION_COLOR[a.Action] || "#64748b"}>{(a.Action || "").replace(/_/g, " ")}</Chip>
                <span className="text-xs text-slate-400">{modules.find((m) => m.key === a.Module)?.label || a.Module}</span>
                <span className="text-xs text-slate-400">{new Date(a.createdAt).toLocaleString("en-IN")}</span>
              </div>
            </div>
          </div>
        ))}
      </div>
      {total > rows && (
        <div className="flex items-center justify-between text-sm text-slate-600">
          <span>{page * rows + 1}–{Math.min(total, (page + 1) * rows)} of {total}</span>
          <div className="flex gap-2">
            <Btn variant="light" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Previous</Btn>
            <Btn variant="light" disabled={(page + 1) * rows >= total} onClick={() => setPage((p) => p + 1)}>Next</Btn>
          </div>
        </div>
      )}
    </div>
  );
}
