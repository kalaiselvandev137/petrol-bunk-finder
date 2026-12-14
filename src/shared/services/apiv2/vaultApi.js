import http from "./http";

// v2.14 — Credentials Vault, project access keys, purchases and code backups.
const d = (p) => p.then((r) => r.data);

// ── vault unlock token (kept only for this browser tab; cleared on close) ──
const KEY = "fp_vault_unlock";
export const vaultSession = {
  get() {
    try {
      const v = JSON.parse(sessionStorage.getItem(KEY) || "null");
      if (!v || new Date(v.expiresAt) <= new Date()) return null;
      return v;
    } catch { return null; }
  },
  set(v) { try { sessionStorage.setItem(KEY, JSON.stringify(v)); } catch { /* private mode */ } },
  clear() { try { sessionStorage.removeItem(KEY); } catch { /* ignore */ } },
};
const vh = () => ({ headers: { "x-vault-token": vaultSession.get()?.token || "" } });

const form = (data, file) => {
  const fd = new FormData();
  fd.append("data", JSON.stringify(data));
  if (file) fd.append("file", file);
  return fd;
};

export const vaultApi = {
  status: () => d(http.get("/vault/status", vh())),
  unlock: async (password) => {
    const r = await d(http.post("/vault/unlock", { password }));
    vaultSession.set(r);
    return r;
  },
  list: (params) => d(http.get("/vault/items", { params, ...vh() })),
  create: (data, file) => d(http.post("/vault/items", form(data, file))),
  update: (id, data, file) => d(http.put(`/vault/items/${id}`, form(data, file))),
  remove: (id) => d(http.delete(`/vault/items/${id}`)),
  setAccess: (id, body) => d(http.put(`/vault/items/${id}/access`, body)),
  reveal: (id, field = "secret") => d(http.post(`/vault/items/${id}/reveal`, { field }, vh())),
  copied: (id, field) => d(http.post(`/vault/items/${id}/copied`, { field })),
  downloadFile: async (id, name) => {
    const r = await http.get(`/vault/items/${id}/file`, { responseType: "blob", ...vh() });
    const url = URL.createObjectURL(r.data);
    const a = document.createElement("a");
    a.href = url; a.download = name || "key-file"; a.click();
    setTimeout(() => URL.revokeObjectURL(url), 2000);
  },
  itemLogs: (id) => d(http.get(`/vault/items/${id}/logs`)),
  logs: (params) => d(http.get("/vault/logs", { params })),
  shareOptions: () => d(http.get("/vault/share-options")),
};

export const purchaseApi = {
  list: (params) => d(http.get("/purchases", { params })),
  create: (data, file) => d(http.post("/purchases", form(data, file))),
  update: (id, data, file) => d(http.put(`/purchases/${id}`, form(data, file))),
  setStatus: (id, Status, Note) => d(http.put(`/purchases/${id}/status`, { Status, Note })),
  remove: (id) => d(http.delete(`/purchases/${id}`)),
  importFile: (file, year, dryRun) => {
    const fd = new FormData();
    fd.append("file", file);
    fd.append("year", year);
    if (dryRun) fd.append("dryRun", "true");
    return d(http.post("/purchases/import", fd));
  },
};

export const codeApi = {
  repos: (params) => d(http.get("/code/repos", { params })),
  createRepo: (body) => d(http.post("/code/repos", body)),
  updateRepo: (id, body) => d(http.put(`/code/repos/${id}`, body)),
  removeRepo: (id) => d(http.delete(`/code/repos/${id}`)),
  newKey: (id) => d(http.post(`/code/repos/${id}/token`)),
  setAccess: (id, body) => d(http.put(`/code/repos/${id}/access`, body)),
  snapshots: (id) => d(http.get(`/code/repos/${id}/snapshots`)),
  snapshot: (id) => d(http.get(`/code/snapshots/${id}`)),
  tree: (id) => d(http.get(`/code/snapshots/${id}/tree`)),
  file: (id, path) => d(http.get(`/code/snapshots/${id}/file`, { params: { path } })),
  diff: (id, path) => d(http.get(`/code/snapshots/${id}/diff`, { params: { path } })),
};
