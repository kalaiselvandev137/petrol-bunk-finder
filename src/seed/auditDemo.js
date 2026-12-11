// -------------------------------------------------------
// Adds ONLY the Audit demo login (and a few sample findings) to a database
// that already has demo data. Safe to run more than once.
//
//   npm run seed:audit            -> add the audit login + sample audit data
//   npm run seed:audit -- --reset -> remove them again
//
// Login:  audithead@demo.petromoney.in   Password: Demo@123
// -------------------------------------------------------
import 'dotenv/config';
import db from '../config/db.js';
import { ensureSeedV2 } from './seedV2.js';
import { Employee } from '../models/EmployeeModel.js';
import Department from '../models/v2/DepartmentModel.js';
import { Finding, Engagement, nextRef } from '../models/v2/AuditModels.js';

const EMAIL = 'audithead@demo.petromoney.in';
const PASSWORD = 'Demo@123';
const DAY = 864e5;
const when = (n) => new Date(Date.now() + n * DAY);

async function add() {
  await ensureSeedV2(); // makes sure the Audit roles, menus and department exist
  const dept = await Department.findOne({ Name: 'Audit & Compliance' }).lean();
  let head = await Employee.findOne({ Email: EMAIL });
  if (!head) {
    head = await Employee.create({
      First_Name: 'Anand', Last_Name: 'Krishnan', Role: 'Audit_Head', Designation: 'Audit Head', Gender: 'Male',
      Email: EMAIL, Password: PASSWORD, Mobilenumber: '9840099001', Address: 'Chennai, Tamil Nadu', Status: 'Active',
      Employee_Code: 'DEMO-AUD', Department: dept?._id, Joining_Date: when(-1400), Employment_Type: 'Full-time', Work_Location: 'Chennai HQ',
    });
    console.log(`✔ Created ${EMAIL}  (password ${PASSWORD})`);
  } else console.log(`ℹ ${EMAIL} already exists`);

  if (await Finding.exists({ Source: 'Demo' })) { console.log('ℹ Sample audit data already exists'); return; }
  const who = async (mail) => (await Employee.findOne({ Email: `${mail}@demo.petromoney.in` }).select('_id').lean())?._id;
  const [hr, ops, sw] = await Promise.all([who('lakshmi'), who('senthil'), who('arun')]);
  const by = { id: String(head._id), Name: 'Anand Krishnan' };
  const eng = await Engagement.create([
    { Title: 'Q3 collections and DPD review', Area: 'Operations', Period: 'Jul to Sep 2026', Scope: 'DPD uploads, promises to pay, field visit evidence', Lead: head._id, StartDate: when(-20), EndDate: when(10), Status: 'Fieldwork', CreatedBy: by },
    { Title: 'Payroll and expense controls', Area: 'Finance', Period: 'Oct 2026', Scope: 'Payroll finalisation, expense approvals, bill evidence', Lead: head._id, StartDate: when(14), EndDate: when(30), Status: 'Planned', CreatedBy: by },
    { Title: 'IT access and asset register', Area: 'IT Security', Period: 'FY 2026', Scope: 'User access, laptop and SIM register', Lead: head._id, StartDate: when(-60), EndDate: when(-35), Status: 'Completed', CreatedBy: by },
  ]);
  const mk = async (o, thread) => Finding.create({ Ref: await nextRef(), Source: 'Demo', CreatedBy: by, Thread: [{ Kind: 'status', Text: 'Finding raised', By: by, At: when(-12) }, ...(thread || [])], ...o });
  await mk({ Title: 'Expense claims approved without bill numbers', Area: 'Finance', Severity: 'High', Status: 'Open', Owner: hr, DueDate: when(9), Engagement: eng[1]._id,
    Description: 'Seven claims in September were approved and paid with no bill or receipt reference.', Evidence: 'Expense Claims, September, status Paid, Bill number blank.', Recommendation: 'Make the bill number mandatory for claims above ₹500 and reject claims without it.' });
  await mk({ Title: 'Accounts over 90 days overdue have no payment promise on record', Area: 'Operations', Severity: 'Critical', Status: 'In progress', Owner: ops, DueDate: when(-3), Engagement: eng[0]._id,
    Description: 'Several 90+ DPD accounts have had no follow-up logged for more than 60 days.', Recommendation: 'Assign each 90+ account to an executive and record a promise or visit outcome every 15 days.' },
  [{ Kind: 'note', Text: 'Accounts have been allocated to the field team. Visits are under way.', By: { id: String(ops), Name: 'Senthil Kumar' }, At: when(-4) }]);
  await mk({ Title: 'Laptop still issued to an employee who left', Area: 'People', Severity: 'Medium', Status: 'Fixed', Owner: hr, DueDate: when(2), Engagement: eng[2]._id,
    Description: 'One laptop was still shown as issued to an employee who left in August.', Recommendation: 'Add an asset clearance step to the exit checklist.' },
  [{ Kind: 'response', Text: 'Laptop collected, wiped and returned to stock. Asset clearance added to the exit checklist.', By: { id: String(hr), Name: 'Lakshmi Narayanan' }, At: when(-1) }]);
  await mk({ Title: 'Production access list not reviewed this year', Area: 'IT Security', Severity: 'Low', Status: 'Closed', Owner: sw, DueDate: when(-30), Engagement: eng[2]._id, ClosedAt: when(-28), ClosedBy: by,
    Description: 'The list of people with production access had no recorded review.', Recommendation: 'Review access every quarter and keep the sign-off.' },
  [{ Kind: 'response', Text: 'Access list reviewed and two accounts removed.', By: { id: String(sw), Name: 'Arun Prakash' }, At: when(-29) }, { Kind: 'status', Text: 'Verified and closed', By: by, At: when(-28) }]);
  console.log('✔ Added 3 sample audits and 4 sample findings');
}

async function reset() {
  await Finding.deleteMany({ Source: 'Demo' });
  await Engagement.deleteMany({ 'CreatedBy.Name': 'Anand Krishnan' });
  await Employee.deleteOne({ Email: EMAIL });
  console.log('✔ Audit demo login and sample data removed');
}

const isCli = process.argv[1] && process.argv[1].endsWith('auditDemo.js');
if (isCli) {
  db.once('open', async () => {
    try { if (process.argv.includes('--reset')) await reset(); else await add(); } catch (e) { console.error('Audit demo seed failed:', e); }
    process.exit(0);
  });
}
