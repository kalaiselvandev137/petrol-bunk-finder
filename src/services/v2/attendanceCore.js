// One place for the attendance rules that BOTH the web app and the mobile app use,
// so the HR Attendance Register, My Attendance, Team Attendance and the phone always agree.
//
//  • check-in  → record is "present" right away, with the real check-in time
//  • check-out → work minutes, half-day / overtime are worked out the same way everywhere
//  • forgot to check out → the next check-in is blocked until the top role approves a request
//  • request  → employee gives yesterday's check-out time + today's check-in time
//  • approve  → yesterday's check-out is saved; today's check-in is stamped with the requested time
import mongoose from 'mongoose';
import { withRequestNo } from './requestLimit.js';
import { Attendance } from '../../models/AttendanceModel.js';
import { Employee } from '../../models/EmployeeModel.js';
import Role from '../../models/v2/RoleModel.js';
import PushDevice from '../../models/PushDeviceModel.js';
import { Shift, CheckInRequest } from '../../models/v2/HrPlusModels.js';
import { SUPER_ADMIN } from '../../config/permissions.js';
import { notify, broadcast } from '../../socket/index.js';
import { sendPush } from '../pushService.js';
import { settleDay } from '../trackingDay.js';

export const TZ = 'Asia/Kolkata';
export const HHMM = /^([01]\d|2[0-3]):[0-5]\d$/;

export const ymd = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: TZ });
export const hhmm = (d = new Date()) =>
  new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
export const toMin = (s = '00:00') => { const [h, m] = String(s).split(':').map(Number); return (h || 0) * 60 + (m || 0); };
// 'YYYY-MM-DD' + 'HH:mm' (India time) → Date
export const at = (date, time) => new Date(`${date}T${time}:00+05:30`);
export const isLeaveStatus = (s) => String(s || '').toLowerCase().startsWith('leave');

const pretty = (date) => new Date(`${date}T12:00:00+05:30`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', timeZone: TZ });

// ─────────────── shift + work-time maths (same for web and mobile) ───────────────
export const shiftFor = async (emp, policy) => {
  const shift = emp?.Shift ? await Shift.findById(emp.Shift).lean() : null;
  return {
    shift,
    start: shift?.Start || policy.ShiftStart,
    end: shift?.End || policy.ShiftEnd,
    grace: shift?.GraceMinutes ?? policy.GraceMinutes ?? 0,
  };
};

// Fill a record's check-out fields. Does NOT save.
export const closeWork = (rec, outAt, { policy, shift, end, start }) => {
  const minutes = Math.max(0, Math.round((outAt - rec.checkInAt) / 60000));
  const shiftLen = toMin(end || policy.ShiftEnd) - toMin(start || policy.ShiftStart);
  rec.checkOutAt = outAt;
  rec.workMinutes = minutes;
  rec.overtimeMinutes = Math.max(0, minutes - shiftLen - (shift?.OtAfterMinutes || 0)) || undefined;
  rec.status = minutes < (policy.HalfDayMinutes || 240) ? 'half-day' : 'present';
  return rec;
};

// ─────────────── "forgot to check out" gate ───────────────
// Only the employee's most recent earlier check-in day matters: if that day was never checked
// out, today's check-in is blocked until a request is approved.
export const findOpenCheckout = async (employeeId, today = ymd()) => {
  const last = await Attendance.findOne({ employeeId, date: { $lt: today }, checkInAt: { $exists: true, $ne: null } })
    .sort({ date: -1 }).select('date checkInAt checkOutAt status').lean();
  return last && !last.checkOutAt && !isLeaveStatus(last.status) ? last : null;
};

export const requestFor = (employeeId, date = ymd()) =>
  CheckInRequest.findOne({ Employee: employeeId, Date: date }).sort({ createdAt: -1 }).lean();

// → { blocked, code, prevDate, prevCheckIn, message, request }
export const checkInGate = async (employeeId, today = ymd()) => {
  if (!mongoose.isValidObjectId(employeeId)) return { blocked: false };
  const [open, request] = await Promise.all([findOpenCheckout(employeeId, today), requestFor(employeeId, today)]);
  if (!open) return { blocked: false, request: request || null };
  return {
    blocked: true,
    code: 'CHECKOUT_MISSING',
    prevDate: open.date,
    prevCheckIn: open.checkInAt,
    request: request && request.PrevDate === open.date ? request : null,
    message: `You did not check out on ${pretty(open.date)}. Send a "Request check-in" so your manager can approve it.`,
  };
};

// Approved request for today that has not been used yet → the time to stamp on the check-in
export const approvedCheckIn = async (employeeId, today = ymd()) => {
  const r = await CheckInRequest.findOne({ Employee: employeeId, Date: today, Status: 'Approved', Used: false }).sort({ createdAt: -1 });
  return r ? { request: r, at: at(today, r.CheckIn) } : null;
};

export const markRequestUsed = (request) =>
  request && CheckInRequest.updateOne({ _id: request._id }, { $set: { Used: true, UsedAt: new Date() } });

// ─────────────── who approves? the top role ───────────────
export const topRoleKeys = async () => {
  const roles = await Role.find({ Status: 'Active' }).select('Key Level').lean();
  if (!roles.length) return [SUPER_ADMIN];
  const top = Math.min(...roles.map((r) => (Number.isFinite(r.Level) ? r.Level : 99)));
  return roles.filter((r) => r.Key === SUPER_ADMIN || r.Level === top).map((r) => r.Key);
};

export const approverIds = async () => {
  const keys = await topRoleKeys();
  let ids = await Employee.distinct('_id', { Status: 'Active', Role: { $in: keys } });
  if (!ids.length) {
    // nobody holds the top role yet → fall back to people who may edit the attendance register
    const hr = await Role.find({ Status: 'Active', Permissions: { $elemMatch: { Module: 'attendance', Actions: 'edit' } } }).select('Key').lean();
    ids = await Employee.distinct('_id', { Status: 'Active', Role: { $in: hr.map((r) => r.Key) } });
  }
  return ids.map(String);
};

// req comes from permit() (has req.user.RoleDoc and req.can)
export const canDecide = async (req) => {
  const role = req.user?.RoleDoc;
  if (!role) return false;
  const keys = await topRoleKeys();
  if (keys.includes(role.Key)) return true;
  const ids = await Employee.countDocuments({ Status: 'Active', Role: { $in: keys } });
  return ids === 0 && !!req.can?.('attendance', 'edit');
};

// ─────────────── submit a request ───────────────
export const submitRequest = async (employeeId, { prevCheckOut, checkIn, reason, via = 'web' }) => {
  if (!mongoose.isValidObjectId(employeeId)) return { status: 400, message: 'Only employee logins can request a check-in' };
  const today = ymd();
  if (!HHMM.test(prevCheckOut || '') || !HHMM.test(checkIn || '')) return { status: 400, message: 'Enter both times, for example 18:30 and 09:35' };

  const [gate, todayRec] = await Promise.all([checkInGate(employeeId, today), Attendance.findOne({ employeeId, date: today }).lean()]);
  if (todayRec?.checkInAt) return { status: 409, message: `You are already checked in today at ${hhmm(todayRec.checkInAt)}` };
  if (!gate.blocked) return { status: 409, message: 'You can check in normally — no request is needed.' };

  const prev = await Attendance.findOne({ employeeId, date: gate.prevDate }).select('checkInAt').lean();
  const outAt = at(gate.prevDate, prevCheckOut);
  if (!(outAt > new Date(prev.checkInAt))) {
    return { status: 400, message: `Check-out must be later than your check-in on ${pretty(gate.prevDate)} (${hhmm(new Date(prev.checkInAt))}).` };
  }
  if (at(today, checkIn) > new Date(Date.now() + 60000)) return { status: 400, message: "Today's check-in time cannot be in the future." };

  if (await CheckInRequest.exists({ Employee: employeeId, Date: today, Status: 'Pending' })) {
    return { status: 409, message: 'You already sent a request. Please wait for approval.' };
  }

  const request = await CheckInRequest.create({
    Employee: employeeId, Date: today, PrevDate: gate.prevDate, PrevCheckOut: prevCheckOut, CheckIn: checkIn,
    Reason: (reason || '').trim() || 'Forgot to check out', Via: via,
  });

  const [{ RequestNo, OverLimit }] = await withRequestNo(CheckInRequest, [request.toObject()]);
  const warning = OverLimit ? `Warning: this is check-in request no. ${RequestNo} this month (limit 3).` : '';
  const me = await Employee.findById(employeeId).select('First_Name Last_Name').lean();
  const name = `${me?.First_Name || ''} ${me?.Last_Name || ''}`.trim() || 'An employee';
  notify(await approverIds(), {
    type: 'leave', title: 'Check-in request',
    body: `${name} forgot to check out on ${pretty(gate.prevDate)} and asks to check in at ${checkIn}${warning ? `. ${warning}` : ` (${RequestNo} of 3 this month)`}`,
    link: '/dashboard/team-attendance',
  });
  broadcast('hr:attendance', { at: new Date() });
  return { status: 200, request, warning, message: `Request sent. You can check in as soon as it is approved. ${warning || `(${RequestNo} of 3 used this month)`}` };
};

// ─────────────── approve / reject ───────────────
const pushTo = async (employeeId, title, body, data) => {
  try {
    const devices = await PushDevice.find({ employeeId }).select('token').lean();
    if (devices.length) await sendPush(devices.map((d) => ({ to: d.token, title, body, data })));
  } catch (e) { console.error('check-in request push failed:', e.message); }
};

export const decideRequest = async (id, { decision, note }, actor, policy) => {
  const r = await CheckInRequest.findById(id);
  if (!r || r.Status !== 'Pending') return { status: 400, message: 'Request not found or already decided' };
  const approve = decision === 'Approved';
  const today = ymd();

  if (approve && r.Date !== today) {
    r.Status = 'Rejected'; r.Note = 'Expired — it was not approved on the same day. Please send a new request.'; r.DecidedAt = new Date(); r.Approver = actor;
    await r.save();
    notify(r.Employee, { type: 'warning', title: 'Check-in request expired', body: 'Please send a new request.', link: '/dashboard/my-attendance' });
    return { status: 409, message: `This request was for ${pretty(r.Date)} and has expired. Ask them to send a new one.` };
  }

  if (approve) {
    const prev = await Attendance.findOne({ employeeId: r.Employee, date: r.PrevDate });
    if (prev?.checkInAt && !prev.checkOutAt) {
      const emp = await Employee.findById(r.Employee).select('Shift').lean();
      const sh = await shiftFor(emp, policy);
      closeWork(prev, at(r.PrevDate, r.PrevCheckOut), { policy, ...sh });
      prev.checkOutViaRequest = true;
      prev.checkOutNote = `Approved request: ${r.Reason || 'forgot to check out'}`;
      await prev.save();
      // field tracking of that day ends at the same time
      await settleDay(r.Employee, r.PrevDate).catch((e) => console.error('tracking settle failed:', e.message));
    }
  }

  r.Status = approve ? 'Approved' : 'Rejected';
  r.Approver = actor; r.Note = note || undefined; r.DecidedAt = new Date();
  await r.save();

  const title = approve ? 'Check-in request approved' : 'Check-in request rejected';
  const body = approve ? `You can check in now. Your check-in will be saved as ${r.CheckIn}.` : (note ? `Reason: ${note}` : 'Please contact your manager.');
  notify(r.Employee, { type: approve ? 'success' : 'warning', title, body, link: '/dashboard/my-attendance' });
  pushTo(r.Employee, title, body, { type: 'checkin_request', status: r.Status });
  broadcast('hr:attendance', { at: new Date() });
  return { status: 200, message: approve ? 'Approved — check-out saved. They can check in now.' : 'Request rejected', request: r };
};

// expire pending requests from earlier days, then list
export const listRequests = async ({ scope, employeeId, today = ymd() }) => {
  await CheckInRequest.updateMany(
    { Status: 'Pending', Date: { $lt: today } },
    { $set: { Status: 'Rejected', Note: 'Expired — not decided on the same day', DecidedAt: new Date() } }
  );
  const filter = scope === 'mine' ? { Employee: employeeId } : scope === 'all' ? {} : { Status: 'Pending' };
  const rows = await CheckInRequest.find(filter).populate('Employee', 'First_Name Last_Name Image Designation Employee_Code Role').sort({ createdAt: -1 }).limit(200).lean();
  return withRequestNo(CheckInRequest, rows);
};
