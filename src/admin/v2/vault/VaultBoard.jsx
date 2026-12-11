import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  KeyRound, Lock, Unlock, Eye, EyeOff, Copy, Download, Plus, Pencil, Trash2, Share2, History, Search, Globe, Server, Cloud,
  Database, Mail, Terminal, FileKey, ExternalLink, ShieldCheck, AlertTriangle, Users, RefreshCw, X, BellRing, Archive,
} from "lucide-react";
import toast from "react-hot-toast";
import { vaultApi, vaultSession } from "../../../shared/services/apiv2/vaultApi";
import { errMsg } from "../../../shared/services/apiv2/http";
import { Btn, Modal, Field, inputCls, Chip, Avatar, Spinner, Empty, PeoplePicker, fullName, fmtDate, timeAgo, toInputDate, confirmAction } from "../common/ui";

// v2.14 — Credentials Vault board. Used by the Vault page (company logins) and by a project's
// "Access keys" tab (FTP / SFTP / SSH / AWS / PPK …). Secrets are fetched one by one after
// unlocking with the login password, hidden again after 30 s, and every open is logged.

export const KINDS = {
  login: { label: "Website login", icon: Globe },
  ftp: { label: "FTP", icon: Server, port: "21" },
  sftp: { label: "SFTP / SSH", icon: Terminal, port: "22" },
  ssh_key: { label: "SSH key / PPK file", icon: FileKey, port: "22" },
  aws: { label: "AWS / cloud", icon: Cloud, fields: [["Access key ID", false], ["Secret access key", true], ["Region", false], ["Account ID", false]] },
  database: { label: "Database", icon: Database, fields: [["Database name", false], ["Connection string", true]] },
  api_key: { label: "API key / token", icon: KeyRound },
  domain: { label: "Domain / DNS", icon: Globe },
  email: { label: "Email account", icon: Mail },
  other: { label: "Other", icon: ShieldCheck },
};
const HIDE_AFTER = 30000;
const blankItem = (projectId) => ({ Title: "", Kind: projectId ? "sftp" : "login", Category: projectId ? "Hosting & Server" : "Other", Url: "", Port: "", Username: "", Secret: "", Notes: "", Fields: [], Tags: [], ExpiresAt: "", NotifyOnAccess: false, ShareWithProject: true, Access: [] });

const genPassword = () => {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@#$%^&*-_";
  const a = new Uint32Array(20);
  crypto.getRandomValues(a);
  return Array.from(a, (n) => chars[n % chars.length]).join("");
};

function useCountdown(expiresAt) {
  const [, tick] = useState(0);
  useEffect(() => { if (!expiresAt) return undefined; const t = setInterval(() => tick((x) => x + 1), 1000); return () => clearInterval(t); }, [expiresAt]);
  if (!expiresAt) return null;
  const s = Math.max(0, Math.floor((new Date(expiresAt) - Date.now()) / 1000));
  return s ? `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}` : null;
}

export default function VaultBoard({ projectId, title }) {
  const [data, setData] = useState({ items: [], categories: [], kinds: [] });
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [cat, setCat] = useState("");
  const [archived, setArchived] = useState(false);
  const [session, setSession] = useState(vaultSession.get());
  const [unlockOpen, setUnlockOpen] = useState(false);
  const [pw, setPw] = useState("");
  const [unlocking, setUnlocking] = useState(false);
  const pending = useRef(null); // action waiting for unlock
  const [shown, setShown] = useState({}); // itemId → { secret, notes, fields: {id: value} }
  const timers = useRef({});
  const [edit, setEdit] = useState(null);
  const [share, setShare] = useState(null);
  const [logsFor, setLogsFor] = useState(null);
  const left = useCountdown(session?.expiresAt);

  const load = useCallback(async () => {
    setLoading(true);
    try { setData(await vaultApi.list({ project: projectId || undefined, q: q || undefined, category: cat || undefined, archived: archived ? "true" : undefined })); }
    catch (e) { toast.error(errMsg(e)); } finally { setLoading(false); }
  }, [projectId, q, cat, archived]);
  useEffect(() => { const t = setTimeout(load, q ? 300 : 0); return () => clearTimeout(t); }, [load, q]);
  useEffect(() => { if (session && !left) { setSession(null); vaultSession.clear(); setShown({}); } }, [left, session]);
  useEffect(() => () => Object.values(timers.current).forEach(clearTimeout), []);

  // run fn; if the server says "locked", ask for the password then try again
  const guarded = async (fn) => {
    try { return await fn(); }
    catch (e) {
      if (e?.response?.status === 423) { pending.current = fn; setUnlockOpen(true); return undefined; }
      toast.error(errMsg(e));
      return undefined;
    }
  };
  const doUnlock = async () => {
    setUnlocking(true);
    try {
      const s = await vaultApi.unlock(pw);
      setSession(s); setPw(""); setUnlockOpen(false);
      toast.success("Vault unlocked");
      const fn = pending.current; pending.current = null;
      if (fn) await guarded(fn);
    } catch (e) { toast.error(errMsg(e)); } finally { setUnlocking(false); }
  };
  const lockNow = () => { vaultSession.clear(); setSession(null); setShown({}); toast.success("Vault locked"); };

  const remember = (id, patch) => {
    setShown((s) => ({ ...s, [id]: { ...(s[id] || {}), ...patch, fields: { ...(s[id]?.fields || {}), ...(patch.fields || {}) } } }));
    clearTimeout(timers.current[id]);
    timers.current[id] = setTimeout(() => setShown((s) => { const n = { ...s }; delete n[id]; return n; }), HIDE_AFTER);
  };
  const reveal = (item, field = "secret") => guarded(async () => {
    const r = await vaultApi.reveal(item._id, field);
    if (field === "secret") remember(item._id, { secret: r.value });
    else if (field === "notes") remember(item._id, { notes: r.value });
    else remember(item._id, { fields: { [field]: r.value } });
    return r.value;
  });
  const hide = (id) => setShown((s) => { const n = { ...s }; delete n[id]; return n; });
  const copy = async (item, field, label, value) => {
    let v = value;
    if (v === undefined) v = await reveal(item, field);
    if (v === undefined || v === null) return;
    try { await navigator.clipboard.writeText(v); toast.success(`${label} copied`); vaultApi.copied(item._id, label).catch(() => {}); }
    catch { toast.error("Could not copy — select and copy it by hand"); }
  };
  const download = (item) => guarded(() => vaultApi.downloadFile(item._id, item.File?.Name));

  const items = data.items || [];
  const expiring = items.filter((i) => i.ExpiresAt && new Date(i.ExpiresAt) < new Date(Date.now() + 14 * 864e5));

  return (
    <div className="space-y-4">
      {data.ready === false && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800 flex gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
          <span>The vault is not switched on yet. The server admin must add <b>VAULT_KEY</b> to the backend <code>.env</code> and restart. Until then nothing can be saved.</span>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-2">
        {title && <h3 className="font-semibold text-slate-900 mr-2 flex items-center gap-2"><KeyRound className="w-4 h-4 text-indigo-600" />{title}</h3>}
        <div className="relative flex-1 min-w-[200px] max-w-sm">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, website, username…" className={`${inputCls} pl-9`} />
        </div>
        {!projectId && (
          <select value={cat} onChange={(e) => setCat(e.target.value)} className={`${inputCls} w-auto`}>
            <option value="">All categories</option>
            {(data.categories || []).map((c) => <option key={c}>{c}</option>)}
          </select>
        )}
        <label className="inline-flex items-center gap-1.5 text-sm text-slate-600"><input type="checkbox" checked={archived} onChange={(e) => setArchived(e.target.checked)} />Archived</label>
        <div className="flex-1" />
        {session && left ? (
          <button type="button" onClick={lockNow} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100" title="Lock now">
            <Unlock className="w-4 h-4" />Unlocked · {left}
          </button>
        ) : (
          <button type="button" onClick={() => setUnlockOpen(true)} className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium bg-slate-900 text-white hover:bg-slate-800">
            <Lock className="w-4 h-4" />Unlock
          </button>
        )}
        <Btn variant="light" icon={RefreshCw} onClick={load}>Refresh</Btn>
        {data.canCreate && <Btn icon={Plus} onClick={() => setEdit(blankItem(projectId))}>{projectId ? "Add access key" : "Add login"}</Btn>}
      </div>

      {expiring.length > 0 && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-800 flex flex-wrap gap-x-3 gap-y-1 items-center">
          <BellRing className="w-4 h-4" />
          <b>Renew soon:</b>
          {expiring.map((i) => <span key={i._id}>{i.Title} ({fmtDate(i.ExpiresAt)})</span>)}
        </div>
      )}

      {loading ? <Spinner /> : !items.length ? (
        <Empty icon={KeyRound} title={archived ? "Nothing archived" : projectId ? "No access keys for this project yet" : "Nothing in the vault yet"}
          text={projectId ? "Keep FTP, SFTP, server, AWS logins and .ppk / .pem key files here. Only project members (or the people you pick) can open them, and every open is logged." : "Save company logins here instead of a spreadsheet. Only the people you share an item with can open it, and every open is logged."} />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-2 2xl:grid-cols-3 gap-3">
          {items.map((it) => (
            <ItemCard key={it._id} it={it} shown={shown[it._id]} onReveal={reveal} onHide={hide} onCopy={copy} onDownload={download}
              onEdit={() => setEdit({ ...it, Secret: "", Notes: "", ExpiresAt: toInputDate(it.ExpiresAt), Fields: (it.Fields || []).map((f) => ({ ...f, Value: f.Secret ? "" : f.Value })) })}
              onShare={() => setShare(it)} onLogs={() => setLogsFor(it)}
              onDelete={async () => { if (!confirmAction(`Delete "${it.Title}" for good? (Archive keeps it but hides it.)`)) return; try { await vaultApi.remove(it._id); toast.success("Deleted"); load(); } catch (e) { toast.error(errMsg(e)); } }}
              onArchive={async () => { try { await vaultApi.update(it._id, { Status: it.Status === "Archived" ? "Active" : "Archived" }); toast.success(it.Status === "Archived" ? "Restored" : "Archived"); load(); } catch (e) { toast.error(errMsg(e)); } }}
            />
          ))}
        </div>
      )}

      <Modal open={unlockOpen} onClose={() => { setUnlockOpen(false); pending.current = null; }} title="Unlock the vault" width="max-w-md"
        footer={<><Btn variant="light" onClick={() => { setUnlockOpen(false); pending.current = null; }}>Cancel</Btn><Btn icon={Unlock} loading={unlocking} onClick={doUnlock}>Unlock</Btn></>}>
        <p className="text-sm text-slate-600 mb-3">Type your login password again. The vault stays open for {data.unlockMinutes || 15} minutes in this tab only. Every password you open is recorded in the access log.</p>
        <input autoFocus type="password" value={pw} onChange={(e) => setPw(e.target.value)} onKeyDown={(e) => e.key === "Enter" && pw && doUnlock()} className={inputCls} placeholder="Your login password" autoComplete="current-password" />
      </Modal>

      {edit && <ItemForm initial={edit} projectId={projectId} categories={data.categories || []} onClose={() => setEdit(null)} onSaved={() => { setEdit(null); load(); }} />}
      {share && <ShareDialog item={share} projectId={projectId} onClose={() => setShare(null)} onSaved={() => { setShare(null); load(); }} />}
      {logsFor && <ItemLogs item={logsFor} onClose={() => setLogsFor(null)} />}
    </div>
  );
}

function SecretRow({ label, masked = true, value, onReveal, onHide, onCopy }) {
  const visible = value !== undefined && value !== null;
  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="w-24 shrink-0 text-slate-500 truncate" title={label}>{label}</span>
      <span className={`flex-1 min-w-0 truncate font-mono ${visible ? "text-slate-900 select-all" : "text-slate-400"}`}>{visible ? value || "(empty)" : masked ? "••••••••••" : ""}</span>
      {visible ? <button type="button" title="Hide" onClick={onHide} className="p-1 rounded hover:bg-slate-100"><EyeOff className="w-4 h-4 text-slate-500" /></button>
        : <button type="button" title="Show" onClick={onReveal} className="p-1 rounded hover:bg-slate-100"><Eye className="w-4 h-4 text-slate-500" /></button>}
      <button type="button" title="Copy" onClick={onCopy} className="p-1 rounded hover:bg-slate-100"><Copy className="w-4 h-4 text-slate-500" /></button>
    </div>
  );
}

function ItemCard({ it, shown, onReveal, onHide, onCopy, onDownload, onEdit, onShare, onLogs, onDelete, onArchive }) {
  const K = KINDS[it.Kind] || KINDS.other;
  const Icon = K.icon;
  const soon = it.ExpiresAt && new Date(it.ExpiresAt) < new Date(Date.now() + 14 * 864e5);
  const url = it.Url && /^https?:\/\//i.test(it.Url) ? it.Url : null;
  const people = (it.Access || []).map((a) => a.User).filter((u) => u && typeof u === "object");
  return (
    <div className={`bg-white border rounded-xl p-4 flex flex-col gap-3 ${it.Status === "Archived" ? "opacity-70 border-dashed border-slate-300" : "border-slate-200/80"}`}>
      <div className="flex items-start gap-3">
        <span className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center shrink-0"><Icon className="w-[18px] h-[18px]" /></span>
        <div className="flex-1 min-w-0">
          <p className="font-semibold text-slate-900 truncate">{it.Title}</p>
          <p className="text-xs text-slate-500 truncate">{K.label}{it.Category ? ` · ${it.Category}` : ""}</p>
        </div>
        {soon && <Chip color="#dc2626">{new Date(it.ExpiresAt) < new Date() ? "Expired" : `Renew ${fmtDate(it.ExpiresAt)}`}</Chip>}
      </div>

      <div className="space-y-1.5">
        {it.Url && (
          <div className="flex items-center gap-2 text-sm">
            <span className="w-24 shrink-0 text-slate-500">{it.Kind === "login" ? "Website" : "Host"}</span>
            <span className="flex-1 min-w-0 truncate text-slate-800">{it.Url}{it.Port ? `:${it.Port}` : ""}</span>
            {url && <a href={url} target="_blank" rel="noreferrer noopener" className="p-1 rounded hover:bg-slate-100" title="Open"><ExternalLink className="w-4 h-4 text-slate-500" /></a>}
            <button type="button" title="Copy" onClick={() => onCopy(it, null, "Address", `${it.Url}${it.Port ? `:${it.Port}` : ""}`)} className="p-1 rounded hover:bg-slate-100"><Copy className="w-4 h-4 text-slate-500" /></button>
          </div>
        )}
        {it.Username && (
          <div className="flex items-center gap-2 text-sm">
            <span className="w-24 shrink-0 text-slate-500">Username</span>
            <span className="flex-1 min-w-0 truncate text-slate-800 font-mono">{it.Username}</span>
            <button type="button" title="Copy" onClick={() => onCopy(it, null, "Username", it.Username)} className="p-1 rounded hover:bg-slate-100"><Copy className="w-4 h-4 text-slate-500" /></button>
          </div>
        )}
        {it.HasSecret && <SecretRow label={it.Kind === "api_key" ? "Key" : "Password"} value={shown?.secret} onReveal={() => onReveal(it, "secret")} onHide={() => onHide(it._id)} onCopy={() => onCopy(it, "secret", "Password", shown?.secret)} />}
        {(it.Fields || []).map((f) => f.Secret
          ? <SecretRow key={f._id} label={f.Label} value={shown?.fields?.[f._id]} onReveal={() => onReveal(it, f._id)} onHide={() => onHide(it._id)} onCopy={() => onCopy(it, f._id, f.Label, shown?.fields?.[f._id])} />
          : (
            <div key={f._id} className="flex items-center gap-2 text-sm">
              <span className="w-24 shrink-0 text-slate-500 truncate" title={f.Label}>{f.Label}</span>
              <span className="flex-1 min-w-0 truncate text-slate-800 font-mono">{f.Value}</span>
              <button type="button" title="Copy" onClick={() => onCopy(it, null, f.Label, f.Value)} className="p-1 rounded hover:bg-slate-100"><Copy className="w-4 h-4 text-slate-500" /></button>
            </div>
          ))}
        {it.File && (
          <div className="flex items-center gap-2 text-sm">
            <span className="w-24 shrink-0 text-slate-500">Key file</span>
            <span className="flex-1 min-w-0 truncate text-slate-800">{it.File.Name}</span>
            <button type="button" title="Download (logged)" onClick={() => onDownload(it)} className="p-1 rounded hover:bg-slate-100"><Download className="w-4 h-4 text-slate-500" /></button>
          </div>
        )}
        {it.HasNotes && (
          shown?.notes !== undefined
            ? <div className="text-sm bg-slate-50 rounded-lg p-2 whitespace-pre-wrap text-slate-700 relative">{shown.notes}<button type="button" onClick={() => onHide(it._id)} className="absolute top-1 right-1 p-1 rounded hover:bg-slate-200"><X className="w-3.5 h-3.5" /></button></div>
            : <button type="button" onClick={() => onReveal(it, "notes")} className="text-xs text-indigo-600 hover:underline inline-flex items-center gap-1"><Eye className="w-3.5 h-3.5" />Show secure notes</button>
        )}
      </div>

      <div className="mt-auto pt-2 border-t border-slate-100 flex items-center gap-2 text-xs text-slate-500">
        <span className="flex -space-x-1.5">{people.slice(0, 5).map((p) => <Avatar key={p._id} person={p} size={22} ring="#fff" />)}</span>
        <span className="truncate flex-1">
          {it.ShareWithProject ? "Project members" : people.length ? `${people.length} person${people.length === 1 ? "" : "s"}` : (it.AccessTeams || []).length || (it.AccessRoles || []).length ? "Shared" : "Only owner"}
          {it.LastAccessAt ? ` · opened ${timeAgo(it.LastAccessAt)}${it.LastAccessBy?.Name ? ` by ${it.LastAccessBy.Name}` : ""}` : ""}
        </span>
        {it.NotifyOnAccess && <BellRing className="w-3.5 h-3.5 text-amber-500" title="Owner is told when someone opens it" />}
        {it.canEdit && <>
          <button type="button" title="Who can open it" onClick={onShare} className="p-1 rounded hover:bg-slate-100"><Share2 className="w-4 h-4" /></button>
          <button type="button" title="Access log" onClick={onLogs} className="p-1 rounded hover:bg-slate-100"><History className="w-4 h-4" /></button>
          <button type="button" title="Edit" onClick={onEdit} className="p-1 rounded hover:bg-slate-100"><Pencil className="w-4 h-4" /></button>
          <button type="button" title={it.Status === "Archived" ? "Restore" : "Archive"} onClick={onArchive} className="p-1 rounded hover:bg-slate-100"><Archive className="w-4 h-4" /></button>
          <button type="button" title="Delete" onClick={onDelete} className="p-1 rounded hover:bg-rose-50 text-rose-600"><Trash2 className="w-4 h-4" /></button>
        </>}
      </div>
    </div>
  );
}

function ItemForm({ initial, projectId, categories, onClose, onSaved }) {
  const isNew = !initial._id;
  const [f, setF] = useState(initial);
  const [file, setFile] = useState(null);
  const [showPw, setShowPw] = useState(false);
  const [saving, setSaving] = useState(false);
  const [people, setPeople] = useState([]);
  const set = (k) => (e) => setF((x) => ({ ...x, [k]: e?.target ? (e.target.type === "checkbox" ? e.target.checked : e.target.value) : e }));
  useEffect(() => { if (isNew && !projectId) vaultApi.shareOptions().then((r) => setPeople(r.people || [])).catch(() => {}); }, [isNew, projectId]);

  const pickKind = (k) => setF((x) => ({
    ...x, Kind: k, Port: x.Port || KINDS[k]?.port || "",
    Fields: x.Fields?.length ? x.Fields : (KINDS[k]?.fields || []).map(([Label, Secret]) => ({ Label, Secret, Value: "" })),
  }));
  const setField = (i, k, v) => setF((x) => ({ ...x, Fields: x.Fields.map((r, j) => (j === i ? { ...r, [k]: v } : r)) }));

  const save = async () => {
    if (!f.Title.trim()) return toast.error("Give it a name");
    setSaving(true);
    try {
      const body = {
        Title: f.Title, Kind: f.Kind, Category: f.Category, Url: f.Url, Port: f.Port, Username: f.Username, Tags: f.Tags,
        ExpiresAt: f.ExpiresAt || null, NotifyOnAccess: f.NotifyOnAccess, Fields: f.Fields,
        ...(f.Secret ? { Secret: f.Secret } : {}), ...(f.Notes ? { Notes: f.Notes } : {}),
        ...(f.ClearSecret ? { ClearSecret: true } : {}), ...(f.RemoveFile ? { RemoveFile: true } : {}),
        ...(projectId ? { Project: projectId, ShareWithProject: f.ShareWithProject } : {}),
        ...(isNew && !projectId ? { Access: (f.Access || []).map((u) => ({ User: u, CanEdit: false })) } : {}),
      };
      if (isNew) await vaultApi.create(body, file);
      else await vaultApi.update(f._id, body, file);
      toast.success(isNew ? "Saved to the vault" : "Updated");
      onSaved();
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };

  return (
    <Modal open onClose={onClose} title={isNew ? (projectId ? "Add access key" : "Add login") : `Edit · ${initial.Title}`} width="max-w-3xl"
      footer={<><Btn variant="light" onClick={onClose}>Cancel</Btn><Btn icon={ShieldCheck} loading={saving} onClick={save}>{isNew ? "Save securely" : "Save changes"}</Btn></>}>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Field label="Type" className="md:col-span-2">
          <div className="flex flex-wrap gap-1.5">
            {Object.entries(KINDS).map(([k, v]) => { const I = v.icon; return (
              <button key={k} type="button" onClick={() => pickKind(k)} className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border ${f.Kind === k ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"}`}><I className="w-3.5 h-3.5" />{v.label}</button>
            ); })}
          </div>
        </Field>
        <Field label="Name" required><input className={inputCls} value={f.Title} onChange={set("Title")} placeholder={projectId ? "Production server (SFTP)" : "AWS root account"} /></Field>
        <Field label="Category">
          <select className={inputCls} value={f.Category} onChange={set("Category")}>{categories.map((c) => <option key={c}>{c}</option>)}</select>
        </Field>
        <Field label={f.Kind === "login" ? "Website" : "Host / server"} className={["ftp", "sftp", "ssh_key", "database"].includes(f.Kind) ? "" : "md:col-span-2"}>
          <input className={inputCls} value={f.Url} onChange={set("Url")} placeholder={f.Kind === "login" ? "https://console.aws.amazon.com" : "13.233.167.35 or ftp.example.com"} />
        </Field>
        {["ftp", "sftp", "ssh_key", "database"].includes(f.Kind) && <Field label="Port"><input className={inputCls} value={f.Port} onChange={set("Port")} placeholder={KINDS[f.Kind]?.port || ""} /></Field>}
        <Field label="Username / email"><input className={inputCls} value={f.Username} onChange={set("Username")} autoComplete="off" /></Field>
        <Field label={f.Kind === "api_key" ? "Key / token" : "Password"} hint={!isNew && initial.HasSecret ? "Leave empty to keep the current one" : undefined}>
          <div className="flex gap-1.5">
            <input className={`${inputCls} font-mono`} type={showPw ? "text" : "password"} value={f.Secret} onChange={set("Secret")} autoComplete="new-password" placeholder={!isNew && initial.HasSecret ? "••••••••  (unchanged)" : ""} />
            <button type="button" onClick={() => setShowPw((s) => !s)} className="px-2 rounded-lg border border-slate-200 hover:bg-slate-50" title="Show">{showPw ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
            <button type="button" onClick={() => { setF((x) => ({ ...x, Secret: genPassword() })); setShowPw(true); }} className="px-2 rounded-lg border border-slate-200 hover:bg-slate-50 text-xs font-medium whitespace-nowrap" title="Generate a strong password">Generate</button>
          </div>
        </Field>

        <div className="md:col-span-2">
          <div className="flex items-center justify-between mb-1.5">
            <span className="text-sm font-medium text-gray-700">More fields</span>
            <button type="button" onClick={() => setF((x) => ({ ...x, Fields: [...(x.Fields || []), { Label: "", Value: "", Secret: false }] }))} className="text-xs text-indigo-600 hover:underline inline-flex items-center gap-1"><Plus className="w-3.5 h-3.5" />Add field</button>
          </div>
          {(f.Fields || []).length === 0 && <p className="text-xs text-slate-400">e.g. Access key ID, Region, Database name, PIN, Security question…</p>}
          <div className="space-y-2">
            {(f.Fields || []).map((r, i) => (
              <div key={r._id || i} className="flex gap-2 items-center">
                <input className={`${inputCls} w-40`} value={r.Label} onChange={(e) => setField(i, "Label", e.target.value)} placeholder="Label" />
                <input className={`${inputCls} flex-1 font-mono`} type={r.Secret ? "password" : "text"} value={r.Value || ""} onChange={(e) => setField(i, "Value", e.target.value)} placeholder={r.Secret && r._id ? "(unchanged)" : "Value"} autoComplete="off" />
                <label className="text-xs text-slate-600 inline-flex items-center gap-1 whitespace-nowrap"><input type="checkbox" checked={!!r.Secret} onChange={(e) => setField(i, "Secret", e.target.checked)} />Secret</label>
                <button type="button" onClick={() => setF((x) => ({ ...x, Fields: x.Fields.filter((_, j) => j !== i) }))} className="p-1.5 rounded hover:bg-rose-50 text-rose-600"><Trash2 className="w-4 h-4" /></button>
              </div>
            ))}
          </div>
        </div>

        <Field label="Key file (.ppk, .pem, keystore…)" hint={initial.File ? `Current: ${initial.File.Name}` : "Stored encrypted. Max 5 MB."} className="md:col-span-2">
          <div className="flex items-center gap-3">
            <input type="file" onChange={(e) => setFile(e.target.files?.[0] || null)} className="text-sm" />
            {initial.File && <label className="text-xs text-rose-600 inline-flex items-center gap-1"><input type="checkbox" checked={!!f.RemoveFile} onChange={set("RemoveFile")} />Remove current file</label>}
          </div>
        </Field>
        <Field label="Secure notes" hint={!isNew && initial.HasNotes ? "Saved notes are hidden. Type here to replace them." : "Encrypted. Recovery codes, steps, who to call…"} className="md:col-span-2">
          <textarea rows={3} className={inputCls} value={f.Notes} onChange={set("Notes")} />
        </Field>
        <Field label="Expires / renew on" hint="You get a reminder a week before"><input type="date" className={inputCls} value={f.ExpiresAt || ""} onChange={set("ExpiresAt")} /></Field>
        <Field label="Tags" hint="Comma separated"><input className={inputCls} value={(f.Tags || []).join(", ")} onChange={(e) => setF((x) => ({ ...x, Tags: e.target.value.split(",").map((t) => t.trim()).filter(Boolean) }))} /></Field>
        <div className="md:col-span-2 flex flex-wrap gap-x-6 gap-y-2 text-sm text-slate-700">
          {projectId && <label className="inline-flex items-center gap-2"><input type="checkbox" checked={!!f.ShareWithProject} onChange={set("ShareWithProject")} />Every member of this project can use it</label>}
          <label className="inline-flex items-center gap-2"><input type="checkbox" checked={!!f.NotifyOnAccess} onChange={set("NotifyOnAccess")} />Tell me whenever someone else opens it</label>
        </div>
        {isNew && !projectId && (
          <Field label="Share with (optional)" hint="Only you and these people can open it. You can change this later." className="md:col-span-2">
            <PeoplePicker multiple people={people} value={f.Access} onChange={set("Access")} placeholder="Only me" />
          </Field>
        )}
      </div>
    </Modal>
  );
}

function ShareDialog({ item, projectId, onClose, onSaved }) {
  const [opts, setOpts] = useState({ people: [], teams: [], roles: [] });
  const [access, setAccess] = useState((item.Access || []).map((a) => ({ User: String(a.User?._id || a.User), CanEdit: !!a.CanEdit })));
  const [teams, setTeams] = useState((item.AccessTeams || []).map((t) => String(t?._id || t)));
  const [roles, setRoles] = useState(item.AccessRoles || []);
  const [withProject, setWithProject] = useState(!!item.ShareWithProject);
  const [notifyMe, setNotifyMe] = useState(!!item.NotifyOnAccess);
  const [saving, setSaving] = useState(false);
  useEffect(() => { vaultApi.shareOptions().then(setOpts).catch((e) => toast.error(errMsg(e))); }, []);
  const byId = useMemo(() => Object.fromEntries(opts.people.map((p) => [String(p._id), p])), [opts.people]);
  const save = async () => {
    setSaving(true);
    try {
      await vaultApi.setAccess(item._id, { Access: access, AccessTeams: teams, AccessRoles: roles, ShareWithProject: withProject, NotifyOnAccess: notifyMe });
      toast.success("Access updated"); onSaved();
    } catch (e) { toast.error(errMsg(e)); } finally { setSaving(false); }
  };
  const toggle = (list, setList, v) => setList(list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);
  return (
    <Modal open onClose={onClose} title={`Who can open "${item.Title}"`} width="max-w-2xl"
      footer={<><Btn variant="light" onClick={onClose}>Cancel</Btn><Btn icon={Users} loading={saving} onClick={save}>Save access</Btn></>}>
      <div className="space-y-5">
        <p className="text-sm text-slate-600">The owner{projectId ? ", the project manager / team lead" : ""} and admins with "View all" can always open it. Everyone below can open it after unlocking the vault; every open is logged.</p>
        {projectId && <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={withProject} onChange={(e) => setWithProject(e.target.checked)} />Every member of this project</label>}
        <Field label="People">
          <PeoplePicker multiple people={opts.people} value={access.map((a) => a.User)} onChange={(ids) => setAccess(ids.map((id) => access.find((a) => a.User === id) || { User: id, CanEdit: false }))} placeholder="Pick people" />
          {access.length > 0 && (
            <div className="mt-2 divide-y divide-slate-100 border border-slate-100 rounded-lg">
              {access.map((a) => (
                <div key={a.User} className="flex items-center gap-2 px-3 py-1.5 text-sm">
                  <Avatar person={byId[a.User]} size={22} /><span className="flex-1">{fullName(byId[a.User]) || "…"}</span>
                  <label className="text-xs inline-flex items-center gap-1 text-slate-600"><input type="checkbox" checked={a.CanEdit} onChange={(e) => setAccess(access.map((x) => (x.User === a.User ? { ...x, CanEdit: e.target.checked } : x)))} />Can edit &amp; share</label>
                </div>
              ))}
            </div>
          )}
        </Field>
        <Field label="Whole teams">
          <div className="flex flex-wrap gap-1.5">{opts.teams.map((t) => <button key={t._id} type="button" onClick={() => toggle(teams, setTeams, String(t._id))} className={`px-2.5 py-1 rounded-full text-xs border ${teams.includes(String(t._id)) ? "bg-indigo-600 text-white border-indigo-600" : "border-slate-200 text-slate-600"}`}>{t.Name}</button>)}{!opts.teams.length && <span className="text-xs text-slate-400">No teams</span>}</div>
        </Field>
        <Field label="Whole roles">
          <div className="flex flex-wrap gap-1.5">{opts.roles.map((r) => <button key={r.Key} type="button" onClick={() => toggle(roles, setRoles, r.Key)} className={`px-2.5 py-1 rounded-full text-xs border ${roles.includes(r.Key) ? "bg-indigo-600 text-white border-indigo-600" : "border-slate-200 text-slate-600"}`}>{r.Name}</button>)}</div>
        </Field>
        <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={notifyMe} onChange={(e) => setNotifyMe(e.target.checked)} />Notify the owner whenever someone else opens it</label>
      </div>
    </Modal>
  );
}

export const ACTION_TEXT = { unlock: "unlocked the vault", unlock_failed: "typed a wrong vault password", reveal: "viewed", copy: "copied", download: "downloaded", create: "added", edit: "changed", delete: "deleted", share: "changed access of", archive: "archived" };
export const ACTION_COLOR = { reveal: "#2563eb", copy: "#7c3aed", download: "#0f766e", unlock_failed: "#dc2626", delete: "#dc2626", share: "#d97706", edit: "#64748b", create: "#16a34a", archive: "#64748b", unlock: "#0891b2" };

function ItemLogs({ item, onClose }) {
  const [logs, setLogs] = useState(null);
  useEffect(() => { vaultApi.itemLogs(item._id).then((r) => setLogs(r.logs || [])).catch((e) => { toast.error(errMsg(e)); setLogs([]); }); }, [item._id]);
  return (
    <Modal open onClose={onClose} title={`Access log · ${item.Title}`} width="max-w-2xl">
      {!logs ? <Spinner /> : !logs.length ? <p className="text-sm text-slate-500">Nobody has opened it yet.</p> : (
        <div className="divide-y divide-slate-100">
          {logs.map((l) => (
            <div key={l._id} className="py-2 flex items-center gap-3 text-sm">
              <Chip color={ACTION_COLOR[l.Action] || "#64748b"}>{l.Action}</Chip>
              <span className="flex-1 min-w-0"><b className="text-slate-800">{l.Actor?.Name}</b> {ACTION_TEXT[l.Action] || l.Action}{l.Field ? ` · ${l.Field}` : ""}</span>
              <span className="text-xs text-slate-500 whitespace-nowrap" title={`${l.Ip || ""} ${l.Agent || ""}`}>{new Date(l.createdAt).toLocaleString("en-IN", { day: "2-digit", month: "short", hour: "2-digit", minute: "2-digit" })}</span>
            </div>
          ))}
        </div>
      )}
    </Modal>
  );
}
