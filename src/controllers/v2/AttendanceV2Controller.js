import mongoose from 'mongoose';
import { Attendance } from '../../models/AttendanceModel.js';
import { Employee } from '../../models/EmployeeModel.js';
import { Office, AttendancePolicy } from '../../models/v2/AttendanceConfigModel.js';
import Team from '../../models/v2/TeamModel.js';
import Leave from '../../models/v2/LeaveModel.js';
import { Saveimages } from '../../services/Imageservice.js';
import { compareFaces, loadReference } from '../../services/faceVerifyService.js';
import { logActivity } from '../../services/v2/activityService.js';
import { broadcast } from '../../socket/index.js';
import { sanitizePolicyBody } from '../../services/checkInPolicy.js';
import { actorOf } from '../../services/v2/activityService.js';
import { checkInGate, approvedCheckIn, markRequestUsed, shiftFor, closeWork, isLeaveStatus, submitRequest, decideRequest, listRequests, canDecide } from '../../services/v2/attendanceCore.js';
import { settleDay } from '../../services/trackingDay.js';

const isId = (v) => mongoose.isValidObjectId(v);
const TZ = 'Asia/Kolkata';
const ymd = (d = new Date()) => d.toLocaleDateString('en-CA', { timeZone: TZ });
const hhmm = (d = new Date()) => new Intl.DateTimeFormat('en-GB', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(d);
const toMin = (s = '00:00') => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0); };

// distance in metres between two GPS points
const haversine = (a, b) => {
  const R = 6371000, rad = (x) => (x * Math.PI) / 180;
  const dLat = rad(b.lat - a.lat), dLng = rad(b.lng - a.lng);
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a.lat)) * Math.cos(rad(b.lat)) * Math.sin(dLng / 2) ** 2;
  return Math.round(2 * R * Math.asin(Math.sqrt(h)));
};

export const getPolicy = async () =>
  AttendancePolicy.findOneAndUpdate({ Key: 'default' }, { $setOnInsert: { Key: 'default' } }, { new: true, upsert: true }).lean();

// Where is the person? → nearest active office and whether they are inside it
export const locate = async (lat, lng) => {
  if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { geoStatus: 'unknown' };
  const offices = await Office.find({ Status: 'Active' }).lean();
  if (!offices.length) return { geoStatus: 'unknown' };
  let best = null;
  offices.forEach((o) => {
    const d = haversine({ lat, lng }, { lat: o.Latitude, lng: o.Longitude });
    if (!best || d < best.d) best = { o, d };
  });
  return { geoStatus: best.d <= (best.o.RadiusMeters || 200) ? 'inside' : 'outside', officeName: best.o.Name, distanceMeters: best.d };
};

// Shared checks for check-in and check-out
// Face check = same as the mobile app: the live selfie is compared (AWS Rekognition) with the
// employee's reference photo (face_verify_reference_image). For check-out without a reference
// photo we compare with this morning's check-in selfie.
const verify = async (req, policy, emp, fallbackSelfiePath) => {
  const lat = Number(req.body.lat), lng = Number(req.body.lng);
  const geo = await locate(lat, lng);
  const anywhere = (policy.AnywhereRoles || []).includes(req.user.RoleKey);
  if (policy.Geofence === 'block' && !anywhere) {
    if (geo.geoStatus === 'unknown' && !Number.isFinite(lat)) return { error: 'Location is required. Please allow location access.' };
    if (geo.geoStatus === 'outside') return { error: `You are ${geo.distanceMeters} m from ${geo.officeName}. Move inside the office area to continue.` };
  }
  if (policy.RequireSelfie && !req.file) return { error: 'Please take a selfie to continue.' };

  // ── Face check ──
  let faceVerified, faceSimilarity;
  const minSimilarity = policy.FaceMinSimilarity || 90;
  const refPath = emp.face_verify_reference_image?.[0];
  const enrolled = !!refPath;

  if (policy.RequireFace) {
    if (!enrolled) return { error: 'Set your face reference photo first (My Attendance → Face recognition), then check in.', code: 'ENROL_REQUIRED' };
    if (!req.file) return { error: 'A live selfie is required for face verification.' };
  }

  const comparePath = refPath || fallbackSelfiePath;
  if (req.file && comparePath) {
    let result;
    try {
      result = await compareFaces(req.file.buffer, await loadReference(comparePath), minSimilarity);
    } catch (e) {
      console.error('Face verification error:', e);
      if (e?.code === 'ENOENT') return { error: 'Your reference photo could not be read. Ask HR / admin to reset your face and enrol again.', code: 'NO_REFERENCE', status: 409 };
      return { error: 'Face verification is temporarily unavailable. Please try again in a moment.', code: 'FACE_SERVICE', status: 503 };
    }
    faceVerified = result.matched;
    faceSimilarity = Math.round(result.similarity * 10) / 10;
    if (!faceVerified && (policy.RequireFace || !enrolled)) {
      return {
        error: result.noFace
          ? 'No clear face detected. Retake the photo in good light, facing the camera.'
          : `Face does not match${enrolled ? ' your reference photo' : " this morning's check-in"}. Only the employee can mark their own attendance.`,
        code: 'FACE_MISMATCH',
      };
    }
  }
  const selfie = req.file ? (await Saveimages([req.file], 'Attendance'))[0] : undefined;
  return { lat, lng, geo, faceVerified, faceSimilarity, selfie };
};

// ── My attendance ──
export const myAttendance = async (req, res) => {
  try {
    const uid = req.user.id;
    if (!isId(uid)) return res.send({ notEmployee: true });
    const month = /^\d{4}-\d{2}$/.test(req.query.month || '') ? req.query.month : ymd().slice(0, 7);
    const [policy, offices, emp, records, today, leaves, gate] = await Promise.all([
      getPolicy(),
      Office.find({ Status: 'Active' }).lean(),
      Employee.findById(uid).select('face_verify_reference_image Face_Enrolled_At').lean(),
      Attendance.find({ employeeId: uid, date: { $regex: `^${month}` } }).sort({ date: 1 }).lean(),
      Attendance.findOne({ employeeId: uid, date: ymd() }).lean(),
      Leave.find({ Employee: uid, Status: 'Approved', From: { $lte: new Date(`${month}-31`) }, To: { $gte: new Date(`${month}-01`) } }).lean(),
      checkInGate(uid),
    ]);
    const count = (re) => records.filter((r) => re.test(r.status || '')).length;
    const worked = records.filter((r) => r.workMinutes);
    res.send({
      today,
      gate, // { blocked, prevDate, prevCheckIn, request } — blocked = forgot to check out earlier
      month,
      records,
      leaves,
      summary: {
        present: count(/present/i),
        halfDay: count(/half/i),
        late: records.filter((r) => r.late).length,
        avgMinutes: worked.length ? Math.round(worked.reduce((s, r) => s + r.workMinutes, 0) / worked.length) : 0,
        leaveDays: leaves.reduce((s, l) => s + (l.Days || 0), 0),
      },
      policy: {
        ShiftStart: policy.ShiftStart, ShiftEnd: policy.ShiftEnd, GraceMinutes: policy.GraceMinutes,
        RequireSelfie: policy.RequireSelfie, RequireFace: policy.RequireFace, Geofence: policy.Geofence,
        FaceMinSimilarity: policy.FaceMinSimilarity || 90, anywhere: (policy.AnywhereRoles || []).includes(req.user.RoleKey),
      },
      offices: offices.map((o) => ({ _id: o._id, Name: o.Name, Latitude: o.Latitude, Longitude: o.Longitude, RadiusMeters: o.RadiusMeters })),
      face: { enrolled: !!emp?.face_verify_reference_image?.length, photo: emp?.face_verify_reference_image?.[0], enrolledAt: emp?.Face_Enrolled_At },
    });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load attendance' });
  }
};

export const checkIn = async (req, res) => {
  try {
    const uid = req.user.id;
    if (!isId(uid)) return res.status(400).send({ message: 'Only employee logins can check in' });
    const date = ymd();
    const existing = await Attendance.findOne({ employeeId: uid, date });
    // marked on leave by the admin → no check-in (checked first, same as the mobile app)
    if (existing && isLeaveStatus(existing.status)) return res.status(409).send({ message: 'You are marked on leave today', code: 'ON_LEAVE' });
    if (existing?.checkInAt) return res.status(400).send({ message: `Already checked in at ${hhmm(existing.checkInAt)}` });

    // forgot to check out earlier? → must send a "Request check-in" first
    const gate = await checkInGate(uid, date);
    if (gate.blocked) return res.status(409).send({ message: gate.message, code: gate.code, gate });

    const [policy, emp] = await Promise.all([getPolicy(), Employee.findById(uid).select('face_verify_reference_image First_Name Shift').lean()]);
    const v = await verify(req, policy, emp);
    if (v.error) return res.status(v.status || 403).send({ message: v.error, code: v.code });

    // v2.6: personal shift overrides the company shift
    const { shift, start, grace } = await shiftFor(emp, policy);
    // an approved request fixes the check-in time to the one the employee asked for
    const approved = await approvedCheckIn(uid, date);
    const now = new Date();
    const checkInAt = approved ? approved.at : now;
    const lateBy = toMin(hhmm(checkInAt)) - (toMin(start) + grace);
    const doc = await Attendance.findOneAndUpdate(
      { employeeId: uid, date },
      {
        $set: {
          status: 'present', markedAt: now, checkInAt, source: 'web', checkInViaRequest: !!approved,
          checkInLocation: Number.isFinite(v.lat) ? { latitude: v.lat, longitude: v.lng } : undefined,
          checkInAccuracy: Number(req.body.accuracy) || undefined,
          checkInSelfie: v.selfie, faceVerified: v.faceVerified, faceSimilarity: v.faceSimilarity,
          geoStatus: v.geo.geoStatus, officeName: v.geo.officeName, distanceMeters: v.geo.distanceMeters,
          late: lateBy > 0, lateMinutes: Math.max(0, lateBy), checkInNote: req.body.note || undefined, shiftName: shift?.Name,
        },
      },
      { new: true, upsert: true }
    );
    if (approved) await markRequestUsed(approved.request);
    logActivity(req, { Module: 'my_attendance', Action: 'checked_in', Entity: 'Attendance', EntityId: doc._id, Message: `checked in at ${hhmm(checkInAt)}${approved ? ' (approved request)' : ''}${v.geo.officeName ? ` · ${v.geo.geoStatus === 'inside' ? v.geo.officeName : `${v.geo.distanceMeters} m from ${v.geo.officeName}`}` : ''}` });
    broadcast('hr:attendance', { at: now });
    res.send({ message: lateBy > 0 ? `Checked in at ${hhmm(checkInAt)} — ${lateBy} min late` : `Checked in at ${hhmm(checkInAt)}. Have a good day!`, record: doc });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Check-in failed' });
  }
};

export const checkOut = async (req, res) => {
  try {
    const uid = req.user.id;
    const date = ymd();
    const rec = await Attendance.findOne({ employeeId: uid, date });
    if (!rec?.checkInAt) return res.status(400).send({ message: 'You have not checked in today' });
    if (rec.checkOutAt) return res.status(400).send({ message: `Already checked out at ${hhmm(rec.checkOutAt)}` });

    const [policy, emp] = await Promise.all([getPolicy(), Employee.findById(uid).select('face_verify_reference_image Shift').lean()]);
    const v = await verify(req, policy, emp, rec.checkInSelfie);
    if (v.error) return res.status(v.status || 403).send({ message: v.error, code: v.code });

    const sh = await shiftFor(emp, policy);
    const now = new Date();
    Object.assign(rec, {
      checkOutLocation: Number.isFinite(v.lat) ? { latitude: v.lat, longitude: v.lng } : undefined,
      checkOutAccuracy: Number(req.body.accuracy) || undefined,
      checkOutSelfie: v.selfie,
      checkOutFaceVerified: v.faceVerified,
      checkOutFaceSimilarity: v.faceSimilarity,
      checkOutNote: req.body.note || undefined,
    });
    closeWork(rec, now, { policy, ...sh });
    await rec.save();
    // checked out on the web → stop that day's field tracking too
    await settleDay(uid, date).catch((e) => console.error('tracking settle failed:', e.message));
    broadcast('hr:attendance', { at: now });
    const minutes = rec.workMinutes;
    res.send({ message: `Checked out · ${Math.floor(minutes / 60)}h ${minutes % 60}m today`, record: rec });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Check-out failed' });
  }
};

// ── "Request check-in": forgot yesterday's check-out → top role approves ──
export const requestCheckIn = async (req, res) => {
  try {
    // web sends PrevCheckOut / CheckIn / Reason, the mobile app sends prevCheckOut / checkIn / reason
    const b = req.body || {};
    const out = await submitRequest(req.user.id, {
      prevCheckOut: b.PrevCheckOut ?? b.prevCheckOut,
      checkIn: b.CheckIn ?? b.checkIn,
      reason: b.Reason ?? b.reason,
      via: req.get('x-client') === 'mobile' || b.prevCheckOut ? 'mobile' : 'web',
    });
    res.status(out.status).send(out.status === 200 ? { message: out.message, warning: out.warning, request: out.request } : { message: out.message });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Could not send the request' });
  }
};

// scope=mine → my own requests · scope=pending → waiting for approval (top role only)
export const listCheckInRequests = async (req, res) => {
  try {
    const decide = await canDecide(req);
    const scope = req.query.scope === 'mine' || !decide ? 'mine' : req.query.scope === 'all' ? 'all' : 'pending';
    res.send({ canDecide: decide, scope, requests: await listRequests({ scope, employeeId: req.user.id }) });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load requests' });
  }
};

export const decideCheckInRequest = async (req, res) => {
  try {
    if (!(await canDecide(req))) return res.status(403).send({ message: 'Only the top role can approve check-in requests' });
    if (!['Approved', 'Rejected'].includes(req.body.decision)) return res.status(400).send({ message: 'Decision must be Approved or Rejected' });
    const out = await decideRequest(req.params.id, req.body, actorOf(req), await getPolicy());
    if (out.status === 200) logActivity(req, { Module: 'my_attendance', Action: req.body.decision.toLowerCase(), Entity: 'CheckInRequest', EntityId: req.params.id, Message: `${req.body.decision.toLowerCase()} a check-in request` });
    res.status(out.status).send({ message: out.message });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to update request' });
  }
};

// ── Face enrolment ──
export const enrollFace = async (req, res) => {
  try {
    const isAdmin = req.can('attendance_settings', 'edit');
    const target = req.body.employee && isAdmin ? req.body.employee : req.user.id;
    if (!isId(target)) return res.status(400).send({ message: 'Only employees can enrol a face' });
    if (!req.file) return res.status(400).send({ message: 'Take a clear, front-facing photo to enrol.' });

    const current = await Employee.findById(target).select('face_verify_reference_image').lean();
    if (current?.face_verify_reference_image?.length && !isAdmin) {
      return res.status(403).send({ message: 'Your face is already enrolled. Ask HR / admin to reset it if you need to enrol again.' });
    }

    // make sure the photo has a usable face, using only CompareFaces (same permission as mobile):
    // comparing the photo with itself matches only if Rekognition can find a face in it
    let probe;
    try {
      probe = await compareFaces(req.file.buffer, req.file.buffer, 80);
    } catch (e) {
      console.error('Face check error:', e);
      return res.status(503).send({ message: 'Face verification is temporarily unavailable. Please try again in a moment.' });
    }
    if (probe.noFace || !probe.matched) return res.status(400).send({ message: 'No clear face found — look straight at the camera in good light and try again.' });

    // same field + folder the mobile app uses, so one reference works on web and mobile
    const photo = await Saveimages(req.file, 'Employees');
    await Employee.updateOne({ _id: target }, { $set: { face_verify_reference_image: [photo], Face_Photo: photo, Face_Enrolled_At: new Date() } });
    logActivity(req, { Module: 'my_attendance', Action: 'face_enrolled', Entity: 'Employee', EntityId: target, Message: 'set face reference photo for attendance' });
    res.send({ message: 'Reference photo saved. You can now check in with face verification.' });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to save face' });
  }
};

export const resetFace = async (req, res) => {
  await Employee.updateOne({ _id: req.params.employeeId }, { $unset: { face_verify_reference_image: 1, Face_Descriptor: 1, Face_Photo: 1, Face_Enrolled_At: 1 } });
  res.send({ message: 'Face enrolment removed' });
};

// ── Team attendance (team leads, managers, HR) ──
export const teamAttendance = async (req, res) => {
  try {
    const date = /^\d{4}-\d{2}-\d{2}$/.test(req.query.date || '') ? req.query.date : ymd();
    const uid = String(req.user.id);
    let filter = { Status: 'Active' };
    const all = req.can('team_attendance', 'view_all') || req.can('attendance', 'view');
    if (!all) {
      const teams = isId(uid) ? await Team.find({ Lead: uid }).lean() : [];
      const ids = new Set(teams.flatMap((t) => [...t.Members.map(String), String(t.Lead)]));
      (isId(uid) ? await Employee.distinct('_id', { Reports_To: uid }) : []).forEach((i) => ids.add(String(i)));
      ids.delete(uid);
      filter._id = { $in: [...ids] };
    }
    if (req.query.department && isId(req.query.department)) filter.Department = req.query.department;
    if (req.query.team && isId(req.query.team)) filter.Team = req.query.team;

    const people = await Employee.find(filter).select('First_Name Last_Name Image Designation Department Team Role face_verify_reference_image').populate('Department', 'Name Color').populate('Team', 'Name').sort({ First_Name: 1 }).lean();
    const ids = people.map((p) => p._id);
    const day = new Date(`${date}T12:00:00+05:30`);
    const [records, leaves] = await Promise.all([
      Attendance.find({ employeeId: { $in: ids }, date }).lean(),
      Leave.find({ Employee: { $in: ids }, Status: 'Approved', From: { $lte: day }, To: { $gte: new Date(`${date}T00:00:00+05:30`) } }).lean(),
    ]);
    const R = Object.fromEntries(records.map((r) => [String(r.employeeId), r]));
    const L = Object.fromEntries(leaves.map((l) => [String(l.Employee), l]));
    const rows = people.map((p) => {
      const r = R[String(p._id)];
      const l = L[String(p._id)];
      let state = 'not_marked';
      if (l) state = 'on_leave';
      if (r) state = r.checkOutAt ? 'checked_out' : r.checkInAt ? 'working' : /half/i.test(r.status) ? 'half_day' : /present/i.test(r.status) ? 'present' : state;
      return { person: { ...p, faceEnrolled: !!p.face_verify_reference_image?.length, face_verify_reference_image: undefined }, record: r || null, leave: l || null, state };
    });
    const summary = rows.reduce((acc, r) => ({ ...acc, [r.state]: (acc[r.state] || 0) + 1 }), {});
    summary.late = rows.filter((r) => r.record?.late).length;
    summary.outside = rows.filter((r) => r.record?.geoStatus === 'outside').length;
    res.send({ date, scope: all ? 'all' : 'team', rows, summary, total: rows.length });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to load team attendance' });
  }
};

// ── Settings ──
export const readSettings = async (req, res) => {
  const [policy, offices, enrolled, total] = await Promise.all([
    getPolicy(),
    Office.find().sort({ Name: 1 }).lean(),
    Employee.countDocuments({ Status: 'Active', 'face_verify_reference_image.0': { $exists: true } }),
    Employee.countDocuments({ Status: 'Active' }),
  ]);
  res.send({ policy, offices, faceStats: { enrolled, total } });
};

export const savePolicy = async (req, res) => {
  const { _id, Key, ...raw } = req.body;
  let body;
  try { body = sanitizePolicyBody(raw); } catch (e) { return res.status(400).send({ message: e.message }); }
  const policy = await AttendancePolicy.findOneAndUpdate({ Key: 'default' }, { $set: body }, { new: true, upsert: true });
  logActivity(req, { Module: 'attendance_settings', Action: 'updated', Entity: 'AttendancePolicy', Message: 'updated attendance policy' });
  res.send({ message: 'Attendance policy saved', policy });
};

export const saveOffice = async (req, res) => {
  try {
    const { _id, ...body } = req.body;
    if (!body.Name || !Number.isFinite(Number(body.Latitude)) || !Number.isFinite(Number(body.Longitude))) {
      return res.status(400).send({ message: 'Name, latitude and longitude are required' });
    }
    const office = req.params.id ? await Office.findByIdAndUpdate(req.params.id, { $set: body }, { new: true }) : await Office.create(body);
    res.send({ message: 'Office saved', office });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to save office' });
  }
};

export const deleteOffice = async (req, res) => {
  await Office.findByIdAndDelete(req.params.id);
  res.send({ message: 'Office removed' });
};
