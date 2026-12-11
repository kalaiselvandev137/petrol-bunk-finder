import React, { useEffect, useState } from "react";
import { Network, Plus, Pencil, Trash2, Building2, Users, Crown } from "lucide-react";
import toast from "react-hot-toast";
import { orgApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, Modal, Field, inputCls, Spinner, Empty, Avatar, PeoplePicker, fullName, confirmAction } from "../common/ui";

export default function OrgPage() {
  const { can } = useAccess();
  const [tab, setTab] = useState("teams");
  const [departments, setDepartments] = useState([]);
  const [teams, setTeams] = useState([]);
  const [people, setPeople] = useState([]);
  const [loading, setLoading] = useState(true);
  const [deptForm, setDeptForm] = useState(null);
  const [teamForm, setTeamForm] = useState(null);
  const [deptFilter, setDeptFilter] = useState("");
  const [saving, setSaving] = useState(false);

  const load = async () => {
    try {
      const [d, t, p] = await Promise.all([orgApi.departments(), orgApi.teams(), orgApi.people()]);
      setDepartments(d.departments || []);
      setTeams(t.teams || []);
      setPeople(p.people || []);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setLoading(false);
    }
  };
  useEffect(() => { load(); }, []);

  const saveDept = async () => {
    setSaving(true);
    try {
      await orgApi.saveDepartment({ ...deptForm, Head: deptForm.Head?._id || deptForm.Head || null });
      toast.success("Department saved");
      setDeptForm(null);
      load();
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  const saveTeam = async () => {
    setSaving(true);
    try {
      await orgApi.saveTeam({
        ...teamForm,
        Department: teamForm.Department?._id || teamForm.Department || null,
        Lead: teamForm.Lead?._id || teamForm.Lead || null,
        Members: (teamForm.Members || []).map((m) => m?._id || m),
      });
      toast.success("Team saved");
      setTeamForm(null);
      load();
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  const delDept = async (d) => {
    if (!confirmAction(`Delete department ${d.Name}?`)) return;
    try { await orgApi.deleteDepartment(d._id); load(); } catch (e) { toast.error(errMsg(e)); }
  };
  const delTeam = async (t) => {
    if (!confirmAction(`Delete team ${t.Name}?`)) return;
    try { await orgApi.deleteTeam(t._id); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  if (loading) return <Spinner />;
  const shownTeams = teams.filter((t) => !deptFilter || t.Department?._id === deptFilter);

  return (
    <div className="space-y-4">
      <PageHeader
        icon={Network}
        title="Departments & Teams"
        subtitle="Build your org: departments, teams, team leads and members"
        actions={
          <>
            {can("org_structure", "create") && tab === "teams" && <Btn icon={Plus} onClick={() => setTeamForm({ Name: "", Department: deptFilter, Lead: "", Members: [], Color: "#6366f1", Description: "", Status: "Active" })}>New team</Btn>}
            {can("org_structure", "create") && tab === "departments" && <Btn icon={Plus} onClick={() => setDeptForm({ Name: "", Code: "", Color: "#0ea5e9", Head: "", Description: "", Status: "Active" })}>New department</Btn>}
          </>
        }
      />

      <div className="flex gap-1 bg-white border border-slate-200/80 rounded-2xl shadow-sm p-1 w-fit">
        {[["teams", "Teams", Users], ["departments", "Departments", Building2]].map(([k, l, I]) => (
          <button key={k} onClick={() => setTab(k)} className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm font-medium ${tab === k ? "bg-indigo-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}>
            <I className="w-4 h-4" /> {l}
          </button>
        ))}
      </div>

      {tab === "teams" && (
        <>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setDeptFilter("")} className={`px-3 py-1.5 rounded-full text-sm border ${!deptFilter ? "bg-indigo-600 text-white border-indigo-600" : "bg-white border-gray-200"}`}>All</button>
            {departments.map((d) => (
              <button key={d._id} onClick={() => setDeptFilter(d._id)} className={`px-3 py-1.5 rounded-full text-sm border inline-flex items-center gap-1.5 ${deptFilter === d._id ? "bg-indigo-600 text-white border-indigo-600" : "bg-white border-gray-200"}`}>
                <span className="w-2 h-2 rounded-full" style={{ background: d.Color }} /> {d.Name}
              </button>
            ))}
          </div>
          {!shownTeams.length ? (
            <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm"><Empty icon={Users} title="No teams yet" text="Create a team, pick a lead and add members." /></div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
              {shownTeams.map((t) => (
                <div key={t._id} className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-hidden">
                  <div className="h-1.5" style={{ background: t.Color }} />
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="font-semibold text-slate-900">{t.Name}</h3>
                        <p className="text-xs text-slate-500">{t.Department?.Name || "No department"} · {(t.Members || []).length} members</p>
                      </div>
                      <div className="flex">
                        {can("org_structure", "edit") && <button onClick={() => setTeamForm({ ...t })} className="p-1.5 rounded hover:bg-slate-100"><Pencil className="w-4 h-4" /></button>}
                        {can("org_structure", "delete") && <button onClick={() => delTeam(t)} className="p-1.5 rounded hover:bg-red-50 text-red-600"><Trash2 className="w-4 h-4" /></button>}
                      </div>
                    </div>
                    {t.Description && <p className="text-sm text-slate-600 mt-2">{t.Description}</p>}
                    {t.Lead && (
                      <div className="mt-3 flex items-center gap-2 p-2 rounded-lg bg-amber-50">
                        <Avatar person={t.Lead} size={30} />
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-medium text-slate-900 truncate">{fullName(t.Lead)}</p>
                          <p className="text-xs text-amber-700 inline-flex items-center gap-1"><Crown className="w-3 h-3" /> Team lead</p>
                        </div>
                      </div>
                    )}
                    <div className="mt-3 space-y-1.5">
                      {(t.Members || []).filter((m) => m._id !== t.Lead?._id).map((m) => (
                        <div key={m._id} className="flex items-center gap-2">
                          <Avatar person={m} size={26} />
                          <span className="text-sm text-slate-700 flex-1 truncate">{fullName(m)}</span>
                          <span className="text-xs text-slate-400 truncate">{m.Designation}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </>
      )}

      {tab === "departments" && (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 text-slate-600">
              <tr>
                <th className="text-left px-4 py-2.5 font-medium">Department</th>
                <th className="text-left px-4 py-2.5 font-medium">Head</th>
                <th className="text-left px-4 py-2.5 font-medium">Employees</th>
                <th className="text-left px-4 py-2.5 font-medium">Teams</th>
                <th className="text-left px-4 py-2.5 font-medium">Status</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {departments.map((d) => (
                <tr key={d._id} className="border-t border-gray-100">
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-2 font-medium text-slate-900"><span className="w-3 h-3 rounded" style={{ background: d.Color }} />{d.Name}</span>
                    {d.Code && <span className="ml-2 text-xs text-slate-400">{d.Code}</span>}
                  </td>
                  <td className="px-4 py-3">{d.Head ? <span className="inline-flex items-center gap-2"><Avatar person={d.Head} size={24} />{fullName(d.Head)}</span> : <span className="text-slate-400">—</span>}</td>
                  <td className="px-4 py-3">{d.EmployeeCount}</td>
                  <td className="px-4 py-3">{d.TeamCount}</td>
                  <td className="px-4 py-3">{d.Status}</td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    {can("org_structure", "edit") && <button onClick={() => setDeptForm({ ...d })} className="p-1.5 rounded hover:bg-slate-100"><Pencil className="w-4 h-4" /></button>}
                    {can("org_structure", "delete") && <button onClick={() => delDept(d)} className="p-1.5 rounded hover:bg-red-50 text-red-600"><Trash2 className="w-4 h-4" /></button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal open={!!teamForm} onClose={() => setTeamForm(null)} title={teamForm?._id ? "Edit team" : "New team"}
        footer={<><Btn variant="light" onClick={() => setTeamForm(null)}>Cancel</Btn><Btn loading={saving} onClick={saveTeam}>Save team</Btn></>}>
        {teamForm && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <Field label="Team name" required><input className={inputCls} value={teamForm.Name} onChange={(e) => setTeamForm({ ...teamForm, Name: e.target.value })} placeholder="e.g. Web Team" /></Field>
            <Field label="Department">
              <select className={inputCls} value={teamForm.Department?._id || teamForm.Department || ""} onChange={(e) => setTeamForm({ ...teamForm, Department: e.target.value })}>
                <option value="">— None —</option>
                {departments.map((d) => <option key={d._id} value={d._id}>{d.Name}</option>)}
              </select>
            </Field>
            <Field label="Team lead"><PeoplePicker people={people} value={teamForm.Lead} onChange={(v) => setTeamForm({ ...teamForm, Lead: v })} placeholder="Choose lead" /></Field>
            <Field label="Colour"><input type="color" className="w-full h-[42px] rounded-lg border border-gray-300" value={teamForm.Color} onChange={(e) => setTeamForm({ ...teamForm, Color: e.target.value })} /></Field>
            <Field label="Members" className="md:col-span-2"><PeoplePicker multiple people={people} value={teamForm.Members} onChange={(v) => setTeamForm({ ...teamForm, Members: v })} placeholder="Add members" /></Field>
            <Field label="Description" className="md:col-span-2"><input className={inputCls} value={teamForm.Description || ""} onChange={(e) => setTeamForm({ ...teamForm, Description: e.target.value })} /></Field>
          </div>
        )}
      </Modal>

      <Modal open={!!deptForm} onClose={() => setDeptForm(null)} title={deptForm?._id ? "Edit department" : "New department"} width="max-w-lg"
        footer={<><Btn variant="light" onClick={() => setDeptForm(null)}>Cancel</Btn><Btn loading={saving} onClick={saveDept}>Save</Btn></>}>
        {deptForm && (
          <div className="grid grid-cols-2 gap-4">
            <Field label="Name" required className="col-span-2"><input className={inputCls} value={deptForm.Name} onChange={(e) => setDeptForm({ ...deptForm, Name: e.target.value })} /></Field>
            <Field label="Code"><input className={inputCls} value={deptForm.Code || ""} onChange={(e) => setDeptForm({ ...deptForm, Code: e.target.value })} /></Field>
            <Field label="Colour"><input type="color" className="w-full h-[42px] rounded-lg border border-gray-300" value={deptForm.Color} onChange={(e) => setDeptForm({ ...deptForm, Color: e.target.value })} /></Field>
            <Field label="Head" className="col-span-2"><PeoplePicker people={people} value={deptForm.Head} onChange={(v) => setDeptForm({ ...deptForm, Head: v })} placeholder="Department head" /></Field>
            <Field label="Status">
              <select className={inputCls} value={deptForm.Status} onChange={(e) => setDeptForm({ ...deptForm, Status: e.target.value })}><option>Active</option><option>Inactive</option></select>
            </Field>
            <Field label="Description" className="col-span-2"><input className={inputCls} value={deptForm.Description || ""} onChange={(e) => setDeptForm({ ...deptForm, Description: e.target.value })} /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
