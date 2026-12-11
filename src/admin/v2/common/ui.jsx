import React, { useEffect, useMemo, useRef, useState } from "react";
import { X, Loader2, Search, Check, ChevronDown } from "lucide-react";
import { fileUrl } from "../../../shared/services/apiv2/http";

// Small shared building blocks for the v2 screens (same look as the v1 admin).

export function PageHeader({ title, subtitle, actions, icon: Icon }) {
  return (
    <div className="pm-page-head flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
      <div className="min-w-0">
        <h1 className="text-[22px] leading-7 font-semibold tracking-tight text-slate-900 truncate flex items-center gap-2.5">
          {Icon && <Icon className="w-5 h-5 text-indigo-600 shrink-0" strokeWidth={1.75} />}
          {title}
        </h1>
        {subtitle && <p className="text-sm text-slate-500 mt-0.5">{subtitle}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

export function Btn({ children, variant = "dark", className = "", loading, icon: Icon, ...rest }) {
  const styles = {
    dark: "bg-indigo-600 text-white hover:bg-indigo-700",
    light: "bg-white text-slate-700 border border-slate-300/80 hover:bg-slate-50",
    danger: "bg-rose-600 text-white hover:bg-rose-700",
    ghost: "text-slate-600 hover:bg-slate-100",
  };
  return (
    <button
      type="button"
      {...rest}
      disabled={loading || rest.disabled}
      className={`inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-lg text-sm font-medium transition-colors disabled:opacity-50 ${styles[variant]} ${className}`}
    >
      {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : Icon ? <Icon className="w-4 h-4" /> : null}
      {children}
    </button>
  );
}

export function Modal({ open, onClose, title, children, footer, width = "max-w-2xl" }) {
  useEffect(() => {
    if (!open) return;
    const esc = (e) => e.key === "Escape" && onClose?.();
    document.addEventListener("keydown", esc);
    return () => document.removeEventListener("keydown", esc);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-start sm:items-center justify-center bg-slate-900/45 p-3 overflow-y-auto" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div className={`bg-white rounded-xl shadow-2xl ring-1 ring-slate-900/10 w-full ${width} my-6`}>
        <div className="flex items-center justify-between px-5 py-4 border-b border-gray-200">
          <h3 className="text-lg font-semibold text-slate-900">{title}</h3>
          <button type="button" onClick={onClose} className="p-1.5 rounded-lg hover:bg-slate-100"><X className="w-5 h-5 text-slate-500" /></button>
        </div>
        <div className="p-5 max-h-[70vh] overflow-y-auto">{children}</div>
        {footer && <div className="px-5 py-3 border-t border-gray-200 flex justify-end gap-2">{footer}</div>}
      </div>
    </div>
  );
}

export const Field = ({ label, required, children, hint, className = "" }) => (
  <div className={`block ${className}`}>
    <span className="block text-sm font-medium text-gray-700 mb-1.5">
      {label} {required && <span className="text-red-500">*</span>}
    </span>
    {children}
    {hint && <span className="block text-xs text-slate-400 mt-1">{hint}</span>}
  </div>
);

export const inputCls = "w-full px-3 py-2 border border-slate-300/80 rounded-lg text-sm bg-white focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-600 outline-none transition";

export function Chip({ color = "#64748b", children, solid = false }) {
  return (
    <span
      className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md text-xs font-medium whitespace-nowrap"
      style={solid ? { background: color, color: "#fff" } : { background: `${color}1f`, color }}
    >
      {!solid && <span className="w-1.5 h-1.5 rounded-full" style={{ background: color }} />}
      {children}
    </span>
  );
}

export const fullName = (p) => (p ? `${p.First_Name || p.Name || ""} ${p.Last_Name || ""}`.trim() : "");

export function Avatar({ person, size = 32, ring }) {
  const name = fullName(person) || "?";
  const img = Array.isArray(person?.Image) ? person.Image[0] : person?.Image;
  const hue = [...name].reduce((a, c) => a + c.charCodeAt(0), 0) % 360;
  return img ? (
    <img src={fileUrl(img)} alt={name} title={name} className="rounded-full object-cover shrink-0" style={{ width: size, height: size, boxShadow: ring ? `0 0 0 2px ${ring}` : undefined }} />
  ) : (
    <span title={name} className="rounded-full flex items-center justify-center text-white font-semibold shrink-0" style={{ width: size, height: size, fontSize: size * 0.4, background: `hsl(${hue} 32% 40%)`, boxShadow: ring ? `0 0 0 2px ${ring}` : undefined }}>
      {name.charAt(0).toUpperCase()}
    </span>
  );
}

export function Spinner({ label = "Loading…" }) {
  return (
    <div className="flex items-center justify-center py-16 text-slate-500 text-sm">
      <Loader2 className="w-5 h-5 animate-spin mr-2" /> {label}
    </div>
  );
}

export function Empty({ icon: Icon, title, text, action }) {
  return (
    <div className="flex flex-col items-center justify-center text-center py-14 px-4">
      {Icon && <Icon className="w-10 h-10 text-slate-300 mb-3" />}
      <p className="font-semibold text-slate-800">{title}</p>
      {text && <p className="text-sm text-slate-500 mt-1 max-w-sm">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function StatCard({ label, value, icon: Icon, color = "#0b6477", sub }) {
  return (
    <div className="pm-kpi" style={{ "--kpi": color }}>
      <div className="flex items-start justify-between gap-3">
        <p className="text-[13px] text-slate-500 leading-5">{label}</p>
        {Icon && <Icon className="w-4 h-4 shrink-0 mt-0.5" style={{ color }} strokeWidth={1.75} />}
      </div>
      <p className="text-[26px] leading-8 font-semibold tracking-tight text-slate-900 mt-1">{value}</p>
      {sub && <p className="text-xs text-slate-500 mt-0.5">{sub}</p>}
    </div>
  );
}

// Section card used by dashboards (title bar + body). Shared so new pages match the old ones.
export function Panel({ title, icon: Icon, action, children, className = "", bodyClass = "p-4" }) {
  return (
    <div className={`bg-white border border-slate-200/80 rounded-xl ${className}`}>
      {(title || action) && (
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-b border-slate-100">
          <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">{Icon && <Icon className="w-4 h-4 text-slate-400" strokeWidth={1.75} />}{title}</h3>
          {action}
        </div>
      )}
      <div className={bodyClass}>{children}</div>
    </div>
  );
}

// Simple underline tabs
export function Tabs({ tabs, value, onChange }) {
  return (
    <div className="flex gap-1 border-b border-slate-200/80 overflow-x-auto">
      {tabs.map((t) => {
        const on = value === t.key;
        return (
          <button key={t.key} type="button" onClick={() => onChange(t.key)} className={`px-3.5 py-2 text-sm font-medium whitespace-nowrap -mb-px border-b-2 transition-colors ${on ? "border-indigo-600 text-indigo-700" : "border-transparent text-slate-500 hover:text-slate-800"}`}>
            {t.label}{t.count != null && <span className={`ml-1.5 text-xs rounded px-1.5 py-0.5 ${on ? "bg-indigo-50 text-indigo-700" : "bg-slate-100 text-slate-500"}`}>{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

export const inr = (n) =>
  new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 0 }).format(n || 0);

export const inrShort = (n = 0) => {
  const a = Math.abs(n);
  if (a >= 1e7) return `₹${(n / 1e7).toFixed(2)} Cr`;
  if (a >= 1e5) return `₹${(n / 1e5).toFixed(2)} L`;
  if (a >= 1e3) return `₹${(n / 1e3).toFixed(1)} K`;
  return `₹${Math.round(n)}`;
};

export const fmtDate = (d) => (d ? new Date(d).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" }) : "—");
export const timeAgo = (d) => {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 604800) return `${Math.floor(s / 86400)}d ago`;
  return fmtDate(d);
};
export const toInputDate = (d) => (d ? new Date(d).toISOString().slice(0, 10) : "");

// Multi / single people picker with search
export function PeoplePicker({ people = [], value, onChange, multiple = false, placeholder = "Select people" }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const ref = useRef(null);
  useEffect(() => {
    const out = (e) => ref.current && !ref.current.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", out);
    return () => document.removeEventListener("mousedown", out);
  }, []);
  const ids = multiple ? (value || []).map((v) => String(v?._id || v)) : value ? [String(value?._id || value)] : [];
  const filtered = useMemo(
    () => people.filter((p) => `${fullName(p)} ${p.Designation || ""}`.toLowerCase().includes(q.toLowerCase())),
    [people, q]
  );
  const toggle = (id) => {
    if (!multiple) { onChange(ids[0] === id ? "" : id); setOpen(false); return; }
    onChange(ids.includes(id) ? ids.filter((x) => x !== id) : [...ids, id]);
  };
  const selected = people.filter((p) => ids.includes(String(p._id)));

  return (
    <div className="relative" ref={ref}>
      <button type="button" onClick={() => setOpen((o) => !o)} className={`${inputCls} flex items-center gap-2 text-left min-h-[42px]`}>
        <div className="flex-1 flex flex-wrap gap-1 items-center">
          {selected.length === 0 && <span className="text-slate-400">{placeholder}</span>}
          {!multiple && selected[0] && (<><Avatar person={selected[0]} size={22} /><span>{fullName(selected[0])}</span></>)}
          {multiple && selected.map((p) => (
            <span key={p._id} className="inline-flex items-center gap-1 bg-slate-100 rounded-full pl-0.5 pr-2 py-0.5 text-xs">
              <Avatar person={p} size={18} /> {p.First_Name}
            </span>
          ))}
        </div>
        <ChevronDown className="w-4 h-4 text-slate-400" />
      </button>
      {open && (
        <div className="absolute z-50 mt-1 w-full min-w-[240px] bg-white border border-slate-200/80 rounded-xl shadow-xl">
          <div className="p-2 border-b border-gray-100 relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2" />
            <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" className="w-full pl-8 pr-3 py-2 text-sm rounded-lg bg-slate-50 outline-none" />
          </div>
          <div className="max-h-60 overflow-y-auto py-1">
            {filtered.map((p) => {
              const on = ids.includes(String(p._id));
              return (
                <button type="button" key={p._id} onClick={() => toggle(String(p._id))} className={`w-full flex items-center gap-2 px-3 py-2 text-sm text-left hover:bg-slate-50 ${on ? "bg-slate-50" : ""}`}>
                  <Avatar person={p} size={26} />
                  <span className="flex-1 min-w-0">
                    <span className="block font-medium text-slate-800 truncate">{fullName(p)}</span>
                    <span className="block text-xs text-slate-500 truncate">{p.Designation || p.RoleName || p.Role}</span>
                  </span>
                  {on && <Check className="w-4 h-4 text-slate-900" />}
                </button>
              );
            })}
            {!filtered.length && <p className="px-3 py-4 text-sm text-slate-400 text-center">No one found</p>}
          </div>
        </div>
      )}
    </div>
  );
}

export const confirmAction = (text) => window.confirm(text);
