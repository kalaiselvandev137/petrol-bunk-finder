import http from "./http";

// v2.6 — tiny REST helpers used by the newer screens
export const get = (path, params) => http.get(path, { params }).then((r) => r.data);
export const post = (path, body, cfg) => http.post(path, body, cfg).then((r) => r.data);
export const put = (path, body) => http.put(path, body).then((r) => r.data);
export const del = (path) => http.delete(path).then((r) => r.data);
export const upload = (path, fields = {}, fileField = "file", file) => {
  const fd = new FormData();
  Object.entries(fields).forEach(([k, v]) => v !== undefined && v !== null && v !== "" && fd.append(k, v));
  if (file) fd.append(fileField, file);
  return http.post(path, fd).then((r) => r.data);
};
// download a protected file through the API (adds the login token)
export const download = async (path, filename, params) => {
  const r = await http.get(path, { params, responseType: "blob" });
  const url = URL.createObjectURL(r.data);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename || (r.headers["content-disposition"] || "").match(/filename="?([^"]+)"?/)?.[1] || "download";
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
};
export const blobUrl = async (path, params) => URL.createObjectURL((await http.get(path, { params, responseType: "blob" })).data);
export const money = (n) => `₹${Math.round(n || 0).toLocaleString("en-IN")}`;
