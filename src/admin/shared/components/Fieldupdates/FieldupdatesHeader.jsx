// import React, { useState } from 'react';
// import { RefreshCw, Download, X, Check, UserPlus, Calendar, Search } from 'lucide-react';
// import { getuserdetails } from '../../../../shared/services/Token/token';

// export default function FieldupdatesHeader({ 
//   title, 
//   description, 
//   onRefresh, 
//   onExport, 
//   newform, 
//   loading, 
//   add_title,
//   searchValue,
//   onSearchChange,
//   selectedDate,
//   onDateChange
// }) {
//   const [showExportConfirm, setShowExportConfirm] = useState(false);
//   const userRole = getuserdetails()?.Role || '';
//   const isAdmin = userRole === 'Admin';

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

//   return (
//     <>
//       {/* HEADER */}
//       <div className="bg-white border-b border-gray-200 relative">
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
//           <div className="flex flex-col gap-4">
//             {/* Title and Action Buttons */}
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

               
//                   <>
//                     <button
//                       onClick={handleExportClick}
//                       className="inline-flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-all cursor-pointer hover:shadow-lg"
//                     >
//                       <Download className="w-4 h-4 mr-2" />
//                       Export
//                     </button>

//                     <button
//                       onClick={newform}
//                       className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-all cursor-pointer hover:shadow-lg"
//                     >
//                       <UserPlus className="w-4 h-4 mr-2" />
//                       Add {add_title}
//                     </button>
//                   </>
             
//               </div>
//             </div>

//             {/* Search and Date Filter */}
          
//               <div className="flex flex-col sm:flex-row gap-3">
//                 {/* Search Input */}
//                 <div className="relative flex-1">
//                   <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
//                   <input
//                     type="text"
//                     placeholder="Search by employee name, location, or dealer..."
//                     value={searchValue}
//                     onChange={(e) => onSearchChange(e.target.value)}
//                     className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
//                   />
//                 </div>

//                 {/* Date Filter */}
//                 <div className="relative sm:w-64">
//                   <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
//                   <input
//                     type="date"
//                     value={selectedDate}
//                     onChange={(e) => onDateChange(e.target.value)}
//                     className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent cursor-pointer"
//                   />
//                 </div>
//               </div>
          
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
//                     Are you sure you want to export this data?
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
import { RefreshCw, Download, X, Check, UserPlus, Calendar, Search } from 'lucide-react';
import { getuserdetails } from '../../../../shared/services/Token/token';

const pad = (n) => String(n).padStart(2, '0');

// 'YYYY-MM' -> { start: 'YYYY-MM-01', end: 'YYYY-MM-<lastDay>' } — built from plain
// number math (no Date -> toISOString conversion) so local timezone can never shift the day.
const getMonthBounds = (monthStr) => {
  const [year, month] = monthStr.split('-').map(Number);
  const lastDay = new Date(year, month, 0).getDate();
  return {
    start: `${year}-${pad(month)}-01`,
    end: `${year}-${pad(month)}-${pad(lastDay)}`
  };
};

// 'YYYY-MM' -> 'Jul 2026'
const monthLabel = (monthStr) => {
  if (!monthStr) return '';
  const [year, month] = monthStr.split('-').map(Number);
  const d = new Date(year, month - 1, 1);
  return d.toLocaleDateString('en-IN', { month: 'short', year: 'numeric' });
};

const getCurrentMonthStr = () => {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
};

export default function FieldupdatesHeader({ 
  title, 
  description, 
  onRefresh, 
  onExport, 
  newform, 
  loading, 
  add_title,
  searchValue,
  onSearchChange,
  selectedDate,
  onDateChange
}) {
  const [showExportConfirm, setShowExportConfirm] = useState(false);
  const [exportMode, setExportMode] = useState('current'); // 'current' | 'range' | 'month' | 'monthRange'
  const [rangeStart, setRangeStart] = useState(selectedDate);
  const [rangeEnd, setRangeEnd] = useState(selectedDate);
  const [monthValue, setMonthValue] = useState(getCurrentMonthStr());
  const [monthRangeStart, setMonthRangeStart] = useState(getCurrentMonthStr());
  const [monthRangeEnd, setMonthRangeEnd] = useState(getCurrentMonthStr());
  const [exportError, setExportError] = useState('');
  const userRole = getuserdetails()?.Role || '';
  const isAdmin = userRole === 'Admin';

  // Admin export uses one backend query for the whole range; salesperson export
  // still fetches day-by-day, so keep that span tighter.
  const MAX_RANGE_DAYS = isAdmin ? 366 : 92;

  const handleExportClick = () => {
    setExportMode('current');
    setRangeStart(selectedDate);
    setRangeEnd(selectedDate);
    setMonthValue(getCurrentMonthStr());
    setMonthRangeStart(getCurrentMonthStr());
    setMonthRangeEnd(getCurrentMonthStr());
    setExportError('');
    setShowExportConfirm(true);
  };

  const validateDateSpan = (start, end) => {
    if (!start || !end) return 'Please choose both a start and end date';
    if (new Date(start) > new Date(end)) return 'Start must be on or before the end';
    const days = Math.round((new Date(end) - new Date(start)) / (1000 * 60 * 60 * 24)) + 1;
    if (days > MAX_RANGE_DAYS) return `Please choose a span of ${MAX_RANGE_DAYS} days or fewer`;
    return '';
  };

  const switchMode = (mode) => {
    setExportMode(mode);
    setExportError('');
  };

  const handleConfirmExport = () => {
    if (exportMode === 'range') {
      const error = validateDateSpan(rangeStart, rangeEnd);
      if (error) {
        setExportError(error);
        return;
      }
      onExport({ mode: 'range', startDate: rangeStart, endDate: rangeEnd });
    } else if (exportMode === 'month') {
      if (!monthValue) {
        setExportError('Please choose a month');
        return;
      }
      const { start, end } = getMonthBounds(monthValue);
      onExport({ mode: 'range', startDate: start, endDate: end, label: monthLabel(monthValue) });
    } else if (exportMode === 'monthRange') {
      if (!monthRangeStart || !monthRangeEnd) {
        setExportError('Please choose both months');
        return;
      }
      if (monthRangeStart > monthRangeEnd) {
        setExportError('Start month must be on or before the end month');
        return;
      }
      const { start } = getMonthBounds(monthRangeStart);
      const { end } = getMonthBounds(monthRangeEnd);
      const error = validateDateSpan(start, end);
      if (error) {
        setExportError(error);
        return;
      }
      onExport({
        mode: 'range',
        startDate: start,
        endDate: end,
        label: `${monthLabel(monthRangeStart)} - ${monthLabel(monthRangeEnd)}`
      });
    } else {
      onExport({ mode: 'current' });
    }
    setShowExportConfirm(false);
  };

  const handleCancelExport = () => {
    setShowExportConfirm(false);
    setExportError('');
  };

  const modeOptions = [
    {
      key: 'current',
      label: 'Selected date only',
      sub: selectedDate
        ? new Date(selectedDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
        : 'Currently viewed date'
    },
    { key: 'range', label: 'Custom date range', sub: 'Export visits across specific days' },
    { key: 'month', label: 'Single month', sub: 'Export a whole calendar month' },
    { key: 'monthRange', label: 'Month range', sub: 'Export across multiple months' }
  ];

  return (
    <>
      {/* HEADER */}
      <div className="bg-white border-b border-gray-200 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col gap-4">
            {/* Title and Action Buttons */}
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

               
                  <>
                    <button
                      onClick={handleExportClick}
                      disabled={loading}
                      className="inline-flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-all cursor-pointer hover:shadow-lg disabled:opacity-50"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Export
                    </button>

                    <button
                      onClick={newform}
                      className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-all cursor-pointer hover:shadow-lg"
                    >
                      <UserPlus className="w-4 h-4 mr-2" />
                      Add {add_title}
                    </button>
                  </>
             
              </div>
            </div>

            {/* Search and Date Filter */}
          
              <div className="flex flex-col sm:flex-row gap-3">
                {/* Search Input */}
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    placeholder="Search by employee name, location, or dealer..."
                    value={searchValue}
                    onChange={(e) => onSearchChange(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                {/* Date Filter */}
                <div className="relative sm:w-64">
                  <Calendar className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="date"
                    value={selectedDate}
                    onChange={(e) => onDateChange(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent cursor-pointer"
                  />
                </div>
              </div>
          
          </div>
        </div>
      </div>

      {/* EXPORT CONFIRM MODAL */}
      {showExportConfirm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fadeIn">
          <div className="bg-white rounded-xl shadow-2xl p-6 max-w-md w-full mx-4 animate-scaleIn max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center">
                  <Download className="w-5 h-5 text-slate-900" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Export Field Visits</h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Choose what to include in the export
                  </p>
                </div>
              </div>

              <button
                onClick={handleCancelExport}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mode selector */}
            <div className="space-y-2 mb-4">
              {modeOptions.map((opt) => (
                <label
                  key={opt.key}
                  className={`flex items-center gap-3 p-3 border rounded-lg cursor-pointer transition-colors ${
                    exportMode === opt.key ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:bg-gray-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="exportMode"
                    checked={exportMode === opt.key}
                    onChange={() => switchMode(opt.key)}
                    className="text-blue-600 focus:ring-blue-500"
                  />
                  <div>
                    <p className="text-sm font-medium text-slate-900">{opt.label}</p>
                    <p className="text-xs text-slate-500">{opt.sub}</p>
                  </div>
                </label>
              ))}
            </div>

            {/* Custom date range pickers */}
            {exportMode === 'range' && (
              <div className="mb-4 pl-1">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">From</label>
                    <input
                      type="date"
                      value={rangeStart || ''}
                      onChange={(e) => {
                        setRangeStart(e.target.value);
                        setExportError('');
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">To</label>
                    <input
                      type="date"
                      value={rangeEnd || ''}
                      onChange={(e) => {
                        setRangeEnd(e.target.value);
                        setExportError('');
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <p className="text-xs text-slate-400 mt-2">
                  Max {MAX_RANGE_DAYS} days{isAdmin ? ' (about a year)' : ''}.
                </p>
              </div>
            )}

            {/* Single month picker */}
            {exportMode === 'month' && (
              <div className="mb-4 pl-1">
                <label className="block text-xs font-medium text-slate-600 mb-1">Month</label>
                <input
                  type="month"
                  value={monthValue || ''}
                  onChange={(e) => {
                    setMonthValue(e.target.value);
                    setExportError('');
                  }}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
                <p className="text-xs text-slate-400 mt-2">Exports every visit in that calendar month.</p>
              </div>
            )}

            {/* Month range pickers */}
            {exportMode === 'monthRange' && (
              <div className="mb-4 pl-1">
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">From month</label>
                    <input
                      type="month"
                      value={monthRangeStart || ''}
                      onChange={(e) => {
                        setMonthRangeStart(e.target.value);
                        setExportError('');
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">To month</label>
                    <input
                      type="month"
                      value={monthRangeEnd || ''}
                      onChange={(e) => {
                        setMonthRangeEnd(e.target.value);
                        setExportError('');
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>
                <p className="text-xs text-slate-400 mt-2">
                  Together the months must span {MAX_RANGE_DAYS} days or fewer{isAdmin ? ' (about a year)' : ' (roughly 3 months)'}.
                </p>
              </div>
            )}

            {exportError && (
              <p className="text-xs text-red-600 mb-4 -mt-2">{exportError}</p>
            )}

            <div className="flex gap-3 mt-2">
              <button
                onClick={handleCancelExport}
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-all hover:shadow-md"
              >
                Cancel
              </button>

              <button
                onClick={handleConfirmExport}
                className="flex-1 px-4 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-all hover:shadow-lg inline-flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                Confirm Export
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}