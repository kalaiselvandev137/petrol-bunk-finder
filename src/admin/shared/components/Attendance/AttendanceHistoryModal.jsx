import React, { useState, useEffect } from 'react';
import { X, User, Calendar, TrendingUp, CheckCircle, XCircle, Clock, Briefcase } from 'lucide-react';
import apiendpoint from '../../../../shared/services/apiendpoint/apiendpoint';

export default function AttendanceHistoryModal({ 
  visible, 
  onClose, 
  employeeId,
  onFetchHistory 
}) {
  const [loading, setLoading] = useState(false);
  const [historyData, setHistoryData] = useState(null);
  const [dateRange, setDateRange] = useState('30'); // Default 30 days
  const [customStartDate, setCustomStartDate] = useState('');
  const [customEndDate, setCustomEndDate] = useState('');

  useEffect(() => {
    if (visible && employeeId) {
      fetchHistory();
    }
  }, [visible, employeeId, dateRange]);

  const fetchHistory = async () => {
    setLoading(true);
    try {
      let startDate, endDate;
      endDate = new Date().toISOString().split('T')[0];

      if (dateRange === 'custom') {
        startDate = customStartDate;
        endDate = customEndDate;
      } else {
        const days = parseInt(dateRange);
        const start = new Date();
        start.setDate(start.getDate() - days);
        startDate = start.toISOString().split('T')[0];
      }

      const data = await onFetchHistory(employeeId, startDate, endDate);
      setHistoryData(data);
    } catch (error) {
      console.error('Error fetching history:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleCustomDateSearch = () => {
    if (customStartDate && customEndDate) {
      fetchHistory();
    }
  };

  if (!visible) return null;

  const employee = historyData?.employee;
  const stats = historyData?.stats;
  const records = historyData?.records || [];

  const getStatusBadge = (status) => {
    if (status?.startsWith('leave-')) {
      const leaveType = status.split('-')[1];
      switch (leaveType) {
        case 'lop': return { class: 'bg-blue-100 text-blue-800 border-blue-200', label: 'LOP' };
        case 'sick': return { class: 'bg-orange-100 text-orange-800 border-orange-200', label: 'Sick Leave' };
        case 'casual': return { class: 'bg-teal-100 text-teal-800 border-teal-200', label: 'Casual Leave' };
        default: return { class: 'bg-blue-100 text-blue-800 border-blue-200', label: 'Leave' };
      }
    }

    switch (status) {
      case 'present': return { class: 'bg-green-100 text-green-800 border-green-200', label: 'Present' };
      case 'half-day': return { class: 'bg-yellow-100 text-yellow-800 border-yellow-200', label: 'Half Day' };
      case 'leave': return { class: 'bg-blue-100 text-blue-800 border-blue-200', label: 'Leave' };
      default: return { class: 'bg-gray-100 text-gray-600 border-gray-200', label: 'Not Marked' };
    }
  };

  const fmtTime = (d) => (d ? new Date(d).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' }) : '—');

  const formatDate = (dateStr) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString('en-US', { 
      weekday: 'short', 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl w-full max-w-4xl max-h-[90vh] overflow-hidden flex flex-col">
        {/* Header */}
        <div className="bg-gradient-to-r from-slate-900 to-slate-700 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            {employee?.Image && employee.Image.length > 0 ? (
              <img
                src={`${apiendpoint()}/${employee.Image[0]}`}
                alt={employee.First_Name}
                className="w-14 h-14 rounded-full object-cover border-2 border-white"
                onError={(e) => {
                  e.target.style.display = 'none';
                }}
              />
            ) : (
              <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center border-2 border-white">
                <span className="text-blue-600 text-xl font-semibold">
                  {employee?.First_Name?.charAt(0) || 'U'}
                </span>
              </div>
            )}
            <div className="text-white">
              <h2 className="text-xl font-bold">
                {employee?.First_Name} {employee?.Last_Name}
              </h2>
              <p className="text-sm text-slate-300">{employee?.Role} • {employee?.Employee_ID}</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-white/20 p-2 rounded-lg transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Date Range Selector */}
        <div className="px-6 py-4 bg-gray-50 border-b border-gray-200">
          <div className="flex flex-wrap gap-3 items-center">
            <label className="text-sm font-medium text-gray-700">Date Range:</label>
            <select
              value={dateRange}
              onChange={(e) => setDateRange(e.target.value)}
              className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="7">Last 7 Days</option>
              <option value="30">Last 30 Days</option>
              <option value="90">Last 3 Months</option>
              <option value="180">Last 6 Months</option>
              <option value="365">Last Year</option>
              <option value="custom">Custom Range</option>
            </select>

            {dateRange === 'custom' && (
              <>
                <input
                  type="date"
                  value={customStartDate}
                  onChange={(e) => setCustomStartDate(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                />
                <span className="text-gray-500">to</span>
                <input
                  type="date"
                  value={customEndDate}
                  onChange={(e) => setCustomEndDate(e.target.value)}
                  className="px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-500"
                />
                <button
                  onClick={handleCustomDateSearch}
                  className="px-4 py-2 bg-slate-900 text-white rounded-lg text-sm hover:bg-slate-800 transition-colors"
                >
                  Apply
                </button>
              </>
            )}
          </div>
        </div>

        {/* Statistics Cards */}
        {stats && (
          <div className="px-6 py-4 bg-white border-b border-gray-200">
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-3">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-3 border border-blue-200">
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="w-4 h-4 text-blue-600" />
                  <p className="text-xs font-medium text-blue-900">Total</p>
                </div>
                <p className="text-xl font-bold text-blue-900">{stats.total}</p>
              </div>

              <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-3 border border-green-200">
                <div className="flex items-center gap-2 mb-1">
                  <CheckCircle className="w-4 h-4 text-green-600" />
                  <p className="text-xs font-medium text-green-900">Present</p>
                </div>
                <p className="text-xl font-bold text-green-900">{stats.present}</p>
              </div>

              <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg p-3 border border-yellow-200">
                <div className="flex items-center gap-2 mb-1">
                  <Clock className="w-4 h-4 text-yellow-600" />
                  <p className="text-xs font-medium text-yellow-900">Half Day</p>
                </div>
                <p className="text-xl font-bold text-yellow-900">{stats.halfDay}</p>
              </div>

              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-3 border border-purple-200">
                <div className="flex items-center gap-2 mb-1">
                  <Briefcase className="w-4 h-4 text-purple-600" />
                  <p className="text-xs font-medium text-purple-900">Leave</p>
                </div>
                <p className="text-xl font-bold text-purple-900">{stats.leave}</p>
              </div>

              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-3 border border-blue-200">
                <div className="flex items-center gap-2 mb-1">
                  <TrendingUp className="w-4 h-4 text-blue-600" />
                  <p className="text-xs font-medium text-blue-900">LOP</p>
                </div>
                <p className="text-xl font-bold text-blue-900">{stats.lop}</p>
              </div>

              <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-lg p-3 border border-orange-200">
                <div className="flex items-center gap-2 mb-1">
                  <User className="w-4 h-4 text-orange-600" />
                  <p className="text-xs font-medium text-orange-900">Sick</p>
                </div>
                <p className="text-xl font-bold text-orange-900">{stats.sickLeave}</p>
              </div>

              <div className="bg-gradient-to-br from-teal-50 to-teal-100 rounded-lg p-3 border border-teal-200">
                <div className="flex items-center gap-2 mb-1">
                  <Calendar className="w-4 h-4 text-teal-600" />
                  <p className="text-xs font-medium text-teal-900">Casual</p>
                </div>
                <p className="text-xl font-bold text-teal-900">{stats.casualLeave}</p>
              </div>
            </div>
          </div>
        )}

        {/* Records List */}
        <div className="flex-1 overflow-y-auto px-6 py-4">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-slate-900"></div>
            </div>
          ) : records.length === 0 ? (
            <div className="text-center py-12">
              <Calendar className="w-16 h-16 text-gray-300 mx-auto mb-4" />
              <p className="text-gray-500 text-lg">No attendance records found</p>
            </div>
          ) : (
            <div className="space-y-3">
              {records.map((record) => {
                const statusInfo = getStatusBadge(record.status);
                return (
                  <div
                    key={record._id}
                    className="bg-white border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-4">
                        <div className="text-center">
                          <p className="text-2xl font-bold text-slate-900">
                            {new Date(record.date).getDate()}
                          </p>
                          <p className="text-xs text-gray-500">
                            {new Date(record.date).toLocaleDateString('en-US', { month: 'short' })}
                          </p>
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{formatDate(record.date)}</p>
                          {/* <p className="text-xs text-gray-500 mt-1">
                            Marked at: {new Date(record.markedAt).toLocaleString()}
                          </p> */}
                          {/* {record.notes && (
                            <p className="text-xs text-gray-600 mt-1 italic">{record.notes}</p>
                          )} */}
                        </div>
                      </div>
                      <div className="flex items-center gap-4">
                        {(record.checkInAt || record.checkOutAt) && (
                          <div className="hidden sm:flex items-center gap-3 text-xs text-gray-600">
                            <span>In <b className="text-gray-900">{fmtTime(record.checkInAt)}</b></span>
                            <span>Out <b className="text-gray-900">{fmtTime(record.checkOutAt)}</b></span>
                            {record.workMinutes ? <span>{Math.floor(record.workMinutes / 60)}h {record.workMinutes % 60}m</span> : null}
                          </div>
                        )}
                        <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${statusInfo.class}`}>
                          {statusInfo.label}
                        </span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200 flex justify-end">
          <button
            onClick={onClose}
            className="px-6 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}