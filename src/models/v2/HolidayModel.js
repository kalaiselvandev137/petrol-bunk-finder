import mongoose from 'mongoose';
import db from '../../config/db.js';

const HolidaySchema = new mongoose.Schema(
  {
    Name: { type: String, required: true },
    Date: { type: Date, required: true, index: true },
    Type: { type: String, default: 'public' }, // lookup: holiday_type
    Description: String,
  },
  { timestamps: true }
);

const Holiday = db.model('holidays', HolidaySchema);
export default Holiday;
