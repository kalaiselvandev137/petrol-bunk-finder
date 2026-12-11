import mongoose from 'mongoose';
import db from '../../config/db.js';

const MenuSchema = new mongoose.Schema(
  {
    Label: { type: String, required: true },
    Path: { type: String, required: true },
    Icon: { type: String, default: 'Circle' }, // lucide-react icon name
    Module: { type: String }, // permission module that must have "view"
    Section: { type: String, default: 'General' },
    Order: { type: Number, default: 0 },
    Badge: String,
    Status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
  },
  { timestamps: true }
);

const Menu = db.model('menus', MenuSchema);
export default Menu;
