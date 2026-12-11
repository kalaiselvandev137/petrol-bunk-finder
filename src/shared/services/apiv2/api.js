import http from "./http";

const d = (p) => p.then((r) => r.data);

export const rbacApi = {
  me: () => d(http.get("/rbac/me")),
  modules: () => d(http.get("/rbac/modules")),
  roleOptions: () => d(http.get("/rbac/role-options")),
  roles: () => d(http.get("/roles")),
  createRole: (body) => d(http.post("/roles", body)),
  updateRole: (id, body) => d(http.put(`/roles/${id}`, body)),
  cloneRole: (id, Name) => d(http.post(`/roles/${id}/clone`, { Name })),
  deleteRole: (id) => d(http.delete(`/roles/${id}`)),
};

export const menuApi = {
  list: () => d(http.get("/menus")),
  create: (body) => d(http.post("/menus", body)),
  update: (id, body) => d(http.put(`/menus/${id}`, body)),
  reorder: (items) => d(http.put("/menus/reorder", { items })),
  remove: (id) => d(http.delete(`/menus/${id}`)),
};

export const lookupApi = {
  options: (categories, params = {}) => d(http.get("/lookups/options", { params: { categories: [].concat(categories).join(","), ...params } })),
  quickAdd: (body) => d(http.post("/lookups/options/quick", body)),
  categories: () => d(http.get("/lookups/categories")),
  createCategory: (body) => d(http.post("/lookups/categories", body)),
  updateCategory: (id, body) => d(http.put(`/lookups/categories/${id}`, body)),
  deleteCategory: (id) => d(http.delete(`/lookups/categories/${id}`)),
  createOption: (body) => d(http.post("/lookups/options", body)),
  updateOption: (id, body) => d(http.put(`/lookups/options/${id}`, body)),
  reorderOptions: (items) => d(http.put("/lookups/options/reorder", { items })),
  deleteOption: (id) => d(http.delete(`/lookups/options/${id}`)),
};

export const orgApi = {
  people: (params) => d(http.get("/org/people", { params })),
  chart: () => d(http.get("/org/chart")),
  departments: () => d(http.get("/org/departments")),
  saveDepartment: (body) => d(body._id ? http.put(`/org/departments/${body._id}`, body) : http.post("/org/departments", body)),
  deleteDepartment: (id) => d(http.delete(`/org/departments/${id}`)),
  teams: (params) => d(http.get("/org/teams", { params })),
  saveTeam: (body) => d(body._id ? http.put(`/org/teams/${body._id}`, body) : http.post("/org/teams", body)),
  deleteTeam: (id) => d(http.delete(`/org/teams/${id}`)),
};

export const projectApi = {
  dashboard: (params) => d(http.get("/software/dashboard", { params })),
  list: (params) => d(http.get("/projects", { params })),
  get: (id) => d(http.get(`/projects/${id}`)),
  create: (body) => d(http.post("/projects", body)),
  update: (id, body) => d(http.put(`/projects/${id}`, body)),
  remove: (id) => d(http.delete(`/projects/${id}`)),
  activity: (id) => d(http.get(`/projects/${id}/activity`)),
  docs: (id) => d(http.get(`/projects/${id}/docs`)),
  uploadDocs: (id, files, fields = {}, onProgress) => {
    const fd = new FormData();
    [...files].forEach((f) => fd.append("files", f));
    Object.entries(fields).forEach(([k, v]) => v !== undefined && fd.append(k, v));
    return d(http.post(`/projects/${id}/docs`, fd, { onUploadProgress: (e) => onProgress?.(e.total ? Math.round((e.loaded / e.total) * 100) : 0) }));
  },
  docBlob: (id, docId, inline) => http.get(`/projects/${id}/docs/${docId}/download`, { params: inline ? { inline: 1 } : {}, responseType: "blob" }).then((r) => r.data),
  updateDoc: (id, docId, body) => d(http.put(`/projects/${id}/docs/${docId}`, body)),
  deleteDoc: (id, docId) => d(http.delete(`/projects/${id}/docs/${docId}`)),
};

export const taskApi = {
  list: (params) => d(http.get("/tasks", { params })),
  mine: (params) => d(http.get("/tasks/mine", { params })),
  get: (id) => d(http.get(`/tasks/${id}`)),
  create: (body) => d(http.post("/tasks", body)),
  update: (id, body) => d(http.put(`/tasks/${id}`, body)),
  move: (id, body) => d(http.put(`/tasks/${id}/move`, body)),
  remove: (id) => d(http.delete(`/tasks/${id}`)),
  review: (id, body) => d(http.post(`/tasks/${id}/review`, body)),
  comment: (id, Body) => d(http.post(`/tasks/${id}/comments`, { Body })),
  deleteComment: (id, commentId) => d(http.delete(`/tasks/${id}/comments/${commentId}`)),
  upload: (id, files) => {
    const fd = new FormData();
    [...files].forEach((f) => fd.append("files", f));
    return d(http.post(`/tasks/${id}/attachments`, fd));
  },
  removeAttachment: (id, path) => d(http.put(`/tasks/${id}/attachments/remove`, { path })),
};

export const chatApi = {
  channels: () => d(http.get("/chat/channels")),
  unread: () => d(http.get("/chat/unread")),
  messages: (params) => d(http.get("/chat/messages", { params })),
  send: (channel, Body, files = []) => {
    const fd = new FormData();
    fd.append("channel", channel);
    fd.append("Body", Body);
    [...files].forEach((f) => fd.append("files", f));
    return d(http.post("/chat/messages", fd));
  },
  dm: (peerId) => d(http.post("/chat/dm", { peerId })),
  edit: (id, Body) => d(http.put(`/chat/messages/${id}`, { Body })),
  remove: (id) => d(http.delete(`/chat/messages/${id}`)),
  read: (channel) => d(http.post("/chat/read", { channel })),
  react: (id, Emoji) => d(http.post(`/chat/messages/${id}/react`, { Emoji })),
  directory: () => d(http.get("/chat/directory")),
  sendReply: (channel, Body, files = [], ReplyTo) => {
    const fd = new FormData();
    fd.append("channel", channel);
    fd.append("Body", Body);
    if (ReplyTo) fd.append("ReplyTo", ReplyTo);
    [...files].forEach((f) => fd.append("files", f));
    return d(http.post("/chat/messages", fd));
  },
};

export const salesApi = {
  overview: (params) => d(http.get("/sales/overview", { params })),
  salesmen: () => d(http.get("/sales/salesmen")),
  targets: (params) => d(http.get("/sales/targets", { params })),
  saveTarget: (body) => d(http.post("/sales/targets", body)),
  copyTargets: (from, to) => d(http.post("/sales/targets/copy", { from, to })),
  deleteTarget: (id) => d(http.delete(`/sales/targets/${id}`)),
};

export const homeApi = {
  home: () => d(http.get("/home")),
  activity: (params) => d(http.get("/activity", { params })),
};

export const hrApi = {
  dashboard: () => d(http.get("/hr/dashboard")),
  leaves: (params) => d(http.get("/hr/leaves", { params })),
  balance: (params) => d(http.get("/hr/leaves/balance", { params })),
  calendar: (month) => d(http.get("/hr/leaves/calendar", { params: { month } })),
  apply: (body) => d(http.post("/hr/leaves", body)),
  decide: (id, decision, note) => d(http.put(`/hr/leaves/${id}/decide`, { decision, note })),
  cancel: (id) => d(http.put(`/hr/leaves/${id}/cancel`)),
  holidays: (year) => d(http.get("/hr/holidays", { params: { year } })),
  saveHoliday: (body) => d(body._id ? http.put(`/hr/holidays/${body._id}`, body) : http.post("/hr/holidays", body)),
  deleteHoliday: (id) => d(http.delete(`/hr/holidays/${id}`)),
  announcements: (params) => d(http.get("/hr/announcements", { params })),
  saveAnnouncement: (body) => d(body._id ? http.put(`/hr/announcements/${body._id}`, body) : http.post("/hr/announcements", body)),
  deleteAnnouncement: (id) => d(http.delete(`/hr/announcements/${id}`)),
};

const withSelfie = (fields, selfie) => {
  const fd = new FormData();
  Object.entries(fields).forEach(([k, v]) => v !== undefined && v !== null && fd.append(k, typeof v === "object" ? JSON.stringify(v) : v));
  if (selfie) fd.append("selfie", selfie, "selfie.jpg");
  return fd;
};

export const attendanceApi = {
  me: (month) => d(http.get("/attendance/me", { params: { month } })),
  checkIn: (fields, selfie) => d(http.post("/attendance/check-in", withSelfie(fields, selfie))),
  checkOut: (fields, selfie) => d(http.post("/attendance/check-out", withSelfie(fields, selfie))),
  enrollFace: (fields, photo) => d(http.post("/attendance/face", withSelfie(fields, photo))),
  resetFace: (employeeId) => d(http.delete(`/attendance/face/${employeeId}`)),
  // forgot to check out → request check-in → top role approves
  requestCheckIn: (body) => d(http.post("/attendance/checkin-requests", body)),
  checkInRequests: (scope = "pending") => d(http.get("/attendance/checkin-requests", { params: { scope } })),
  decideCheckInRequest: (id, body) => d(http.put(`/attendance/checkin-requests/${id}`, body)),
  team: (params) => d(http.get("/attendance/team", { params })),
  settings: () => d(http.get("/attendance/settings")),
  savePolicy: (body) => d(http.put("/attendance/settings/policy", body)),
  saveOffice: (body) => d(body._id ? http.put(`/attendance/settings/offices/${body._id}`, body) : http.post("/attendance/settings/offices", body)),
  deleteOffice: (id) => d(http.delete(`/attendance/settings/offices/${id}`)),
};

export const notificationApi = {
  list: () => d(http.get("/notifications")),
  read: (id = "all") => d(http.put(`/notifications/${id}/read`)),
  clearRead: () => d(http.delete("/notifications/read")),
};

// ── v2.7: operations dashboard, recruitment, company assets ──
export const opsApi = {
  dashboard: () => d(http.get("/operations/dashboard")),
};

export const recruitApi = {
  jobs: () => d(http.get("/recruitment/jobs")),
  saveJob: (body) => d(body._id ? http.put(`/recruitment/jobs/${body._id}`, body) : http.post("/recruitment/jobs", body)),
  deleteJob: (id) => d(http.delete(`/recruitment/jobs/${id}`)),
  candidates: (params) => d(http.get("/recruitment/candidates", { params })),
  saveCandidate: (body) => d(body._id ? http.put(`/recruitment/candidates/${body._id}`, body) : http.post("/recruitment/candidates", body)),
  move: (id, body) => d(http.put(`/recruitment/candidates/${id}/move`, body)),
  deleteCandidate: (id) => d(http.delete(`/recruitment/candidates/${id}`)),
};

export const assetApi = {
  list: () => d(http.get("/assets")),
  mine: () => d(http.get("/assets/mine")),
  save: (body) => d(body._id ? http.put(`/assets/${body._id}`, body) : http.post("/assets", body)),
  assign: (id, body) => d(http.put(`/assets/${id}/assign`, body)),
  giveBack: (id, body) => d(http.put(`/assets/${id}/return`, body)),
  remove: (id) => d(http.delete(`/assets/${id}`)),
};

// ── v2.8: promise to pay, expense claims, recognition ──
export const ptpApi = {
  list: (params) => d(http.get("/ptp", { params })),
  borrowers: (q) => d(http.get("/ptp/borrowers", { params: { q } })),
  save: (body) => d(body._id ? http.put(`/ptp/${body._id}`, body) : http.post("/ptp", body)),
  close: (id, body) => d(http.put(`/ptp/${id}/close`, body)),
  note: (id, Text) => d(http.post(`/ptp/${id}/notes`, { Text })),
  remove: (id) => d(http.delete(`/ptp/${id}`)),
};

export const expenseApi = {
  list: (params) => d(http.get("/expenses", { params })),
  save: (body) => d(body._id ? http.put(`/expenses/${body._id}`, body) : http.post("/expenses", body)),
  decide: (id, body) => d(http.put(`/expenses/${id}/decide`, body)),
  cancel: (id) => d(http.put(`/expenses/${id}/cancel`)),
};

export const kudoApi = {
  list: () => d(http.get("/kudos")),
  give: (body) => d(http.post("/kudos", body)),
  like: (id) => d(http.put(`/kudos/${id}/like`)),
  remove: (id) => d(http.delete(`/kudos/${id}`)),
};

// ── v2.10: audit ──
export const auditApi = {
  dashboard: () => d(http.get("/audit/dashboard")),
  findings: (params) => d(http.get("/audit/findings", { params })),
  myActions: (params) => d(http.get("/audit/my-actions", { params })),
  saveFinding: (body) => d(body._id ? http.put(`/audit/findings/${body._id}`, body) : http.post("/audit/findings", body)),
  respond: (id, body) => d(http.put(`/audit/findings/${id}/respond`, body)),
  verify: (id, body) => d(http.put(`/audit/findings/${id}/verify`, body)),
  removeFinding: (id) => d(http.delete(`/audit/findings/${id}`)),
  payroll: (params) => d(http.get("/audit/payroll", { params })),
  review: (kind, params) => d(http.get(`/audit/${kind}`, { params })), // expenses | attendance | collections | access
  plan: () => d(http.get("/audit/plan")),
  savePlan: (body) => d(body._id ? http.put(`/audit/plan/${body._id}`, body) : http.post("/audit/plan", body)),
  removePlan: (id) => d(http.delete(`/audit/plan/${id}`)),
};
