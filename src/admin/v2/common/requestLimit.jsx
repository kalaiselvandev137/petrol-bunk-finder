import React from "react";
import { AlertTriangle } from "lucide-react";

export const REQUEST_LIMIT = 3;
const month = (d) => new Date(d).toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" }).slice(0, 7);
export const usedThisMonth = (list) => list.filter((r) => r.Status !== "Cancelled" && month(r.createdAt) === month(Date.now())).length;

export function LimitWarning({ children }) {
  return (
    <p className="flex items-start gap-1.5 text-xs text-amber-800 bg-amber-50 rounded-lg px-2.5 py-1.5 mt-1">
      <AlertTriangle className="w-3.5 h-3.5 shrink-0" /> <span>{children}</span>
    </p>
  );
}

// "1 of 3 used" from the first request; turns into a warning after the limit
export function UsageNote({ used, kind }) {
  if (used > REQUEST_LIMIT) return <LimitWarning>{used} {kind} requests sent this month, over the limit of {REQUEST_LIMIT}. You can still send; the approver will see a warning.</LimitWarning>;
  if (used === REQUEST_LIMIT) return <LimitWarning>{used} of {REQUEST_LIMIT} {kind} requests used this month. The next one will show a warning.</LimitWarning>;
  return <p className="text-xs text-white bg-red-700 rounded-lg px-2.5 py-1.5">{used} of {REQUEST_LIMIT} {kind} requests used this month.</p>;
}

// shown on each request row, for the requester and the approver
export function RequestNumber({ request }) {
  if (!request.RequestNo) return null;
  if (request.OverLimit) return <LimitWarning>Request no. {request.RequestNo} this month (limit {REQUEST_LIMIT})</LimitWarning>;
  return <p className="text-xs text-slate-400 mt-1">Request {request.RequestNo} of {REQUEST_LIMIT} this month</p>;
}
