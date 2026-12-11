import React, { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { Settings, Building2, UserRound, RotateCcw, Save, Palette, ShieldCheck, MapPin, ChevronRight, Info } from "lucide-react";
import toast from "react-hot-toast";
import http, { errMsg, fileUrl } from "../../../shared/services/apiv2/http";
import { useTheme } from "../../../shared/context/ThemeContext";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, Panel, Field, inputCls, confirmAction } from "../common/ui";
import ImagePicker from "./ImagePicker";

const DEFAULT_BRAND = { Name: "Petromoney", Tagline: "Innovation workspace", Logo: "" };
// how the sidebar header will look, drawn with the values being edited
function BrandPreview({ name, tagline, logo, dark }) {
  return (
    <div className={`rounded-xl border overflow-hidden ${dark ? "bg-slate-900 border-slate-800" : "bg-white border-slate-200"}`}>
      <div className={`flex items-center gap-3 h-16 px-4 border-b ${dark ? "border-slate-800" : "border-slate-100"}`}>
        <div className="w-9 h-9 bg-white rounded-lg ring-1 ring-slate-200 flex items-center justify-center shrink-0 p-1">
          <img src={logo || "/logo.png"} alt="" className="max-w-full max-h-full object-contain" />
        </div>
        <div className="min-w-0">
          <span className={`block text-sm font-semibold leading-tight truncate ${dark ? "text-white" : "text-slate-900"}`}>{name || "Company name"}</span>
          {tagline && <span className="block text-xs text-slate-500 leading-tight truncate">{tagline}</span>}
        </div>
      </div>
      <div className="p-3 space-y-1.5">
        {[0.9, 0.7, 0.8].map((w, i) => <div key={i} className="h-2 rounded-full" style={{ width: `${w * 100}%`, background: dark ? "#243049" : "#e2e8f0" }} />)}
      </div>
    </div>
  );
}

const Counter = ({ value, max }) => <span className={`text-xs ${value.length > max ? "text-rose-600" : "text-slate-400"}`}>{value.length}/{max}</span>;

export default function Editingpage() {
  const { can } = useAccess();
  const { brand, setBrand } = useTheme();
  const canBrand = can("settings", "edit");

  // ───────── company brand ─────────
  const saved = useMemo(() => ({ ...DEFAULT_BRAND, ...(brand?.Name ? brand : {}) }), [brand]);
  const [bForm, setBForm] = useState({ Name: saved.Name, Tagline: saved.Tagline });
  const [logoFile, setLogoFile] = useState(null);
  const [logoPreview, setLogoPreview] = useState("");
  const [removeLogo, setRemoveLogo] = useState(false);
  const [bSaving, setBSaving] = useState(false);

  useEffect(() => { setBForm({ Name: saved.Name, Tagline: saved.Tagline }); }, [saved.Name, saved.Tagline]);
  useEffect(() => () => { if (logoPreview) URL.revokeObjectURL(logoPreview); }, [logoPreview]);

  const savedLogoUrl = saved.Logo ? `${fileUrl(saved.Logo)}?v=${encodeURIComponent(saved.updatedAt || "")}` : "";
  const shownLogo = removeLogo ? "" : logoPreview || savedLogoUrl;
  const brandDirty = bForm.Name.trim() !== saved.Name || bForm.Tagline.trim() !== saved.Tagline || !!logoFile || removeLogo;
  const brandValid = bForm.Name.trim().length > 0 && bForm.Name.length <= 40 && bForm.Tagline.length <= 60;

  const pickLogo = (f) => { setLogoFile(f); setRemoveLogo(false); setLogoPreview(URL.createObjectURL(f)); };
  const dropLogo = () => { setLogoFile(null); setLogoPreview(""); setRemoveLogo(!!saved.Logo); };
  const discardBrand = () => { setBForm({ Name: saved.Name, Tagline: saved.Tagline }); setLogoFile(null); setLogoPreview(""); setRemoveLogo(false); };

  const saveBrand = async () => {
    setBSaving(true);
    try {
      const fd = new FormData();
      fd.append("Name", bForm.Name.trim());
      fd.append("Tagline", bForm.Tagline.trim());
      if (logoFile) fd.append("Logo", logoFile);
      if (removeLogo) fd.append("RemoveLogo", "true");
      const { data } = await http.put("/settings/brand", fd);
      setBrand(data.brand);
      setLogoFile(null); setLogoPreview(""); setRemoveLogo(false);
      toast.success("Branding updated for everyone");
    } catch (e) { toast.error(errMsg(e)); } finally { setBSaving(false); }
  };
  const resetBrand = async () => {
    if (!confirmAction("Go back to the original name and logo?")) return;
    setBSaving(true);
    try { await http.delete("/settings/brand"); setBrand(null); discardBrand(); toast.success("Branding reset"); } catch (e) { toast.error(errMsg(e)); } finally { setBSaving(false); }
  };

  const shortcuts = [
    { to: "/dashboard/my-profile", icon: UserRound, title: "My profile", text: "Your name, photo and contact details" },
    { to: "/dashboard/appearance", icon: Palette, title: "Appearance", text: "Theme, colour, font and language" },
    { to: "/dashboard/security", icon: ShieldCheck, title: "Security", text: "Password and active sessions" },
    ...(can("attendance_settings", "view") ? [{ to: "/dashboard/master/attendance-settings", icon: MapPin, title: "Attendance settings", text: "Offices, geo-fence and face check" }] : []),
  ];

  return (
    <div className="space-y-4">
      <PageHeader icon={Settings} title="Settings" subtitle="Company branding and quick links to your other settings" />

      <div className="grid grid-cols-1 lg:grid-cols-[240px_1fr] gap-4 items-start">
        {/* left: sections */}
        <div className="space-y-4">
          <div className="bg-white border border-slate-200/80 rounded-xl p-1.5">
            <p className="px-3 pt-2 pb-1 text-xs font-semibold text-slate-500">More settings</p>
            {shortcuts.map((s) => {
              const I = s.icon;
              return (
                <Link key={s.to} to={s.to} className="flex items-center gap-3 px-3 py-2 rounded-lg text-slate-600 hover:bg-slate-50 group">
                  <I className="w-4 h-4 shrink-0 text-slate-400" />
                  <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-slate-800 leading-tight">{s.title}</span><span className="block text-xs text-slate-500 leading-tight mt-0.5 truncate">{s.text}</span></span>
                  <ChevronRight className="w-4 h-4 text-slate-300 group-hover:text-slate-500" />
                </Link>
              );
            })}
          </div>
        </div>

        {/* right: content */}
        {canBrand ? (
          <div className="grid grid-cols-1 xl:grid-cols-5 gap-4 items-start">
            <Panel title="Company brand" icon={Building2} className="xl:col-span-3" bodyClass="p-5 space-y-5">
              <p className="flex items-start gap-2 text-sm text-slate-600 bg-slate-50 rounded-lg px-3 py-2.5"><Info className="w-4 h-4 mt-0.5 text-slate-400 shrink-0" />This is the name and logo at the top of the sidebar. Everyone in the company sees the change.</p>

              <Field label="Logo">
                <ImagePicker src={shownLogo} size={88} label="Change logo" onPick={pickLogo} onRemove={dropLogo} hint="Square PNG with a transparent background works best. At least 128 × 128, up to 3 MB." />
              </Field>

              <Field label="Company name" required hint={<span className="flex justify-end"><Counter value={bForm.Name} max={40} /></span>}>
                <input className={inputCls} value={bForm.Name} onChange={(e) => setBForm({ ...bForm, Name: e.target.value })} placeholder="Petromoney" maxLength={60} />
              </Field>
              <Field label="Tagline" hint={<span className="flex justify-between gap-4"><span>The small line under the name. Leave it empty to hide it.</span><Counter value={bForm.Tagline} max={60} /></span>}>
                <input className={inputCls} value={bForm.Tagline} onChange={(e) => setBForm({ ...bForm, Tagline: e.target.value })} placeholder="Innovation workspace" maxLength={80} />
              </Field>

              <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-slate-100">
                <Btn icon={Save} loading={bSaving} disabled={!brandDirty || !brandValid} onClick={saveBrand}>Save changes</Btn>
                <Btn variant="light" disabled={!brandDirty || bSaving} onClick={discardBrand}>Discard</Btn>
                {(brand?.Name || brand?.Logo) && <Btn variant="light" icon={RotateCcw} disabled={bSaving} onClick={resetBrand} className="sm:ml-auto">Reset to default</Btn>}
              </div>
            </Panel>

            <Panel title="Preview" className="xl:col-span-2" bodyClass="p-4 space-y-3">
              <p className="text-xs text-slate-500">Light sidebar</p>
              <BrandPreview name={bForm.Name} tagline={bForm.Tagline} logo={shownLogo} />
              <p className="text-xs text-slate-500">Dark sidebar</p>
              <BrandPreview name={bForm.Name} tagline={bForm.Tagline} logo={shownLogo} dark />
              {brandDirty && <p className="text-xs text-amber-700 bg-amber-50 rounded-lg px-3 py-2">Not saved yet. Press Save changes to apply this.</p>}
            </Panel>
          </div>
        ) : (
          <Panel title="Workspace settings" icon={Settings} bodyClass="p-5">
            <p className="text-sm text-slate-600">The company name and logo are managed by your administrator. Use the links on the left to change how the app looks for you, or to update your profile and password.</p>
          </Panel>
        )}
      </div>
    </div>
  );
}
