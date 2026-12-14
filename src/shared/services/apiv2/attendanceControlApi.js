import http from "./http";

// v2.15 — Attendance Control (HR): register, day changes, leave rules, balances, auto CL / LOP
const d = (p) => p.then((r) => r.data);

export const acApi = {
  rules: () => d(http.get("/attendance-control/rules")),
  saveRules: (body) => d(http.put("/attendance-control/rules", body)),
  month: (params) => d(http.get("/attendance-control/month", { params })),
  day: (employee, date) => d(http.get("/attendance-control/day", { params: { employee, date } })),
  setDay: (body) => d(http.put("/attendance-control/day", body)),
  bulk: (body) => d(http.post("/attendance-control/bulk", body)),
  lock: (month, locked) => d(http.post("/attendance-control/lock", { month, locked })),
  absences: (body) => d(http.post("/attendance-control/absences", body)),
  balances: (year) => d(http.get("/attendance-control/balances", { params: { year } })),
  ledger: (employee, year) => d(http.get("/attendance-control/ledger", { params: { employee, year } })),
  adjust: (body) => d(http.post("/attendance-control/adjust", body)),
  accrual: (body) => d(http.post("/attendance-control/accrual", body)),
  yearEnd: (body) => d(http.post("/attendance-control/year-end", body)),
  // v2.16
  today: (date) => d(http.get("/attendance-control/today", { params: { date } })),
  opening: (body) => d(http.post("/attendance-control/opening", body)),
  // v2.17 — every company sets its own leave types
  saveLeaveTypes: (types) => d(http.put("/attendance-control/leave-types", { types })),
  fill: (body) => d(http.post("/attendance-control/fill", body)),
  mine: (month) => d(http.get("/attendance-control/mine", { params: { month } })),
};
