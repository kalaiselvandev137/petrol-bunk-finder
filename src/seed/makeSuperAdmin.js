// Usage:  npm run make-superadmin -- someone@company.com
// Promotes an existing Admin (admins collection) or Employee login to Super Admin.
import dotenv from 'dotenv';
import db from '../config/db.js';
import Admin from '../models/AdminModel.js';
import { Employee } from '../models/EmployeeModel.js';
import { ensureSeedV2 } from './seedV2.js';
dotenv.config();

const email = process.argv[2];
if (!email) {
  console.log('Usage: npm run make-superadmin -- someone@company.com');
  process.exit(1);
}

db.once('open', async () => {
  await ensureSeedV2();
  const admin = await Admin.findOneAndUpdate({ Email: email }, { $set: { Role: 'SuperAdmin', Status: 'Active' } }, { new: true });
  const emp = admin ? null : await Employee.findOneAndUpdate({ Email: email }, { $set: { Role: 'SuperAdmin', Status: 'Active' } }, { new: true });
  if (admin || emp) console.log(`✔ ${email} is now Super Admin. Log out and log in again.`);
  else console.log(`✖ No admin or employee found with email ${email}`);
  process.exit(0);
});
