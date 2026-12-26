import React, { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { attendanceApi } from "../../../shared/services/apiv2/api";
import { errMsg } from "../../../shared/services/apiv2/http";
import { Btn, Modal, Field, inputCls, fmtDate } from "../common/ui";
import { UsageNote, usedThisMonth } from "../common/requestLimit";

const clock = (d) => (d ? new Date(d).toLocaleTimeString("en-IN", { hour: "2-digit", minute: "2-digit", hour12: false }) : "");

// Shown when the employee forgot to check out on an earlier day.
// They give that day's check-out time and today's check-in time; the top role approves.
export default function CheckInRequestDialog({ open, onClose, gate, onSent }) {
  const [prevOut, setPrevOut] = useState("");
  const [checkIn, setCheckIn] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [used, setUsed] = useState(null);

  useEffect(() => { if (open) { setPrevOut(""); setCheckIn(""); setReason(""); } }, [open]);

  useEffect(() => {
    setUsed(null);
    if (open) attendanceApi.checkInRequests("mine").then((r) => setUsed(usedThisMonth(r.requests || []))).catch(() => {});
  }, [open]);

  const send = async () => {
    if (!prevOut || !checkIn) return toast.error("Enter both times");
    setBusy(true);
    try {
      const r = await attendanceApi.requestCheckIn({ PrevCheckOut: prevOut, CheckIn: checkIn, Reason: reason });
      if (r.warning) toast(r.message, { icon: "⚠️", duration: 6000 });
      else toast.success(r.message);
      onSent?.();
      onClose();
    } catch (e) {
      toast.error(errMsg(e), { duration: 6000 });
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Request check-in"
      width="max-w-md"
      footer={<><Btn variant="light" onClick={onClose}>Cancel</Btn><Btn onClick={send} loading={busy}>Send request</Btn></>}
    >
      <div className="space-y-4">
        <p className="text-sm text-slate-600 bg-amber-50 text-amber-800 rounded-xl px-3 py-2.5">
          You did not check out on <b>{gate?.prevDate ? fmtDate(gate.prevDate) : "the previous day"}</b>
          {gate?.prevCheckIn ? ` (you checked in at ${clock(gate.prevCheckIn)})` : ""}. Enter the times below — once the top role approves, your check-out is saved and you can check in.
        </p>
        {used !== null && <UsageNote used={used} kind="check-in" />}
        <div className="grid grid-cols-2 gap-3">
          <Field label={`Check-out time${gate?.prevDate ? ` on ${fmtDate(gate.prevDate)}` : ""}`} required>
            <input type="time" className={inputCls} value={prevOut} onChange={(e) => setPrevOut(e.target.value)} />
          </Field>
          <Field label="Check-in time today" required hint="Saved as your check-in time">
            <input type="time" className={inputCls} value={checkIn} max={clock(new Date())} onChange={(e) => setCheckIn(e.target.value)} />
          </Field>
        </div>
        <Field label="Reason (optional)">
          <textarea rows={2} className={inputCls} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="e.g. Phone battery died, forgot to check out" />
        </Field>
      </div>
    </Modal>
  );
}
