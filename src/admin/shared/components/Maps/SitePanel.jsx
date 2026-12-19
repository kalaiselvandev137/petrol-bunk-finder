import React, { useState } from "react";
import { X, Ruler, Undo2, Utensils, Save, Trash2 } from "lucide-react";
import { Btn, inputCls } from "../../../v2/common/ui";
import { SITE_STATUS, siteScore, polygonAreaSqft, countFoodNearby } from "./siteUtils";

const Field = ({ label, children }) => (
  <label className="block">
    <span className="text-[11px] font-semibold text-slate-500 uppercase">{label}</span>
    {children}
  </label>
);

/**
 * Survey form for one station. The parent owns the measured outline (`path`) because the map draws it.
 * Give this component key={item.key} so the form resets when another station is chosen.
 */
export default function SitePanel({ item, path, measuring, onMeasure, onStopMeasure, onUndo, onClearShape, onSave, onDelete, onClose }) {
  const s = item.site || {};
  const [f, setF] = useState({
    status: s.status || "to_visit", areaSqft: s.areaSqft ?? "", parkingCars: s.parkingCars ?? "",
    ownerName: s.ownerName || item.dealer?.Business_Name || "", ownerPhone: s.ownerPhone || item.dealer?.Primary_Mobile || "",
    expectedRent: s.expectedRent ?? "", foodNearby: s.foodNearby ?? "", notes: s.notes || "",
  });
  const [busy, setBusy] = useState("");
  const [msg, setMsg] = useState("");
  const set = (k) => (e) => setF((p) => ({ ...p, [k]: e.target.value }));

  const measured = polygonAreaSqft(path);
  const score = siteScore({ ...item, site: { areaSqft: measured || Number(f.areaSqft) || 0, foodNearby: f.foodNearby === "" ? null : Number(f.foodNearby) } });

  const checkFood = async () => {
    setBusy("food"); setMsg("");
    try {
      const n = await countFoodNearby(item);
      setF((p) => ({ ...p, foodNearby: n }));
    } catch (e) {
      console.warn(e);
      setMsg("Could not check nearby food places (is Places API (New) enabled?)");
    }
    setBusy("");
  };

  const run = async (name, fn) => {
    setBusy(name); setMsg("");
    try { await fn(); if (name === "save") setMsg("Saved"); }
    catch (e) { setMsg(e?.response?.data?.message || e.message || "Failed"); }
    setBusy("");
  };

  const save = () => run("save", () => onSave({ ...f, areaSqft: measured || f.areaSqft, polygon: path }));

  return (
    <div className="absolute top-2 right-2 bottom-2 z-10 w-[300px] max-w-[85%] overflow-y-auto bg-white rounded-xl shadow-xl border border-slate-200 p-3 space-y-2.5">
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0">
          <p className="text-sm font-semibold text-slate-900">🍽️ {item.name}</p>
          <p className="text-[11px] text-slate-500">{item.vicinity}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="p-1 rounded hover:bg-slate-100"><X className="w-4 h-4 text-slate-500" /></button>
      </div>

      <div className="flex items-center justify-between bg-violet-50 rounded-lg px-3 py-2">
        <span className="text-xs text-violet-700 font-medium">Suitability score</span>
        <span className="text-lg font-bold text-violet-700">{score}<span className="text-xs font-medium">/100</span></span>
      </div>

      <Field label="Status">
        <select className={inputCls} value={f.status} onChange={set("status")}>
          {SITE_STATUS.map((x) => <option key={x.id} value={x.id}>{x.label}</option>)}
        </select>
      </Field>

      <Field label="Open space (sq ft)">
        <input type="number" min="0" className={inputCls} value={measured || f.areaSqft} readOnly={!!measured} onChange={set("areaSqft")} placeholder="Type, or measure on map" />
      </Field>
      <div className="flex flex-wrap gap-1.5">
        {measuring
          ? <Btn className="!px-2.5 !py-1.5 text-xs" onClick={onStopMeasure}>Done ({path.length} corners)</Btn>
          : <Btn variant="light" className="!px-2.5 !py-1.5 text-xs" icon={Ruler} onClick={onMeasure}>Measure on map</Btn>}
        {measuring && <Btn variant="light" className="!px-2.5 !py-1.5 text-xs" icon={Undo2} disabled={!path.length} onClick={onUndo}>Undo</Btn>}
        {path.length > 0 && <Btn variant="ghost" className="!px-2.5 !py-1.5 text-xs" onClick={onClearShape}>Clear shape</Btn>}
      </div>
      {measuring && <p className="text-[11px] text-blue-600">Click each corner of the empty land. 3 or more corners give the area.</p>}

      <div className="grid grid-cols-2 gap-2">
        <Field label="Car parking"><input type="number" min="0" className={inputCls} value={f.parkingCars} onChange={set("parkingCars")} /></Field>
        <Field label="Rent ₹ / month"><input type="number" min="0" className={inputCls} value={f.expectedRent} onChange={set("expectedRent")} /></Field>
      </div>
      <Field label="Owner name"><input className={inputCls} value={f.ownerName} onChange={set("ownerName")} /></Field>
      <Field label="Owner phone"><input className={inputCls} value={f.ownerPhone} onChange={set("ownerPhone")} /></Field>

      <Field label="Food places within 1 km">
        <input type="number" min="0" className={inputCls} value={f.foodNearby} onChange={set("foodNearby")} />
      </Field>
      <Btn variant="light" className="!px-2.5 !py-1.5 text-xs" icon={Utensils} loading={busy === "food"} onClick={checkFood}>Check on Google</Btn>
      {Number(f.foodNearby) >= 20 && <p className="text-[11px] text-slate-400">20 means 20 or more.</p>}

      <Field label="Notes"><textarea rows={3} className={inputCls} value={f.notes} onChange={set("notes")} /></Field>

      {msg && <p className={`text-xs ${msg === "Saved" ? "text-emerald-700" : "text-red-600"}`}>{msg}</p>}
      <div className="flex gap-2">
        <Btn className="flex-1" icon={Save} loading={busy === "save"} onClick={save}>Save site</Btn>
        {item.site && <Btn variant="light" icon={Trash2} loading={busy === "del"} onClick={() => window.confirm("Remove this site from the shortlist?") && run("del", onDelete)}>Remove</Btn>}
      </div>
    </div>
  );
}
