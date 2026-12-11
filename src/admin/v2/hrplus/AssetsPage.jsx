import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Laptop, Plus, RefreshCw, Search, Smartphone, CreditCard, Car, Package, Pencil, Trash2, UserCheck, Undo2, History, ShieldAlert, Wrench } from "lucide-react";
import toast from "react-hot-toast";
import { assetApi, orgApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, StatCard, Panel, Tabs, Spinner, Empty, Chip, Avatar, Modal, Field, PeoplePicker, inputCls, fmtDate, toInputDate, confirmAction, fullName } from "../common/ui";

const CATEGORIES = ["Laptop", "Mobile", "SIM", "Vehicle", "Accessory", "Other"];
const CAT_ICON = { Laptop, Mobile: Smartphone, SIM: CreditCard, Vehicle: Car, Accessory: Package, Other: Package };
const STATUS_COLOR = { Available: "#0f766e", Assigned: "#2563eb", "In repair": "#d97706", Retired: "#64748b" };
const blank = { Tag: "", Name: "", Category: "Laptop", SerialNo: "", PurchaseDate: "", WarrantyTill: "", Status: "Available", Notes: "" };
const soon = (d) => d && new Date(d) <= new Date(Date.now() + 30 * 864e5) && new Date(d) >= new Date(new Date().setHours(0, 0, 0, 0));

export default function AssetsPage() {
  const { can } = useAccess();
  const canEdit = can("assets", "edit"); // issue, take back, change
  const manage = canEdit || can("assets", "view_all"); // see the whole register (auditors can read it)
  const [tab, setTab] = useState(manage ? "register" : "mine");
  const [assets, setAssets] = useState([]);
  const [mine, setMine] = useState([]);
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [status, setStatus] = useState("");
  const [form, setForm] = useState(null);
  const [issue, setIssue] = useState(null); // {asset, employee, Note}
  const [back, setBack] = useState(null); // {asset, Status, Note}
  const [history, setHistory] = useState(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => { if (manage) setTab("register"); }, [manage]);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const jobs = [assetApi.mine().then((r) => setMine(r.assets || []))];
      if (manage) jobs.push(assetApi.list().then((r) => setAssets(r.assets || [])));
      await Promise.all(jobs);
    } catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, [manage]);
  useEffect(() => { load(); }, [load]);
  useEffect(() => { if (manage) orgApi.people().then((r) => setPeople(r.people || [])).catch(() => {}); }, [manage]);

  const count = (s) => assets.filter((a) => a.Status === s).length;
  const warranty = assets.filter((a) => a.Status !== "Retired" && soon(a.WarrantyTill)).length;
  const rows = useMemo(() => assets.filter((a) => (!cat || a.Category === cat) && (!status || a.Status === status)
    && (!q || `${a.Tag} ${a.Name} ${a.SerialNo || ""} ${a.AssignedTo ? fullName(a.AssignedTo) : ""}`.toLowerCase().includes(q.toLowerCase()))), [assets, q, cat, status]);

  const run = async (fn, ok, close) => {
    setSaving(true);
    try { await fn(); toast.success(ok); close?.(); load(); } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  const Icon = (c) => CAT_ICON[c] || Package;

  return (
    <div className="space-y-4">
      <PageHeader
        icon={Laptop}
        title="Company Assets"
        subtitle={manage ? "Laptops, phones, SIMs and vehicles, and who has them" : "Equipment issued to you"}
        actions={<>
          <Btn variant="light" icon={RefreshCw} onClick={load}>Refresh</Btn>
          {can("assets", "create") && <Btn icon={Plus} onClick={() => setForm({ ...blank })}>Add asset</Btn>}
        </>}
      />

      {manage && (
        <div className="grid grid-cols-2 xl:grid-cols-5 gap-3">
          <StatCard label="Total assets" value={assets.length - count("Retired")} icon={Package} color="#0b6477" sub={`${count("Retired")} retired`} />
          <StatCard label="Issued" value={count("Assigned")} icon={UserCheck} color="#2563eb" />
          <StatCard label="In stock" value={count("Available")} icon={Laptop} color="#0f766e" />
          <StatCard label="In repair" value={count("In repair")} icon={Wrench} color="#d97706" />
          <StatCard label="Warranty ends in 30 days" value={warranty} icon={ShieldAlert} color={warranty ? "#b91c1c" : "#64748b"} />
        </div>
      )}

      {manage && <Tabs value={tab} onChange={setTab} tabs={[{ key: "register", label: "Register", count: assets.length }, { key: "mine", label: "Issued to me", count: mine.length }]} />}

      {loading && !assets.length && !mine.length ? <Spinner /> : tab === "register" && manage ? (
        <>
          <div className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[200px] max-w-sm">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Tag, name, serial or person" className={`${inputCls} pl-9`} />
            </div>
            <select value={cat} onChange={(e) => setCat(e.target.value)} className={`${inputCls} !w-auto`}><option value="">All types</option>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select>
            <select value={status} onChange={(e) => setStatus(e.target.value)} className={`${inputCls} !w-auto`}><option value="">All statuses</option>{Object.keys(STATUS_COLOR).map((c) => <option key={c}>{c}</option>)}</select>
          </div>
          <Panel bodyClass="p-0">
            {!rows.length ? <Empty icon={Laptop} title={assets.length ? "No assets match" : "No assets registered"} text="Register each laptop, phone, SIM or vehicle with a tag so it can be issued and tracked." /> : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead><tr className="text-left text-slate-500 border-b border-slate-100">
                    <th className="px-4 py-2.5 font-medium">Asset</th><th className="px-3 py-2.5 font-medium">Status</th><th className="px-3 py-2.5 font-medium">With</th><th className="px-3 py-2.5 font-medium">Warranty</th><th className="px-3 py-2.5" />
                  </tr></thead>
                  <tbody>
                    {rows.map((a) => {
                      const I = Icon(a.Category);
                      return (
                        <tr key={a._id} className="border-b border-slate-50 last:border-0 hover:bg-slate-50">
                          <td className="px-4 py-2.5">
                            <div className="flex items-center gap-3">
                              <span className="w-8 h-8 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center shrink-0"><I className="w-4 h-4" /></span>
                              <div className="min-w-0"><p className="font-medium text-slate-900 truncate">{a.Name}</p><p className="text-xs text-slate-500 truncate">{a.Tag}{a.SerialNo ? ` · ${a.SerialNo}` : ""}</p></div>
                            </div>
                          </td>
                          <td className="px-3 py-2.5"><Chip color={STATUS_COLOR[a.Status]}>{a.Status}</Chip></td>
                          <td className="px-3 py-2.5">{a.AssignedTo ? <span className="inline-flex items-center gap-2"><Avatar person={a.AssignedTo} size={24} /><span><span className="block text-slate-800 leading-tight">{fullName(a.AssignedTo)}</span><span className="block text-xs text-slate-500 leading-tight">since {fmtDate(a.AssignedOn)}</span></span></span> : <span className="text-slate-400">—</span>}</td>
                          <td className={`px-3 py-2.5 whitespace-nowrap ${soon(a.WarrantyTill) ? "text-rose-700 font-medium" : "text-slate-600"}`}>{a.WarrantyTill ? fmtDate(a.WarrantyTill) : "—"}</td>
                          <td className="px-3 py-2.5 text-right whitespace-nowrap">
                            {canEdit && (a.Status === "Assigned"
                              ? <button onClick={() => setBack({ asset: a, Status: "Available", Note: "" })} className="px-2 py-1 rounded-md text-xs font-medium text-slate-700 hover:bg-slate-100 inline-flex items-center gap-1"><Undo2 className="w-3.5 h-3.5" />Take back</button>
                              : ["Available"].includes(a.Status) && <button onClick={() => setIssue({ asset: a, employee: "", Note: "" })} className="px-2 py-1 rounded-md text-xs font-medium text-indigo-700 hover:bg-indigo-50 inline-flex items-center gap-1"><UserCheck className="w-3.5 h-3.5" />Issue</button>)}
                            <button onClick={() => setHistory(a)} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500" title="History"><History className="w-4 h-4" /></button>
                            {canEdit && <button onClick={() => setForm({ ...a, PurchaseDate: toInputDate(a.PurchaseDate), WarrantyTill: toInputDate(a.WarrantyTill) })} className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500" title="Edit"><Pencil className="w-4 h-4" /></button>}
                            {can("assets", "delete") && <button onClick={() => confirmAction(`Delete ${a.Tag}?`) && run(() => assetApi.remove(a._id), "Asset deleted")} className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600" title="Delete"><Trash2 className="w-4 h-4" /></button>}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Panel>
        </>
      ) : (
        <Panel bodyClass="p-0">
          {!mine.length ? <Empty icon={Laptop} title="Nothing issued to you" text="Laptops, phones and SIMs given to you by HR will be listed here." /> : (
            <div className="divide-y divide-slate-100">
              {mine.map((a) => {
                const I = Icon(a.Category);
                return (
                  <div key={a._id} className="flex items-center gap-3 px-4 py-3">
                    <span className="w-9 h-9 rounded-lg bg-slate-100 text-slate-500 flex items-center justify-center"><I className="w-4 h-4" /></span>
                    <div className="flex-1 min-w-0"><p className="text-sm font-medium text-slate-900">{a.Name}</p><p className="text-xs text-slate-500">{a.Tag}{a.SerialNo ? ` · ${a.SerialNo}` : ""} · issued {fmtDate(a.AssignedOn)}</p></div>
                    {a.WarrantyTill && <span className="text-xs text-slate-500">Warranty till {fmtDate(a.WarrantyTill)}</span>}
                  </div>
                );
              })}
            </div>
          )}
        </Panel>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?._id ? "Edit asset" : "Add asset"} footer={<><Btn variant="light" onClick={() => setForm(null)}>Cancel</Btn><Btn loading={saving} onClick={() => run(() => assetApi.save(form), "Asset saved", () => setForm(null))}>Save asset</Btn></>}>
        {form && (
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Asset tag" required hint="Printed on the sticker, e.g. PM-LT-0007"><input className={inputCls} value={form.Tag} onChange={(e) => setForm({ ...form, Tag: e.target.value })} /></Field>
            <Field label="Type"><select className={inputCls} value={form.Category} onChange={(e) => setForm({ ...form, Category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
            <Field label="Name / model" required className="sm:col-span-2"><input className={inputCls} value={form.Name} onChange={(e) => setForm({ ...form, Name: e.target.value })} placeholder="e.g. Dell Latitude 3440, 16 GB" /></Field>
            <Field label="Serial / IMEI / number"><input className={inputCls} value={form.SerialNo || ""} onChange={(e) => setForm({ ...form, SerialNo: e.target.value })} /></Field>
            {!form.AssignedTo && <Field label="Condition"><select className={inputCls} value={form.Status} onChange={(e) => setForm({ ...form, Status: e.target.value })}>{["Available", "In repair", "Retired"].map((c) => <option key={c}>{c}</option>)}</select></Field>}
            <Field label="Purchase date"><input type="date" className={inputCls} value={form.PurchaseDate || ""} onChange={(e) => setForm({ ...form, PurchaseDate: e.target.value })} /></Field>
            <Field label="Warranty till"><input type="date" className={inputCls} value={form.WarrantyTill || ""} onChange={(e) => setForm({ ...form, WarrantyTill: e.target.value })} /></Field>
            <Field label="Notes" className="sm:col-span-2"><textarea rows={2} className={inputCls} value={form.Notes || ""} onChange={(e) => setForm({ ...form, Notes: e.target.value })} /></Field>
          </div>
        )}
      </Modal>

      <Modal open={!!issue} onClose={() => setIssue(null)} title={`Issue ${issue?.asset?.Tag || ""}`} width="max-w-md" footer={<><Btn variant="light" onClick={() => setIssue(null)}>Cancel</Btn><Btn loading={saving} onClick={() => run(() => assetApi.assign(issue.asset._id, { employee: issue.employee, Note: issue.Note }), "Asset issued", () => setIssue(null))}>Issue asset</Btn></>}>
        {issue && <div className="space-y-4">
          <p className="text-sm text-slate-600">{issue.asset.Name}</p>
          <Field label="Issue to" required><PeoplePicker people={people} value={issue.employee} onChange={(v) => setIssue({ ...issue, employee: v })} placeholder="Select employee" /></Field>
          <Field label="Note"><input className={inputCls} value={issue.Note} onChange={(e) => setIssue({ ...issue, Note: e.target.value })} placeholder="Charger and bag included" /></Field>
        </div>}
      </Modal>

      <Modal open={!!back} onClose={() => setBack(null)} title={`Take back ${back?.asset?.Tag || ""}`} width="max-w-md" footer={<><Btn variant="light" onClick={() => setBack(null)}>Cancel</Btn><Btn loading={saving} onClick={() => run(() => assetApi.giveBack(back.asset._id, { Status: back.Status, Note: back.Note }), "Asset taken back", () => setBack(null))}>Confirm return</Btn></>}>
        {back && <div className="space-y-4">
          <p className="text-sm text-slate-600">{back.asset.Name} from {fullName(back.asset.AssignedTo)}</p>
          <Field label="Condition on return"><select className={inputCls} value={back.Status} onChange={(e) => setBack({ ...back, Status: e.target.value })}><option value="Available">Good — back in stock</option><option value="In repair">Needs repair</option><option value="Retired">Retire it</option></select></Field>
          <Field label="Note"><input className={inputCls} value={back.Note} onChange={(e) => setBack({ ...back, Note: e.target.value })} placeholder="Screen scratch, charger missing…" /></Field>
        </div>}
      </Modal>

      <Modal open={!!history} onClose={() => setHistory(null)} title={`History — ${history?.Tag || ""}`} width="max-w-lg">
        {history && (!history.History?.length ? <p className="text-sm text-slate-500">This asset has not been issued yet.</p> : (
          <div className="space-y-2">{[...history.History].reverse().map((h, i) => (
            <div key={i} className="flex items-start gap-3 text-sm bg-slate-50 rounded-lg px-3 py-2">
              <UserCheck className="w-4 h-4 text-slate-400 mt-0.5" />
              <div><p className="text-slate-800">{h.Employee ? fullName(h.Employee) : "Former employee"}</p><p className="text-xs text-slate-500">{fmtDate(h.From)} to {h.To ? fmtDate(h.To) : "now"}{h.Note ? ` · ${h.Note}` : ""}</p></div>
            </div>
          ))}</div>
        ))}
      </Modal>
    </div>
  );
}
