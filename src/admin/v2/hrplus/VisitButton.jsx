import React, { useState } from "react";
import { MapPin, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import { upload } from "../../../shared/services/apiv2/rest";
import { errMsg } from "../../../shared/services/apiv2/http";
import { getPosition } from "../attendance/geo";
import { Btn, Modal, Field, inputCls } from "../common/ui";

// field staff: "I'm at a dealer / customer" — place, purpose, photo + GPS
export default function VisitButton() {
  const [form, setForm] = useState(null);
  const [busy, setBusy] = useState(false);
  const save = async () => {
    if (!form.Place) return toast.error("Where are you?");
    setBusy(true);
    try {
      const pos = await getPosition().catch(() => null);
      await upload("/field/visits", { Place: form.Place, Purpose: form.Purpose, Outcome: form.Outcome, Notes: form.Notes, lat: pos?.lat, lng: pos?.lng }, "photo", form.photo);
      toast.success("Visit logged"); setForm(null);
    } catch (e) { toast.error(errMsg(e)); } finally { setBusy(false); }
  };
  return (
    <>
      <Btn variant="light" icon={MapPin} onClick={() => setForm({ Place: "", Purpose: "", Outcome: "", Notes: "", photo: null })}>Log a visit</Btn>
      <Modal open={!!form} onClose={() => setForm(null)} title="Log a field visit" width="max-w-md" footer={<><Btn variant="light" onClick={() => setForm(null)}>Cancel</Btn><Btn loading={busy} onClick={save}>{busy ? "Saving" : "Save visit"}</Btn></>}>
        {form && (
          <div className="space-y-4">
            <Field label="Place / customer"><input className={inputCls} value={form.Place} onChange={(e) => setForm({ ...form, Place: e.target.value })} placeholder="e.g. Sri Murugan Fuels, Guindy" /></Field>
            <Field label="Purpose"><select className={inputCls} value={form.Purpose} onChange={(e) => setForm({ ...form, Purpose: e.target.value })}><option value="">Select</option>{["New lead", "Follow-up", "Collection", "Documents", "Dealer visit", "Other"].map((p) => <option key={p}>{p}</option>)}</select></Field>
            <Field label="Outcome"><input className={inputCls} value={form.Outcome} onChange={(e) => setForm({ ...form, Outcome: e.target.value })} /></Field>
            <Field label="Notes"><textarea rows={2} className={inputCls} value={form.Notes} onChange={(e) => setForm({ ...form, Notes: e.target.value })} /></Field>
            <Field label="Photo (optional)"><input type="file" accept="image/*" capture="environment" onChange={(e) => setForm({ ...form, photo: e.target.files[0] })} className="text-sm" /></Field>
            <p className="text-xs text-slate-500 flex items-center gap-1">{busy && <Loader2 className="w-3 h-3 animate-spin" />} Your current location is attached automatically.</p>
          </div>
        )}
      </Modal>
    </>
  );
}
