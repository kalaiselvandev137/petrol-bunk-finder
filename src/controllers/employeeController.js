import mongoose from "mongoose"
import { Employee } from "../models/EmployeeModel.js"
import { Saveimages } from "../services/Imageservice.js";
import { isSuperAdmin } from "../services/v2/rbacService.js";
import Role from "../models/v2/RoleModel.js";
import { decryptPassword } from "../services/v2/passwordService.js";

const attachImages = async (req) => {
  const imageFile = req.files?.Image?.[0];
  const faceFile = req.files?.face_verify_reference_image?.[0];

  if (imageFile) {
    req.body.Image = await Saveimages(imageFile, 'Employees');
  }
  if (faceFile) {
    req.body.face_verify_reference_image = await Saveimages(faceFile, 'Employees');
  }
};

export const getallEmployees = async (req, res, next) => {
  try {
    const { first, rows, globalfilter, colfilter } = req.query;
    const fieldArray = Object.keys(Employee.schema.obj);
    const globalFilter = globalfilter? {$or: fieldArray.filter((field) => field !== 'Password_Enc' && Employee.schema.path(field) instanceof mongoose.Schema.Types.String).map((field) => ({ [field]: { $regex: globalfilter, $options: 'i' } })),}: {};
    const filter = colfilter ? { ...globalFilter, ...colfilter } : globalFilter;
    // Readable passwords: Super Admin always, other roles only with Employees → "Passwords" ticked
    const superAdmin = isSuperAdmin(req.user?.RoleKey) || (typeof req.can === 'function' && req.can('employees', 'view_password'));
    let query = Employee.find(filter).populate('Department', 'Name Color').populate('Team', 'Name Color').populate('Reports_To', 'First_Name Last_Name').skip(Number(first) || 0).limit(Number(rows) || 10);
    if (superAdmin) query = query.select('+Password_Enc');
    let resdata = await query;
    if (superAdmin) {
      // Only Super Admin / roles with employees.view_password get the readable password (Password_View).
      // null = not available (created before this feature, or changed by the employee).
      resdata = resdata.map((doc) => {
        const o = doc.toObject();
        o.Password_View = decryptPassword(o.Password_Enc);
        delete o.Password_Enc;
        return o;
      });
    }
    const totallength = await Employee.countDocuments(filter);
    res.send({ resdata, totallength });
  } catch (err) {
    console.error(err);
    res.send('Internal Server Error');
  }
};


// v2: FormData sends "" for empty selects → would break ObjectId casting
const cleanOrgFields = (body) => {
  ['Department', 'Team', 'Reports_To'].forEach((k) => {
    if (body[k] && typeof body[k] === 'object' && body[k]._id) body[k] = body[k]._id;
    if (body[k] === '' || body[k] === 'null' || body[k] === 'undefined') body[k] = null;
    else if (body[k] && !mongoose.isValidObjectId(body[k])) delete body[k];
  });
  if (body.Joining_Date === '') body.Joining_Date = null;
  if (typeof body.Skills === 'string') body.Skills = body.Skills.split(',').map((s) => s.trim()).filter(Boolean);
  delete body.Password_Enc;
  delete body.Password_View;
  if (body.Password === '' || body.Password === undefined || body.Password === 'undefined' || body.Password === 'null') delete body.Password;
  return body;
};

export const saveEmployee = async (req, res, next) => {
  try {
      await attachImages(req);
      
      cleanOrgFields(req.body);
      if (req.body.Email && await Employee.exists({ Email: req.body.Email })) {
        return res.send({ message: 'An employee with this email already exists' });
      }
      const resdata = await new Employee(req.body).save();
      res.send(resdata);
  } catch (err) {
      console.error("Error saving Employee:", err);
      res.send({ message: 'Error saving Employee' });
  }
};



export const updateEmployee = async (req, res, next) => {
  try {
    const { _id } = req.query;  
    await attachImages(req);
    // Password is optional in the Admin edit form. cleanOrgFields removes it
    // when the field is blank; when supplied, passwordPlugin hashes it before
    // findOneAndUpdate writes it to MongoDB.
    // Status and Role ARE allowed from this form (Role with safety checks below);
    // security counters are not.
    const newStatus = req.body.Status;
    const newRole = typeof req.body.Role === 'string' ? req.body.Role.trim() : '';
    ['Role', 'Status', 'TokenVersion', 'FailedLogins', 'LockedUntil', 'Face_Descriptor']
  .forEach((k) => delete req.body[k]);
    cleanOrgFields(req.body);
    const update = { $set: req.body };
    if (newStatus === 'Active' || newStatus === 'Inactive') {
      if (newStatus === 'Inactive' && String(req.user?._id || req.user?.id || '') === String(_id)) {
        return res.send({ message: 'You cannot deactivate your own account' });
      }
      update.$set.Status = newStatus;
      // Deactivating logs the employee out of any open session straight away
      if (newStatus === 'Inactive') update.$inc = { TokenVersion: 1 };
    }
    // Role change: checked, then the employee is logged out so the next login carries the new role
    if (newRole) {
      const current = await Employee.findById(_id).select('Role').lean();
      if (!current) return res.send({ message: 'Employee not found' });
      if (newRole !== current.Role) {
        const me = String(req.user?.id || req.user?._id || '');
        if (me && me === String(_id)) return res.send({ message: 'You cannot change your own role' });
        if ((isSuperAdmin(newRole) || isSuperAdmin(current.Role)) && !isSuperAdmin(req.user?.RoleKey)) {
          return res.send({ message: 'Only Super Admin can give or remove the Super Admin role' });
        }
        const roleDoc = await Role.findOne({ Key: newRole }).select('Status').lean();
        if (!roleDoc) return res.send({ message: 'The selected role does not exist' });
        if (roleDoc.Status === 'Inactive') return res.send({ message: 'The selected role is inactive' });
        update.$set.Role = newRole;
        update.$inc = { ...(update.$inc || {}), TokenVersion: 1 };
      }
    }
    const updatedEmployee = await Employee.findOneAndUpdate({ _id }, update, { new: true });
    if (!updatedEmployee) {
      return res.send({ message: 'Employee not found' });
    }

    res.send(updatedEmployee);
  } catch (err) {
    console.error("Error updating Employee:", err);
    res.send({ message: 'Error updating Employee' });
  }
};

export const deleteEmployee = async (req, res, next) => {
  try {
    const { _id } = req.query
    const resdata = await Employee.deleteOne({ _id })
    res.send(resdata)
  } catch (err) {
    console.error(err)
  }
}


export const getemployee = async (req,res,next) =>{
  try{
   const resdata = await Employee.find({ Status: "Active" },{ _id: 1, First_Name: 1, Last_Name: 1, Role: 1, Image: 1, Designation: 1, Department: 1, Team: 1 });
   res.send(resdata)
  } catch(err){
    console.error(err)

  }
} 


// New: Get current user profile
export const getProfile = async (req, res, next) => {
  try {
    // req.user is set by authMiddleware after verifying the token
    // The token contains 'id' not '_id'
    const userId = req.user.id || req.user._id;
    
    console.log("Fetching profile for user ID:", userId);
    console.log("req.user:", req.user);
    
    const employee = await Employee.findById(userId);
    
    if (!employee) {
      console.log("Employee not found for ID:", userId);
      return res.status(404).send({ message: 'User not found' });
    }
    
    console.log("Profile found:", employee);
    res.send(employee);
  } catch (err) {
    console.error("Error fetching profile:", err);
    res.status(500).send({ message: 'Error fetching profile', error: err.message });
  }
};

// New: Update current user profile
export const updateProfile = async (req, res, next) => {
  try {
    // The token contains 'id' not '_id'
    const userId = req.user.id || req.user._id;
    
    console.log("Updating profile for user ID:", userId);
    console.log("Update data:", req.body);
    
    const existing = await Employee.findById(userId).select('face_verify_reference_image')
    if (existing?.face_verify_reference_image?.length) {
      delete req.files?.face_verify_reference_image
    }
    await attachImages(req)
    
    // Don't allow updating certain fields through profile update
    delete req.body.Role;
    delete req.body.Status;
    delete req.body.Email;
    delete req.body.Password_Enc;
    delete req.body.Password_View;
    
    const updatedEmployee = await Employee.findByIdAndUpdate(
      userId,
      { $set: req.body },
      { new: true }
    );
    
    if (!updatedEmployee) {
      console.log("Employee not found for update, ID:", userId);
      return res.status(404).send({ message: 'User not found' });
    }
    
    console.log("Profile updated successfully:", updatedEmployee);
    res.send(updatedEmployee);
  } catch (err) {
    console.error("Error updating profile:", err);
    res.status(500).send({ message: 'Error updating profile', error: err.message });
  }
};