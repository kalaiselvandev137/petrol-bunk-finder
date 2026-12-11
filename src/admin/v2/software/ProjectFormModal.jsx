import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { projectApi, orgApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import LookupSelect from "../../shared/utils/LookupSelect";
import { Modal, Btn, Field, inputCls, PeoplePicker, toInputDate } from "../common/ui";

const blank = { Name: "", Code: "", Description: "", Client: "", Team: "", Manager: "", Members: [], Stage: "planning", Priority: "medium", Status: "Active", StartDate: "", DueDate: "", Color: "#6366f1", RepoUrl: "", Tags: [] };

export default function ProjectFormModal({ open, project, onClose, onSaved }) {
  const [form, setForm] = useState(blank);
  const [people, setPeople] = useState([]);
  const [teams, setTeams] = useState([]);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setForm(project ? {
      ...blank, ...project,
      Team: project.Team?._id || project.Team || "",
      Manager: project.Manager?._id || project.Manager || "",
      Members: (project.Members || []).map((m) => m._id || m),
      StartDate: toInputDate(project.StartDate), DueDate: toInputDate(project.DueDate),
    } : { ...blank });
    Promise.all([orgApi.people({ scope: "mine" }), orgApi.teams({ scope: "mine" })]).then(([p, t]) => { setPeople(p.people || []); setTeams(t.teams || []); }).catch(() => {});
  }, [open, project]);

  const set = (k) => (e) => setForm({ ...form, [k]: e?.target ? e.target.value : e });

  // picking a team pre-fills its people
  const pickTeam = (e) => {
    const t = teams.find((x) => x._id === e.target.value);
    const ids = t ? [...(t.Members || []).map((m) => m._id), t.Lead?._id].filter(Boolean) : [];
    setForm({ ...form, Team: e.target.value, Members: [...new Set([...(form.Members || []), ...ids])], Manager: form.Manager || t?.Lead?._id || "" });
  };

  const save = async () => {
    if (!form.Name.trim()) return toast.error("Project name is required");
    setSaving(true);
    try {
      const body = { ...form, StartDate: form.StartDate || null, DueDate: form.DueDate || null };
      const res = project?._id ? await projectApi.update(project._id, body) : await projectApi.create(body);
      toast.success(res.message);
      onSaved?.(res.project);
    } catch (e) {
      toast.error(errMsg(e));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal open={open} onClose={onClose} title={project?._id ? "Edit project" : "New project"} width="max-w-3xl"
      footer={<><Btn variant="light" onClick={onClose}>Cancel</Btn><Btn loading={saving} onClick={save}>{project?._id ? "Save changes" : "Create project"}</Btn></>}>
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Field label="Project name" required className="md:col-span-2"><input className={inputCls} value={form.Name} onChange={set("Name")} placeholder="e.g. Petrol Bunk Management" /></Field>
        <Field label="Code" hint="Used in task keys, e.g. PBM-12"><input className={`${inputCls} uppercase`} maxLength={8} value={form.Code} onChange={set("Code")} placeholder="PBM" /></Field>
        <Field label="Client / owner"><input className={inputCls} value={form.Client || ""} onChange={set("Client")} /></Field>
        <Field label="Pipeline stage"><LookupSelect category="project_stage" value={form.Stage} onChange={set("Stage")} /></Field>
        <Field label="Priority"><LookupSelect category="priority" value={form.Priority} onChange={set("Priority")} /></Field>
        <Field label="Team">
          <select className={inputCls} value={form.Team} onChange={pickTeam}>
            <option value="">— None —</option>
            {teams.map((t) => <option key={t._id} value={t._id}>{t.Name}</option>)}
          </select>
        </Field>
        <Field label="Project manager"><PeoplePicker people={people} value={form.Manager} onChange={set("Manager")} placeholder="Choose" /></Field>
        <Field label="Status">
          <select className={inputCls} value={form.Status} onChange={set("Status")}>
            <option value="Active">Active</option><option value="On_Hold">On hold</option><option value="Completed">Completed</option><option value="Archived">Archived</option>
          </select>
        </Field>
        <Field label="Members" className="md:col-span-3"><PeoplePicker multiple people={people} value={form.Members} onChange={set("Members")} placeholder="Who works on this project" /></Field>
        <Field label="Start date"><input type="date" className={inputCls} value={form.StartDate} onChange={set("StartDate")} /></Field>
        <Field label="Due date"><input type="date" className={inputCls} value={form.DueDate} onChange={set("DueDate")} /></Field>
        <Field label="Colour"><input type="color" className="w-full h-[42px] rounded-lg border border-gray-300" value={form.Color} onChange={set("Color")} /></Field>
        <Field label="Repository URL" className="md:col-span-3"><input className={inputCls} value={form.RepoUrl || ""} onChange={set("RepoUrl")} placeholder="https://github.com/…" /></Field>
        <Field label="Description" className="md:col-span-3"><textarea rows={3} className={inputCls} value={form.Description || ""} onChange={set("Description")} /></Field>
      </div>
    </Modal>
  );
}
