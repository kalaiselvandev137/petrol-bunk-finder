import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { UserRound, Save, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";
import http, { errMsg, fileUrl } from "../../../shared/services/apiv2/http";
import { useAccess } from "../../../shared/context/AccessContext";
import { PageHeader, Btn, Panel, Field, inputCls } from "../common/ui";
import ImagePicker from "./ImagePicker";

// "My profile" for admin / super admin logins (they have no employee record, so the employee profile page cannot load for them).
// Shown inside the My Profile page. Name and photo can be changed here; the password is changed under Settings > Security.
export default function AccountProfile() {
  const { user, role, refresh } = useAccess();
  const [name, setName] = useState("");
  const [photoFile, setPhotoFile] = useState(null);
  const [photoPreview, setPhotoPreview] = useState("");
  const [removePhoto, setRemovePhoto] = useState(false);
  const [saving, setSaving] = useState(false);

  const savedName = user?.User_Name || user?.Name || "";
  const savedPhoto = Array.isArray(user?.Image) ? user.Image[0] : "";
  useEffect(() => { setName(savedName); }, [savedName]);
  useEffect(() => () => { if (photoPreview) URL.revokeObjectURL(photoPreview); }, [photoPreview]);

  const shownPhoto = removePhoto ? "" : photoPreview || (savedPhoto ? fileUrl(savedPhoto) : "");
  const dirty = !!photoFile || removePhoto || name.trim() !== savedName;
  const valid = name.trim().length > 0;

  const reset = useCallback(() => { setName(savedName); setPhotoFile(null); setPhotoPreview(""); setRemovePhoto(false); }, [savedName]);
  const pick = (f) => { setPhotoFile(f); setRemovePhoto(false); setPhotoPreview(URL.createObjectURL(f)); };
  const drop = () => { setPhotoFile(null); setPhotoPreview(""); setRemovePhoto(!!savedPhoto); };

  const save = async () => {
    setSaving(true);
    try {
      const fd = new FormData();
      fd.append("Name", name.trim());
      if (photoFile) fd.append("Image", photoFile);
      if (removePhoto) fd.append("RemovePhoto", "true");
      await http.put("/settings/profile", fd);
      setPhotoFile(null); setPhotoPreview(""); setRemovePhoto(false);
      await refresh?.();
      toast.success("Profile updated");
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  return (
    <div className="space-y-4 max-w-3xl">
      <PageHeader icon={UserRound} title="My Profile" subtitle="Your name and photo, as everyone in the workspace sees them" />
      <Panel title="Profile" icon={UserRound} bodyClass="p-5 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center gap-5 pb-6 border-b border-slate-100">
          <ImagePicker shape="round" size={96} src={shownPhoto} label="Change photo" onPick={pick} onRemove={drop} hint="A clear, front-facing photo. PNG, JPG or WebP up to 3 MB." />
          <div className="sm:ml-auto text-left sm:text-right min-w-0">
            <p className="text-base font-semibold text-slate-900 truncate">{name || "Your name"}</p>
            <p className="text-sm text-slate-500 truncate">{role?.Name || ""}</p>
          </div>
        </div>
        <div className="grid sm:grid-cols-2 gap-4">
          <Field label="Display name" required className="sm:col-span-2"><input className={inputCls} value={name} onChange={(e) => setName(e.target.value)} maxLength={60} /></Field>
          <Field label="Email" hint="Your login."><input className={`${inputCls} bg-slate-50 text-slate-500`} value={user?.Email || ""} readOnly /></Field>
          <Field label="Role"><input className={`${inputCls} bg-slate-50 text-slate-500`} value={role?.Name || ""} readOnly /></Field>
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-slate-100">
          <Btn icon={Save} loading={saving} disabled={!dirty || !valid} onClick={save}>Save profile</Btn>
          <Btn variant="light" disabled={!dirty || saving} onClick={reset}>Discard</Btn>
          <Link to="/dashboard/security" className="sm:ml-auto inline-flex items-center gap-1.5 text-sm text-indigo-700 hover:underline"><ShieldCheck className="w-4 h-4" />Change password</Link>
        </div>
      </Panel>
    </div>
  );
}
