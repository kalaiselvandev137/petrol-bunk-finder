//   import axios from "axios";
//   import { gettoken } from "../../../../shared/services/Token/token";
// import apiendpoint from "../../../../shared/services/apiendpoint/apiendpoint";

// export const markAttendance = async (formData) => {
//   try {
//     const res = await axios.post(
//       `${apiendpoint()}/attendance/apimarkattendance`,
//       formData,
//       { 
//         headers: {
//           "Content-Type": "application/json",
//           "Authorization": `Bearer ${gettoken()}`
//         }
//       }
//     );
//     return res.data;
//   } catch (error) {
//     console.error("Error saving attendance:", error);
//     throw error;
//   }
// };

// export const getAttendanceByDate = async (params) => {
//   try {
//     const res = await axios.get(
//       `${apiendpoint()}/attendance/apigetattendancebydate`,
//       {
//         params: params,
//         headers: { 
//           "Authorization": `Bearer ${gettoken()}` 
//         }
//       }
//     );
//     return res.data;
//   } catch (error) {
//     console.error('Error fetching attendance:', error);
//     throw error;
//   }
// };

// export const getAttendanceByEmployee = async (employeeId, startDate, endDate) => {
//   try {
//     const res = await axios.get( `${apiendpoint()}/attendance/apigetattendancebyemployee`,
//       {
//         params: { employeeId, startDate, endDate },
//         headers: { 
//           "Authorization": `Bearer ${gettoken()}` 
//         }
//       }
//     );
//     return res.data;
//   } catch (error) {
//     console.error('Error fetching employee attendance:', error);
//     throw error;
//   }
// };

// export const getMonthlyReport = async (year, month) => {
//   try {
//     const res = await axios.get(
//       `${apiendpoint()}/attendance/apigetattendancemonthlyreport`,
//       {
//         params: { year, month },
//         headers: { 
//           "Authorization": `Bearer ${gettoken()}` 
//         }
//       }
//     );
//     return res.data;
//   } catch (error) {
//     console.error('Error fetching monthly report:', error);
//     throw error;
//   }
// };

// export const bulkMarkAttendance = async (attendanceRecords) => {
//   try {
//     const res = await axios.post(
//       `${apiendpoint()}/attendance/apibulkmarkattendance`,
//       { attendanceRecords },
//       { 
//         headers: {
//           "Content-Type": "application/json",
//           "Authorization": `Bearer ${gettoken()}`
//         }
//       }
//     );
//     return res.data;
//   } catch (error) {
//     console.error("Error bulk marking attendance:", error);
//     throw error;
//   }
// };

// export const deleteAttendance = async (id) => {
//   try {
//     const res = await axios.delete(
//       `${apiendpoint()}/attendance/apideleteattendance`,
//       {
//         params: { id },
//         headers: { 
//           "Authorization": `Bearer ${gettoken()}` 
//         }
//       }
//     );
//     return res.data;
//   } catch (error) {
//     console.error("Error deleting attendance:", error);
//     throw error;
//   }
// };

// export const getAttendanceStats = async (date) => {
//   try {
//     const res = await axios.get(
//       `${apiendpoint()}/attendance/apigetattendancestats`,
//       {
//         params: { date },
//         headers: { 
//           "Authorization": `Bearer ${gettoken()}` 
//         }
//       }
//     );
//     return res.data;
//   } catch (error) {
//     console.error('Error fetching attendance stats:', error);
//     throw error;
//   }
// };


// // Add to apiattendance.js
// export const getEmployeeAttendanceHistory = async (employeeId, startDate, endDate) => {
//   try {
//     const params = { employeeId };
//     if (startDate) params.startDate = startDate;
//     if (endDate) params.endDate = endDate;

//     const res = await axios.get(`${apiendpoint()}/attendance/apigetemployeeattendancehistory`,{ params,headers: { "Authorization": `Bearer ${gettoken()}`} });
//     return res.data;
//   } catch (error) {
//     console.error('Error fetching employee attendance history:', error);
//     throw error;
//   }
// };

import axios from "axios";
import { gettoken } from "../../../../shared/services/Token/token";
import apiendpoint from "../../../../shared/services/apiendpoint/apiendpoint";

export const markAttendance = async (formData) => {
  try {
    const res = await axios.post(
      `${apiendpoint()}/attendance/apimarkattendance`,
      formData,
      { 
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${gettoken()}`
        }
      }
    );
    return res.data;
  } catch (error) {
    console.error("Error saving attendance:", error);
    throw error;
  }
};

export const getAttendanceByDate = async (params) => {
  try {
    const res = await axios.get(
      `${apiendpoint()}/attendance/apigetattendancebydate`,
      {
        params: params,
        headers: { 
          "Authorization": `Bearer ${gettoken()}` 
        }
      }
    );
    return res.data;
  } catch (error) {
    console.error('Error fetching attendance:', error);
    throw error;
  }
};

export const getAttendanceByEmployee = async (employeeId, startDate, endDate) => {
  try {
    const res = await axios.get( `${apiendpoint()}/attendance/apigetattendancebyemployee`,
      {
        params: { employeeId, startDate, endDate },
        headers: { 
          "Authorization": `Bearer ${gettoken()}` 
        }
      }
    );
    return res.data;
  } catch (error) {
    console.error('Error fetching employee attendance:', error);
    throw error;
  }
};

export const getMonthlyReport = async (year, month) => {
  try {
    const res = await axios.get(
      `${apiendpoint()}/attendance/apigetattendancemonthlyreport`,
      {
        params: { year, month },
        headers: { 
          "Authorization": `Bearer ${gettoken()}` 
        }
      }
    );
    return res.data;
  } catch (error) {
    console.error('Error fetching monthly report:', error);
    throw error;
  }
};

export const bulkMarkAttendance = async (attendanceRecords) => {
  try {
    const res = await axios.post(
      `${apiendpoint()}/attendance/apibulkmarkattendance`,
      { attendanceRecords },
      { 
        headers: {
          "Content-Type": "application/json",
          "Authorization": `Bearer ${gettoken()}`
        }
      }
    );
    return res.data;
  } catch (error) {
    console.error("Error bulk marking attendance:", error);
    throw error;
  }
};

export const deleteAttendance = async (id) => {
  try {
    const res = await axios.delete(
      `${apiendpoint()}/attendance/apideleteattendance`,
      {
        params: { id },
        headers: { 
          "Authorization": `Bearer ${gettoken()}` 
        }
      }
    );
    return res.data;
  } catch (error) {
    console.error("Error deleting attendance:", error);
    throw error;
  }
};

export const getAttendanceStats = async (date) => {
  try {
    const res = await axios.get(
      `${apiendpoint()}/attendance/apigetattendancestats`,
      {
        params: { date },
        headers: { 
          "Authorization": `Bearer ${gettoken()}` 
        }
      }
    );
    return res.data;
  } catch (error) {
    console.error('Error fetching attendance stats:', error);
    throw error;
  }
};

export const getEmployeeAttendanceHistory = async (employeeId, startDate, endDate) => {
  try {
    const params = { employeeId };
    if (startDate) params.startDate = startDate;
    if (endDate) params.endDate = endDate;

    const res = await axios.get(`${apiendpoint()}/attendance/apigetemployeeattendancehistory`,{ params,headers: { "Authorization": `Bearer ${gettoken()}`} });
    return res.data;
  } catch (error) {
    console.error('Error fetching employee attendance history:', error);
    throw error;
  }
};

// NEW: Get filtered report data for export
export const getFilteredReportData = async (params) => {
  try {
    const res = await axios.get(
      `${apiendpoint()}/attendance/apigetfilteredreport`,
      {
        params: params,
        headers: { 
          "Authorization": `Bearer ${gettoken()}` 
        }
      }
    );
    return res.data;
  } catch (error) {
    console.error('Error fetching filtered report:', error);
    throw error;
  }
};