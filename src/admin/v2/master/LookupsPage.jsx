import React, { useEffect, useMemo, useState } from "react";
import { ListTree, Plus, Trash2, ArrowUp, ArrowDown, Search, Star, Save, Code, Lock } from "lucide-react";
import toast from "react-hot-toast";
import { lookupApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { invalidateLookups } from "../../shared/hooks/useLookups";
import { PageHeader, Btn, Modal, Field, inputCls, Spinner, Empty, confirmAction } from "../common/ui";

const DONE_AWARE = ["task_status", "project_stage"];

export default function LookupsPage() {
  const { can } = useAccess();
  const [cats, setCats] = useState([]);
  const [active, setActive] = useState(null);
  const [options, setOptions] = useState([]);
  const [parentOptions, setParentOptions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [catModal, setCatModal] = useState(null);
  const [draft, setDraft] = useState({ Label: "", Value: "", Color: "#6366f1", Parent: "" });
  const [dirty, setDirty] = useState({}); // id -> changes

  const loadCats = async (keepKey) => {
    try {
      const res = await lookupApi.categories();
      setCats(res.categories || []);
      const pick = (res.categories || []).find((c) => c.Key === (keepKey || active?.Key)) || (res.categories || [])[0];
      if (pick) setActive(pick);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  const loadOptions = async (cat = active) => {
    if (!cat) return;
    const res = await lookupApi.options([cat.Key], { all: 1 });
    setOptions(res.options?.[cat.Key] || []);
    setDirty({});
    if (cat.ParentCategory) {
      const p = await lookupApi.options([cat.ParentCategory]);
      setParentOptions(p.options?.[cat.ParentCategory] || []);
    } else setParentOptions([]);
  };

  useEffect(() => { loadCats(); /* eslint-disable-next-line */ }, []);
  useEffect(() => { loadOptions(active).catch((e) => toast.error(errMsg(e))); /* eslint-disable-next-line */ }, [active?._id]);

  const grouped = useMemo(() => {
    const g = {};
    cats.filter((c) => `${c.Name} ${c.Key}`.toLowerCase().includes(q.toLowerCase())).forEach((c) => (g[c.Module || "General"] = g[c.Module || "General"] || []).push(c));
    return g;
  }, [cats, q]);

  const patch = (id, changes) => {
    setOptions((list) => list.map((o) => (o._id === id ? { ...o, ...changes } : o)));
    setDirty((d) => ({ ...d, [id]: { ...(d[id] || {}), ...changes } }));
  };

  const saveRow = async (o) => {
    try {
      await lookupApi.updateOption(o._id, dirty[o._id]);
      setDirty((d) => { const n = { ...d }; delete n[o._id]; return n; });
      invalidateLookups([active.Key]);
      toast.success("Saved");
      if (dirty[o._id]?.IsDefault) loadOptions();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const saveAll = async () => {
    try {
      await Promise.all(Object.entries(dirty).map(([id, ch]) => lookupApi.updateOption(id, ch)));
      setDirty({});
      invalidateLookups([active.Key]);
      toast.success("All changes saved");
    } catch (e) { toast.error(errMsg(e)); }
  };

  const addOption = async () => {
    if (!draft.Label.trim()) return;
    try {
      await lookupApi.createOption({ ...draft, Category: active.Key, Parent: draft.Parent || undefined });
      setDraft({ Label: "", Value: "", Color: draft.Color, Parent: draft.Parent });
      await loadOptions();
      invalidateLookups([active.Key]);
      loadCats(active.Key);
    } catch (e) { toast.error(errMsg(e)); }
  };

  const removeOption = async (o) => {
    if (!confirmAction(`Remove "${o.Label}"? Records already using it keep the old value.`)) return;
    try {
      await lookupApi.deleteOption(o._id);
      await loadOptions();
      invalidateLookups([active.Key]);
    } catch (e) { toast.error(errMsg(e)); }
  };

  const move = async (i, dir) => {
    const list = [...options];
    const j = i + dir;
    if (j < 0 || j >= list.length) return;
    [list[i], list[j]] = [list[j], list[i]];
    setOptions(list);
    try {
      await lookupApi.reorderOptions(list.map((o, k) => ({ _id: o._id, Order: (k + 1) * 10 })));
      invalidateLookups([active.Key]);
    } catch (e) { toast.error(errMsg(e)); }
  };

  const saveCategory = async () => {
    try {
      const res = catModal._id ? await lookupApi.updateCategory(catModal._id, catModal) : await lookupApi.createCategory(catModal);
      toast.success(res.message);
      setCatModal(null);
      loadCats(res.category?.Key);
    } catch (e) { toast.error(errMsg(e)); }
  };

  const deleteCategory = async () => {
    if (!confirmAction(`Delete the whole "${active.Name}" dropdown and all its options?`)) return;
    try {
      await lookupApi.deleteCategory(active._id);
      setActive(null);
      loadCats();
    } catch (e) { toast.error(errMsg(e)); }
  };

  if (loading) return <Spinner />;
  const editable = can("lookups", "edit");

  return (
    <div className="space-y-4">
      <PageHeader
        icon={ListTree}
        title="Dropdown Masters"
        subtitle="Every dropdown in the app reads its options from here — add, rename, colour, reorder or hide them anytime"
        actions={can("lookups", "create") && <Btn icon={Plus} onClick={() => setCatModal({ Name: "", Key: "", Description: "", Module: "", ParentCategory: "", AllowQuickAdd: true })}>New dropdown</Btn>}
      />

      <div className="grid grid-cols-1 xl:grid-cols-[280px_1fr] gap-4">
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden h-fit">
          <div className="p-3 border-b border-gray-100 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-6 top-1/2 -translate-y-1/2" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search dropdowns" className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 rounded-lg outline-none" />
          </div>
          <div className="max-h-[70vh] overflow-y-auto">
            {Object.entries(grouped).map(([mod, list]) => (
              <div key={mod}>
                <p className="px-4 pt-3 pb-1 text-[11px] font-semibold text-slate-400">{mod}</p>
                {list.map((c) => (
                  <button key={c._id} onClick={() => setActive(c)} className={`w-full text-left px-4 py-2.5 text-sm flex items-center gap-2 ${active?._id === c._id ? "bg-indigo-600 text-white" : "hover:bg-slate-50 text-slate-700"}`}>
                    <span className="flex-1 truncate">{c.Name}</span>
                    {c.IsSystem && <Lock className="w-3 h-3 opacity-60" />}
                    <span className={`text-xs px-1.5 rounded ${active?._id === c._id ? "bg-white/20" : "bg-slate-100"}`}>{c.OptionCount}</span>
                  </button>
                ))}
              </div>
            ))}
          </div>
        </div>

        {active ? (
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm">
            <div className="p-5 border-b border-gray-100 flex flex-col md:flex-row md:items-start md:justify-between gap-3">
              <div>
                <h2 className="text-lg font-semibold text-slate-900">{active.Name}</h2>
                <p className="text-sm text-slate-500">{active.Description || "No description"}</p>
                <p className="mt-2 inline-flex items-center gap-1.5 text-xs text-slate-500 bg-slate-50 border border-slate-200 rounded px-2 py-1 font-mono">
                  <Code className="w-3.5 h-3.5" /> {`<LookupSelect category="${active.Key}" />`}
                </p>
              </div>
              <div className="flex gap-2">
                {Object.keys(dirty).length > 0 && <Btn icon={Save} onClick={saveAll}>Save {Object.keys(dirty).length} change(s)</Btn>}
                {editable && <Btn variant="light" onClick={() => setCatModal({ ...active })}>Settings</Btn>}
                {!active.IsSystem && can("lookups", "delete") && <Btn variant="danger" icon={Trash2} onClick={deleteCategory}>Delete</Btn>}
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 text-slate-600">
                  <tr>
                    <th className="px-3 py-2 w-16" />
                    <th className="px-3 py-2 text-left font-medium">Label</th>
                    <th className="px-3 py-2 text-left font-medium">Stored value</th>
                    <th className="px-3 py-2 text-left font-medium">Colour</th>
                    {active.ParentCategory && <th className="px-3 py-2 text-left font-medium">Parent</th>}
                    {DONE_AWARE.includes(active.Key) && <th className="px-3 py-2 text-center font-medium">Counts as done</th>}
                    {active.Key === "leave_type" && <th className="px-3 py-2 text-center font-medium">Days / year</th>}
                    <th className="px-3 py-2 text-center font-medium">Default</th>
                    <th className="px-3 py-2 text-center font-medium">Active</th>
                    <th className="px-3 py-2" />
                  </tr>
                </thead>
                <tbody>
                  {options.map((o, i) => (
                    <tr key={o._id} className={`border-t border-gray-100 ${o.Status !== "Active" ? "opacity-50" : ""}`}>
                      <td className="px-3 py-1.5">
                        {editable && (
                          <div className="flex">
                            <button onClick={() => move(i, -1)} className="p-1 rounded hover:bg-slate-100"><ArrowUp className="w-3.5 h-3.5" /></button>
                            <button onClick={() => move(i, 1)} className="p-1 rounded hover:bg-slate-100"><ArrowDown className="w-3.5 h-3.5" /></button>
                          </div>
                        )}
                      </td>
                      <td className="px-3 py-1.5">
                        <input disabled={!editable} value={o.Label} onChange={(e) => patch(o._id, { Label: e.target.value })} className="w-full px-2 py-1.5 rounded border border-transparent hover:border-gray-200 focus:border-blue-500 outline-none" />
                      </td>
                      <td className="px-3 py-1.5 text-xs text-slate-500 font-mono">{o.Value}</td>
                      <td className="px-3 py-1.5">
                        <input type="color" disabled={!editable} value={o.Color || "#64748b"} onChange={(e) => patch(o._id, { Color: e.target.value })} className="w-9 h-7 rounded border border-gray-200 cursor-pointer" />
                      </td>
                      {active.ParentCategory && (
                        <td className="px-3 py-1.5">
                          <select disabled={!editable} value={o.Parent || ""} onChange={(e) => patch(o._id, { Parent: e.target.value })} className="px-2 py-1.5 border border-gray-200 rounded text-sm">
                            <option value="">—</option>
                            {parentOptions.map((p) => <option key={p._id} value={p.Value}>{p.Label}</option>)}
                          </select>
                        </td>
                      )}
                      {DONE_AWARE.includes(active.Key) && (
                        <td className="px-3 py-1.5 text-center">
                          <input type="checkbox" disabled={!editable} checked={!!o.Meta?.isDone} onChange={(e) => patch(o._id, { Meta: { ...(o.Meta || {}), isDone: e.target.checked } })} />
                        </td>
                      )}
                      {active.Key === "leave_type" && (
                        <td className="px-3 py-1.5 text-center">
                          <input type="number" min={0} disabled={!editable} value={o.Meta?.daysPerYear ?? ""} placeholder="∞" onChange={(e) => patch(o._id, { Meta: { ...(o.Meta || {}), daysPerYear: e.target.value === "" ? null : Number(e.target.value) } })} className="w-20 px-2 py-1 border border-gray-200 rounded text-center" />
                        </td>
                      )}
                      <td className="px-3 py-1.5 text-center">
                        <button disabled={!editable} onClick={() => patch(o._id, { IsDefault: !o.IsDefault })}>
                          <Star className={`w-4 h-4 ${o.IsDefault ? "fill-amber-400 text-amber-400" : "text-slate-300"}`} />
                        </button>
                      </td>
                      <td className="px-3 py-1.5 text-center">
                        <input type="checkbox" disabled={!editable} checked={o.Status === "Active"} onChange={(e) => patch(o._id, { Status: e.target.checked ? "Active" : "Inactive" })} />
                      </td>
                      <td className="px-3 py-1.5 text-right whitespace-nowrap">
                        {dirty[o._id] && <button onClick={() => saveRow(o)} className="p-1.5 rounded hover:bg-slate-100" title="Save"><Save className="w-4 h-4" /></button>}
                        {can("lookups", "delete") && <button onClick={() => removeOption(o)} className="p-1.5 rounded hover:bg-red-50 text-red-600"><Trash2 className="w-4 h-4" /></button>}
                      </td>
                    </tr>
                  ))}
                  {can("lookups", "create") && (
                    <tr className="border-t-2 border-dashed border-gray-200 bg-slate-50/50">
                      <td className="px-3 py-2"><Plus className="w-4 h-4 text-slate-400 mx-auto" /></td>
                      <td className="px-3 py-2"><input value={draft.Label} onKeyDown={(e) => e.key === "Enter" && addOption()} onChange={(e) => setDraft({ ...draft, Label: e.target.value })} placeholder="New option label" className={inputCls} /></td>
                      <td className="px-3 py-2"><input value={draft.Value} onChange={(e) => setDraft({ ...draft, Value: e.target.value })} placeholder="(same as label)" className={inputCls} /></td>
                      <td className="px-3 py-2"><input type="color" value={draft.Color} onChange={(e) => setDraft({ ...draft, Color: e.target.value })} className="w-9 h-9 rounded border border-gray-200" /></td>
                      {active.ParentCategory && (
                        <td className="px-3 py-2">
                          <select value={draft.Parent} onChange={(e) => setDraft({ ...draft, Parent: e.target.value })} className={inputCls}>
                            <option value="">—</option>
                            {parentOptions.map((p) => <option key={p._id} value={p.Value}>{p.Label}</option>)}
                          </select>
                        </td>
                      )}
                      <td colSpan={(DONE_AWARE.includes(active.Key) ? 4 : 3) + (active.Key === "leave_type" ? 1 : 0)} className="px-3 py-2 text-right"><Btn icon={Plus} onClick={addOption}>Add</Btn></td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        ) : (
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm"><Empty icon={ListTree} title="No dropdowns yet" text="Create your first dropdown master." /></div>
        )}
      </div>

      <Modal
        open={!!catModal}
        onClose={() => setCatModal(null)}
        title={catModal?._id ? "Dropdown settings" : "New dropdown"}
        width="max-w-lg"
        footer={<><Btn variant="light" onClick={() => setCatModal(null)}>Cancel</Btn><Btn onClick={saveCategory}>Save</Btn></>}
      >
        {catModal && (
          <div className="space-y-4">
            <Field label="Name" required><input className={inputCls} value={catModal.Name} onChange={(e) => setCatModal({ ...catModal, Name: e.target.value })} placeholder="e.g. Vehicle Type" /></Field>
            {!catModal._id && <Field label="Key" hint="Used in code: <LookupSelect category=&quot;key&quot; />. Auto from name if empty."><input className={inputCls} value={catModal.Key} onChange={(e) => setCatModal({ ...catModal, Key: e.target.value })} placeholder="vehicle_type" /></Field>}
            <Field label="Used in (screen / module)"><input className={inputCls} value={catModal.Module || ""} onChange={(e) => setCatModal({ ...catModal, Module: e.target.value })} placeholder="borrowers" /></Field>
            <Field label="Depends on another dropdown" hint="Pick a parent to make this a dependent dropdown (e.g. City depends on State)">
              <select className={inputCls} value={catModal.ParentCategory || ""} onChange={(e) => setCatModal({ ...catModal, ParentCategory: e.target.value })}>
                <option value="">— No —</option>
                {cats.filter((c) => c.Key !== catModal.Key).map((c) => <option key={c.Key} value={c.Key}>{c.Name}</option>)}
              </select>
            </Field>
            <Field label="Description"><input className={inputCls} value={catModal.Description || ""} onChange={(e) => setCatModal({ ...catModal, Description: e.target.value })} /></Field>
            <label className="flex items-center gap-2 text-sm text-slate-700">
              <input type="checkbox" checked={catModal.AllowQuickAdd !== false} onChange={(e) => setCatModal({ ...catModal, AllowQuickAdd: e.target.checked })} />
              Show the “+” quick-add button beside this dropdown in forms
            </label>
          </div>
        )}
      </Modal>
    </div>
  );
}
