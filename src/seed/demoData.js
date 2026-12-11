// ─────────────────────────────────────────────────────────────
// Demo data so every role and screen can be tested.
//
//   npm run seed:demo            → add demo data (once)
//   npm run seed:demo -- --reset → remove ONLY the demo data
//
// Every demo login uses the password  Demo@123
// All demo emails end with @demo.petromoney.in
// The ids of everything created are stored in "seed_meta", so reset
// never touches your real records.
// ─────────────────────────────────────────────────────────────
import 'dotenv/config';
import mongoose from 'mongoose';
import db from '../config/db.js';
import { ensureSeedV2 } from './seedV2.js';
import Admin from '../models/AdminModel.js';
import { Employee } from '../models/EmployeeModel.js';
import { Borrower } from '../models/BorrowerModel.js';
import { Attendance } from '../models/AttendanceModel.js';
import Department from '../models/v2/DepartmentModel.js';
import Team from '../models/v2/TeamModel.js';
import Project from '../models/v2/ProjectModel.js';
import Task from '../models/v2/TaskModel.js';
import TaskComment from '../models/v2/CommentModel.js';
import ChatMessage from '../models/v2/ChatModel.js';
import Activity from '../models/v2/ActivityModel.js';
import Leave from '../models/v2/LeaveModel.js';
import Holiday from '../models/v2/HolidayModel.js';
import Announcement from '../models/v2/AnnouncementModel.js';
import SalesTarget from '../models/v2/SalesTargetModel.js';
import { Office } from '../models/v2/AttendanceConfigModel.js';
import { SalaryStructure, Goal } from '../models/v2/HrPlusModels.js';
import { Sprint } from '../models/v2/WorkModels.js';
import { Lead, IncentiveRule } from '../models/v2/SalesPlusModels.js';
import { Meeting, Article } from '../models/v2/CollabModels.js';

const PASSWORD = 'Demo@123';
const DOMAIN = 'demo.petromoney.in';
const KEY = 'demo-data';

const SeedMeta = db.models.seed_meta || db.model('seed_meta', new mongoose.Schema({ Key: String, Ids: mongoose.Schema.Types.Mixed }, { timestamps: true }));

// ── date helpers (relative to today, so the dashboards always look "live") ──
const DAY = 864e5;
const today = () => { const d = new Date(); d.setHours(0, 0, 0, 0); return d; };
const daysFromNow = (n) => new Date(today().getTime() + n * DAY);
const at = (n, h = 10, m = 0) => { const d = daysFromNow(n); d.setHours(h, m, 0, 0); return d; };
const ymd = (d) => d.toLocaleDateString('en-CA', { timeZone: 'Asia/Kolkata' });
const yearsAgo = (y, monthOffsetDays = 0) => { const d = daysFromNow(monthOffsetDays); d.setFullYear(d.getFullYear() - y); return d; };
const monthKey = (offset = 0) => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() + offset); return d.toLocaleDateString('en-CA').slice(0, 7); };
const pick = (arr, i) => arr[i % arr.length];

// ── people ──
// [key, First, Last, role, dept, designation, gender, joinedYearsAgo, birthdayInDays]
const PEOPLE = [
  ['hrm', 'Lakshmi', 'Narayanan', 'HR_Manager', 'HR & Admin', 'Manager', 'Female', 4, 12],
  ['hre', 'Divya', 'Krishnan', 'HR_Executive', 'HR & Admin', 'Manager', 'Female', 1, 40],
  ['oph', 'Senthil', 'Kumar', 'Operation_Head', 'Operations', 'Operation Head', 'Male', 5, 70],
  ['ope1', 'Karthik', 'Raja', 'Operation_Executive', 'Operations', 'Operation Executive', 'Male', 2, 5],
  ['ope2', 'Priya', 'Selvam', 'Operation_Executive', 'Operations', 'Operation Executive', 'Female', 0, 100],
  ['sm1', 'Ravi', 'Shankar', 'Sales_Man', 'Sales', 'Sales Executive', 'Male', 3, 22],
  ['sm2', 'Suresh', 'Babu', 'Sales_Man', 'Sales', 'Sales Executive', 'Male', 2, 150],
  ['sm3', 'Meena', 'Rajan', 'Sales_Man', 'Sales', 'Sales Executive', 'Female', 1, 200],
  ['swm', 'Arun', 'Prakash', 'Software_Manager', 'Software', 'Manager', 'Male', 6, 250],
  ['swl', 'Kavi', 'Arasan', 'Software_Team_Lead', 'Software', 'Team Lead', 'Male', 3, 2],
  ['sse', 'Vignesh', 'Murugan', 'Senior_Software_Engineer', 'Software', 'Senior Software Engineer', 'Male', 2, 33],
  ['se', 'Nithya', 'Sundar', 'Software_Engineer', 'Software', 'Software Engineer', 'Female', 1, 90],
  ['qa', 'Gokul', 'Das', 'QA_Engineer', 'Software', 'QA Engineer', 'Male', 0, 18],
  ['mgr', 'Ramesh', 'Iyer', 'Manager', 'Management', 'Manager', 'Male', 8, 300],
  ['aud', 'Anand', 'Krishnan', 'Audit_Head', 'Audit & Compliance', 'Audit Head', 'Male', 4, 60, 'audithead'],
];
const SKILLS = { Software: ['React', 'Node.js', 'MongoDB'], 'HR & Admin': [], Operations: [], Sales: [], Management: [], 'Audit & Compliance': [] };

export async function seedDemo() {
  await ensureSeedV2();
  if (await SeedMeta.exists({ Key: KEY })) {
    console.log('ℹ Demo data already exists. Run "npm run seed:demo -- --reset" first to recreate it.');
    return;
  }
  const ids = {};
  const track = (name, docs) => { ids[name] = [...(ids[name] || []), ...[].concat(docs).map((d) => String(d._id))]; return docs; };

  const depts = Object.fromEntries((await Department.find().lean()).map((d) => [d.Name, d._id]));

  // ── Admin logins (admins collection) ──
  track('admins', await Admin.insertMany([
    { User_Name: 'Demo Super Admin', Email: `superadmin@${DOMAIN}`, Password: PASSWORD, Role: 'SuperAdmin', Status: 'Active' },
    { User_Name: 'Demo Admin', Email: `admin@${DOMAIN}`, Password: PASSWORD, Role: 'Admin', Status: 'Active' },
  ]));

  // ── Employees ──
  const E = {};
  for (const [k, First_Name, Last_Name, Role, dept, Designation, Gender, yrs, bday, emailName] of PEOPLE) {
    const joined = yrs === 0 ? daysFromNow(-5) : yearsAgo(yrs, k === 'swl' ? 6 : -40); // Kavi: anniversary next week
    const dob = yearsAgo(24 + (yrs * 2) + (First_Name.length % 7), bday);
    // the Audit Head may already exist (created at server start), so reuse it instead of making a second login
    E[k] = (emailName && await Employee.findOne({ Email: `${emailName}@${DOMAIN}` })) || await Employee.create({
      First_Name, Last_Name, Role, Designation, Gender,
      Email: `${emailName || First_Name.toLowerCase()}@${DOMAIN}`,
      Password: PASSWORD,
      Mobilenumber: `98${String(40000000 + Object.keys(E).length * 1234567).slice(0, 8)}`,
      Address: 'Chennai, Tamil Nadu',
      Status: 'Active',
      Employee_Code: `DEMO-${String(Object.keys(E).length + 1).padStart(3, '0')}`,
      Department: depts[dept],
      Joining_Date: joined,
      Date_of_Birth: dob,
      Employment_Type: k === 'qa' ? 'Intern' : 'Full-time',
      Work_Location: dept === 'Sales' || dept === 'Operations' ? 'Field' : 'Chennai HQ',
      Skills: SKILLS[dept] || [],
      Emergency_Contact_Name: 'Family',
      Emergency_Contact_Phone: '9000000000',
    });
  }
  track('employees', Object.values(E));

  // reporting lines (used for leave approval)
  const reports = { hre: 'hrm', ope1: 'oph', ope2: 'oph', sm1: 'oph', sm2: 'oph', sm3: 'oph', swl: 'swm', sse: 'swl', se: 'swl', qa: 'swl', hrm: 'mgr', oph: 'mgr', swm: 'mgr' };
  for (const [k, boss] of Object.entries(reports)) await Employee.updateOne({ _id: E[k]._id }, { Reports_To: E[boss]._id });

  // ── Teams ──
  const teams = {
    web: await Team.create({ Name: 'Web Team', Department: depts.Software, Lead: E.swl._id, Members: [E.sse._id, E.se._id, E.qa._id], Color: '#6366f1', Description: 'Dashboards, websites and internal tools' }),
    ops: await Team.create({ Name: 'Operations Team', Department: depts.Operations, Lead: E.oph._id, Members: [E.ope1._id, E.ope2._id], Color: '#0f766e' }),
    sales: await Team.create({ Name: 'Field Sales', Department: depts.Sales, Lead: E.oph._id, Members: [E.sm1._id, E.sm2._id, E.sm3._id], Color: '#ea580c' }),
    hr: await Team.create({ Name: 'HR Team', Department: depts['HR & Admin'], Lead: E.hrm._id, Members: [E.hre._id], Color: '#0284c7' }),
  };
  track('teams', Object.values(teams));
  for (const [k, t] of [['swl', 'web'], ['sse', 'web'], ['se', 'web'], ['qa', 'web'], ['oph', 'ops'], ['ope1', 'ops'], ['ope2', 'ops'], ['sm1', 'sales'], ['sm2', 'sales'], ['sm3', 'sales'], ['hrm', 'hr'], ['hre', 'hr']]) {
    await Employee.updateOne({ _id: E[k]._id }, { Team: teams[t]._id });
  }

  // ── Projects ──
  const actor = (e) => ({ id: String(e._id), Name: e.First_Name, Role: e.Role });
  const webTeam = [E.swl._id, E.sse._id, E.se._id, E.qa._id];
  const P = {
    dash: await Project.create({ Code: 'EMPD', Name: 'Employee Dashboard 2.0', Client: 'Internal', Team: teams.web._id, Manager: E.swl._id, Members: [...webTeam, E.swm._id], Stage: 'development', Priority: 'high', StartDate: daysFromNow(-45), DueDate: daysFromNow(20), Color: '#6366f1', Description: 'Dynamic roles, HR module, software workspace and live chat.', CreatedBy: actor(E.swm) }),
    app: await Project.create({ Code: 'CAPP', Name: 'Customer Mobile App', Client: 'Retail customers', Team: teams.web._id, Manager: E.swl._id, Members: [E.swl._id, E.se._id, E.qa._id], Stage: 'testing', Priority: 'critical', StartDate: daysFromNow(-90), DueDate: daysFromNow(6), Color: '#0ea5e9', Description: 'Android / iOS app for balance, payments and statements.', CreatedBy: actor(E.swm) }),
    web: await Project.create({ Code: 'WEB', Name: 'Company Website Revamp', Client: 'Marketing', Team: teams.web._id, Manager: E.sse._id, Members: [E.sse._id, E.se._id], Stage: 'design', Priority: 'medium', StartDate: daysFromNow(-10), DueDate: daysFromNow(40), Color: '#8b5cf6', CreatedBy: actor(E.swl) }),
    loan: await Project.create({ Code: 'LOS', Name: 'Loan Origination Portal', Client: 'Operations', Team: teams.web._id, Manager: E.swm._id, Members: [E.swm._id, E.swl._id, E.sse._id], Stage: 'planning', Priority: 'high', StartDate: daysFromNow(5), DueDate: daysFromNow(120), Color: '#16a34a', CreatedBy: actor(E.swm) }),
    old: await Project.create({ Code: 'ATT', Name: 'Attendance Mobile Check-in', Client: 'HR', Team: teams.web._id, Manager: E.swl._id, Members: webTeam, Stage: 'deployed', Priority: 'medium', Status: 'Completed', StartDate: daysFromNow(-150), DueDate: daysFromNow(-20), Color: '#14b8a6', CreatedBy: actor(E.swm) }),
  };
  track('projects', Object.values(P));

  // ── Tasks ──  [project, title, type, status, priority, assignee, reviewer, dueInDays, est, logged, reviewStatus, completedDaysAgo]
  const T = [
    ['dash', 'Dynamic sidebar from menu manager', 'feature', 'done', 'high', 'swl', null, -6, 6, 7, 'Approved', 8],
    ['dash', 'Roles & permissions matrix UI', 'feature', 'done', 'high', 'sse', 'swl', -4, 10, 12, 'Approved', 5],
    ['dash', 'Dropdown masters with quick add', 'feature', 'in_review', 'medium', 'se', 'swl', 1, 8, 8, 'Pending', null],
    ['dash', 'Leave apply & approval flow', 'feature', 'in_progress', 'high', 'sse', null, 3, 12, 6, 'None', null],
    ['dash', 'Socket.io chat — typing indicator', 'improvement', 'in_progress', 'medium', 'se', null, 5, 4, 1, 'None', null],
    ['dash', 'HR dashboard charts', 'feature', 'todo', 'medium', 'se', null, 9, 6, 0, 'None', null],
    ['dash', 'Sidebar badge not updating after read', 'bug', 'todo', 'high', 'qa', null, -2, 2, 0, 'None', null],
    ['dash', 'Write test cases for leave module', 'chore', 'backlog', 'low', 'qa', null, 14, 5, 0, 'None', null],
    ['dash', 'Employee form step validation', 'improvement', 'done', 'medium', 'se', 'sse', -3, 4, 5, 'Approved', 2],
    ['app', 'Payment screen crash on Android 10', 'bug', 'blocked', 'critical', 'se', null, -1, 3, 4, 'None', null],
    ['app', 'Statement PDF download', 'feature', 'in_review', 'high', 'swl', 'sse', 2, 8, 9, 'Pending', null],
    ['app', 'Regression test — release 1.4', 'chore', 'in_progress', 'high', 'qa', null, 4, 10, 4, 'None', null],
    ['app', 'Push notifications for due dates', 'feature', 'done', 'medium', 'sse', 'swl', -9, 8, 8, 'Approved', 10],
    ['app', 'Login OTP retry limit', 'improvement', 'done', 'medium', 'se', null, -12, 3, 3, 'None', 12],
    ['web', 'Home page wireframes', 'research', 'in_progress', 'medium', 'sse', null, 6, 6, 2, 'None', null],
    ['web', 'Pick brand colours & fonts', 'research', 'todo', 'low', 'se', null, 10, 2, 0, 'None', null],
    ['loan', 'Requirement workshop with Operations', 'research', 'todo', 'high', 'swm', null, 7, 4, 0, 'None', null],
    ['loan', 'Draft data model for applications', 'feature', 'backlog', 'medium', 'swl', null, 15, 6, 0, 'None', null],
    ['old', 'Geo-tagged check-in', 'feature', 'done', 'high', 'sse', 'swl', -30, 8, 9, 'Approved', 25],
    ['old', 'Check-out reminder notification', 'feature', 'done', 'low', 'se', null, -25, 3, 2, 'None', 22],
  ];
  const tasks = [];
  const seq = {};
  for (let i = 0; i < T.length; i++) {
    const [p, Title, Type, Status, Priority, a, r, due, EstimateHours, LoggedHours, ReviewStatus, doneAgo] = T[i];
    seq[p] = (seq[p] || 0) + 1;
    const t = await Task.create({
      Project: P[p]._id, Key: `${P[p].Code}-${seq[p]}`, Title, Type, Status, Priority,
      Assignee: E[a]._id, Reviewer: r ? E[r]._id : undefined, ReviewStatus,
      Reporter: actor(E.swl), DueDate: daysFromNow(due), StartDate: daysFromNow(Math.min(due, 0) - 7),
      EstimateHours, LoggedHours, Order: i + 1,
      Checklist: Type === 'feature' ? [{ Text: 'API', Done: Status !== 'todo' }, { Text: 'UI', Done: ['done', 'in_review'].includes(Status) }, { Text: 'Tested', Done: Status === 'done' }] : [],
      CompletedAt: doneAgo != null ? at(-doneAgo, 17) : null,
      Description: `${Title}.\n\nAcceptance: works for every role, no console errors.`,
    });
    tasks.push(t);
  }
  for (const p of Object.keys(seq)) await Project.updateOne({ _id: P[p]._id }, { TaskSeq: seq[p] });
  track('tasks', tasks);

  // ── Comments & reviews ──
  const tk = (key) => tasks.find((t) => t.Key === key);
  const C = [
    [tk('EMPD-3'), 'se', 'comment', null, 'Quick-add now refreshes every dropdown on the page.'],
    [tk('EMPD-3'), 'se', 'review', null, 'Ready for review 🙏'],
    [tk('EMPD-2'), 'swl', 'review', 'Approved', 'Looks good, merged.'],
    [tk('EMPD-4'), 'swl', 'comment', null, 'Remember: Sundays and holidays should not count.'],
    [tk('CAPP-1'), 'qa', 'comment', null, 'Reproducible on Redmi Note 8 — attaching logs soon.'],
    [tk('CAPP-1'), 'swl', 'comment', null, 'Blocked until we get the payment SDK update.'],
    [tk('CAPP-2'), 'sse', 'comment', null, 'Checking the PDF on small screens now.'],
  ];
  track('task_comments', await TaskComment.insertMany(C.map(([t, a, Kind, ReviewDecision, Body], i) => ({
    Task: t._id, Project: t.Project, Author: actor(E[a]), Kind, ReviewDecision, Body, createdAt: at(-3 + i * 0.3, 11 + i), updatedAt: at(-3 + i * 0.3, 11 + i),
  }))));

  // ── Activity ──
  track('activities', await Activity.insertMany([
    [E.swm, 'projects', 'created', P.loan, 'created project Loan Origination Portal', -6],
    [E.swl, 'tasks', 'moved', P.dash, 'EMPD-1: moved In Review → Done', -8],
    [E.sse, 'tasks', 'review_requested', P.app, 'CAPP-2: review requested from Vignesh', -1],
    [E.se, 'tasks', 'review_requested', P.dash, 'EMPD-3: review requested from Kavi', -1],
    [E.qa, 'tasks', 'commented', P.app, 'commented on CAPP-1', 0],
    [E.swl, 'projects', 'stage_changed', P.app, 'moved Customer Mobile App to Testing', -3],
  ].map(([e, Module, Action, p, Message, d]) => ({ Actor: actor(e), Module, Action, Project: p._id, Message, createdAt: at(d, 12), updatedAt: at(d, 12) }))));

  // ── Chat ──
  const msg = (Channel, e, Body, d, h) => ({ Channel, Sender: actor(e), Body, ReadBy: [String(e._id)], createdAt: at(d, h), updatedAt: at(d, h) });
  const dm = `dm:${[String(E.swl._id), String(E.sse._id)].sort().join('_')}`;
  track('chat_messages', await ChatMessage.insertMany([
    msg('general', E.hrm, 'Good morning everyone! Please update your emergency contacts in your profile 🙏', -2, 9),
    msg('general', E.oph, 'Field team — collection review at 4 PM today.', -1, 10),
    msg('general', E.swm, 'Dashboard 2.0 demo on Friday. Everyone please try your logins.', 0, 9),
    msg(`team:${teams.web._id}`, E.swl, 'Stand-up in 5 minutes.', 0, 9),
    msg(`team:${teams.web._id}`, E.se, 'Joining 👍', 0, 9),
    msg(`team:${teams.web._id}`, E.qa, 'CAPP-1 is still crashing on Android 10.', 0, 10),
    msg(`project:${P.dash._id}`, E.sse, 'Leave module API is ready on dev.', -1, 15),
    msg(`project:${P.dash._id}`, E.swl, 'Nice. I will review the UI tomorrow.', -1, 16),
    msg(`project:${P.app._id}`, E.swl, 'Release 1.4 freeze is Thursday.', -2, 11),
    msg(dm, E.swl, 'Can you pair with Nithya on the chat typing indicator?', 0, 11),
    msg(dm, E.sse, 'Sure, after lunch.', 0, 11),
  ]));

  // ── Holidays (this year + early next year) ──
  const y = new Date().getFullYear();
  const DIWALI = { 2025: '10-20', 2026: '11-08', 2027: '10-29', 2028: '10-17' };
  const hol = [
    [`${y}-01-01`, 'New Year', 'public'], [`${y}-01-15`, 'Pongal', 'festival'], [`${y}-01-26`, 'Republic Day', 'public'],
    [`${y}-04-14`, 'Tamil New Year', 'festival'], [`${y}-05-01`, 'May Day', 'public'], [`${y}-08-15`, 'Independence Day', 'public'],
    [`${y}-10-02`, 'Gandhi Jayanti', 'public'], ...(DIWALI[y] ? [[`${y}-${DIWALI[y]}`, 'Deepavali', 'festival']] : []),
    [`${y}-12-25`, 'Christmas', 'public'], [`${y + 1}-01-01`, 'New Year', 'public'], [`${y + 1}-01-15`, 'Pongal', 'festival'], [`${y + 1}-01-26`, 'Republic Day', 'public'],
  ];
  const existingHol = new Set((await Holiday.find().lean()).map((h) => ymd(new Date(h.Date))));
  track('holidays', await Holiday.insertMany(hol.filter(([d]) => !existingHol.has(d)).map(([d, Name, Type]) => ({ Name, Type, Date: new Date(`${d}T00:00:00`) }))));

  // ── Leaves ──
  const lv = (e, Type, from, to, Status, Reason, approver) => ({
    Employee: E[e]._id, Type, From: daysFromNow(from), To: daysFromNow(to), Days: Math.max(1, to - from + 1), Status, Reason,
    AppliedBy: actor(E[e]), ...(approver ? { Approver: actor(E[approver]), DecidedAt: daysFromNow(from - 2) } : {}),
  });
  track('leaves', await Leave.insertMany([
    lv('ope2', 'sick', 0, 0, 'Approved', 'Fever', 'oph'),
    lv('sm2', 'casual', 0, 1, 'Approved', 'Family function', 'oph'),
    lv('se', 'casual', 4, 4, 'Pending', 'Personal work'),
    lv('qa', 'sick', 2, 3, 'Pending', 'Doctor appointment'),
    lv('sse', 'earned', 12, 16, 'Pending', 'Trip to hometown'),
    lv('swl', 'casual', -20, -19, 'Approved', 'Wedding', 'swm'),
    lv('sm1', 'casual', -10, -10, 'Rejected', 'Month-end collections', 'oph'),
    lv('hre', 'earned', -40, -36, 'Approved', 'Vacation', 'hrm'),
  ]));

  // ── Announcements ──
  track('announcements', await Announcement.insertMany([
    { Title: 'Welcome to Dashboard 2.0 🎉', Body: 'Log in with your demo account and explore: HR, Leave, Projects, Team Chat and more. Report issues in the #general chat.', Pinned: true, CreatedBy: actor(E.hrm) },
    { Title: 'Month-end collection drive', Body: 'All field staff: target is to close DPD 1–30 accounts before the 30th.', Department: depts.Operations, CreatedBy: actor(E.oph), ExpiresAt: daysFromNow(10) },
    { Title: 'Deepavali sweets distribution', Body: 'Collect your sweet box from the HR desk on the last working day before the holiday.', CreatedBy: actor(E.hre), ExpiresAt: daysFromNow(20) },
  ]));

  // ── Attendance: last 7 days ──
  const att = [];
  const onLeaveToday = new Set(['ope2', 'sm2']);
  Object.entries(E).forEach(([k, e], idx) => {
    for (let d = -6; d <= 0; d++) {
      const day = daysFromNow(d);
      if (day.getDay() === 0) continue; // Sunday
      if (d === 0 && (onLeaveToday.has(k) || idx % 5 === 4)) continue; // on leave / not marked yet
      const r = (idx * 7 + d * 3 + 20) % 10;
      const status = r === 0 ? 'absent' : r === 1 ? 'half-day' : 'present';
      att.push({
        employeeId: e._id, date: ymd(day), status, source: 'admin', markedAt: at(d, 9, 30),
        ...(status !== 'absent' ? { checkInAt: at(d, 9, 5 + (idx % 40)), ...(d < 0 ? { checkOutAt: at(d, status === 'half-day' ? 13 : 18, 10) } : {}) } : {}),
      });
    }
  });
  track('attendances', await Attendance.insertMany(att, { ordered: false }).catch((e) => e.insertedDocs || []));

  // ── Borrowers (for the sales dashboards) ──
  const businesses = ['Proprietorship', 'Partnership', 'Private Limited', 'LLP'];
  const names = ['Sri Murugan Fuels', 'Lakshmi Transports', 'Annai Logistics', 'Velan Petro', 'KPR Carriers', 'Sakthi Traders', 'Ganesh Roadways', 'Om Sai Fuels',
    'Bharath Movers', 'Kaveri Transports', 'Arul Petro Point', 'Saravana Lorry Service', 'Vinayaga Fuels', 'Selvam Logistics', 'Thiru Carriers', 'Mahalakshmi Fuels',
    'Royal Roadlines', 'Aadhi Transports'];
  const borrowers = names.map((Business_Name, i) => {
    const sm = pick([E.sm1, E.sm2, E.sm3], i);
    const approved = (3 + (i % 6)) * 100000;
    const act = new Date(); act.setDate(10); act.setMonth(act.getMonth() - (i % 12));
    const dpd = [0, 0, 0, 0, 5, 18, 0, 45, 0, 72][i % 10];
    return {
      Lead_ID: `DEMO-L${1000 + i}`, Business_Name, Name: Business_Name.split(' ')[0] + ' ' + pick(['Kumar', 'Raj', 'Devi', 'Selvan'], i),
      Primary_Mobile: `97${String(10000000 + i * 4321).slice(0, 8)}`, Business_Type: pick(businesses, i),
      Sales_Man: sm.First_Name, Approved_Line_Amount: approved, Active_Line_Amount: Math.round(approved * (0.4 + (i % 5) * 0.12)),
      Line_Activation_Date: act, DPD: dpd, ROI_Value: 14 + (i % 8), Tenure_Value: pick([30, 45, 60, 90, 120], i),
      Status: i % 7 === 6 ? 'Inactive' : 'Active', Current_Address_State: 'Tamil Nadu',
    };
  });
  track('borrowers', await Borrower.insertMany(borrowers));

  // ── Sales targets ──
  const targets = [];
  for (const [i, sm] of [E.sm1, E.sm2, E.sm3].entries()) {
    for (const m of [monthKey(0), monthKey(-1)]) {
      targets.push({ Employee: sm._id, SalesmanName: sm.First_Name, Month: m, TargetBorrowers: 2 + i, TargetApprovedAmount: (8 + i * 3) * 100000, TargetActiveAmount: (5 + i * 2) * 100000, CreatedBy: actor(E.oph) });
    }
  }
  const tDocs = [];
  for (const t of targets) {
    if (!(await SalesTarget.exists({ SalesmanName: t.SalesmanName, Month: t.Month }))) tDocs.push(await SalesTarget.create(t));
  }
  track('sales_targets', tDocs);

  // ── Office for geo-fenced check-in (edit the coordinates in Attendance Settings) ──
  if (!(await Office.exists({}))) {
    track('offices', await Office.create({ Name: 'Chennai HQ (demo)', Address: 'T. Nagar, Chennai', Latitude: 13.0418, Longitude: 80.2341, RadiusMeters: 300 }));
  }

  // ── v2.6 extras: salaries, sprint, leads, meetings, knowledge base, goals, incentive rule ──
  const GROSS = { hrm: 65000, hre: 32000, oph: 70000, ope1: 28000, ope2: 24000, sm1: 26000, sm2: 25000, sm3: 24000, swm: 110000, swl: 85000, sse: 65000, se: 42000, qa: 20000, mgr: 120000 };
  track('salary_structures', await SalaryStructure.insertMany(Object.entries(GROSS).map(([k, g]) => ({ Employee: E[k]._id, MonthlyGross: g, Allowances: [{ Name: 'Conveyance', Amount: 1600 }], Deductions: [], PfApplicable: true, EsiApplicable: true, PtApplicable: true, BankName: 'HDFC Bank', AccountLast4: String(1000 + Math.floor(g / 100)).slice(-4) }))));
  const sp = await Sprint.create({ Project: P.dash._id, Name: 'Sprint 7', Goal: 'Leave + HR dashboard live', Start: daysFromNow(-6), End: daysFromNow(8), Status: 'Active' });
  track('sprints', sp);
  await Task.updateMany({ Project: P.dash._id, Key: { $in: ['EMPD-2', 'EMPD-3', 'EMPD-4', 'EMPD-5', 'EMPD-6', 'EMPD-7', 'EMPD-9'] } }, { $set: { Sprint: sp._id } });
  const leadRows = [['Velu Transports', 'Velu', 'contacted', 400000, 'sm1', 0], ['Kumaran Fuels', 'Kumaran', 'new', 300000, 'sm1', 1], ['Anbu Logistics', 'Anbu', 'documents', 600000, 'sm2', -1], ['Selvi Carriers', 'Selvi', 'approved', 500000, 'sm3', 2], ['Raja Roadways', 'Raja', 'lost', 200000, 'sm2', null], ['Muthu Petro', 'Muthu', 'new', 350000, 'sm3', 0]];
  track('leads', await Lead.insertMany(leadRows.map(([Business, Name, Stage, Value, o, f], i) => ({ Business, Name, Stage, Value, Owner: E[o]._id, Phone: `9840${String(100000 + i * 1111).slice(0, 6)}`, City: pick(['Chennai', 'Tambaram', 'Guindy', 'Porur'], i), Source: pick(['field', 'referral', 'dealer'], i), NextFollowUp: f == null ? undefined : at(f, 11), LostReason: Stage === 'lost' ? 'Chose another lender' : undefined, Notes: [{ Body: 'First call done', By: actor(E[o]) }], CreatedBy: actor(E[o]) }))));
  track('meetings', await Meeting.insertMany([
    { Title: 'Sprint 7 review', Agenda: 'Demo leave + HR dashboard', Start: at(1, 16), End: at(1, 17), Attendees: [E.swl._id, E.sse._id, E.se._id, E.qa._id, E.swm._id], Link: 'https://meet.jit.si/pm-demo-sprint7', CreatedBy: actor(E.swl) },
    { Title: 'Collections review', Agenda: 'DPD 30+ accounts', Start: at(0, 17), End: at(0, 17, 30), Attendees: [E.oph._id, E.sm1._id, E.sm2._id, E.sm3._id], Location: 'Conference room', CreatedBy: actor(E.oph) },
  ]));
  track('kb_articles', await Article.insertMany([
    { Title: 'Leave policy', Category: 'Policies', Pinned: true, Tags: ['leave', 'hr'], Body: '# Leave policy\n- 12 casual, 12 sick and 15 earned days per year\n- Apply in **Leave** at least 2 days before (except sick leave)\n- Your reporting manager approves; HR can approve when the manager is away', Author: actor(E.hrm) },
    { Title: 'How to check in with face', Category: 'How-to', Tags: ['attendance'], Body: '## First time\n- Open My Attendance → Set up face & check in\n- Look straight at the camera in good light\n## Every day\n- Check in on arrival, check out when you leave\n- Forgot? Use **Request correction**', Author: actor(E.hre) },
  ]));
  track('goals', await Goal.insertMany([
    { Employee: E.se._id, Period: `${new Date().getFullYear()}-Q${Math.floor(new Date().getMonth() / 3) + 1}`, Title: 'Ship HR dashboard', Progress: 60, Status: 'On track', CreatedBy: actor(E.swl) },
    { Employee: E.qa._id, Period: `${new Date().getFullYear()}-Q${Math.floor(new Date().getMonth() / 3) + 1}`, Title: 'Automate release 1.4 regression', Progress: 30, Status: 'At risk', CreatedBy: actor(E.swl) },
  ]));
  if (!(await IncentiveRule.exists({}))) track('incentive_rules', await IncentiveRule.create({ Name: 'Monthly incentive', Metric: 'approved', Slabs: [{ FromPct: 80, ToPct: 100, Type: 'fixed', Value: 2000 }, { FromPct: 100, ToPct: 120, Type: 'fixed', Value: 5000 }, { FromPct: 120, ToPct: 1000, Type: 'fixed', Value: 8000 }] }));

  await SeedMeta.create({ Key: KEY, Ids: ids });
  printLogins();
}

export async function resetDemo() {
  const meta = await SeedMeta.findOne({ Key: KEY }).lean();
  if (!meta) return console.log('ℹ No demo data to remove.');
  const map = {
    admins: Admin, employees: Employee, teams: Team, projects: Project, tasks: Task, task_comments: TaskComment,
    activities: Activity, chat_messages: ChatMessage, holidays: Holiday, leaves: Leave, announcements: Announcement,
    attendances: Attendance, borrowers: Borrower, sales_targets: SalesTarget, offices: Office,
    salary_structures: SalaryStructure, sprints: Sprint, leads: Lead, meetings: Meeting, kb_articles: Article, goals: Goal, incentive_rules: IncentiveRule,
  };
  for (const [name, list] of Object.entries(meta.Ids || {})) {
    if (map[name] && list.length) {
      const r = await map[name].deleteMany({ _id: { $in: list } });
      console.log(`  removed ${r.deletedCount} ${name}`);
    }
  }
  // chat DMs / messages written later during testing in demo channels
  await ChatMessage.deleteMany({ 'Sender.id': { $in: meta.Ids.employees || [] } });
  await SeedMeta.deleteOne({ Key: KEY });
  console.log('✔ Demo data removed');
}

export function printLogins() {
  const rows = [
    ['Super Admin', `superadmin@${DOMAIN}`, 'Everything + master control'],
    ['Admin', `admin@${DOMAIN}`, 'Everything except roles & menu control'],
    ['HR Manager', `lakshmi@${DOMAIN}`, 'HR dashboard, leave approvals, holidays, announcements'],
    ['HR Executive', `divya@${DOMAIN}`, 'HR operations'],
    ['Operation Head', `senthil@${DOMAIN}`, 'Operations, sales targets, approves field team leave'],
    ['Operation Executive', `karthik@${DOMAIN}`, 'Borrowers, DPD, field updates'],
    ['Sales Man', `ravi@${DOMAIN}`, 'Own portfolio, own sales dashboard'],
    ['Software Manager', `arun@${DOMAIN}`, 'All projects'],
    ['Software Team Lead', `kavi@${DOMAIN}`, 'Web Team lead — allocates & reviews'],
    ['Senior Software Engineer', `vignesh@${DOMAIN}`, 'Tasks + reviews'],
    ['Software Engineer', `nithya@${DOMAIN}`, 'Own tasks'],
    ['QA Engineer', `gokul@${DOMAIN}`, 'Testing, reviews'],
    ['Manager', `ramesh@${DOMAIN}`, 'Basic access (approves heads\u2019 leave)'],
    ['Audit Head', `audithead@${DOMAIN}`, 'Audit dashboard, findings, audit plan; read-only view of operations, HR and people data'],
  ];
  console.log(`\n✔ Demo data ready. Password for every account: ${PASSWORD}\n`);
  console.table(rows.map(([Role, Email, Sees]) => ({ Role, Email, Sees })));
}

// CLI
const isCli = process.argv[1] && process.argv[1].endsWith('demoData.js');
if (isCli) {
  db.once('open', async () => {
    try {
      if (process.argv.includes('--reset')) await resetDemo();
      else await seedDemo();
    } catch (e) {
      console.error('Demo seed failed:', e);
    }
    process.exit(0);
  });
}
