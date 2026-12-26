import React, { useCallback, useEffect, useState } from "react";
import { LogIn, Check, X } from "lucide-react";
import toast from "react-hot-toast";
import { attendanceApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { useSocketEvent } from "../../../shared/context/SocketContext";
import { Avatar, fullName, fmtDate } from "../common/ui";
import { RequestNumber } from "../common/requestLimit";

const CLS = { Pending: "bg-amber-50 text-amber-700", Approved: "bg-emerald-50 text-emerald-700", Rejected: "bg-rose-50 text-rose-700" };

// scope="approve" → requests waiting for the top role (renders nothing for everyone else)
// scope="mine"    → my own requests and what happened to them (renders nothing when I have none)
export default function CheckInRequestsPanel({ scope = "approve", onChange }) {
  const [data, setData] = useState(null);
  const load = useCallback(
    () => attendanceApi.checkInRequests(scope === "mine" ? "mine" : "pending").then(setData).catch(() => {}),
    [scope]
  );
  useEffect(() => { load(); }, [load]);
  useSocketEvent("hr:attendance", load);

  const decide = async (r, decision) => {
    const note = decision === "Rejected" ? window.prompt("Reason (optional)") ?? "" : "";
    try {
      const res = await attendanceApi.decideCheckInRequest(r._id, { decision, note });
      toast.success(res.message);
      load();
      onChange?.();
    } catch (e) {
      toast.error(errMsg(e), { duration: 6000 });
      load();
    }
  };

  if (!data) return null;
  const mine = scope === "mine";
  if (mine ? !data.requests?.length : !data.canDecide) return null;

  return (
    <div className="bg-white border border-slate-200/80 rounded-2xl shadow-sm">
      <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
        <h3 className="font-semibold text-slate-900 flex items-center gap-2"><LogIn className="w-4 h-4 text-indigo-600" /> {mine ? "My check-in requests" : "Check-in requests"}</h3>
        {!mine && <span className="text-xs text-slate-500">Forgot to check out — approve to save their times</span>}
      </div>
      {!data.requests?.length ? (
        <p className="px-5 py-6 text-sm text-slate-500">No pending requests.</p>
      ) : (
        <div className="divide-y divide-slate-100">
          {data.requests.slice(0, mine ? 5 : 50).map((r) => (
            <div key={r._id} className="flex items-center gap-3 px-5 py-3">
              {!mine && <Avatar person={r.Employee} size={34} />}
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-slate-900">
                  {!mine && `${fullName(r.Employee)} · `}Check-out {fmtDate(r.PrevDate)} at <b>{r.PrevCheckOut}</b> · Check-in {fmtDate(r.Date)} at <b>{r.CheckIn}</b>
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {r.Reason}{r.Via ? ` · from ${r.Via === "mobile" ? "mobile app" : "web"}` : ""}{r.Note ? ` · ${r.Approver?.Name || "Approver"}: ${r.Note}` : ""}
                </p>
                <RequestNumber request={r} />
              </div>
              {!mine && r.Status === "Pending" ? (
                <div className="flex gap-1.5">
                  <button title="Reject" onClick={() => decide(r, "Rejected")} className="p-2 rounded-lg ring-1 ring-slate-200 text-rose-600 hover:bg-rose-50"><X className="w-4 h-4" /></button>
                  <button title="Approve" onClick={() => decide(r, "Approved")} className="p-2 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700"><Check className="w-4 h-4" /></button>
                </div>
              ) : (
                <span className={`text-xs px-2 py-0.5 rounded-full ${CLS[r.Status]}`}>{r.Status}</span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
