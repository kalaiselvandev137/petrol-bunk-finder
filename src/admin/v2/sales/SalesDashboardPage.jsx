import React, { useEffect, useState } from "react";
import { BarChart3, Users, Wallet, TrendingUp, AlertTriangle, Target, Plus, Pencil, Trash2, Copy, RefreshCw, Gauge, Trophy } from "lucide-react";
import {
  ResponsiveContainer, ComposedChart, Bar, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend,
  PieChart, Pie, Cell, BarChart,
} from "recharts";
import toast from "react-hot-toast";
import CheckInCard from "../attendance/CheckInCard";
import { salesApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, Modal, Field, inputCls, StatCard, Spinner, Empty, inr, inrShort, Avatar, confirmAction } from "../common/ui";

const thisMonth = () => new Date().toLocaleDateString("en-CA").slice(0, 7);
const prevMonth = (ym) => {
  const [y, m] = ym.split("-").map(Number);
  const d = new Date(y, m - 2, 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
};
const PALETTE = ["#2563eb", "#16a34a", "#f59e0b", "#dc2626", "#7c3aed", "#db2777", "#0891b2", "#65a30d"];

function Progress({ value }) {
  if (value === null || value === undefined) return <span className="text-xs text-slate-400">no target</span>;
  const color = value >= 100 ? "#16a34a" : value >= 60 ? "#f59e0b" : "#dc2626";
  return (
    <div className="flex items-center gap-2 min-w-[120px]">
      <div className="flex-1 h-2 bg-slate-100 rounded-full overflow-hidden">
        <div className="h-full rounded-full" style={{ width: `${Math.min(value, 100)}%`, background: color }} />
      </div>
      <span className="text-xs font-semibold w-10 text-right" style={{ color }}>{value}%</span>
    </div>
  );
}

export default function SalesDashboardPage() {
  const { can } = useAccess();
  const [month, setMonth] = useState(thisMonth());
  const [salesman, setSalesman] = useState("");
  const [data, setData] = useState(null);
  const [salesmen, setSalesmen] = useState([]);
  const [loading, setLoading] = useState(true);
  const [targetForm, setTargetForm] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      setData(await salesApi.overview({ month, salesman: salesman || undefined }));
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, [month, salesman]);
  useEffect(() => { salesApi.salesmen().then((r) => setSalesmen(r.salesmen || [])).catch(() => {}); }, []);

  const openTarget = (row) => {
    const t = row?.target;
    setTargetForm({
      _id: t?._id,
      SalesmanName: row?.SalesmanName || "",
      Month: month,
      TargetBorrowers: t?.TargetBorrowers || "",
      TargetApprovedAmount: t?.TargetApprovedAmount || "",
      TargetActiveAmount: t?.TargetActiveAmount || "",
      Notes: t?.Notes || "",
    });
  };

  const saveTarget = async () => {
    if (!targetForm.SalesmanName) return toast.error("Choose a salesman");
    setSaving(true);
    try {
      const emp = salesmen.find((s) => s.First_Name === targetForm.SalesmanName);
      await salesApi.saveTarget({ ...targetForm, Employee: emp?._id || undefined });
      toast.success("Target saved");
      setTargetForm(null);
      load();
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  const removeTarget = async (row) => {
    if (!confirmAction(`Remove ${row.SalesmanName}'s target for ${month}?`)) return;
    try { await salesApi.deleteTarget(row.target._id); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  const copyLast = async () => {
    try {
      const res = await salesApi.copyTargets(prevMonth(month), month);
      toast.success(res.message);
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };

  if (loading && !data) return <Spinner />;
  const T = data?.totals || {};
  const viewAll = data?.viewAll;

  return (
    <div className="space-y-4">
      <PageHeader
        icon={BarChart3}
        title="Sales Dashboard"
        subtitle={viewAll ? "Team performance, targets and portfolio health" : "Your performance against your targets"}
        actions={
          <>
            <input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className={`${inputCls} w-auto`} />
            {viewAll && (
              <select value={salesman} onChange={(e) => setSalesman(e.target.value)} className={`${inputCls} w-auto`}>
                <option value="">All salesmen</option>
                {salesmen.map((s) => <option key={s.First_Name} value={s.First_Name}>{s.First_Name} {s.Last_Name}</option>)}
              </select>
            )}
            <Btn variant="light" icon={RefreshCw} onClick={load} loading={loading}>Refresh</Btn>
          </>
        }
      />

      <CheckInCard compact />

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
        <StatCard label="Borrowers" value={T.borrowers || 0} icon={Users} color="#2563eb" sub={`${T.active || 0} active`} />
        <StatCard label="Approved lines" value={inrShort(T.approved)} icon={Wallet} color="#16a34a" />
        <StatCard label="Active amount" value={inrShort(T.activeAmount)} icon={TrendingUp} color="#0891b2" />
        <StatCard label="Utilisation" value={`${T.utilization || 0}%`} icon={Gauge} color="#7c3aed" sub="active ÷ approved" />
        <StatCard label="At risk" value={T.atRisk || 0} icon={AlertTriangle} color="#dc2626" sub="DPD above 0" />
      </div>

      {/* Targets */}
      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 px-4 py-3 border-b border-gray-100">
          <h3 className="font-semibold text-slate-900 inline-flex items-center gap-2"><Target className="w-4 h-4" /> Targets for {new Date(`${month}-01`).toLocaleDateString("en-IN", { month: "long", year: "numeric" })}</h3>
          <div className="flex gap-2">
            {can("sales_targets", "create") && <Btn variant="light" icon={Copy} onClick={copyLast}>Copy last month</Btn>}
            {can("sales_targets", "create") && <Btn icon={Plus} onClick={() => openTarget(null)}>Add target</Btn>}
          </div>
        </div>
        {!data?.targets?.length ? (
          <Empty icon={Target} title="No targets or activations this month" text={can("sales_targets", "create") ? "Add a target for each salesman to track progress." : "Your manager hasn't set a target yet."} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 text-slate-600">
                <tr>
                  <th className="text-left px-4 py-2.5 font-medium">Salesman</th>
                  <th className="text-left px-4 py-2.5 font-medium">Borrowers</th>
                  <th className="text-left px-4 py-2.5 font-medium">Approved amount</th>
                  <th className="text-left px-4 py-2.5 font-medium">Active amount</th>
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.targets.map((r) => (
                  <tr key={r.SalesmanName} className="border-t border-gray-100">
                    <td className="px-4 py-3"><span className="inline-flex items-center gap-2 font-medium"><Avatar person={{ First_Name: r.SalesmanName }} size={28} />{r.SalesmanName}</span></td>
                    <td className="px-4 py-3">
                      <p className="text-xs text-slate-500 mb-1">{r.achieved.borrowers} / {r.target?.TargetBorrowers ?? "—"}</p>
                      <Progress value={r.progress.borrowers} />
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs text-slate-500 mb-1">{inrShort(r.achieved.approved)} / {r.target ? inrShort(r.target.TargetApprovedAmount) : "—"}</p>
                      <Progress value={r.progress.approved} />
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-xs text-slate-500 mb-1">{inrShort(r.achieved.activeAmount)} / {r.target ? inrShort(r.target.TargetActiveAmount) : "—"}</p>
                      <Progress value={r.progress.activeAmount} />
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      {(r.target ? can("sales_targets", "edit") : can("sales_targets", "create")) && (
                        <button onClick={() => openTarget(r)} className="p-1.5 rounded hover:bg-slate-100" title={r.target ? "Modify target" : "Set target"}>{r.target ? <Pencil className="w-4 h-4" /> : <Plus className="w-4 h-4" />}</button>
                      )}
                      {r.target && can("sales_targets", "delete") && <button onClick={() => removeTarget(r)} className="p-1.5 rounded hover:bg-red-50 text-red-600"><Trash2 className="w-4 h-4" /></button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-4">
        <div className="xl:col-span-2 bg-white border border-slate-200/80 rounded-2xl shadow-sm p-4">
          <h3 className="font-semibold text-slate-900 mb-3">Last 12 months</h3>
          <ResponsiveContainer width="100%" height={280}>
            <ComposedChart data={data?.trend || []}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="label" fontSize={12} />
              <YAxis yAxisId="l" fontSize={12} tickFormatter={inrShort} width={80} />
              <YAxis yAxisId="r" orientation="right" fontSize={12} allowDecimals={false} />
              <Tooltip formatter={(v, n) => (n === "New borrowers" ? v : inr(v))} />
              <Legend />
              <Bar yAxisId="l" dataKey="approved" name="Approved" fill="#2563eb" radius={[4, 4, 0, 0]} />
              <Bar yAxisId="l" dataKey="activeAmount" name="Active" fill="#93c5fd" radius={[4, 4, 0, 0]} />
              <Line yAxisId="r" type="monotone" dataKey="borrowers" name="New borrowers" stroke="#f59e0b" strokeWidth={2} dot={{ r: 3 }} />
            </ComposedChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-4">
          <h3 className="font-semibold text-slate-900 mb-3">Repayment health (DPD)</h3>
          <ResponsiveContainer width="100%" height={220}>
            <PieChart>
              <Pie data={data?.dpd || []} dataKey="value" nameKey="name" innerRadius={50} outerRadius={85} paddingAngle={2}>
                {(data?.dpd || []).map((d, i) => <Cell key={i} fill={d.color} />)}
              </Pie>
              <Tooltip />
            </PieChart>
          </ResponsiveContainer>
          <div className="grid grid-cols-2 gap-2 text-xs">
            {(data?.dpd || []).map((d) => (
              <span key={d.name} className="inline-flex items-center gap-1.5"><span className="w-2.5 h-2.5 rounded-full" style={{ background: d.color }} />{d.name}: <b>{d.value}</b></span>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
        {viewAll && (
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-4">
            <h3 className="font-semibold text-slate-900 mb-3 inline-flex items-center gap-2"><Trophy className="w-4 h-4 text-amber-500" /> Salesman comparison</h3>
            <ResponsiveContainer width="100%" height={Math.max(220, (data?.perSalesman?.length || 0) * 36)}>
              <BarChart data={data?.perSalesman || []} layout="vertical" margin={{ left: 10 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} />
                <XAxis type="number" fontSize={12} tickFormatter={inrShort} />
                <YAxis type="category" dataKey="name" width={100} fontSize={12} />
                <Tooltip formatter={(v) => inr(v)} />
                <Legend />
                <Bar dataKey="approved" name="Approved" fill="#2563eb" radius={[0, 4, 4, 0]} />
                <Bar dataKey="activeAmount" name="Active" fill="#16a34a" radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-4">
          <h3 className="font-semibold text-slate-900 mb-3">Business types</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data?.businessTypes || []}>
              <CartesianGrid strokeDasharray="3 3" vertical={false} />
              <XAxis dataKey="name" fontSize={11} interval={0} angle={-15} textAnchor="end" height={50} />
              <YAxis allowDecimals={false} fontSize={12} />
              <Tooltip />
              <Bar dataKey="value" name="Borrowers" radius={[4, 4, 0, 0]}>
                {(data?.businessTypes || []).map((_, i) => <Cell key={i} fill={PALETTE[i % PALETTE.length]} />)}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {viewAll && data?.perSalesman?.length > 0 && (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                {["#", "Salesman", "Borrowers", "Active", "Approved", "Active amount", "Avg ROI", "DPD 1–30", "DPD 31–60", "DPD 60+"].map((h) => (
                  <th key={h} className="text-left px-4 py-2.5 font-medium whitespace-nowrap">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.perSalesman.map((s, i) => (
                <tr key={s.name} className="border-t border-gray-100">
                  <td className="px-4 py-2.5 text-slate-400">{i + 1}</td>
                  <td className="px-4 py-2.5 font-medium">{s.name}</td>
                  <td className="px-4 py-2.5">{s.borrowers}</td>
                  <td className="px-4 py-2.5">{s.active}</td>
                  <td className="px-4 py-2.5">{inr(s.approved)}</td>
                  <td className="px-4 py-2.5">{inr(s.activeAmount)}</td>
                  <td className="px-4 py-2.5">{s.avgRoi ? `${s.avgRoi.toFixed(1)}%` : "—"}</td>
                  <td className="px-4 py-2.5 text-amber-600">{s.dpd30}</td>
                  <td className="px-4 py-2.5 text-orange-600">{s.dpd60}</td>
                  <td className="px-4 py-2.5 text-red-600">{s.dpd60p}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!targetForm} onClose={() => setTargetForm(null)} title={targetForm?._id ? "Modify target" : "Add target"} width="max-w-lg"
        footer={<><Btn variant="light" onClick={() => setTargetForm(null)}>Cancel</Btn><Btn loading={saving} onClick={saveTarget}>Save target</Btn></>}>
        {targetForm && (
          <div className="grid grid-cols-2 gap-4">
            <Field label="Salesman" required className="col-span-2">
              <select className={inputCls} value={targetForm.SalesmanName} disabled={!!targetForm._id} onChange={(e) => setTargetForm({ ...targetForm, SalesmanName: e.target.value })}>
                <option value="">Select</option>
                {salesmen.map((s) => <option key={s.First_Name} value={s.First_Name}>{s.First_Name} {s.Last_Name}</option>)}
              </select>
            </Field>
            <Field label="Month" required><input type="month" className={inputCls} value={targetForm.Month} onChange={(e) => setTargetForm({ ...targetForm, Month: e.target.value })} /></Field>
            <Field label="New borrowers"><input type="number" min={0} className={inputCls} value={targetForm.TargetBorrowers} onChange={(e) => setTargetForm({ ...targetForm, TargetBorrowers: e.target.value })} /></Field>
            <Field label="Approved amount (₹)"><input type="number" min={0} className={inputCls} value={targetForm.TargetApprovedAmount} onChange={(e) => setTargetForm({ ...targetForm, TargetApprovedAmount: e.target.value })} /></Field>
            <Field label="Active amount (₹)"><input type="number" min={0} className={inputCls} value={targetForm.TargetActiveAmount} onChange={(e) => setTargetForm({ ...targetForm, TargetActiveAmount: e.target.value })} /></Field>
            <Field label="Notes" className="col-span-2"><input className={inputCls} value={targetForm.Notes} onChange={(e) => setTargetForm({ ...targetForm, Notes: e.target.value })} /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
