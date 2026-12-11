// import React, { useCallback, useEffect, useState } from 'react';
// import Pagination from '../shared/utils/Pagination';
// import toast from 'react-hot-toast';
// import AttendanceTableHeader from '../shared/components/Attendance/AttendanceTableHeader';
// import AttendanceTable from '../shared/components/Attendance/AttendanceTable';
// import AttendanceHistoryModal from '../shared/components/Attendance/AttendanceHistoryModal';
// import { getAttendanceByDate, markAttendance, getEmployeeAttendanceHistory } from '../shared/services/apiattendance/apiattendance';

// export default function AttendancePage() {
//   const [loading, setLoading] = useState(false);
//   const [first, setFirst] = useState(0);
//   const [rows, setRows] = useState(10);
//   const [tabledata, setTabledata] = useState([]);
//   const [attendanceData, setAttendanceData] = useState({});
//   const [currentPage, setCurrentPage] = useState(1);
//   const [globalfilter, setGlobalfilter] = useState('');
//   const [filterStatus, setFilterStatus] = useState('all');
//   const [rowsPerPage, setRowsPerPage] = useState(10);
//   const [totalLength, setTotalLength] = useState(0);
//   const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);
//   const [stats, setStats] = useState({
//     total: 0,
//     present: 0,
//     absent: 0,
//     halfDay: 0,
//     leave: 0,
//     notMarked: 0
//   });
//   const [historyModalVisible, setHistoryModalVisible] = useState(false);
//   const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);

//   let isMounted = true;

//   const getattendance = useCallback(async () => {
//     setLoading(true);
//     try {
//       const res = await getAttendanceByDate({ selectedDate, first, rows, globalfilter, filterStatus });
//       setTabledata(res?.resdata || []);
//       setTotalLength(res?.totallength || 0);
      
//       // Convert to attendance data object
//       const attendanceMap = {};
//       if (res?.resdata && Array.isArray(res.resdata)) {
//         res.resdata.forEach(record => {
//           if (record.employeeId?._id) {
//             attendanceMap[record.employeeId._id] = {
//               ...record,
//               status: record.status || 'Not Marked'
//             };
//           }
//         });
//       }
//       setAttendanceData(attendanceMap);
//     } catch (error) {
//       console.error('Error fetching data:', error);
//       setTabledata([]);
//       setTotalLength(0);
//       setAttendanceData({});
//     } finally {
//       setLoading(false);
//     }
//   }, [selectedDate, first, rows, globalfilter, filterStatus]);

//   const fetchStats = useCallback(async () => {
//     if (!selectedDate) return;
    
//     try {
//       // Fetch all data for stats (without pagination)
//       const allDataRes = await getAttendanceByDate({ 
//         selectedDate, 
//         first: 0, 
//         rows: 999999, 
//         globalfilter: '', 
//         filterStatus: 'all' 
//       });
      
//       const allData = allDataRes?.resdata || [];
      
//       const present = allData.filter(r => r.status === 'present').length;
//       const absent = allData.filter(r => r.status === 'absent').length;
//       const halfDay = allData.filter(r => r.status === 'half-day').length;
//       const leave = allData.filter(r => r.status === 'leave' || r.status?.startsWith('leave-')).length;
//       const notMarked = allData.filter(r => r.status === 'Not Marked').length;
//       const total = allData.length;
      
//       setStats({
//         total,
//         present,
//         absent,
//         halfDay,
//         leave,
//         notMarked
//       });
//     } catch (error) {
//       console.error('Error fetching stats:', error);
//     }
//   }, [selectedDate]);

//   useEffect(() => {
//     if (isMounted) {
//       getattendance();
//     }
//     return () => (isMounted = false);
//   }, [selectedDate, first, rows, globalfilter, filterStatus]);

//   useEffect(() => {
//     if (isMounted) {
//       fetchStats();
//     }
//   }, [selectedDate]);

//   // Update pagination when page changes
//   useEffect(() => {
//     setFirst((currentPage - 1) * rowsPerPage);
//     setRows(rowsPerPage);
//   }, [currentPage, rowsPerPage]);

//   // Reset to page 1 when filters change
//   useEffect(() => {
//     setCurrentPage(1);
//   }, [globalfilter, filterStatus, selectedDate]);

//   const handleRowsPerPageChange = useCallback((rows) => {
//     setRowsPerPage(rows);
//     setCurrentPage(1);
//   }, []);

//   const handleExport = async () => {
//     try {
//       // Fetch all filtered data for export
//       const exportRes = await getAttendanceByDate({ 
//         selectedDate, 
//         first: 0, 
//         rows: 999999, 
//         globalfilter, 
//         filterStatus 
//       });
      
//       const exportData = exportRes?.resdata || [];
      
//       const headers = ['S.No', 'Employee ID', 'Employee Name', 'Email', 'Role', 'Date', 'Status', 'Marked At'];
//       const csvRows = [headers.join(',')];
      
//       exportData.forEach((record, index) => {
//         const emp = record.employeeId;
//         if (!emp) return;
        
//         const status = record.status === 'Not Marked' ? 'Not Marked' : formatStatusForDisplay(record.status);
        
//         const row = [
//           index + 1,
//           emp.Employee_ID || emp._id,
//           `"${emp.First_Name || ''} ${emp.Last_Name || ''}"`,
//           emp.Email || '',
//           emp.Role || '',
//           selectedDate,
//           status,
//           record.markedAt ? new Date(record.markedAt).toLocaleString() : '-'
//         ];
//         csvRows.push(row.join(','));
//       });

//       const csvContent = csvRows.join('\n');
//       const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
//       const url = window.URL.createObjectURL(blob);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = `Attendance_${selectedDate}.csv`;
//       document.body.appendChild(a);
//       a.click();
//       document.body.removeChild(a);
//       window.URL.revokeObjectURL(url);
      
//       toast.success('Attendance exported successfully');
//     } catch (err) {
//       console.error('Error exporting:', err);
//       toast.error('Error exporting data');
//     }
//   };

//   const handleRefresh = () => {
//     getattendance();
//     fetchStats();
//     toast.success('Data refreshed');
//   };

//   const handleMarkAttendance = async (employeeId, status) => {
//     setLoading(true);
//     try {
//       const attendancePayload = {
//         employeeId,
//         date: selectedDate,
//         status,
//         markedAt: new Date().toISOString()
//       };

//       await markAttendance(attendancePayload);
//       toast.success(`Attendance marked as ${formatStatusForDisplay(status)}`);
//       getattendance();
//       fetchStats();
//     } catch (error) {
//       console.error('Error marking attendance:', error);
//       toast.error('Failed to mark attendance. Please try again.');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const formatStatusForDisplay = (status) => {
//     if (status === 'Not Marked') {
//       return 'Not Marked';
//     }
//     if (status?.startsWith('leave-')) {
//       const leaveType = status.split('-')[1];
//       switch (leaveType) {
//         case 'lop': return 'LOP';
//         case 'sick': return 'Sick Leave';
//         case 'casual': return 'Casual Leave';
//         default: return 'Leave';
//       }
//     }
//     return status?.charAt(0).toUpperCase() + status?.slice(1).replace('-', ' ');
//   };

//   const handleViewHistory = (employeeId) => {
//     setSelectedEmployeeId(employeeId);
//     setHistoryModalVisible(true);
//   };

//   const handleCloseHistory = () => {
//     setHistoryModalVisible(false);
//     setSelectedEmployeeId(null);
//   };

//   const employees = tabledata.map(record => record.employeeId).filter(Boolean);
//   const startIndex = first;

//   return (
//     <>
//       <AttendanceTableHeader
//         title="Attendance Management"
//         description="Track and manage employee attendance records"
//         onRefresh={handleRefresh}
//         onExport={handleExport}
//         loading={loading}
//         selectedDate={selectedDate}
//         onDateChange={setSelectedDate}
//         searchValue={globalfilter}
//         onSearchChange={setGlobalfilter}
//         filterStatus={filterStatus}
//         onFilterChange={setFilterStatus}
//         stats={stats}
//       />

//       <AttendanceTable 
//         employees={employees}
//         attendanceData={attendanceData}
//         loading={loading}
//         onMarkAttendance={handleMarkAttendance}
//         onViewHistory={handleViewHistory}
//         selectedDate={selectedDate}
//         startIndex={startIndex}
//       />

//       <AttendanceHistoryModal
//         visible={historyModalVisible}
//         onClose={handleCloseHistory}
//         employeeId={selectedEmployeeId}
//         onFetchHistory={getEmployeeAttendanceHistory}
//       />

//       {totalLength > 0 && (
//         <Pagination
//           currentPage={currentPage}
//           totalItems={totalLength}
//           itemsPerPage={rowsPerPage}
//           onPageChange={setCurrentPage}
//           onItemsPerPageChange={handleRowsPerPageChange}
//           itemLabel="Employees"
//         />
//       )}
//     </>
//   );
// }

import React, { useCallback, useEffect, useState } from 'react';
import Pagination from '../shared/utils/Pagination';
import toast from 'react-hot-toast';
import AttendanceTableHeader from '../shared/components/Attendance/AttendanceTableHeader';
import AttendanceTable from '../shared/components/Attendance/AttendanceTable';
import AttendanceHistoryModal from '../shared/components/Attendance/AttendanceHistoryModal';
import ReportDownloadModal from '../shared/components/Attendance/ReportDownloadModal';
import { getAttendanceByDate, markAttendance, getEmployeeAttendanceHistory } from '../shared/services/apiattendance/apiattendance';
import CheckInRequestsPanel from '../v2/attendance/CheckInRequestsPanel';
import { useSocketEvent } from '../../shared/context/SocketContext';

export default function AttendancePage() {
  const [loading, setLoading] = useState(false);
  const [first, setFirst] = useState(0);
  const [rows, setRows] = useState(10);
  const [tabledata, setTabledata] = useState([]);
  const [attendanceData, setAttendanceData] = useState({});
  const [currentPage, setCurrentPage] = useState(1);
  const [globalfilter, setGlobalfilter] = useState('');
  const [filterStatus, setFilterStatus] = useState('all');
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalLength, setTotalLength] = useState(0);
  const [selectedDate, setSelectedDate] = useState(new Date().toLocaleDateString('en-CA'));
  const [stats, setStats] = useState({
    total: 0,
    present: 0,
    halfDay: 0,
    leave: 0,
    notMarked: 0
  });
  const [historyModalVisible, setHistoryModalVisible] = useState(false);
  const [reportModalVisible, setReportModalVisible] = useState(false);
  const [selectedEmployeeId, setSelectedEmployeeId] = useState(null);

  let isMounted = true;

  const getattendance = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getAttendanceByDate({ selectedDate, first, rows, globalfilter, filterStatus });
      setTabledata(res?.resdata || []);
      setTotalLength(res?.totallength || 0);
      
      const attendanceMap = {};
      if (res?.resdata && Array.isArray(res.resdata)) {
        res.resdata.forEach(record => {
          if (record.employeeId?._id) {
            attendanceMap[record.employeeId._id] = {
              ...record,
              status: record.status || 'Not Marked'
            };
          }
        });
      }
      setAttendanceData(attendanceMap);
    } catch (error) {
      console.error('Error fetching data:', error);
      setTabledata([]);
      setTotalLength(0);
      setAttendanceData({});
    } finally {
      setLoading(false);
    }
  }, [selectedDate, first, rows, globalfilter, filterStatus]);

  const fetchStats = useCallback(async () => {
    if (!selectedDate) return;
    
    try {
      const allDataRes = await getAttendanceByDate({ 
        selectedDate, 
        first: 0, 
        rows: 999999, 
        globalfilter: '', 
        filterStatus: 'all' 
      });
      
      const allData = allDataRes?.resdata || [];
      
      const present = allData.filter(r => r.status === 'present').length;
      const halfDay = allData.filter(r => r.status === 'half-day').length;
      const leave = allData.filter(r => r.status === 'leave' || r.status?.startsWith('leave-')).length;
      const notMarked = allData.filter(r => !r.status || r.status === 'Not Marked').length;
      const total = allData.length;
      
      setStats({
        total,
        present,
        halfDay,
        leave,
        notMarked
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  }, [selectedDate]);

  useEffect(() => {
    if (isMounted) {
      getattendance();
    }
    return () => (isMounted = false);
  }, [selectedDate, first, rows, globalfilter, filterStatus]);

  useEffect(() => {
    if (isMounted) {
      fetchStats();
    }
  }, [selectedDate]);

  useEffect(() => {
    setFirst((currentPage - 1) * rowsPerPage);
    setRows(rowsPerPage);
  }, [currentPage, rowsPerPage]);

  useEffect(() => {
    setCurrentPage(1);
  }, [globalfilter, filterStatus, selectedDate]);

  const handleRowsPerPageChange = useCallback((rows) => {
    setRowsPerPage(rows);
    setCurrentPage(1);
  }, []);

  // check-ins / check-outs from the web or the mobile app (and approved requests) show up here live
  useSocketEvent('hr:attendance', () => {
    getattendance();
    fetchStats();
  });

  const handleExport = () => {
    setReportModalVisible(true);
  };

  const handleRefresh = () => {
    getattendance();
    fetchStats();
    toast.success('Data refreshed');
  };

  const handleMarkAttendance = async (employeeId, status) => {
    setLoading(true);
    try {
      const attendancePayload = {
        employeeId,
        date: selectedDate,
        status,
        markedAt: new Date().toISOString()
      };

      await markAttendance(attendancePayload);
      toast.success(`Attendance marked as ${formatStatusForDisplay(status)}`);
      getattendance();
      fetchStats();
    } catch (error) {
      console.error('Error marking attendance:', error);
      toast.error('Failed to mark attendance. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const formatStatusForDisplay = (status) => {
    if (status === 'Not Marked') {
      return 'Not Marked';
    }
    if (status?.startsWith('leave-')) {
      const leaveType = status.split('-')[1];
      switch (leaveType) {
        case 'lop': return 'LOP';
        case 'sick': return 'Sick Leave';
        case 'casual': return 'Casual Leave';
        default: return 'Leave';
      }
    }
    return status?.charAt(0).toUpperCase() + status?.slice(1).replace('-', ' ');
  };

  const handleViewHistory = (employeeId) => {
    setSelectedEmployeeId(employeeId);
    setHistoryModalVisible(true);
  };

  const handleCloseHistory = () => {
    setHistoryModalVisible(false);
    setSelectedEmployeeId(null);
  };

  const handleCloseReportModal = () => {
    setReportModalVisible(false);
  };

  const employees = tabledata.map(record => record.employeeId).filter(Boolean);
  const startIndex = first;

  return (
    <>
      <AttendanceTableHeader
        title="Attendance Management"
        description="Track and manage employee attendance records"
        onRefresh={handleRefresh}
        onExport={handleExport}
        loading={loading}
        selectedDate={selectedDate}
        onDateChange={setSelectedDate}
        searchValue={globalfilter}
        onSearchChange={setGlobalfilter}
        filterStatus={filterStatus}
        onFilterChange={setFilterStatus}
        stats={stats}
      />

      <div className="mx-4 sm:mx-6 lg:mx-8 mt-6">
        <CheckInRequestsPanel scope="approve" onChange={() => { getattendance(); fetchStats(); }} />
      </div>

      <AttendanceTable 
        employees={employees}
        attendanceData={attendanceData}
        loading={loading}
        onMarkAttendance={handleMarkAttendance}
        onViewHistory={handleViewHistory}
        selectedDate={selectedDate}
        startIndex={startIndex}
      />

      <AttendanceHistoryModal
        visible={historyModalVisible}
        onClose={handleCloseHistory}
        employeeId={selectedEmployeeId}
        onFetchHistory={getEmployeeAttendanceHistory}
      />

      <ReportDownloadModal
        visible={reportModalVisible}
        onClose={handleCloseReportModal}
        currentFilters={{
          selectedDate,
          filterStatus,
          globalfilter
        }}
      />

      {totalLength > 0 && (
        <Pagination
          currentPage={currentPage}
          totalItems={totalLength}
          itemsPerPage={rowsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={handleRowsPerPageChange}
          itemLabel="Employees"
        />
      )}
    </>
  );
}