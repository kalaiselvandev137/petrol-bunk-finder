// import React, { useState } from 'react';
// import { RefreshCw, Download, X, Check, Calendar, Search, Filter, Users, UserCheck, UserX, Clock } from 'lucide-react';

// export default function AttendanceTableHeader({ 
//   title, 
//   description, 
//   onRefresh, 
//   onExport, 
//   loading,
//   selectedDate,
//   onDateChange,
//   searchValue,
//   onSearchChange,
//   filterStatus,
//   onFilterChange,
//   stats
// }) {
//   const [showExportConfirm, setShowExportConfirm] = useState(false);

//   const handleExportClick = () => {
//     setShowExportConfirm(true);
//   };

//   const handleConfirmExport = () => {
//     onExport();
//     setShowExportConfirm(false);
//   };

//   const handleCancelExport = () => {
//     setShowExportConfirm(false);
//   };

//   const filterOptions = [
//     { value: 'all', label: 'All', icon: Users, color: 'text-gray-600' },
//     { value: 'present', label: 'Present', icon: UserCheck, color: 'text-green-600' },
//     { value: 'absent', label: 'Absent', icon: UserX, color: 'text-red-600' },
//     { value: 'half-day', label: 'Half Day', icon: Clock, color: 'text-yellow-600' },
//     { value: 'leave', label: 'Leave', icon: UserX, color: 'text-blue-600' },
//     { value: 'not-marked', label: 'Not Marked', icon: Users, color: 'text-gray-400' }
//   ];

//   return (
//     <>
//       {/* HEADER */}
//       <div className="bg-white border-b border-gray-200 relative">
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
//           <div className="flex flex-col gap-6">
//             {/* Title and Actions */}
//             <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
//               <div>
//                 <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
//                 <p className="text-sm text-slate-500 mt-1">{description}</p>
//               </div>

//               <div className="flex gap-3">
//                 <button
//                   onClick={onRefresh}
//                   disabled={loading}
//                   className="group inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-all disabled:opacity-50 cursor-pointer hover:shadow-md"
//                 >
//                   <RefreshCw
//                     className={`w-4 h-4 mr-2 ${
//                       loading ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'
//                     }`}
//                   />
//                   Refresh
//                 </button>

//                 <button
//                   onClick={handleExportClick}
//                   className="inline-flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-all cursor-pointer hover:shadow-lg"
//                 >
//                   <Download className="w-4 h-4 mr-2" />
//                   Export
//                 </button>
//               </div>
//             </div>

//             {/* Statistics Cards */}
//             <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
//               <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
//                 <div className="flex items-center gap-2 mb-1">
//                   <Users className="w-4 h-4 text-blue-600" />
//                   <p className="text-xs font-medium text-blue-900">Total</p>
//                 </div>
//                 <p className="text-2xl font-bold text-blue-900">{stats?.total || 0}</p>
//               </div>

//               <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
//                 <div className="flex items-center gap-2 mb-1">
//                   <UserCheck className="w-4 h-4 text-green-600" />
//                   <p className="text-xs font-medium text-green-900">Present</p>
//                 </div>
//                 <p className="text-2xl font-bold text-green-900">{stats?.present || 0}</p>
//               </div>

//               <div className="bg-gradient-to-br from-red-50 to-red-100 rounded-lg p-4 border border-red-200">
//                 <div className="flex items-center gap-2 mb-1">
//                   <UserX className="w-4 h-4 text-red-600" />
//                   <p className="text-xs font-medium text-red-900">Absent</p>
//                 </div>
//                 <p className="text-2xl font-bold text-red-900">{stats?.absent || 0}</p>
//               </div>

//               <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg p-4 border border-yellow-200">
//                 <div className="flex items-center gap-2 mb-1">
//                   <Clock className="w-4 h-4 text-yellow-600" />
//                   <p className="text-xs font-medium text-yellow-900">Half Day</p>
//                 </div>
//                 <p className="text-2xl font-bold text-yellow-900">{stats?.halfDay || 0}</p>
//               </div>

//               <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
//                 <div className="flex items-center gap-2 mb-1">
//                   <UserX className="w-4 h-4 text-purple-600" />
//                   <p className="text-xs font-medium text-purple-900">Leave</p>
//                 </div>
//                 <p className="text-2xl font-bold text-purple-900">{stats?.leave || 0}</p>
//               </div>

//               <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-4 border border-gray-200">
//                 <div className="flex items-center gap-2 mb-1">
//                   <Users className="w-4 h-4 text-gray-600" />
//                   <p className="text-xs font-medium text-gray-900">Not Marked</p>
//                 </div>
//                 <p className="text-2xl font-bold text-gray-900">{stats?.notMarked || 0}</p>
//               </div>
//             </div>

//             {/* Filters */}
//             <div className="flex flex-col sm:flex-row gap-4">
//               {/* Date Picker */}
//               <div className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:border-blue-400 transition-colors">
//                 <Calendar className="w-4 h-4 text-gray-500" />
//                 <input
//                   type="date"
//                   value={selectedDate}
//                   onChange={(e) => onDateChange(e.target.value)}
//                   className="border-none focus:outline-none focus:ring-0 text-sm font-medium text-gray-700 bg-transparent cursor-pointer"
//                 />
//               </div>

//               {/* Search */}
//               <div className="flex-1 relative">
//                 <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
//                 <input
//                   type="text"
//                   placeholder="Search by name or employee ID..."
//                   value={searchValue}
//                   onChange={(e) => onSearchChange(e.target.value)}
//                   className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
//                 />
//               </div>

//               {/* Status Filter */}
//               <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
//                 {filterOptions.map((option) => {
//                   const Icon = option.icon;
//                   return (
//                     <button
//                       key={option.value}
//                       onClick={() => onFilterChange(option.value)}
//                       className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
//                         filterStatus === option.value
//                           ? 'bg-blue-600 text-white shadow-md'
//                           : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
//                       }`}
//                     >
//                       <Icon className={`w-4 h-4 ${filterStatus === option.value ? 'text-white' : option.color}`} />
//                       {option.label}
//                     </button>
//                   );
//                 })}
//               </div>
//             </div>
//           </div>
//         </div>
//       </div>

//       {/* EXPORT CONFIRM MODAL */}
//       {showExportConfirm && (
//         <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fadeIn">
//           <div className="bg-white rounded-xl shadow-2xl p-6 max-w-md w-full mx-4 animate-scaleIn">
//             <div className="flex items-start justify-between mb-4">
//               <div className="flex items-center gap-3">
//                 <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center">
//                   <Download className="w-5 h-5 text-slate-900" />
//                 </div>
//                 <div>
//                   <h3 className="text-lg font-semibold text-slate-900">Confirm Export</h3>
//                   <p className="text-sm text-slate-500 mt-1">
//                     Export attendance data for {selectedDate}?
//                   </p>
//                 </div>
//               </div>

//               <button
//                 onClick={handleCancelExport}
//                 className="text-gray-400 hover:text-gray-600 transition-colors"
//               >
//                 <X className="w-5 h-5" />
//               </button>
//             </div>

//             <div className="flex gap-3 mt-6">
//               <button
//                 onClick={handleCancelExport}
//                 className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-all hover:shadow-md"
//               >
//                 Cancel
//               </button>

//               <button
//                 onClick={handleConfirmExport}
//                 className="flex-1 px-4 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-all hover:shadow-lg inline-flex items-center justify-center gap-2"
//               >
//                 <Check className="w-4 h-4" />
//                 Confirm Export
//               </button>
//             </div>
//           </div>
//         </div>
//       )}
//     </>
//   );
// }

import React, { useState } from 'react';
import { RefreshCw, Download, X, Check, Calendar, Search, Filter, Users, UserCheck, UserX, Clock } from 'lucide-react';

export default function AttendanceTableHeader({ 
  title, 
  description, 
  onRefresh, 
  onExport, 
  loading,
  selectedDate,
  onDateChange,
  searchValue,
  onSearchChange,
  filterStatus,
  onFilterChange,
  stats
}) {
  // Remove the old export confirm modal code
  // const [showExportConfirm, setShowExportConfirm] = useState(false);

  const handleExportClick = () => {
    // Directly call onExport which will open the ReportDownloadModal
    onExport();
  };

  const filterOptions = [
    { value: 'all', label: 'All', icon: Users, color: 'text-gray-600' },
    { value: 'present', label: 'Present', icon: UserCheck, color: 'text-green-600' },
    { value: 'half-day', label: 'Half Day', icon: Clock, color: 'text-yellow-600' },
    { value: 'leave', label: 'Leave', icon: UserX, color: 'text-blue-600' },
    { value: 'not-marked', label: 'Not Marked', icon: Users, color: 'text-gray-400' }
  ];

  return (
    <>
      {/* HEADER */}
      <div className="bg-white border-b border-gray-200 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col gap-6">
            {/* Title and Actions */}
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div>
                <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
                <p className="text-sm text-slate-500 mt-1">{description}</p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={onRefresh}
                  disabled={loading}
                  className="group inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-all disabled:opacity-50 cursor-pointer hover:shadow-md"
                >
                  <RefreshCw
                    className={`w-4 h-4 mr-2 ${
                      loading ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'
                    }`}
                  />
                  Refresh
                </button>

                <button
                  onClick={handleExportClick}
                  className="inline-flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-all cursor-pointer hover:shadow-lg"
                >
                  <Download className="w-4 h-4 mr-2" />
                  Export
                </button>
              </div>
            </div>

            {/* Statistics Cards */}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
                <div className="flex items-center gap-2 mb-1">
                  <Users className="w-4 h-4 text-blue-600" />
                  <p className="text-xs font-medium text-blue-900">Total</p>
                </div>
                <p className="text-2xl font-bold text-blue-900">{stats?.total || 0}</p>
              </div>

              <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
                <div className="flex items-center gap-2 mb-1">
                  <UserCheck className="w-4 h-4 text-green-600" />
                  <p className="text-xs font-medium text-green-900">Present</p>
                </div>
                <p className="text-2xl font-bold text-green-900">{stats?.present || 0}</p>
              </div>

              <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 rounded-lg p-4 border border-yellow-200">
                <div className="flex items-center gap-2 mb-1">
                  <Clock className="w-4 h-4 text-yellow-600" />
                  <p className="text-xs font-medium text-yellow-900">Half Day</p>
                </div>
                <p className="text-2xl font-bold text-yellow-900">{stats?.halfDay || 0}</p>
              </div>

              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
                <div className="flex items-center gap-2 mb-1">
                  <UserX className="w-4 h-4 text-purple-600" />
                  <p className="text-xs font-medium text-purple-900">Leave</p>
                </div>
                <p className="text-2xl font-bold text-purple-900">{stats?.leave || 0}</p>
              </div>

              <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-4 border border-gray-200">
                <div className="flex items-center gap-2 mb-1">
                  <Users className="w-4 h-4 text-gray-600" />
                  <p className="text-xs font-medium text-gray-900">Not Marked</p>
                </div>
                <p className="text-2xl font-bold text-gray-900">{stats?.notMarked || 0}</p>
              </div>
            </div>

            {/* Filters */}
            <div className="flex flex-col sm:flex-row gap-4">
              {/* Date Picker */}
              <div className="flex items-center gap-2 px-4 py-2 bg-white border border-gray-300 rounded-lg hover:border-blue-400 transition-colors">
                <Calendar className="w-4 h-4 text-gray-500" />
                <input
                  type="date"
                  value={selectedDate}
                  onChange={(e) => onDateChange(e.target.value)}
                  className="border-none focus:outline-none focus:ring-0 text-sm font-medium text-gray-700 bg-transparent cursor-pointer"
                />
              </div>

              {/* Search */}
              <div className="flex-1 relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Search by name or employee ID..."
                  value={searchValue}
                  onChange={(e) => onSearchChange(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
                />
              </div>

              {/* Status Filter */}
              <div className="flex items-center gap-2 overflow-x-auto pb-2 sm:pb-0">
                {filterOptions.map((option) => {
                  const Icon = option.icon;
                  return (
                    <button
                      key={option.value}
                      onClick={() => onFilterChange(option.value)}
                      className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-all whitespace-nowrap ${
                        filterStatus === option.value
                          ? 'bg-blue-600 text-white shadow-md'
                          : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50'
                      }`}
                    >
                      <Icon className={`w-4 h-4 ${filterStatus === option.value ? 'text-white' : option.color}`} />
                      {option.label}
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* OLD EXPORT CONFIRM MODAL REMOVED - Now using ReportDownloadModal from AttendancePage */}
    </>
  );
}