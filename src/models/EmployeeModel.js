import mongoose from 'mongoose';
import db from '../config/db.js';
import {
  passwordPlugin,
  securityFields
} from '../services/v2/passwordService.js';

const EmployeeSchema = new mongoose.Schema(
  {
    Image: Array,
    face_verify_reference_image: Array,

    First_Name: {
      type: String,
      trim: true
    },

    Last_Name: {
      type: String,
      trim: true
    },

    Email: {
      type: String,
      trim: true,
      lowercase: true
    },

    // Password is intentionally hidden from normal queries.
    // It is stored as a bcrypt hash by passwordPlugin.
    Password: {
      type: String,
      select: false
    },

    // AES-encrypted copy so the Super Admin can view the password the admin set.
    // Never returned unless explicitly selected (see employeeController).
    Password_Enc: {
      type: String,
      select: false
    },

    Mobilenumber: String,
    Address: String,

    Role: {
      type: String,
      default: 'Sales_Man'
    },

    Status: {
      type: String,
      default: 'Inactive'
    },

    // Organisation fields
    Employee_Code: String,

    Designation: String,

    Department: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'departments'
    },

    Team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'teams'
    },

    Reports_To: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'employees'
    },

    Joining_Date: Date,

    Skills: [String],

    Date_of_Birth: Date,

    Gender: String,

    Employment_Type: String,

    Work_Location: String,

    Emergency_Contact_Name: String,

    Emergency_Contact_Phone: String,

    // Face attendance fields
    Face_Descriptor: {
      type: [Number],
      select: false
    },

    Face_Photo: String,

    Face_Enrolled_At: Date,
    

    // Login security fields
    ...securityFields,

    Shift: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'shifts'
    }
  },
  {
    timestamps: true
  }
);

// Automatically hashes passwords during create/save/update.
EmployeeSchema.plugin(passwordPlugin);

const Employee = db.model('employees', EmployeeSchema);

export { Employee };