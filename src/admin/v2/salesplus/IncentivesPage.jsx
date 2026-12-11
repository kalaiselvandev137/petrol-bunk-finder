import React, { useEffect, useState } from "react";
import { Award, Plus, Trash2, Settings2 } from "lucide-react";
import toast from "react-hot-toast";
import { get, post, del, money } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, Modal, Field, inputCls, StatCard, Spinner, Empty, Avatar } from "../common/ui";

const METRIC = { approved: "Approved amount", activeAmount: "Active amount", borrowers: "New borrowers" };

export default function IncentivesPage() {
  const { can } = useAccess();
  const [month, setMonth] = useState(new Date().toLocaleDateString("en-CA").slice(0, 7));
  const [data, setData] = useState(null);
  const [rule, setRule] = useState(null);
  const load = () => get("/incentives/payouts", { month }).then(setData);
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [month]);
  const save = async () => { try { await post("/incentives/rules", rule); toast.success("Rule saved"); setRule(null); load(); } catch (e) { toast.error(errMsg(e)); } };
  const slabs = (r) => r.Slabs || [];
  if (!data) return <Spinner />;
  return (
    <div className="space-y-6">
      <PageHeader icon={Award} title="Incentives" subtitle="Payout from target achievement (targets are set on the Sales Dashboard)"
        actions={<><input type="month" value={month} onChange={(e) => setMonth(e.target.value)} className={`${inputCls} w-auto`} />
          {can("incentives", "edit") && <Btn variant="light" icon={Settings2} onClick={() => setRule(data.rule || { Name: "Monthly incentive", Metric: "approved", Slabs: [{ FromPct: 80, ToPct: 100, Type: "fixed", Value: 2000 }, { FromPct: 100, ToPct: 120, Type: "fixed", Value: 5000 }, { FromPct: 120, ToPct: 1000, Type: "fixed", Value: 8000 }] })}>Incentive rule</Btn>}</>} />
      {!data.rule ? <div className="bg-white border border-slate-200/80 rounded-2xl"><Empty icon={Award} title="No incentive rule yet" text="Create a rule with slabs, e.g. 80–100% of target → ₹2,000." /></div> : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
            <StatCard label="Total payout" value={money(data.total)} icon={Award} color="#059669" />
            <StatCard label="Based on" value={METRIC[data.rule.Metric]} icon={Settings2} />
            <StatCard label="Slabs" value={data.rule.Slabs.map((s) => `${s.FromPct}%+`).join(" · ")} icon={Award} color="#d97706" />
          </div>
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm divide-y divide-slate-100">
            {!data.rows.length && <p className="px-5 py-10 text-center text-sm text-slate-400">No targets set for this month.</p>}
            {data.rows.map((r) => (
              <div key={r.SalesmanName} className="flex items-center gap-4 px-5 py-4">
                <Avatar person={{ First_Name: r.SalesmanName }} size={38} />
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-slate-900">{r.SalesmanName}</p>
                  <div className="flex items-center gap-3 mt-1"><div className="flex-1 h-2 rounded-full bg-slate-100 overflow-hidden"><div className="h-full rounded-full" style={{ width: `${Math.min(100, r.pct)}%`, background: r.pct >= 100 ? "#059669" : r.pct >= 80 ? "#d97706" : "#e11d48" }} /></div><span className="text-xs font-semibold w-12">{r.pct}%</span></div>
                  <p className="text-xs text-slate-500 mt-1">{r.metric === "borrowers" ? r.achieved : money(r.achieved)} of {r.metric === "borrowers" ? r.target : money(r.target)}</p>
                </div>
                <p className={`text-lg font-bold ${r.payout ? "text-emerald-600" : "text-slate-300"}`}>{money(r.payout)}</p>
              </div>
            ))}
          </div>
        </>
      )}
      <Modal open={!!rule} onClose={() => setRule(null)} title="Incentive rule" footer={<><Btn variant="light" onClick={() => setRule(null)}>Cancel</Btn><Btn onClick={save}>Save</Btn></>}>
        {rule && (
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-3">
              <Field label="Name"><input className={inputCls} value={rule.Name} onChange={(e) => setRule({ ...rule, Name: e.target.value })} /></Field>
              <Field label="Measured on"><select className={inputCls} value={rule.Metric} onChange={(e) => setRule({ ...rule, Metric: e.target.value })}>{Object.entries(METRIC).map(([k, v]) => <option key={k} value={k}>{v}</option>)}</select></Field>
            </div>
            <p className="text-sm font-medium text-slate-700">Slabs (% of target achieved)</p>
            {slabs(rule).map((s, i) => (
              <div key={i} className="flex items-center gap-2 text-sm">
                <input type="number" className={`${inputCls} w-20`} value={s.FromPct} onChange={(e) => setRule({ ...rule, Slabs: slabs(rule).map((x, j) => (j === i ? { ...x, FromPct: Number(e.target.value) } : x)) })} />% to
                <input type="number" className={`${inputCls} w-20`} value={s.ToPct} onChange={(e) => setRule({ ...rule, Slabs: slabs(rule).map((x, j) => (j === i ? { ...x, ToPct: Number(e.target.value) } : x)) })} />% →
                <select className={`${inputCls} w-28`} value={s.Type} onChange={(e) => setRule({ ...rule, Slabs: slabs(rule).map((x, j) => (j === i ? { ...x, Type: e.target.value } : x)) })}><option value="fixed">₹ fixed</option><option value="percent">% of value</option></select>
                <input type="number" className={`${inputCls} w-24`} value={s.Value} onChange={(e) => setRule({ ...rule, Slabs: slabs(rule).map((x, j) => (j === i ? { ...x, Value: Number(e.target.value) } : x)) })} />
                <button onClick={() => setRule({ ...rule, Slabs: slabs(rule).filter((_, j) => j !== i) })} className="p-1.5 text-rose-500"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
            <button onClick={() => setRule({ ...rule, Slabs: [...slabs(rule), { FromPct: 0, ToPct: 100, Type: "fixed", Value: 0 }] })} className="text-sm text-indigo-600"><Plus className="w-3.5 h-3.5 inline" /> Add slab</button>
          </div>
        )}
      </Modal>
    </div>
  );
}
