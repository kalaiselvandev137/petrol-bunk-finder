import React from "react";
import { Palette, Sun, Moon, Monitor, Check, RotateCcw, Building2, Type, PanelLeft, Square } from "lucide-react";
import toast from "react-hot-toast";
import { useTheme, BRAND_PRESETS, FONTS } from "../../../shared/context/ThemeContext";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn } from "../common/ui";

const Section = ({ icon: Icon, title, hint, children }) => (
  <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm p-6">
    <div className="flex items-start gap-3 mb-4">
      <span className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0"><Icon className="w-4 h-4" /></span>
      <div><h3 className="font-semibold text-slate-900">{title}</h3>{hint && <p className="text-sm text-slate-500">{hint}</p>}</div>
    </div>
    {children}
  </div>
);

const Option = ({ active, onClick, children, className = "" }) => (
  <button type="button" onClick={onClick} className={`relative text-left rounded-2xl p-3 ring-1 transition-all ${active ? "ring-2 ring-indigo-500 bg-indigo-50/40" : "ring-slate-200 hover:ring-slate-300 hover:bg-slate-50"} ${className}`}>
    {active && <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-indigo-600 text-white flex items-center justify-center"><Check className="w-3 h-3" /></span>}
    {children}
  </button>
);

// tiny app preview drawn with the given scheme
const Preview = ({ dark }) => (
  <div className={`h-20 rounded-xl overflow-hidden flex ring-1 ${dark ? "ring-[#243049]" : "ring-black/5"}`} style={{ background: dark ? "#0b1120" : "#f6f7fb" }}>
    <div className="w-1/4 h-full" style={{ background: dark ? "#131b2e" : "#fff" }}>
      <div className="m-2 h-1.5 rounded-full" style={{ background: "var(--brand)" }} />
      <div className="mx-2 h-1.5 rounded-full mt-1.5" style={{ background: dark ? "#243049" : "#e2e8f0" }} />
      <div className="mx-2 h-1.5 rounded-full mt-1.5" style={{ background: dark ? "#243049" : "#e2e8f0" }} />
    </div>
    <div className="flex-1 p-2 space-y-1.5">
      <div className="h-6 rounded-lg" style={{ background: dark ? "#131b2e" : "#fff" }} />
      <div className="h-6 rounded-lg flex items-center px-2" style={{ background: dark ? "#131b2e" : "#fff" }}><div className="h-2.5 w-10 rounded-full" style={{ background: "var(--brand)" }} /></div>
    </div>
  </div>
);

export default function AppearancePage() {
  const { prefs, update, reset, saveAsCompany, company } = useTheme();
  const { isSuperAdmin, can } = useAccess();
  const customBrand = !BRAND_PRESETS.some(([, c]) => c.toLowerCase() === (prefs.brand || "").toLowerCase());

  return (
    <div className="space-y-6 max-w-5xl">
      <PageHeader
        icon={Palette}
        title="Appearance"
        subtitle="Colour, font, light / dark mode — saved to your account and applied everywhere"
        actions={<>
          <Btn variant="light" icon={RotateCcw} onClick={() => { reset(); toast.success(company ? "Back to company default" : "Back to default"); }}>Reset</Btn>
          {(isSuperAdmin || can("settings", "edit")) && (
            <Btn icon={Building2} onClick={() => saveAsCompany().then(() => toast.success("Saved as the company default for everyone who hasn't picked their own")).catch(() => toast.error("Could not save"))}>Set as company default</Btn>
          )}
        </>}
      />

      <Section icon={Sun} title="Mode" hint="System follows your computer's light / dark setting">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          {[["light", "Light", Sun, false], ["dark", "Dark", Moon, true], ["system", "System", Monitor, null]].map(([v, l, I, d]) => (
            <Option key={v} active={prefs.mode === v} onClick={() => update({ mode: v })}>
              {d === null ? (
                <div className="h-20 rounded-xl overflow-hidden flex"><div className="flex-1"><Preview /></div><div className="flex-1"><Preview dark /></div></div>
              ) : <Preview dark={d} />}
              <p className="mt-2.5 text-sm font-medium text-slate-900 flex items-center gap-1.5"><I className="w-4 h-4" /> {l}</p>
            </Option>
          ))}
        </div>
      </Section>

      <Section icon={Palette} title="Brand colour" hint="Buttons, links, active menu, charts accents">
        <div className="flex flex-wrap gap-3">
          {BRAND_PRESETS.map(([name, c]) => (
            <button key={c} onClick={() => update({ brand: c })} title={name} className={`group flex flex-col items-center gap-1.5`}>
              <span className={`w-11 h-11 rounded-2xl flex items-center justify-center ring-offset-2 ring-offset-white transition-all ${prefs.brand?.toLowerCase() === c ? "ring-2 ring-slate-900 scale-105" : "group-hover:scale-105"}`} style={{ background: c }}>
                {prefs.brand?.toLowerCase() === c && <Check className="w-5 h-5 text-white" />}
              </span>
              <span className="text-[11px] text-slate-500">{name}</span>
            </button>
          ))}
          <label className="flex flex-col items-center gap-1.5 cursor-pointer">
            <span className={`relative w-11 h-11 rounded-2xl overflow-hidden ring-offset-2 ${customBrand ? "ring-2 ring-slate-900" : "ring-1 ring-slate-200"}`} style={{ background: "conic-gradient(red, yellow, lime, cyan, blue, magenta, red)" }}>
              <input type="color" value={prefs.brand} onChange={(e) => update({ brand: e.target.value })} className="absolute inset-0 opacity-0 cursor-pointer" />
            </span>
            <span className="text-[11px] text-slate-500">Custom</span>
          </label>
        </div>
      </Section>

      <Section icon={Type} title="Font" hint="Used across the whole dashboard">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Object.entries(FONTS).map(([name, f]) => (
            <Option key={name} active={prefs.font === name} onClick={() => update({ font: name })}>
              <p className="text-3xl text-slate-900" style={{ fontFamily: f.css }}>Aa</p>
              <p className="text-sm text-slate-600 mt-1 truncate" style={{ fontFamily: f.css }}>{name}</p>
            </Option>
          ))}
        </div>
        <div className="mt-5">
          <p className="text-sm font-medium text-slate-700 mb-2">Text size</p>
          <div className="inline-flex p-1 rounded-xl bg-slate-100">
            {[["sm", "Small"], ["md", "Default"], ["lg", "Large"]].map(([v, l]) => (
              <button key={v} onClick={() => update({ size: v })} className={`px-4 py-1.5 rounded-lg text-sm font-medium ${prefs.size === v ? "bg-white shadow-sm text-slate-900" : "text-slate-500"}`}>{l}</button>
            ))}
          </div>
        </div>
      </Section>

      <Section icon={Type} title="Language" hint="Menu and main labels. More screens get translated over time.">
        <div className="inline-flex p-1 rounded-xl bg-slate-100">
          {[["en", "English"], ["ta", "தமிழ்"]].map(([v, l]) => (
            <button key={v} onClick={() => update({ lang: v })} className={`px-5 py-1.5 rounded-lg text-sm font-medium ${(prefs.lang || "en") === v ? "bg-white shadow-sm text-slate-900" : "text-slate-500"}`}>{l}</button>
          ))}
        </div>
      </Section>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <Section icon={Square} title="Corners">
          <div className="grid grid-cols-3 gap-3">
            {[["sharp", "Sharp", "4px"], ["md", "Default", "12px"], ["round", "Round", "22px"]].map(([v, l, r]) => (
              <Option key={v} active={prefs.radius === v} onClick={() => update({ radius: v })}>
                <div className="h-10 border-2 border-indigo-500 bg-indigo-50" style={{ borderRadius: r }} />
                <p className="text-sm text-slate-700 mt-2">{l}</p>
              </Option>
            ))}
          </div>
        </Section>
        <Section icon={PanelLeft} title="Sidebar" hint="Dark sidebar applies in light mode">
          <div className="grid grid-cols-2 gap-3">
            {[["light", "Light", "#ffffff", "#e2e8f0"], ["dark", "Dark", "#0f172a", "#334155"]].map(([v, l, bg, line]) => (
              <Option key={v} active={prefs.sidebar === v} onClick={() => update({ sidebar: v })}>
                <div className="h-10 rounded-lg flex overflow-hidden ring-1 ring-black/5">
                  <div className="w-1/3 p-1.5 space-y-1" style={{ background: bg }}><div className="h-1 rounded" style={{ background: "var(--brand)" }} /><div className="h-1 rounded" style={{ background: line }} /></div>
                  <div className="flex-1 bg-slate-100" />
                </div>
                <p className="text-sm text-slate-700 mt-2">{l}</p>
              </Option>
            ))}
          </div>
        </Section>
      </div>
    </div>
  );
}
