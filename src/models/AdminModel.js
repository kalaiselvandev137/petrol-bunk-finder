import mongoose from "mongoose";
import db from "../config/db.js";
import { passwordPlugin, securityFields } from "../services/v2/passwordService.js";

const AdminSchema = new mongoose.Schema({
    User_Name: { type: String },
    Email: { type: String },
    Password: { type: String, select: false }, // v2.5: bcrypt hash
    Role: { type: String, default: "Admin" },
    Status: { type: String, default: "Active" },
    Image: { type: Array, default: [] }, // v2.9: profile photo
    ...securityFields,
});
AdminSchema.plugin(passwordPlugin);
const Admin = db.model('admins', AdminSchema);
export default Admin;
