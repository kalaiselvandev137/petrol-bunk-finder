import React, { useEffect, useState } from "react";
import { CalendarHeart, Plus, Pencil, Trash2 } from "lucide-react";
import toast from "react-hot-toast";
import { hrApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import useLookups from "../../shared/hooks/useLookups";
import LookupSelect from "../../shared/utils/LookupSelect";
import { PageHeader, Btn, Modal, Field, inputCls, Spinner, Empty, Chip, toInputDate, confirmAction } from "../common/ui";

export default function HolidaysPage() {
  const { can } = useAccess();
  const { labelOf, colorOf } = useLookups(["holiday_type"]);
  const [year, setYear] = useState(new Date().getFullYear());
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [form, setForm] = useState(null);

  const load = async () => {
    setLoading(true);
    try { setList((await hrApi.holidays(year)).holidays || []); }
    catch (e) { toast.error(errMsg(e)); }
    finally { setLoading(false); }
  };
  useEffect(() => { load(); /* eslint-disable-next-line */ }, [year]);

  const save = async () => {
    try {
      await hrApi.saveHoliday(form);
      toast.success("Holiday saved");
      setForm(null);
      load();
    } catch (e) { toast.error(errMsg(e)); }
  };
  const remove = async (h) => {
    if (!confirmAction(`Remove ${h.Name}?`)) return;
    try { await hrApi.deleteHoliday(h._id); load(); } catch (e) { toast.error(errMsg(e)); }
  };

  const today = new Date(); today.setHours(0, 0, 0, 0);
  const byMonth = {};
  list.forEach((h) => { const k = new Date(h.Date).toLocaleDateString("en-IN", { month: "long" }); (byMonth[k] = byMonth[k] || []).push(h); });

  return (
    <div className="space-y-4">
      <PageHeader
        icon={CalendarHeart}
        title="Holidays"
        subtitle={`${list.length} holiday${list.length === 1 ? "" : "s"} in ${year} · not counted in leave days`}
        actions={<>
          <select className={`${inputCls} w-auto`} value={year} onChange={(e) => setYear(Number(e.target.value))}>
            {[-1, 0, 1].map((i) => new Date().getFullYear() + i).map((y) => <option key={y}>{y}</option>)}
          </select>
          {can("holidays", "create") && <Btn icon={Plus} onClick={() => setForm({ Name: "", Date: "", Type: "public", Description: "" })}>Add holiday</Btn>}
        </>}
      />
      {loading ? <Spinner /> : !list.length ? (
        <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm"><Empty icon={CalendarHeart} title="No holidays for this year" text="Add public holidays and festivals so leave days are counted correctly." /></div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
          {Object.entries(byMonth).map(([month, items]) => (
            <div key={month} className="bg-white border border-slate-200/80 rounded-2xl shadow-sm">
              <p className="px-4 py-2.5 border-b border-gray-100 font-semibold text-slate-900">{month}</p>
              <div className="divide-y divide-gray-100">
                {items.map((h) => {
                  const dt = new Date(h.Date);
                  const past = dt < today;
                  return (
                    <div key={h._id} className={`flex items-center gap-3 px-4 py-3 ${past ? "opacity-50" : ""}`}>
                      <div className="w-12 text-center shrink-0">
                        <p className="text-xl font-bold text-slate-900 leading-none">{dt.getDate()}</p>
                        <p className="text-xs text-slate-500">{dt.toLocaleDateString("en-IN", { weekday: "short" })}</p>
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-slate-900 truncate">{h.Name}</p>
                        <Chip color={colorOf("holiday_type", h.Type)}>{labelOf("holiday_type", h.Type)}</Chip>
                      </div>
                      {can("holidays", "edit") && <button onClick={() => setForm({ ...h, Date: toInputDate(h.Date) })} className="p-1.5 rounded hover:bg-slate-100"><Pencil className="w-4 h-4" /></button>}
                      {can("holidays", "delete") && <button onClick={() => remove(h)} className="p-1.5 rounded hover:bg-red-50 text-red-600"><Trash2 className="w-4 h-4" /></button>}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal open={!!form} onClose={() => setForm(null)} title={form?._id ? "Edit holiday" : "Add holiday"} width="max-w-md"
        footer={<><Btn variant="light" onClick={() => setForm(null)}>Cancel</Btn><Btn onClick={save}>Save</Btn></>}>
        {form && (
          <div className="space-y-4">
            <Field label="Name" required><input className={inputCls} value={form.Name} onChange={(e) => setForm({ ...form, Name: e.target.value })} placeholder="e.g. Pongal" /></Field>
            <Field label="Date" required><input type="date" className={inputCls} value={form.Date} onChange={(e) => setForm({ ...form, Date: e.target.value })} /></Field>
            <Field label="Type"><LookupSelect category="holiday_type" value={form.Type} onChange={(e) => setForm({ ...form, Type: e.target.value })} /></Field>
            <Field label="Description"><input className={inputCls} value={form.Description || ""} onChange={(e) => setForm({ ...form, Description: e.target.value })} /></Field>
          </div>
        )}
      </Modal>
    </div>
  );
}
