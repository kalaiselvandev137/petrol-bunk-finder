import React, { useEffect, useMemo, useState } from "react";
import { ShieldCheck, Plus, Copy, Trash2, Save, Users, Lock, Search, AlertTriangle } from "lucide-react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import { rbacApi, orgApi, menuApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, Field, inputCls, Chip, Spinner, confirmAction } from "../common/ui";

// Preferred column order. Any new action the server adds (e.g. "close") is shown too.
const ACTION_ORDER = ["view", "view_all", "create", "edit", "delete", "approve", "review", "close", "export", "view_password"];
const SHORT = { view: "View", view_all: "All data", create: "Add", edit: "Edit", delete: "Delete", approve: "Approve", review: "Review", close: "Close", export: "Export", view_password: "Passwords" };
// Sensitive actions are never switched on by "All" / section ticks — tick them one by one.
// either an action name (any module) or "module:action" — keep in step with SENSITIVE_ACTIONS on the server
const SENSITIVE = ["view_password", "vault:view_all", "project_secrets:view_all", "code_backups:view_all"];
const isSens = (mod, a) => SENSITIVE.includes(a) || SENSITIVE.includes(`${mod}:${a}`);
const bulkActions = (m) => m.actions.filter((a) => !isSens(m.key, a));
const fullOn = (cur = [], m) => bulkActions(m).every((a) => cur.includes(a));
const shortLabel = (a) => SHORT[a] || a.replace(/_/g, " ").replace(/^./, (c) => c.toUpperCase());

const blankRole = { Name: "", Key: "", Description: "", Level: 5, BaseAccess: "None", HomePath: "/dashboard/adminhome", Color: "#6366f1", Status: "Active", Department: "", Permissions: [] };

export default function RolesPage() {
  const { can, refresh } = useAccess();
  const [roles, setRoles] = useState([]);
  const [modules, setModules] = useState([]);
  const [actionLabels, setActionLabels] = useState({});
  const [departments, setDepartments] = useState([]);
  const [menus, setMenus] = useState([]);
  const [allMenus, setAllMenus] = useState([]); // every sidebar item (also hidden ones)
  const [view, setView] = useState("sidebar"); // sidebar | group
  const [mq, setMq] = useState("");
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
      if (m.menus) { setAllMenus(m.menus); setMenus(m.menus); }
      else if (can("menus", "view")) menuApi.list().then((x) => { setMenus(x.menus || []); setAllMenus(x.menus || []); }).catch(() => {});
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
    const cur = permMap[mod.key] || [];
    setPerm(mod.key, fullOn(cur, mod) ? [] : [...new Set([...bulkActions(mod), ...cur.filter((a) => isSens(mod.key, a))])]);
  };
  const toggleGroup = (mods, on) => {
    if (isSuper) return;
    const keys = new Set(mods.map((m) => m.key));
    let perms = [...(form.Permissions || [])].filter((p) => !keys.has(p.Module));
    if (on) perms = [...perms, ...mods.map((m) => ({ Module: m.key, Actions: [...new Set([...bulkActions(m), ...(permMap[m.key] || []).filter((a) => isSens(m.key, a))])] }))];
    setForm({ ...form, Permissions: perms });
  };

  // every action any module uses, in a stable order
  const actionCols = useMemo(() => {
    const used = new Set(modules.flatMap((m) => m.actions || []));
    return [...ACTION_ORDER.filter((a) => used.has(a)), ...[...used].filter((a) => !ACTION_ORDER.includes(a))];
  }, [modules]);

  // sidebar items that control each module
  const menusByModule = useMemo(() => {
    const map = {};
    allMenus.forEach((m) => { if (m.Module) (map[m.Module] = map[m.Module] || []).push(m); });
    return map;
  }, [allMenus]);

  // Rows grouped either like the sidebar (same section + item names) or by module group
  const groups = useMemo(() => {
    const g = [];
    const add = (name, mod) => {
      let row = g.find((x) => x.name === name);
      if (!row) g.push((row = { name, mods: [] }));
      if (!row.mods.includes(mod)) row.mods.push(mod);
    };
    if (view === "sidebar" && allMenus.length) {
      const sorted = [...allMenus].sort((a, b) => (a.Order || 0) - (b.Order || 0));
      const placed = new Set();
      sorted.forEach((menu) => {
        const mod = modules.find((x) => x.key === menu.Module);
        if (mod && !placed.has(mod.key)) { placed.add(mod.key); add(menu.Section || "General", mod); }
      });
      modules.filter((m) => !placed.has(m.key)).forEach((m) => add("Other permissions (no sidebar item)", m));
    } else {
      modules.forEach((m) => add(m.group, m));
    }
    const term = mq.trim().toLowerCase();
    if (!term) return g;
    return g.map((x) => ({ ...x, mods: x.mods.filter((m) => `${m.label} ${m.key} ${x.name} ${(menusByModule[m.key] || []).map((i) => i.Label).join(" ")}`.toLowerCase().includes(term)) })).filter((x) => x.mods.length);
  }, [modules, allMenus, view, mq, menusByModule]);

  // sidebar items no role can be given (no module → everyone sees it; unknown module → nobody but Super Admin)
  const looseMenus = useMemo(() => allMenus.filter((m) => !m.Module), [allMenus]);
  const brokenMenus = useMemo(() => allMenus.filter((m) => m.Module && !modules.some((x) => x.key === m.Module)), [allMenus, modules]);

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
              <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                <div className="flex items-center gap-2">
                  <h3 className="font-semibold text-slate-900">Permissions</h3>
                  {isSuper && <Chip color="#111827">Super Admin always has everything</Chip>}
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
                    <input value={mq} onChange={(e) => setMq(e.target.value)} placeholder="Find a page or module" className="pl-8 pr-3 py-1.5 text-sm bg-slate-50 border border-slate-200 rounded-lg outline-none w-52" />
                  </div>
                  <div className="inline-flex rounded-lg border border-slate-200 overflow-hidden text-xs font-medium">
                    {[["sidebar", "Like sidebar"], ["group", "By module"]].map(([k, l]) => (
                      <button key={k} type="button" onClick={() => setView(k)} className={`px-3 py-1.5 ${view === k ? "bg-slate-900 text-white" : "bg-white text-slate-600 hover:bg-slate-50"}`}>{l}</button>
                    ))}
                  </div>
                </div>
              </div>

              {(brokenMenus.length > 0 || looseMenus.length > 0) && (
                <div className="mb-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800 space-y-1">
                  {brokenMenus.length > 0 && (
                    <div className="flex gap-2"><AlertTriangle className="w-4 h-4 shrink-0" />
                      <span><b>Hidden from every role except Super Admin</b> — linked to a module that doesn't exist: {brokenMenus.map((m) => `${m.Label} (${m.Module})`).join(", ")}. Pick the right module in <Link to="/dashboard/master/menus" className="underline">Menu Manager</Link>.</span>
                    </div>
                  )}
                  {looseMenus.length > 0 && (
                    <div className="flex gap-2"><AlertTriangle className="w-4 h-4 shrink-0" />
                      <span><b>Shown to everyone, can't be controlled here</b> — no module set: {looseMenus.map((m) => m.Label).join(", ")}. Set a module in <Link to="/dashboard/master/menus" className="underline">Menu Manager</Link> to control it per role.</span>
                    </div>
                  )}
                </div>
              )}
              <div className="overflow-x-auto border border-gray-200 rounded-lg">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50 text-slate-600">
                    <tr>
                      <th className="text-left font-medium px-3 py-2 min-w-[200px]">Module</th>
                      {actionCols.map((a) => (
                        <th key={a} className="font-medium px-2 py-2 text-center whitespace-nowrap" title={actionLabels[a]}>{shortLabel(a)}</th>
                      ))}
                      <th className="px-2 py-2 text-center font-medium">All</th>
                    </tr>
                  </thead>
                  <tbody>
                    {groups.length === 0 && (
                      <tr><td colSpan={actionCols.length + 2} className="px-3 py-6 text-center text-slate-400">Nothing matches “{mq}”</td></tr>
                    )}
                    {groups.map(({ name: group, mods }) => {
                      const groupOn = mods.every((m) => fullOn(permMap[m.key], m));
                      return (
                        <React.Fragment key={group}>
                          <tr className="bg-slate-100/70">
                            <td colSpan={actionCols.length + 2} className="px-3 py-1.5">
                              <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
                                <input type="checkbox" disabled={isSuper} checked={isSuper || groupOn} onChange={(e) => toggleGroup(mods, e.target.checked)} />
                                {group}
                              </label>
                            </td>
                          </tr>
                          {mods.map((m) => (
                            <tr key={m.key} className="border-t border-gray-100 hover:bg-slate-50/60">
                              <td className="px-3 py-2 text-slate-800">
                                {(() => {
                                  const items = (menusByModule[m.key] || []).map((i) => i.Label);
                                  const title = view === "sidebar" && items.length ? [...new Set(items)].join(" / ") : m.label;
                                  return (
                                    <>
                                      <div>{title}</div>
                                      {title !== m.label && <div className="text-[11px] text-slate-400">{m.label}</div>}
                                      {view !== "sidebar" && items.length > 0 && <div className="text-[11px] text-slate-400">Sidebar: {[...new Set(items)].join(", ")}</div>}
                                    </>
                                  );
                                })()}
                              </td>
                              {actionCols.map((a) => (
                                <td key={a} className="text-center px-2 py-2">
                                  {m.actions.includes(a) ? (
                                    <input type="checkbox" className={`w-4 h-4 cursor-pointer ${isSens(m.key, a) ? "accent-red-600" : "accent-indigo-600"}`} title={isSens(m.key, a) ? "Sensitive — not included in All" : undefined} disabled={isSuper} checked={has(m.key, a)} onChange={() => toggle(m.key, a)} />
                                  ) : (
                                    <span className="text-slate-200">·</span>
                                  )}
                                </td>
                              ))}
                              <td className="text-center px-2 py-2">
                                <input type="checkbox" className="w-4 h-4 accent-indigo-600 cursor-pointer" disabled={isSuper} checked={isSuper || fullOn(permMap[m.key], m)} onChange={() => toggleRow(m)} />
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
