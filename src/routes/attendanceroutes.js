// import express from 'express';
// import multer from 'multer';
// import authMiddleware from '../middleware/authMiddleware.js';

// import { getAttendanceByDate, getAttendanceByEmployee, getMonthlyReport,  markAttendance, bulkMarkAttendance, deleteAttendance, getAttendanceStats, getEmployeeAttendanceHistory
// } from '../controllers/AttendanceController.js';

// const attendanceRouter = express.Router();


// // Mark or update attendance (single employee)
// attendanceRouter.post('/apimarkattendance', authMiddleware(['Admin', 'Sales_Man']), markAttendance);

// // Get attendance by date (using query params)
// attendanceRouter.get('/apigetattendancebydate', authMiddleware(['Admin', 'Sales_Man']), getAttendanceByDate);

// // Get attendance by employee (using query params)
// attendanceRouter.get('/apigetattendancebyemployee', authMiddleware(['Admin', 'Sales_Man']), getAttendanceByEmployee);

// // Get monthly report (using query params)
// attendanceRouter.get('/apigetattendancemonthlyreport', authMiddleware(['Admin', 'Sales_Man']), getMonthlyReport);

// // Bulk mark attendance (optional)
// attendanceRouter.post('/apibulkmarkattendance', authMiddleware(['Admin', 'Sales_Man']), bulkMarkAttendance);

// // Delete attendance record (using query params)
// attendanceRouter.delete('/apideleteattendance', authMiddleware(['Admin', 'Sales_Man']), deleteAttendance);

// // Get attendance statistics (using query params)
// attendanceRouter.get('/apigetattendancestats', authMiddleware(['Admin', 'Sales_Man']), getAttendanceStats);

// attendanceRouter.get('/apigetemployeeattendancehistory', authMiddleware(['Admin', 'Sales_Man']), getEmployeeAttendanceHistory);

// 

import express from 'express';
import { broadcast } from '../socket/index.js';
import multer from 'multer';
import authMiddleware from '../middleware/authMiddleware.js';

import { 
  getAttendanceByDate, 
  getAttendanceByEmployee, 
  getMonthlyReport,  
  markAttendance, 
  bulkMarkAttendance, 
  deleteAttendance, 
  getAttendanceStats, 
  getEmployeeAttendanceHistory,
  getFilteredReportData
} from '../controllers/AttendanceController.js';
import { checkIn, checkOut, getMyAttendanceToday } from '../controllers/AttendanceSelfController.js';
import { registerPushToken, unregisterPushToken } from '../controllers/PushController.js';
import { requestCheckIn } from '../controllers/v2/AttendanceV2Controller.js';
import mongoose from 'mongoose';
import { CheckInRequest } from '../models/v2/HrPlusModels.js';
import { usedThisMonth, REQUEST_LIMIT } from '../services/v2/requestLimit.js';

const storage = multer.memoryStorage()
const upload = multer({ storage })
const attendanceRouter = express.Router();

// v2.1 — tell open HR dashboards to refresh whenever attendance changes
attendanceRouter.use((req, res, next) => {
  if (req.method !== 'GET') res.on('finish', () => res.statusCode < 400 && broadcast('hr:attendance', { at: new Date() }))
  next()
})

// Mark or update attendance (single employee)
attendanceRouter.post('/apimarkattendance', authMiddleware(['Admin', 'Sales_Man']), markAttendance);

// Get attendance by date (using query params)
attendanceRouter.get('/apigetattendancebydate', authMiddleware(['Admin', 'Sales_Man']), getAttendanceByDate);

// Get attendance by employee (using query params)
attendanceRouter.get('/apigetattendancebyemployee', authMiddleware(['Admin', 'Sales_Man']), getAttendanceByEmployee);

// Get monthly report (using query params)
attendanceRouter.get('/apigetattendancemonthlyreport', authMiddleware(['Admin', 'Sales_Man']), getMonthlyReport);

// Bulk mark attendance (optional)
attendanceRouter.post('/apibulkmarkattendance', authMiddleware(['Admin', 'Sales_Man']), bulkMarkAttendance);

// Delete attendance record (using query params)
attendanceRouter.delete('/apideleteattendance', authMiddleware(['Admin', 'Sales_Man']), deleteAttendance);

// Get attendance statistics (using query params)
attendanceRouter.get('/apigetattendancestats', authMiddleware(['Admin', 'Sales_Man']), getAttendanceStats);

// Get employee attendance history
attendanceRouter.get('/apigetemployeeattendancehistory', authMiddleware(['Admin', 'Sales_Man']), getEmployeeAttendanceHistory);

// NEW: Get filtered report data for export
attendanceRouter.get('/apigetfilteredreport', authMiddleware(['Admin', 'Sales_Man']), getFilteredReportData);

attendanceRouter.post('/apicheckin', authMiddleware(['Admin', 'Sales_Man']), upload.single('selfie'),checkIn);
attendanceRouter.post('/apicheckout', authMiddleware(['Admin', 'Sales_Man']), checkOut);
attendanceRouter.get('/apigetmyattendancetoday', authMiddleware(['Admin', 'Sales_Man']), getMyAttendanceToday);
// forgot to check out → request check-in (approved by the top role on the web dashboard)
attendanceRouter.post('/apirequestcheckin', authMiddleware(['Admin', 'Sales_Man']), requestCheckIn);

// phone registers / removes its push token (used for the check-in reminders)
attendanceRouter.post('/apiregisterpushtoken', authMiddleware(['Admin', 'Sales_Man']), registerPushToken);
attendanceRouter.post('/apiunregisterpushtoken', authMiddleware(['Admin', 'Sales_Man']), unregisterPushToken);

// mobile: how many check-in requests I have sent this month (for the 3-per-month warning)
attendanceRouter.get('/apirequestcheckin/used', authMiddleware(['Admin', 'Sales_Man']), async (req, res) => {
  try {
    const used = mongoose.isValidObjectId(req.user.id) ? await usedThisMonth(CheckInRequest, req.user.id) : 0;
    res.send({ used, limit: REQUEST_LIMIT });
  } catch (err) {
    console.error(err);
    res.status(500).send({ message: 'Failed to count requests' });
  }
});

export default attendanceRouter;
