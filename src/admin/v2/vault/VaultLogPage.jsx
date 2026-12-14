import React, { useCallback, useEffect, useState } from "react";
import { ScrollText, Search, RefreshCw, Eye, Copy, Download, ShieldAlert } from "lucide-react";
import toast from "react-hot-toast";
import { vaultApi } from "../../../shared/services/apiv2/vaultApi";
import { errMsg } from "../../../shared/services/apiv2/http";
import { PageHeader, Btn, StatCard, Panel, Spinner, Empty, Chip, inputCls } from "../common/ui";
import { ACTION_TEXT, ACTION_COLOR } from "./VaultBoard";

// v2.14 — who opened / copied / downloaded which credential, and when
export default function VaultLogPage() {
  const [f, setF] = useState({ q: "", action: "", from: "", to: "" });
  const [page, setPage] = useState(0);
  const [data, setData] = useState({ logs: [], total: 0, last30: {} });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try { setData(await vaultApi.logs({ ...Object.fromEntries(Object.entries(f).filter(([, v]) => v)), page })); }
    catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, [f, page]);
  useEffect(() => { const t = setTimeout(load, f.q ? 300 : 0); return () => clearTimeout(t); }, [load, f.q]);
  const set = (k) => (e) => { setPage(0); setF((x) => ({ ...x, [k]: e.target.value })); };
  const L = data.last30 || {};

  return (
    <div className="space-y-5">
      <PageHeader icon={ScrollText} title="Vault Access Log" subtitle="Every unlock, view, copy, download and change in the Credentials Vault and project access keys." actions={<Btn variant="light" icon={RefreshCw} onClick={load}>Refresh</Btn>} />
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <StatCard label="Passwords viewed (30 days)" value={L.reveal || 0} icon={Eye} color="#2563eb" />
        <StatCard label="Copied (30 days)" value={L.copy || 0} icon={Copy} color="#7c3aed" />
        <StatCard label="Key files downloaded" value={L.download || 0} icon={Download} color="#0f766e" />
        <StatCard label="Wrong vault passwords" value={L.unlock_failed || 0} icon={ShieldAlert} color="#dc2626" />
      </div>
      <Panel bodyClass="p-0">
        <div className="flex flex-wrap gap-2 p-3 border-b border-slate-100">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input value={f.q} onChange={set("q")} placeholder="Search person or item…" className={`${inputCls} pl-9`} />
          </div>
          <select value={f.action} onChange={set("action")} className={`${inputCls} w-auto`}>
            <option value="">All actions</option>
            {Object.keys(ACTION_TEXT).map((a) => <option key={a} value={a}>{a.replace("_", " ")}</option>)}
          </select>
          <input type="date" value={f.from} onChange={set("from")} className={`${inputCls} w-auto`} title="From" />
          <input type="date" value={f.to} onChange={set("to")} className={`${inputCls} w-auto`} title="To" />
        </div>
        {loading ? <Spinner /> : !data.logs.length ? <Empty icon={ScrollText} title="Nothing logged" text="Vault activity will show up here." /> : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead><tr className="text-left text-slate-500 border-b border-slate-100">
                <th className="px-4 py-2.5 font-medium">When</th><th className="px-3 py-2.5 font-medium">Who</th><th className="px-3 py-2.5 font-medium">Action</th><th className="px-3 py-2.5 font-medium">Item</th><th className="px-3 py-2.5 font-medium">Device</th>
              </tr></thead>
              <tbody>
                {data.logs.map((l) => (
                  <tr key={l._id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                    <td className="px-4 py-2 whitespace-nowrap text-slate-600">{new Date(l.createdAt).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}</td>
                    <td className="px-3 py-2"><span className="font-medium text-slate-800">{l.Actor?.Name}</span><span className="block text-xs text-slate-500">{l.Actor?.Role}</span></td>
                    <td className="px-3 py-2"><Chip color={ACTION_COLOR[l.Action] || "#64748b"}>{l.Action.replace("_", " ")}</Chip></td>
                    <td className="px-3 py-2 text-slate-800">{l.ItemTitle || "—"}{l.Field ? <span className="text-xs text-slate-500"> · {l.Field}</span> : null}{l.Project ? <span className="block text-xs text-slate-500">project key</span> : null}</td>
                    <td className="px-3 py-2 text-xs text-slate-500 max-w-[260px] truncate" title={l.Agent}>{l.Ip}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="flex items-center justify-between px-4 py-2.5 border-t border-slate-100 text-sm text-slate-500">
          <span>{data.total} entries</span>
          <span className="flex gap-2">
            <Btn variant="light" disabled={page === 0} onClick={() => setPage((p) => p - 1)}>Newer</Btn>
            <Btn variant="light" disabled={(page + 1) * 100 >= data.total} onClick={() => setPage((p) => p + 1)}>Older</Btn>
          </span>
        </div>
      </Panel>
    </div>
  );
}
