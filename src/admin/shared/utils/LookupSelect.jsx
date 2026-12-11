import React, { useEffect, useRef, useState } from "react";
import { Plus, Check, X, Loader2 } from "lucide-react";
import toast from "react-hot-toast";
import useLookups, { invalidateLookups } from "../hooks/useLookups";
import { lookupApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";

// ─────────────────────────────────────────────────────────────
// Dynamic dropdown, driven by "Dropdown Masters".
// The "+" button on the side lets permitted users add a missing
// option without leaving the form.
//
// <LookupSelect category="task_status" name="Status" value={x} onChange={handlechange} />
// onChange receives an event-like object { target: { name, value } } so it
// plugs straight into existing handlechange(e) functions.
// ─────────────────────────────────────────────────────────────
export default function LookupSelect({
  category, name, value, onChange, placeholder = "Select…", required, disabled,
  parent, quickAdd = true, className = "", selectClassName = "", showColor = true,
}) {
  const { options, meta, loading } = useLookups([category]);
  const { can } = useAccess();
  const [adding, setAdding] = useState(false);

  let list = options[category] || [];
  if (parent) list = list.filter((o) => !o.Parent || o.Parent === parent);
  const current = list.find((o) => o.Value === value);
  const allowAdd = quickAdd && can("lookups", "create") && meta[category]?.AllowQuickAdd !== false;

  const emit = (v) => onChange?.({ target: { name, value: v } });

  return (
    <div className={`relative flex items-stretch gap-2 ${className}`}>
      <div className="relative flex-1">
        {showColor && current && (
          <span className="absolute left-3 top-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full pointer-events-none" style={{ background: current.Color }} />
        )}
        <select
          name={name}
          value={value ?? ""}
          onChange={(e) => emit(e.target.value)}
          required={required}
          disabled={disabled || loading}
          className={`w-full ${showColor && current ? "pl-8" : "pl-3"} pr-8 py-2.5 border border-slate-200 rounded-xl bg-white text-sm focus:ring-4 focus:ring-indigo-500/10 focus:border-indigo-500 outline-none disabled:bg-gray-50 ${selectClassName}`}
        >
          <option value="">{loading ? "Loading…" : placeholder}</option>
          {list.map((o) => (
            <option key={o._id} value={o.Value}>{o.Label}</option>
          ))}
          {value && !current && !loading && <option value={value}>{value}</option>}
        </select>
      </div>
      {allowAdd && (
        <button
          type="button"
          title={`Add a new ${meta[category]?.Name || "option"}`}
          onClick={() => setAdding((a) => !a)}
          className="shrink-0 w-10 rounded-lg border border-dashed border-slate-300 text-slate-500 hover:text-slate-900 hover:border-slate-900 flex items-center justify-center transition-colors"
        >
          <Plus className="w-4 h-4" />
        </button>
      )}
      {adding && (
        <QuickAddPopover
          category={category}
          parent={parent}
          title={meta[category]?.Name}
          onClose={() => setAdding(false)}
          onAdded={(opt) => { emit(opt.Value); setAdding(false); }}
        />
      )}
    </div>
  );
}

function QuickAddPopover({ category, parent, title, onClose, onAdded }) {
  const [Label, setLabel] = useState("");
  const [Color, setColor] = useState("#6366f1");
  const [saving, setSaving] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    const out = (e) => ref.current && !ref.current.contains(e.target) && onClose();
    document.addEventListener("mousedown", out);
    return () => document.removeEventListener("mousedown", out);
  }, [onClose]);

  const save = async () => {
    if (!Label.trim()) return;
    setSaving(true);
    try {
      const res = await lookupApi.quickAdd({ Category: category, Label: Label.trim(), Color, Parent: parent });
      await invalidateLookups([category]);
      toast.success(`"${res.option.Label}" added`);
      onAdded(res.option);
    } catch (e) {
      toast.error(errMsg(e, "Could not add option"));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div ref={ref} className="absolute right-0 top-full mt-2 z-50 w-72 bg-white border border-slate-200 rounded-xl shadow-xl p-3">
      <div className="flex items-center justify-between mb-2">
        <p className="text-xs font-semibold text-slate-700">New {title || "option"}</p>
        <button type="button" onClick={onClose} className="p-1 rounded hover:bg-slate-100"><X className="w-3.5 h-3.5" /></button>
      </div>
      <div className="flex gap-2">
        <input
          autoFocus
          value={Label}
          onChange={(e) => setLabel(e.target.value)}
          onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); save(); } }}
          placeholder="Label"
          className="flex-1 px-3 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
        />
        <input type="color" value={Color} onChange={(e) => setColor(e.target.value)} className="w-10 h-9 rounded border border-gray-300 cursor-pointer" />
      </div>
      <button
        type="button"
        onClick={save}
        disabled={saving || !Label.trim()}
        className="mt-2 w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 bg-indigo-600 text-white rounded-lg text-sm font-medium disabled:opacity-50"
      >
        {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />} Add
      </button>
    </div>
  );
}

// Multi-select chips version (e.g. Skills, Labels). value = array of Values
export function LookupMultiSelect({ category, name, value = [], onChange, placeholder = "Add…" }) {
  const { options, labelOf, colorOf } = useLookups([category]);
  const list = (options[category] || []).filter((o) => !value.includes(o.Value));
  const emit = (v) => onChange?.({ target: { name, value: v } });
  return (
    <div>
      <div className="flex flex-wrap gap-1.5 mb-2">
        {value.map((v) => (
          <span key={v} className="inline-flex items-center gap-1 pl-2 pr-1 py-0.5 rounded-full text-xs font-medium text-white" style={{ background: colorOf(category, v) }}>
            {labelOf(category, v)}
            <button type="button" onClick={() => emit(value.filter((x) => x !== v))} className="hover:bg-white/20 rounded-full p-0.5"><X className="w-3 h-3" /></button>
          </span>
        ))}
      </div>
      <LookupSelect category={category} value="" placeholder={placeholder} showColor={false} onChange={(e) => e.target.value && emit([...value, e.target.value])} />
      {!list.length && null}
    </div>
  );
}
