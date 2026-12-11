import React, { useState } from 'react';
import { X, Download, Calendar, FileText, User, Filter } from 'lucide-react';
import toast from 'react-hot-toast';
import { getFilteredReportData } from '../../services/apiattendance/apiattendance';


export default function ReportDownloadModal({ visible, onClose, currentFilters }) {
  const [loading, setLoading] = useState(false);
  const [reportType, setReportType] = useState('daily'); // 'daily', 'monthly', 'employee', 'date-range'
  const [selectedDate, setSelectedDate] = useState(currentFilters?.selectedDate || new Date().toISOString().split('T')[0]);
  const [year, setYear] = useState(new Date().getFullYear().toString());
  const [month, setMonth] = useState((new Date().getMonth() + 1).toString().padStart(2, '0'));
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [employeeId, setEmployeeId] = useState('');
  const [filterStatus, setFilterStatus] = useState(currentFilters?.filterStatus || 'all');
  const [searchTerm, setSearchTerm] = useState(currentFilters?.globalfilter || '');

  if (!visible) return null;

  const formatStatusForDisplay = (status) => {
    if (!status || status === 'Not Marked') return 'Not Marked';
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

  const handleDownload = async () => {
    setLoading(true);
    try {
      // Build params based on report type
      const params = {
        reportType,
        filterStatus,
        globalfilter: searchTerm
      };

      if (reportType === 'daily') {
        params.selectedDate = selectedDate;
      } else if (reportType === 'monthly') {
        params.year = year;
        params.month = month;
      } else if (reportType === 'date-range') {
        if (!startDate || !endDate) {
          toast.error('Please select both start and end dates');
          setLoading(false);
          return;
        }
        params.startDate = startDate;
        params.endDate = endDate;
      } else if (reportType === 'employee') {
        if (!employeeId) {
          toast.error('Please enter employee ID');
          setLoading(false);
          return;
        }
        params.employeeId = employeeId;
        if (startDate && endDate) {
          params.startDate = startDate;
          params.endDate = endDate;
        }
      }

      // Fetch report data
      const reportData = await getFilteredReportData(params);
      
      if (!reportData.data || reportData.data.length === 0) {
        toast.error('No data found for the selected filters');
        setLoading(false);
        return;
      }

      // Generate CSV
      const headers = ['S.No', 'Date', 'Employee ID', 'Employee Name', 'Role', 'Department', 'Status', 'Check In', 'Check Out', 'Hours', 'Marked At'];
      const clock = (d) => (d ? new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '-');
      const csvRows = [headers.join(',')];
      
      reportData.data.forEach((record, index) => {
        const status = formatStatusForDisplay(record.status);
        const markedAt = record.markedAt ? new Date(record.markedAt).toLocaleString() : '-';
        
        const row = [
          index + 1,
          record.date,
          `"${record.employeeId || ''}"`,
          `"${record.employeeName || ''}"`,
          `"${record.role || ''}"`,
          `"${record.department || ''}"`,
          status,
          clock(record.checkInAt),
          clock(record.checkOutAt),
          record.workMinutes ? `${Math.floor(record.workMinutes / 60)}h ${record.workMinutes % 60}m` : '-',
          markedAt
        ];
        csvRows.push(row.join(','));
      });

      // Add summary statistics
      csvRows.push('');
      csvRows.push('SUMMARY STATISTICS');
      csvRows.push(`Total Records,${reportData.stats.totalRecords}`);
      csvRows.push(`Present,${reportData.stats.present}`);
      csvRows.push(`Half Day,${reportData.stats.halfDay}`);
      csvRows.push(`Leave,${reportData.stats.leave}`);
      csvRows.push(`LOP,${reportData.stats.lop}`);
      csvRows.push(`Sick Leave,${reportData.stats.sickLeave}`);
      csvRows.push(`Casual Leave,${reportData.stats.casualLeave}`);
      csvRows.push(`Not Marked,${reportData.stats.notMarked}`);

      const csvContent = csvRows.join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      
      // Generate filename based on report type
      let filename = 'Attendance_Report_';
      if (reportType === 'daily') {
        filename += `Daily_${selectedDate}`;
      } else if (reportType === 'monthly') {
        filename += `Monthly_${year}_${month}`;
      } else if (reportType === 'date-range') {
        filename += `${startDate}_to_${endDate}`;
      } else if (reportType === 'employee') {
        filename += `Employee_${employeeId}`;
      }
      if (filterStatus !== 'all') {
        filename += `_${filterStatus}`;
      }
      filename += '.csv';
      
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
      
      toast.success('Report downloaded successfully');
      onClose();
    } catch (error) {
      console.error('Error downloading report:', error);
      toast.error('Failed to download report');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-700 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-white/20 rounded-lg flex items-center justify-center">
              <Download className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-white">Download Attendance Report</h2>
              <p className="text-sm text-slate-300">Configure and export attendance data</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-white/20 p-2 rounded-lg transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Content */}
        <div className="flex-1 overflow-y-auto px-6 py-6 space-y-6">
          {/* Report Type Selection */}
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-3">Report Type</label>
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => setReportType('daily')}
                className={`flex items-center gap-3 p-4 rounded-lg border-2 transition-all ${
                  reportType === 'daily'
                    ? 'border-blue-600 bg-blue-50 text-blue-900'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <Calendar className="w-5 h-5" />
                <span className="font-medium">Daily Report</span>
              </button>
              
              <button
                onClick={() => setReportType('monthly')}
                className={`flex items-center gap-3 p-4 rounded-lg border-2 transition-all ${
                  reportType === 'monthly'
                    ? 'border-blue-600 bg-blue-50 text-blue-900'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <FileText className="w-5 h-5" />
                <span className="font-medium">Monthly Report</span>
              </button>
              
              <button
                onClick={() => setReportType('date-range')}
                className={`flex items-center gap-3 p-4 rounded-lg border-2 transition-all ${
                  reportType === 'date-range'
                    ? 'border-blue-600 bg-blue-50 text-blue-900'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <Calendar className="w-5 h-5" />
                <span className="font-medium">Date Range</span>
              </button>
              
              <button
                onClick={() => setReportType('employee')}
                className={`flex items-center gap-3 p-4 rounded-lg border-2 transition-all ${
                  reportType === 'employee'
                    ? 'border-blue-600 bg-blue-50 text-blue-900'
                    : 'border-gray-200 bg-white hover:border-gray-300'
                }`}
              >
                <User className="w-5 h-5" />
                <span className="font-medium">Employee Report</span>
              </button>
            </div>
          </div>

          {/* Date/Period Selection */}
          <div className="space-y-4">
            {reportType === 'daily' && (
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">Select Date</label>
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            )}

            {reportType === 'monthly' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Year</label>
                  <select
                    value={year}
                    onChange={(e) => setYear(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {Array.from({ length: 5 }, (_, i) => new Date().getFullYear() - i).map(y => (
                      <option key={y} value={y}>{y}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Month</label>
                  <select
                    value={month}
                    onChange={(e) => setMonth(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {Array.from({ length: 12 }, (_, i) => i + 1).map(m => (
                      <option key={m} value={m.toString().padStart(2, '0')}>
                        {new Date(2000, m - 1).toLocaleString('default', { month: 'long' })}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}

            {reportType === 'date-range' && (
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Start Date</label>
                  <input
                    type="date"
                    value={startDate}
                    onChange={(e) => setStartDate(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">End Date</label>
                  <input
                    type="date"
                    value={endDate}
                    onChange={(e) => setEndDate(e.target.value)}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>
            )}

            {reportType === 'employee' && (
              <>
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">Employee ID</label>
                  <input
                    type="text"
                    value={employeeId}
                    onChange={(e) => setEmployeeId(e.target.value)}
                    placeholder="Enter Employee ID or MongoDB ObjectId"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">Start Date (Optional)</label>
                    <input
                      type="date"
                      value={startDate}
                      onChange={(e) => setStartDate(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">End Date (Optional)</label>
                    <input
                      type="date"
                      value={endDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>
              </>
            )}
          </div>

          {/* Filters */}
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Status Filter</label>
              <select
                value={filterStatus}
                onChange={(e) => setFilterStatus(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">All Status</option>
                <option value="present">Present Only</option>
                <option value="half-day">Half Day Only</option>
                <option value="leave">All Leaves</option>
                <option value="not-marked">Not Marked Only</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">Search Filter (Optional)</label>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search by name, employee ID, email, or role..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-6 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-50 transition-colors"
          >
            Cancel
          </button>
          <button
            onClick={handleDownload}
            disabled={loading}
            className="px-6 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors inline-flex items-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Generating...
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                Download Report
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}