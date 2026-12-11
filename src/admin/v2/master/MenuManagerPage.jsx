import React, { useEffect, useState } from "react";
import { LayoutGrid, Plus, Pencil, Trash2, ArrowUp, ArrowDown, Eye, EyeOff } from "lucide-react";
import toast from "react-hot-toast";
import { menuApi, rbacApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { ICON_NAMES, getIcon } from "../../admincore/iconMap";
import { PageHeader, Btn, Modal, Field, inputCls, Chip, Spinner, confirmAction } from "../common/ui";

const blank = { Label: "", Path: "/dashboard/", Icon: "Circle", Module: "", Section: "General", Badge: "", Status: "Active" };

export default function MenuManagerPage() {
  const { can, refresh } = useAccess();
  const [menus, setMenus] = useState([]);
  const [modules, setModules] = useState([]);
  const [loading, setLoading] = useState(true);
  const [edit, setEdit] = useState(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [m, mods] = await Promise.all([menuApi.list(), rbacApi.modules().catch(() => ({ modules: [] }))]);
      setMenus(m.menus || []);
      setModules(mods.modules || []);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const sections = [...new Set(menus.map((m) => m.Section))];

  const move = async (index, dir) => {
    const list = [...menus];
    const j = index + dir;
    if (j < 0 || j >= list.length) return;
    [list[index], list[j]] = [list[j], list[index]];
    const items = list.map((m, i) => ({ _id: m._id, Order: (i + 1) * 10 }));
    setMenus(list.map((m, i) => ({ ...m, Order: (i + 1) * 10 })));
    try {
      await menuApi.reorder(items);
      refresh();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const toggleStatus = async (m) => {
    try {
      await menuApi.update(m._id, { Status: m.Status === "Active" ? "Inactive" : "Active" });
      await load();
      refresh();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const save = async () => {
    if (!edit.Label || !edit.Path) return toast.error("Label and path are required");
    setSaving(true);
    try {
      const res = edit._id ? await menuApi.update(edit._id, edit) : await menuApi.create(edit);
      toast.success(res.message);
      setEdit(null);
      await load();
      refresh();
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const remove = async (m) => {
    if (!confirmAction(`Remove "${m.Label}" from the menu?`)) return;
    try {
      await menuApi.remove(m._id);
      toast.success("Menu removed");
      await load();
      refresh();
    } catch (e) { toast.error(errMsg(e)); }
  };

  if (loading) return <Spinner />;

  return (
    <div className="space-y-4">
      <PageHeader
        icon={LayoutGrid}
        title="Menu Manager"
        subtitle="Rename, reorder, group or hide sidebar items. People only see items their role can view."
        actions={can("menus", "create") && <Btn icon={Plus} onClick={() => setEdit({ ...blank })}>Add menu item</Btn>}
      />

      <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-x-auto">
        <table className="w-full text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              <th className="px-3 py-2.5 text-left font-medium w-20">Order</th>
              <th className="px-3 py-2.5 text-left font-medium">Menu</th>
              <th className="px-3 py-2.5 text-left font-medium">Section</th>
              <th className="px-3 py-2.5 text-left font-medium">Path</th>
              <th className="px-3 py-2.5 text-left font-medium">Needs permission</th>
              <th className="px-3 py-2.5 text-left font-medium">Status</th>
              <th className="px-3 py-2.5 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody>
            {menus.map((m, i) => {
              const Icon = getIcon(m.Icon);
              return (
                <tr key={m._id} className={`border-t border-gray-100 ${m.Status !== "Active" ? "opacity-50" : ""}`}>
                  <td className="px-3 py-2">
                    {can("menus", "edit") && (
                      <div className="flex gap-1">
                        <button onClick={() => move(i, -1)} className="p-1 rounded hover:bg-slate-100" title="Move up"><ArrowUp className="w-4 h-4" /></button>
                        <button onClick={() => move(i, 1)} className="p-1 rounded hover:bg-slate-100" title="Move down"><ArrowDown className="w-4 h-4" /></button>
                      </div>
                    )}
                  </td>
                  <td className="px-3 py-2">
                    <span className="inline-flex items-center gap-2 font-medium text-slate-900">
                      <span className="w-8 h-8 rounded-lg bg-indigo-600 text-white flex items-center justify-center"><Icon className="w-4 h-4" /></span>
                      {m.Label}
                    </span>
                  </td>
                  <td className="px-3 py-2 text-slate-600">{m.Section}</td>
                  <td className="px-3 py-2 text-slate-500 font-mono text-xs">{m.Path}</td>
                  <td className="px-3 py-2">{!m.Module ? <span className="text-slate-400">Everyone</span>
                    : modules.length && !modules.some((x) => x.key === m.Module) ? <span title="This module doesn't exist, so no role can be given this item. Edit and pick a module."><Chip color="#dc2626">Unknown: {m.Module}</Chip></span>
                    : <Chip color="#0f766e">{modules.find((x) => x.key === m.Module)?.label || m.Module}</Chip>}</td>
                  <td className="px-3 py-2">
                    <button disabled={!can("menus", "edit")} onClick={() => toggleStatus(m)} className="inline-flex items-center gap-1 text-xs font-medium text-slate-700 hover:text-slate-900">
                      {m.Status === "Active" ? <><Eye className="w-4 h-4" /> Shown</> : <><EyeOff className="w-4 h-4" /> Hidden</>}
                    </button>
                  </td>
                  <td className="px-3 py-2 text-right whitespace-nowrap">
                    {can("menus", "edit") && <button onClick={() => setEdit({ ...m })} className="p-1.5 rounded hover:bg-slate-100"><Pencil className="w-4 h-4" /></button>}
                    {can("menus", "delete") && <button onClick={() => remove(m)} className="p-1.5 rounded hover:bg-red-50 text-red-600"><Trash2 className="w-4 h-4" /></button>}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Modal
        open={!!edit}
        onClose={() => setEdit(null)}
        title={edit?._id ? "Edit menu item" : "Add menu item"}
        footer={<><Btn variant="light" onClick={() => setEdit(null)}>Cancel</Btn><Btn loading={saving} onClick={save}>Save</Btn></>}
      >
        {edit && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Label" required><input className={inputCls} value={edit.Label} onChange={(e) => setEdit({ ...edit, Label: e.target.value })} /></Field>
            <Field label="Path" required hint="Must match a page route, e.g. /dashboard/projects"><input className={inputCls} value={edit.Path} onChange={(e) => setEdit({ ...edit, Path: e.target.value })} /></Field>
            <Field label="Section" hint="Items are grouped by section in the sidebar">
              <input list="menu-sections" className={inputCls} value={edit.Section} onChange={(e) => setEdit({ ...edit, Section: e.target.value })} />
              <datalist id="menu-sections">{sections.map((s) => <option key={s} value={s} />)}</datalist>
            </Field>
            <Field label="Who can see it" hint="Roles with View on this module">
              <select className={inputCls} value={edit.Module || ""} onChange={(e) => setEdit({ ...edit, Module: e.target.value })}>
                <option value="">Everyone</option>
                {modules.map((m) => <option key={m.key} value={m.key}>{m.group} → {m.label}</option>)}
              </select>
            </Field>
            <Field label="Badge (optional)"><input className={inputCls} value={edit.Badge || ""} onChange={(e) => setEdit({ ...edit, Badge: e.target.value })} placeholder="New" /></Field>
            <Field label="Status">
              <select className={inputCls} value={edit.Status} onChange={(e) => setEdit({ ...edit, Status: e.target.value })}>
                <option value="Active">Shown</option><option value="Inactive">Hidden</option>
              </select>
            </Field>
            <Field label="Icon" className="md:col-span-2">
              <div className="grid grid-cols-8 sm:grid-cols-12 gap-1.5">
                {ICON_NAMES.map((n) => {
                  const I = getIcon(n);
                  return (
                    <button type="button" key={n} title={n} onClick={() => setEdit({ ...edit, Icon: n })} className={`h-9 rounded-lg flex items-center justify-center border ${edit.Icon === n ? "bg-indigo-600 text-white border-indigo-600" : "border-gray-200 hover:bg-slate-50 text-slate-600"}`}>
                      <I className="w-4 h-4" />
                    </button>
                  );
                })}
              </div>
            </Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
