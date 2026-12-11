import React, { useEffect, useState } from "react";
import { Megaphone, Plus, Pencil, Trash2, Pin } from "lucide-react";
import toast from "react-hot-toast";
import { hrApi, orgApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, Modal, Field, inputCls, Spinner, Empty, Chip, Avatar, timeAgo, toInputDate, fmtDate, confirmAction } from "../common/ui";

export default function AnnouncementsPage() {
  const { can } = useAccess();
  const [list, setList] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);
  const [saving, setSaving] = useState(false);
  const manage = can("announcements", "edit");

  const load = async () => {
    try { setList((await hrApi.announcements(manage ? { all: 1 } : {})).announcements || []); }
    catch (e) { toast.error(errMsg(e)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); orgApi.departments().then((r) => setDepartments(r.departments || [])).catch(() => {}); /* eslint-disable-next-line */ }, []);

  const save = async () => {
    setSaving(true);
    try {
      await hrApi.saveAnnouncement({ ...form, Department: form.Department || null, ExpiresAt: form.ExpiresAt || null });
      toast.success(form._id ? "Updated" : "Posted — everyone gets a live notification");
      setForm(null);
      load();
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };
  const remove = async (a) => {
    if (!confirmAction(`Delete "${a.Title}"?`)) return;
    try { await hrApi.deleteAnnouncement(a._id); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  const expired = (a) => a.ExpiresAt && new Date(a.ExpiresAt) < new Date(new Date().toDateString());

  return (
    <div className="space-y-4">
      <PageHeader
        icon={Megaphone}
        title="Announcements"
        subtitle="Company news and notices"
        actions={can("announcements", "create") && <Btn icon={Plus} onClick={() => setForm({ Title: "", Body: "", Department: "", Pinned: false, ExpiresAt: "" })}>New announcement</Btn>}
      />
      {loading ? <Spinner /> : !list.length ? (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm"><Empty icon={Megaphone} title="Nothing posted yet" /></div>
      ) : (
        <div className="space-y-3 max-w-4xl">
          {list.map((a) => (
            <div key={a._id} className={`bg-white border rounded-xl p-5 ${a.Pinned ? "border-amber-300" : "border-gray-200"} ${expired(a) ? "opacity-60" : ""}`}>
              <div className="flex items-start gap-3">
                <Avatar person={{ First_Name: a.CreatedBy?.Name }} size={36} />
                <div className="flex-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-semibold text-slate-900">{a.Title}</h3>
                    {a.Pinned && <Chip color="#d97706"><Pin className="w-3 h-3" /> Pinned</Chip>}
                    {a.Department ? <Chip color={a.Department.Color || "#64748b"}>{a.Department.Name}</Chip> : <Chip color="#0284c7">Everyone</Chip>}
                    {expired(a) && <Chip color="#94a3b8">Expired</Chip>}
                  </div>
                  <p className="text-xs text-slate-500 mt-0.5">{a.CreatedBy?.Name} · {timeAgo(a.createdAt)}{a.ExpiresAt ? ` · until ${fmtDate(a.ExpiresAt)}` : ""}</p>
                  <p className="text-sm text-slate-700 mt-3 whitespace-pre-wrap">{a.Body}</p>
                </div>
                {manage && (
                  <div className="flex shrink-0">
                    <button onClick={() => setForm({ ...a, Department: a.Department?._id || "", ExpiresAt: toInputDate(a.ExpiresAt) })} className="p-1.5 rounded hover:bg-slate-100"><Pencil className="w-4 h-4" /></button>
                    {can("announcements", "delete") && <button onClick={() => remove(a)} className="p-1.5 rounded hover:bg-red-50 text-red-600"><Trash2 className="w-4 h-4" /></button>}
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?._id ? "Edit announcement" : "New announcement"}
        footer={<><Btn variant="light" onClick={() => setForm(null)}>Cancel</Btn><Btn loading={saving} onClick={save}>{form?._id ? "Save" : "Post"}</Btn></>}>
        {form && (
          <div className="space-y-4">
            <Field label="Title" required><input className={inputCls} value={form.Title} onChange={(e) => setForm({ ...form, Title: e.target.value })} /></Field>
            <Field label="Message"><textarea rows={6} className={inputCls} value={form.Body} onChange={(e) => setForm({ ...form, Body: e.target.value })} /></Field>
            <div className="grid grid-cols-2 gap-3">
              <Field label="Who sees it">
                <select className={inputCls} value={form.Department || ""} onChange={(e) => setForm({ ...form, Department: e.target.value })}>
                  <option value="">Everyone</option>
                  {departments.map((d) => <option key={d._id} value={d._id}>{d.Name} only</option>)}
                </select>
              </Field>
              <Field label="Show until" hint="Empty = always"><input type="date" className={inputCls} value={form.ExpiresAt || ""} onChange={(e) => setForm({ ...form, ExpiresAt: e.target.value })} /></Field>
            </div>
            <label className="flex items-center gap-2 text-sm text-slate-700"><input type="checkbox" checked={!!form.Pinned} onChange={(e) => setForm({ ...form, Pinned: e.target.checked })} /> Pin to the top</label>
          </div>
        )}
      </Modal>
    </div>
  );
}
