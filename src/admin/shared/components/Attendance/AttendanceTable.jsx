import React, { useState, useRef, useEffect } from 'react';
import { User, Check, Clock, MinusCircle, ChevronDown, Eye } from 'lucide-react';
import apiendpoint from '../../../../shared/services/apiendpoint/apiendpoint';

const formatTime = (date) => {
  if (!date) return '-';
  try {
    const dateObj = date.$date ? new Date(date.$date) : new Date(date);
    return dateObj.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit'
    });
  } catch (error) {
    return '-';
  }
};

const fmtMins = (n) => (n ? `${Math.floor(n / 60)}h ${String(n % 60).padStart(2, '0')}m` : '-');

// where the times came from: web / mobile app check-in, HR by hand, or an approved request
const sourceTag = (a) => {
  if (!a?.checkInAt && !a?.checkOutAt) return a?.status && a.status !== 'Not Marked' ? { label: 'Manual', cls: 'bg-gray-100 text-gray-600 border-gray-200' } : null;
  if (a.source === 'self') return { label: 'Mobile', cls: 'bg-indigo-50 text-indigo-700 border-indigo-200' };
  if (a.source === 'web') return { label: 'Web', cls: 'bg-sky-50 text-sky-700 border-sky-200' };
  return { label: 'Manual', cls: 'bg-gray-100 text-gray-600 border-gray-200' };
};

// Leave Type Dropdown Component
function LeaveDropdown({ employeeId, onMarkAttendance, position = 'desktop' }) {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef(null);

  const leaveTypes = [
    { value: 'leave-lop', label: 'LOP (Loss of Pay)', color: 'blue' },
    { value: 'leave-sick', label: 'Sick Leave', color: 'orange' },
    { value: 'leave-casual', label: 'Casual Leave', color: 'teal' }
  ];

  useEffect(() => {
    function handleClickOutside(event) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    }

    if (isOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [isOpen]);

  const handleLeaveSelect = (leaveType) => {
    onMarkAttendance(employeeId, leaveType);
    setIsOpen(false);
  };

  if (position === 'mobile') {
    return (
      <div className="relative" ref={dropdownRef}>
        <button
          onClick={() => setIsOpen(!isOpen)}
          className="w-full flex flex-col items-center justify-center py-3 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors border border-blue-200"
        >
          <span className="text-lg font-bold mb-1">L</span>
          <span className="text-xs font-medium">Leave</span>
          <ChevronDown className="w-3 h-3 mt-1" />
        </button>
        
        {isOpen && (
          <div className="absolute bottom-full left-0 right-0 mb-2 bg-white rounded-lg shadow-lg border border-gray-200 overflow-hidden z-20">
            {leaveTypes.map((leave) => (
              <button
                key={leave.value}
                onClick={() => handleLeaveSelect(leave.value)}
                className="w-full px-3 py-2 text-left text-sm hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0"
              >
                <span className="font-medium text-gray-900">{leave.label}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="p-2 bg-blue-100 text-blue-700 rounded-lg hover:bg-blue-200 transition-colors group relative flex items-center gap-1 text-xs font-bold"
        title="Mark Leave"
      >
        L
        <ChevronDown className="w-3 h-3" />
        <span className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
          Leave
        </span>
      </button>
      
      {isOpen && (
        <div className="absolute top-full right-0 mt-2 w-48 bg-white rounded-lg shadow-xl border border-gray-200 overflow-hidden z-20">
          {leaveTypes.map((leave) => (
            <button
              key={leave.value}
              onClick={() => handleLeaveSelect(leave.value)}
              className="w-full px-4 py-2 text-left text-sm hover:bg-gray-50 transition-colors border-b border-gray-100 last:border-b-0"
            >
              <span className="font-medium text-gray-900">{leave.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function AttendanceTable({ employees = [], attendanceData = {}, loading = false, onMarkAttendance = () => {}, selectedDate,onViewHistory, startIndex = 0
}) {
  if (!employees || employees.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center mx-4 sm:mx-6 lg:mx-8 my-6">
        <div className="max-w-sm mx-auto">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <User className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No employees found</h3>
          <p className="text-slate-500 text-sm">Try adjusting your search or filters</p>
        </div>
      </div>
    );
  }

  const getStatusBadge = (status) => {
    // Handle different leave types
    if (status?.startsWith('leave-')) {
      const leaveType = status.split('-')[1];
      switch (leaveType) {
        case 'lop':
          return 'bg-blue-100 text-blue-800 border-blue-200';
        case 'sick':
          return 'bg-orange-100 text-orange-800 border-orange-200';
        case 'casual':
          return 'bg-teal-100 text-teal-800 border-teal-200';
        default:
          return 'bg-blue-100 text-blue-800 border-blue-200';
      }
    }

    switch (status) {
      case 'present':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'half-day':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'leave':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      default:
        return 'bg-gray-100 text-gray-600 border-gray-200';
    }
  };

  const formatStatus = (status) => {
    if (status?.startsWith('leave-')) {
      const leaveType = status.split('-')[1];
      switch (leaveType) {
        case 'lop':
          return 'LOP';
        case 'sick':
          return 'Sick Leave';
        case 'casual':
          return 'Casual Leave';
        default:
          return 'Leave';
      }
    }
    return status?.charAt(0).toUpperCase() + status?.slice(1).replace('-', ' ');
  };

  return (
    <>
      {/* Desktop Table View */}
      <div className="hidden lg:block bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden relative mx-4 sm:mx-6 lg:mx-8 my-6">
        {loading && (
          <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-6 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">S.No</span>
                </th>
                <th className="px-6 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Image</span>
                </th>
                <th className="px-6 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Employee Name</span>
                </th>
                <th className="px-6 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Role</span>
                </th>
                <th className="px-6 py-4 text-center">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Status</span>
                </th>
                <th className="px-4 py-4 text-center">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Check In</span>
                </th>
                <th className="px-4 py-4 text-center">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Check Out</span>
                </th>
                <th className="px-4 py-4 text-center">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Hours</span>
                </th>
                <th className="px-6 py-4 text-center">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {employees.map((employee, index) => {
                const attendance = attendanceData[employee._id];
                
                return (
                  <tr key={employee._id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <span className="text-sm font-semibold text-slate-900">
                        {startIndex + index + 1}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <div className="flex items-center">
                        {employee.Image && employee.Image.length > 0 ? (
                          <img
                            src={`${apiendpoint()}/${employee.Image[0]}`}
                            alt={employee.First_Name}
                            className="w-10 h-10 rounded-full object-cover border-2 border-gray-200"
                            onError={(e) => {
                              e.target.onerror = null;
                              e.target.src = '';
                              e.target.style.display = 'none';
                              e.target.parentElement.innerHTML = `
                                <div class="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                                  <span class="text-blue-600 text-sm font-semibold">${employee.First_Name?.charAt(0) || 'U'}</span>
                                </div>
                              `;
                            }}
                          />
                        ) : (
                          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                            <span className="text-blue-600 text-sm font-semibold">
                              {employee.First_Name?.charAt(0) || 'U'}
                            </span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div>
                        <p className="text-sm font-semibold text-slate-900">
                          {employee.First_Name} {employee.Last_Name}
                        </p>
                        <p className="text-xs text-slate-500">{employee.Email}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                        {employee.Role === "Sales_Man" ? "Sales Man" : employee.Role}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-center">
                      {attendance ? (
                        <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-semibold border ${getStatusBadge(attendance.status)}`}>
                          {formatStatus(attendance.status)}
                        </span>
                      ) : (
                        <span className="text-gray-400 text-sm">Not Marked</span>
                      )}
                      {attendance?.requestPending && (
                        <div className="mt-1 text-[11px] font-medium text-amber-700" title={`Forgot to check out on ${attendance.requestPending.PrevDate}`}>
                          Waiting for approval
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <div className="text-sm font-medium text-gray-900">{formatTime(attendance?.checkInAt)}</div>
                      {attendance?.late && <div className="text-[11px] text-rose-600">{attendance.lateMinutes} min late</div>}
                      {attendance?.checkInViaRequest && <div className="text-[11px] text-amber-600">approved request</div>}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <div className="text-sm font-medium text-gray-900">{formatTime(attendance?.checkOutAt)}</div>
                      {attendance?.checkOutViaRequest && <div className="text-[11px] text-amber-600">approved request</div>}
                    </td>
                    <td className="px-4 py-4 text-center">
                      <div className="text-sm text-gray-700">{fmtMins(attendance?.workMinutes)}</div>
                      {sourceTag(attendance) && (
                        <span className={`inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-semibold border ${sourceTag(attendance).cls}`}>{sourceTag(attendance).label}</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-2">
                        <button
                          onClick={() => onMarkAttendance(employee._id, 'present')}
                          disabled={loading}
                          className="p-2 bg-green-100 text-green-700 rounded-lg hover:bg-green-200 transition-colors group relative disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Mark Present"
                        >
                          <Check className="w-4 h-4" />
                          <span className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                            Present
                          </span>
                        </button>
                        <button
                          onClick={() => onMarkAttendance(employee._id, 'half-day')}
                          disabled={loading}
                          className="p-2 bg-yellow-100 text-yellow-700 rounded-lg hover:bg-yellow-200 transition-colors group relative disabled:opacity-50 disabled:cursor-not-allowed"
                          title="Mark Half Day"
                        >
                          <MinusCircle className="w-4 h-4" />
                          <span className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
                            Half Day
                          </span>
                        </button>
               
                        <LeaveDropdown 
                          employeeId={employee._id} 
                          onMarkAttendance={onMarkAttendance}
                          position="desktop"
                        />
                                 <button
  onClick={() => onViewHistory(employee._id)}
  className="p-2 bg-purple-100 text-purple-700 rounded-lg hover:bg-purple-200 transition-colors group relative"
  title="View History"
>
  <Eye className="w-4 h-4" />
  <span className="absolute -top-8 left-1/2 transform -translate-x-1/2 bg-gray-900 text-white text-xs px-2 py-1 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap pointer-events-none">
    History
  </span>
</button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Mobile Card View */}
      <div className="lg:hidden space-y-4 mx-4 my-6">
        {employees.map((employee, index) => {
          const attendance = attendanceData[employee._id];
          
          return (
            <div key={employee._id} className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden">
              <div className="p-4 bg-gray-50 border-b border-gray-200">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    {employee.Image && employee.Image.length > 0 ? (
                      <img
                        src={`${apiendpoint()}/${employee.Image[0]}`}
                        alt={employee.First_Name}
                        className="w-10 h-10 rounded-full object-cover border-2 border-gray-200"
                        onError={(e) => {
                          e.target.style.display = 'none';
                        }}
                      />
                    ) : (
                      <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                        <span className="text-blue-600 text-sm font-semibold">
                          {employee.First_Name?.charAt(0) || 'U'}
                        </span>
                      </div>
                    )}
                    <div>
                      <p className="text-sm font-semibold text-slate-900">
                        {employee.First_Name} {employee.Last_Name}
                      </p>
                      <p className="text-xs text-slate-500">{employee.Email}</p>
                    </div>
                  </div>
                  {attendance && (
                    <span className={`inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold border ${getStatusBadge(attendance.status)}`}>
                      {formatStatus(attendance.status)}
                    </span>
                  )}
                </div>
              </div>
              
              <div className="p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs text-slate-500 mb-1">Role</p>
                    <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-semibold bg-purple-50 text-purple-700 border border-purple-200">
                      {employee.Role === "Sales_Man" ? "Sales Man" : employee.Role}
                    </span>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-1">In / Out</p>
                    <div className="flex items-center gap-1 text-sm text-gray-900 font-medium">
                      <Clock className="w-4 h-4 text-gray-500" />
                      {formatTime(attendance?.checkInAt)} – {formatTime(attendance?.checkOutAt)}
                    </div>
                    {attendance?.requestPending && <p className="text-[11px] text-amber-700 mt-1">Waiting for approval</p>}
                  </div>
                </div>
                
                <div className="pt-3 border-t border-gray-100">
                  <p className="text-xs text-slate-500 mb-2">Mark Attendance</p>
                  <div className="grid grid-cols-4 gap-2">
                    <button
                      onClick={() => onMarkAttendance(employee._id, 'present')}
                      disabled={loading}
                      className="flex flex-col items-center justify-center py-3 bg-green-50 text-green-700 rounded-lg hover:bg-green-100 transition-colors border border-green-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <Check className="w-5 h-5 mb-1" />
                      <span className="text-xs font-medium">Present</span>
                    </button>
                    <button
                      onClick={() => onMarkAttendance(employee._id, 'half-day')}
                      disabled={loading}
                      className="flex flex-col items-center justify-center py-3 bg-yellow-50 text-yellow-700 rounded-lg hover:bg-yellow-100 transition-colors border border-yellow-200 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      <MinusCircle className="w-5 h-5 mb-1" />
                      <span className="text-xs font-medium">Half</span>
                    </button>
                    <LeaveDropdown 
                      employeeId={employee._id} 
                      onMarkAttendance={onMarkAttendance}
                      position="mobile"
                      />
                      <button
  onClick={() => onViewHistory(employee._id)}
  className="flex flex-col items-center justify-center py-3 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-colors border border-purple-200"
>
  <Eye className="w-5 h-5 mb-1" />
  <span className="text-xs font-medium">History</span>
</button>
              </div>
            </div>
          </div>
        </div>
      );
    })}
  </div>
</>
);
}