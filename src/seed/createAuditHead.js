import { Employee } from '../models/EmployeeModel.js';
import Department from '../models/v2/DepartmentModel.js';

export const createAuditHead = async () => {
  const email = 'audithead@demo.petromoney.in';

  try {
    const existingUser = await Employee.findOne({ Email: email });

    if (existingUser) {
      console.log('✔ Audit Head account already exists:', email);
      return;
    }

    const dept = await Department.findOne({ Name: 'Audit & Compliance' }).select('_id').lean();

    // Employee model passwordPlugin hashes this password before saving.
    await Employee.create({
      First_Name: 'Audit',
      Last_Name: 'Head',
      Email: email,
      Password: 'Demo@123',
      Role: 'Audit_Head',
      Designation: 'Audit Head',
      Status: 'Active',
      Department: dept?._id,
      Employee_Code: 'AUD-001'
    });

    console.log('✔ Audit Head account created:', email);
  } catch (error) {
    console.error('Audit Head account creation failed:', error);
    throw error;
  }
};
