import React, { useEffect, useMemo, useState } from "react";
import { ShieldCheck, Plus, Copy, Trash2, Save, Users, Lock, Search } from "lucide-react";
import toast from "react-hot-toast";
import { rbacApi, orgApi, menuApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, Field, inputCls, Chip, Spinner, confirmAction } from "../common/ui";

const ACTION_ORDER = ["view", "view_all", "create", "edit", "delete", "approve", "review", "export"];
const SHORT = { view: "View", view_all: "All data", create: "Add", edit: "Edit", delete: "Delete", approve: "Approve", review: "Review", export: "Export" };

const blankRole = { Name: "", Key: "", Description: "", Level: 5, BaseAccess: "None", HomePath: "/dashboard/adminhome", Color: "#6366f1", Status: "Active", Department: "", Permissions: [] };

export default function RolesPage() {
  const { can, refresh } = useAccess();
  const [roles, setRoles] = useState([]);
  const [modules, setModules] = useState([]);
  const [actionLabels, setActionLabels] = useState({});
  const [departments, setDepartments] = useState([]);
  const [menus, setMenus] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [form, setForm] = useState(blankRole);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [q, setQ] = useState("");

  const load = async (keepId) => {
    setLoading(true);
    try {
      const [r, m, d] = await Promise.all([rbacApi.roles(), rbacApi.modules(), orgApi.departments()]);
      setRoles(r.roles || []);
      setModules(m.modules || []);
      setActionLabels(m.actionLabels || {});
      setDepartments(d.departments || []);
      if (can("menus", "view")) menuApi.list().then((x) => setMenus(x.menus || [])).catch(() => {});
      const pick = (r.roles || []).find((x) => x._id === keepId) || (r.roles || [])[0];
      if (pick) selectRole(pick);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); /* eslint-disable-next-line */ }, []);

  const selectRole = (r) => {
    setSelectedId(r._id);
    setForm({ ...blankRole, ...r, Department: r.Department?._id || r.Department || "" });
  };

  const newRole = () => { setSelectedId("new"); setForm({ ...blankRole }); };

  // permission helpers
  const permMap = useMemo(() => Object.fromEntries((form.Permissions || []).map((p) => [p.Module, p.Actions])), [form.Permissions]);
  const isSuper = form.Key === "SuperAdmin";
  const has = (m, a) => isSuper || (permMap[m] || []).includes(a);

  const setPerm = (module, actions) => {
    const others = (form.Permissions || []).filter((p) => p.Module !== module);
    setForm({ ...form, Permissions: actions.length ? [...others, { Module: module, Actions: actions }] : others });
  };
  const toggle = (m, a) => {
    if (isSuper) return;
    const cur = permMap[m] || [];
    let next = cur.includes(a) ? cur.filter((x) => x !== a) : [...cur, a];
    if (a !== "view" && next.includes(a) && !next.includes("view")) next.push("view"); // anything implies view
    if (a === "view" && !next.includes("view")) next = []; // no view = nothing
    setPerm(m, next);
  };
  const toggleRow = (mod) => {
    if (isSuper) return;
    const all = mod.actions;
    setPerm(mod.key, (permMap[mod.key] || []).length === all.length ? [] : [...all]);
  };
  const toggleGroup = (group, on) => {
    if (isSuper) return;
    let perms = [...(form.Permissions || [])].filter((p) => !modules.find((m) => m.key === p.Module && m.group === group));
    if (on) perms = [...perms, ...modules.filter((m) => m.group === group).map((m) => ({ Module: m.key, Actions: [...m.actions] }))];
    setForm({ ...form, Permissions: perms });
  };

  const groups = useMemo(() => {
    const g = {};
    modules.forEach((m) => (g[m.group] = g[m.group] || []).push(m));
    return g;
  }, [modules]);

  const save = async () => {
    if (!form.Name.trim()) return toast.error("Role name is required");
    setSaving(true);
    try {
      const body = { ...form, Department: form.Department || null };
      const res = selectedId === "new" ? await rbacApi.createRole(body) : await rbacApi.updateRole(selectedId, body);
      toast.success(res.message);
      await load(res.role?._id || selectedId);
      refresh(); // my own menu may have changed
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  const clone = async () => {
    const name = window.prompt("Name for the copy", `${form.Name} Copy`);
    if (!name) return;
    try {
      const res = await rbacApi.cloneRole(selectedId, name);
      toast.success(res.message);
      load(res.role._id);
    } catch (e) { toast.error(errMsg(e)); }
  };

  const remove = async () => {
    if (!confirmAction(`Delete role "${form.Name}"?`)) return;
    try {
      const res = await rbacApi.deleteRole(selectedId);
      toast.success(res.message);
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };

  const filtered = roles.filter((r) => `${r.Name} ${r.Key}`.toLowerCase().includes(q.toLowerCase()));
  const homeOptions = [...new Set([form.HomePath, ...menus.map((m) => m.Path)].filter(Boolean))];

  if (loading && !roles.length) return <Spinner />;

  return (
    <div className="space-y-4">
      <PageHeader
        icon={ShieldCheck}
        title="Roles & Permissions"
        subtitle="Create roles for every team and decide exactly what each one can see and do"
        actions={can("roles", "create") && <Btn icon={Plus} onClick={newRole}>New role</Btn>}
      />

      <div className="grid grid-cols-1 xl:grid-cols-[300px_1fr] gap-4">
        {/* Role list */}
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden h-fit">
          <div className="p-3 border-b border-gray-100 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-6 top-1/2 -translate-y-1/2" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search roles" className="w-full pl-9 pr-3 py-2 text-sm bg-slate-50 rounded-lg outline-none" />
          </div>
          <div className="max-h-[70vh] overflow-y-auto divide-y divide-gray-100">
            {selectedId === "new" && (
              <div className="px-4 py-3 bg-blue-50 text-sm font-medium text-blue-700">New role (unsaved)</div>
            )}
            {filtered.map((r) => (
              <button key={r._id} onClick={() => selectRole(r)} className={`w-full text-left px-4 py-3 hover:bg-slate-50 ${selectedId === r._id ? "bg-slate-50 border-l-4 border-slate-900" : "border-l-4 border-transparent"}`}>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: r.Color }} />
                  <span className="font-medium text-sm text-slate-900 flex-1 truncate">{r.Name}</span>
                  {r.IsSystem && <Lock className="w-3.5 h-3.5 text-slate-400" title="System role" />}
                </div>
                <div className="flex items-center gap-3 mt-1 text-xs text-slate-500 pl-4">
                  <span className="inline-flex items-center gap-1"><Users className="w-3 h-3" /> {r.UserCount}</span>
                  <span>Level {r.Level}</span>
                  {r.Department?.Name && <span className="truncate">{r.Department.Name}</span>}
                  {r.Status === "Inactive" && <span className="text-red-500">Inactive</span>}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Editor */}
        {selectedId && (
          <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm">
            <div className="p-5 grid grid-cols-1 md:grid-cols-3 gap-4 border-b border-gray-100">
              <Field label="Role name" required>
                <input className={inputCls} value={form.Name} onChange={(e) => setForm({ ...form, Name: e.target.value })} placeholder="e.g. Operation Head" />
              </Field>
              <Field label="Role key" hint={selectedId === "new" ? "Auto from name if empty. Stored on each employee." : "Fixed after creation"}>
                <input className={`${inputCls} ${selectedId !== "new" ? "bg-slate-50 text-slate-500" : ""}`} value={form.Key} disabled={selectedId !== "new"} onChange={(e) => setForm({ ...form, Key: e.target.value })} placeholder="Operation_Head" />
              </Field>
              <Field label="Department">
                <select className={inputCls} value={form.Department || ""} onChange={(e) => setForm({ ...form, Department: e.target.value })}>
                  <option value="">— Any —</option>
                  {departments.map((d) => <option key={d._id} value={d._id}>{d.Name}</option>)}
                </select>
              </Field>
              <Field label="Hierarchy level" hint="1 = top (Super Admin)">
                <input type="number" min={1} max={20} className={inputCls} value={form.Level} onChange={(e) => setForm({ ...form, Level: Number(e.target.value) })} />
              </Field>
              <Field label="Home page after login">
                {homeOptions.length > 1 ? (
                  <select className={inputCls} value={form.HomePath} onChange={(e) => setForm({ ...form, HomePath: e.target.value })}>
                    {homeOptions.map((p) => <option key={p} value={p}>{menus.find((m) => m.Path === p)?.Label || p}</option>)}
                  </select>
                ) : (
                  <input className={inputCls} value={form.HomePath} onChange={(e) => setForm({ ...form, HomePath: e.target.value })} />
                )}
              </Field>
              <div className="grid grid-cols-2 gap-3">
                <Field label="Colour">
                  <input type="color" className="w-full h-[42px] rounded-lg border border-gray-300 cursor-pointer" value={form.Color} onChange={(e) => setForm({ ...form, Color: e.target.value })} />
                </Field>
                <Field label="Status">
                  <select className={inputCls} value={form.Status} disabled={isSuper} onChange={(e) => setForm({ ...form, Status: e.target.value })}>
                    <option>Active</option>
                    <option>Inactive</option>
                  </select>
                </Field>
              </div>
              <Field label="Legacy screen access" className="md:col-span-1" hint="How the role behaves on the older screens (Borrowers, DPD, Field updates…)">
                <select className={inputCls} value={form.BaseAccess} disabled={isSuper} onChange={(e) => setForm({ ...form, BaseAccess: e.target.value })}>
                  <option value="None">None</option>
                  <option value="Admin">Like Admin (sees all records)</option>
                  <option value="Sales_Man">Like Sales Man (sees own records)</option>
                </select>
              </Field>
              <Field label="Description" className="md:col-span-2">
                <input className={inputCls} value={form.Description || ""} onChange={(e) => setForm({ ...form, Description: e.target.value })} placeholder="What this role is for" />
              </Field>
            </div>

            {/* Permission matrix */}
            <div className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h3 className="font-semibold text-slate-900">Permissions</h3>
                {isSuper && <Chip color="#111827">Super Admin always has everything</Chip>}
              </div>
              <div className="overflow-x-auto border border-gray-200 rounded-lg">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="text-left font-medium px-3 py-2 min-w-[200px]">Module</th>
                      {ACTION_ORDER.map((a) => (
                        <th key={a} className="font-medium px-2 py-2 text-center whitespace-nowrap" title={actionLabels[a]}>{SHORT[a]}</th>
                      ))}
                      <th className="px-2 py-2 text-center font-medium">All</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(groups).map(([group, mods]) => {
                      const groupOn = mods.every((m) => (permMap[m.key] || []).length === m.actions.length);
                      return (
                        <React.Fragment key={group}>
                          <tr className="bg-slate-100/70">
                            <td colSpan={ACTION_ORDER.length + 2} className="px-3 py-1.5">
                              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                                <input type="checkbox" disabled={isSuper} checked={isSuper || groupOn} onChange={(e) => toggleGroup(group, e.target.checked)} />
                                {group}
                              </label>
                            </td>
                          </tr>
                          {mods.map((m) => (
                            <tr key={m.key} className="border-t border-gray-100 hover:bg-slate-50/60">
                              <td className="px-3 py-2 text-slate-800">{m.label}</td>
                              {ACTION_ORDER.map((a) => (
                                <td key={a} className="text-center px-2 py-2">
                                  {m.actions.includes(a) ? (
                                    <input type="checkbox" className="w-4 h-4 accent-indigo-600 cursor-pointer" disabled={isSuper} checked={has(m.key, a)} onChange={() => toggle(m.key, a)} />
                                  ) : (
                                    <span className="text-slate-200">·</span>
                                  )}
                                </td>
                              ))}
                              <td className="text-center px-2 py-2">
                                <input type="checkbox" className="w-4 h-4 accent-indigo-600 cursor-pointer" disabled={isSuper} checked={isSuper || (permMap[m.key] || []).length === m.actions.length} onChange={() => toggleRow(m)} />
                              </td>
                            </tr>
                          ))}
                        </React.Fragment>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="px-5 py-4 border-t border-gray-100 flex flex-wrap gap-2 justify-end">
              {selectedId !== "new" && can("roles", "create") && <Btn variant="light" icon={Copy} onClick={clone}>Clone</Btn>}
              {selectedId !== "new" && !form.IsSystem && can("roles", "delete") && <Btn variant="danger" icon={Trash2} onClick={remove}>Delete</Btn>}
              {(selectedId === "new" ? can("roles", "create") : can("roles", "edit")) && <Btn icon={Save} loading={saving} onClick={save}>Save role</Btn>}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
