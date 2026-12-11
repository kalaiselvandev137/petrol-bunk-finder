// // import React, { useState } from 'react';
// // import { Search, User, Edit2, Trash2, Eye, Calendar, TrendingUp, TrendingDown, DollarSign, Clock, CheckCircle, AlertCircle, ChevronRight, ChevronDown, ChevronUp, FileSpreadsheet } from 'lucide-react';

// // const formatDate = (date) => {
// //   if (!date) return 'N/A';
// //   const dateObj = new Date(date);
// //   return dateObj.toLocaleDateString('en-IN', {
// //     day: '2-digit',
// //     month: 'short',
// //     year: 'numeric'
// //   });
// // };

// // const formatCurrency = (amount) => {
// //   return new Intl.NumberFormat('en-IN', {
// //     style: 'currency',
// //     currency: 'INR',
// //     maximumFractionDigits: 0
// //   }).format(amount);
// // };

// // // Helper function to safely parse numbers
// // const parseNumber = (value) => {
// //   if (value === null || value === undefined || value === '') return 0;
// //   const parsed = typeof value === 'string' ? parseFloat(value) : Number(value);
// //   return isNaN(parsed) ? 0 : parsed;
// // };

// // const calculateEmployeeStats = (collections) => {
// //   let totalDPDCount = 0;
// //   let pendingCount = 0;
// //   let collectedCount = 0;
// //   let totalOutstanding = 0;
// //   let totalCollected = 0;

// //   collections.forEach(collection => {
// //     if (collection.Entries && Array.isArray(collection.Entries)) {
// //       collection.Entries.forEach(entry => {
// //         totalDPDCount++;
        
// //         // Parse outstanding and collected amounts
// //         const outstanding = parseNumber(entry.Sum_Of_Total_Outstanding);
// //         const collected = parseNumber(entry.Collecting_Money);
        
// //         totalOutstanding += outstanding;
// //         totalCollected += collected;

// //         // Count by status
// //         const status = entry.Status || 'Pending';
// //         if (status === 'Collected') {
// //           collectedCount++;
// //         } else if (status === 'Pending' || status === 'Contacted' || status === 'Failed') {
// //           pendingCount++;
// //         }
// //       });
// //     }
// //   });

// //   return {
// //     totalDPDCount,
// //     pendingCount,
// //     collectedCount,
// //     totalOutstanding,
// //     totalCollected,
// //     collectionRate: totalDPDCount > 0 ? ((collectedCount / totalDPDCount) * 100).toFixed(1) : 0
// //   };
// // };

// // export default function AdminDpdTable({ dailyupdates, loading, title, sub_title, onEmployeeClick, onEdit, onDelete,currentPage = 1,itemsPerPage = 10,first = 0 ,selectedDate }) {
// //   const [expandedRow, setExpandedRow] = useState(null);

// //       const getSerialNumber = (index) => {
// //     // Use first if provided (from API pagination), otherwise calculate from currentPage
// //     const startIndex = first !== undefined ? first : (currentPage - 1) * itemsPerPage;
// //     return startIndex + index + 1;
// //   };

// //   // Data is already grouped by employee from the API
// //   const groupedByEmployee = dailyupdates || [];

// //   const handleEmployeeClick = (employeeId) => {
// //     if (onEmployeeClick) {
// //       onEmployeeClick(employeeId,selectedDate);
// //     } else {
// //       // Default navigation if no handler provided
// //          window.location.href = `/dashboard/dpd-collection/employee/${employeeId}?date=${selectedDate}`;
// //     }
// //   };

// //   const toggleRow = (employeeId) => {
// //     setExpandedRow(expandedRow === employeeId ? null : employeeId);
// //   };

// //   if (!groupedByEmployee || groupedByEmployee.length === 0) {
// //     return (
// //       <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
// //         <div className="max-w-sm mx-auto">
// //           <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
// //             <Search className="w-8 h-8 text-gray-400" />
// //           </div>
// //           <h3 className="text-lg font-semibold text-slate-900 mb-2">No {title} found</h3>
// //           <p className="text-slate-500 text-sm">Try adjusting your search or add new {sub_title}</p>
// //         </div>
// //       </div>
// //     );
// //   }

// //   return (
// //     <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden relative mb-6">
// //       {loading && (
// //         <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
// //           <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
// //         </div>
// //       )}
      
// //       <div className="overflow-x-auto">
// //         <table className="w-full">
// //           <thead>
// //             <tr className="bg-gradient-to-r from-blue-50 to-cyan-50 border-b border-gray-200">
// //               <th className="px-4 py-4 text-left w-12">
// //                 <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">S.No</span>
// //               </th>
// //               <th className="px-4 py-4 text-left">
// //                 <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Employee</span>
// //               </th>
// //               <th className="px-4 py-4 text-left">
// //                 <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Total DPD</span>
// //               </th>
// //               <th className="px-4 py-4 text-left">
// //                 <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Pending</span>
// //               </th>
// //               <th className="px-4 py-4 text-left">
// //                 <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Collected</span>
// //               </th>
// //               <th className="px-4 py-4 text-left">
// //                 <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Total Outstanding</span>
// //               </th>
// //               <th className="px-4 py-4 text-left">
// //                 <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Collected Amount</span>
// //               </th>
// //               <th className="px-4 py-4 text-left">
// //                 <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Collection Rate</span>
// //               </th>
// //               <th className="px-4 py-4 text-left">
// //                 <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Actions</span>
// //               </th>
// //             </tr>
// //           </thead>
// //           <tbody className="divide-y divide-gray-200">
// //             {groupedByEmployee.map((employee, index) => {
// //               const stats = calculateEmployeeStats(employee.collections || []);
// //               const isExpanded = expandedRow === employee.employeeId;
              
// //               return (
// //                 <React.Fragment key={employee.employeeId}>
// //                   <tr className="hover:bg-gray-50 transition-colors">
// //                     <td className="px-4 py-4">
// //                       <div className="flex items-center gap-2">
// //                         <span className="text-sm font-semibold text-slate-900">{getSerialNumber(index)}</span>
// //                         <button
// //                           onClick={() => toggleRow(employee.employeeId)}
// //                           className="text-slate-600 hover:text-slate-900 transition-colors"
// //                         >
// //                           {isExpanded ? (
// //                             <ChevronUp className="w-4 h-4" />
// //                           ) : (
// //                             <ChevronDown className="w-4 h-4" />
// //                           )}
// //                         </button>
// //                       </div>
// //                     </td>
                    
// //                     <td className="px-4 py-4">
// //                       <div className="flex items-center gap-3">
// //                         <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
// //                           <span className="text-white font-semibold text-sm">
// //                             {employee.employeeName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
// //                           </span>
// //                         </div>
// //                         <div>
// //                           <p className="text-sm font-semibold text-slate-900">{employee.employeeName}</p>
// //                           <p className="text-xs text-slate-500">{employee.employeeEmail || 'N/A'}</p>
// //                         </div>
// //                       </div>
// //                     </td>
                    
// //                     <td className="px-4 py-4">
// //                       <div className="flex items-center gap-2">
// //                         <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
// //                           <span className="text-sm font-bold text-blue-700">{stats.totalDPDCount}</span>
// //                         </div>
// //                         <span className="text-xs text-slate-600">customers</span>
// //                       </div>
// //                     </td>
                    
// //                     <td className="px-4 py-4">
// //                       <div className="flex items-center gap-2">
// //                         <AlertCircle className="w-5 h-5 text-orange-500" />
// //                         <span className="text-sm font-semibold text-orange-700">{stats.pendingCount}</span>
// //                       </div>
// //                     </td>
                    
// //                     <td className="px-4 py-4">
// //                       <div className="flex items-center gap-2">
// //                         <CheckCircle className="w-5 h-5 text-green-500" />
// //                         <span className="text-sm font-semibold text-green-700">{stats.collectedCount}</span>
// //                       </div>
// //                     </td>
                    
// //                     <td className="px-4 py-4">
// //                       <div className="flex items-center gap-1.5">
// //                         <TrendingUp className="w-4 h-4 text-red-600" />
// //                         <span className="text-sm font-semibold text-slate-900">
// //                           {formatCurrency(stats.totalOutstanding)}
// //                         </span>
// //                       </div>
// //                     </td>
                    
// //                     <td className="px-4 py-4">
// //                       <div className="flex items-center gap-1.5">
// //                         <TrendingDown className="w-4 h-4 text-green-600" />
// //                         <span className="text-sm font-semibold text-green-700">
// //                           {formatCurrency(stats.totalCollected)}
// //                         </span>
// //                       </div>
// //                     </td>
                    
// //                     <td className="px-4 py-4">
// //                       <div className="flex items-center gap-2">
// //                         <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-[100px]">
// //                           <div 
// //                             className={`h-2 rounded-full transition-all ${
// //                               stats.collectionRate >= 75 ? 'bg-green-500' :
// //                               stats.collectionRate >= 50 ? 'bg-yellow-500' :
// //                               'bg-red-500'
// //                             }`}
// //                             style={{ width: `${Math.min(stats.collectionRate, 100)}%` }}
// //                           ></div>
// //                         </div>
// //                         <span className={`text-sm font-semibold ${
// //                           stats.collectionRate >= 75 ? 'text-green-700' :
// //                           stats.collectionRate >= 50 ? 'text-yellow-700' :
// //                           'text-red-700'
// //                         }`}>
// //                           {stats.collectionRate}%
// //                         </span>
// //                       </div>
// //                     </td>
                    
// //                     <td className="px-4 py-4">
// //                       <div className="flex items-center gap-2">
// //                         <button
// //                           onClick={(e) => {
// //                             e.stopPropagation();
// //                             handleEmployeeClick(employee.employeeId);
// //                           }}
// //                           className="inline-flex items-center justify-center p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
// //                           title="View Employee Details"
// //                         >
// //                           <Eye className="w-4 h-4" />
// //                         </button>
// //                       </div>
// //                     </td>
// //                   </tr>

// //                   {/* Expanded Row - Show Individual Collections */}
// //                   {isExpanded && employee.collections && employee.collections.length > 0 && (
// //                     <tr>
// //                       <td colSpan="9" className="px-4 py-4 bg-gray-50">
// //                         <div className="space-y-2">
// //                           <h4 className="text-sm font-semibold text-slate-700 mb-3">Collection Records</h4>
// //                           <div className="overflow-x-auto">
// //                             <table className="w-full text-sm">
// //                               <thead>
// //                                 <tr className="border-b border-gray-300">
// //                                   <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">#</th>
// //                                   <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Date</th>
// //                                   <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Method</th>
// //                                   <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Customers</th>
// //                                   <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Outstanding</th>
// //                                   <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Collected</th>
// //                                   <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Status</th>
// //                                   <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Actions</th>
// //                                 </tr>
// //                               </thead>
// //                               <tbody>
// //                                 {employee.collections.map((collection, idx) => {
// //                                   const collectionStats = calculateEmployeeStats([collection]);
// //                                   return (
// //                                     <tr key={collection._id} className="border-b border-gray-200 hover:bg-white">
// //                                       <td className="px-3 py-2 text-slate-600">{idx + 1}</td>
// //                                       <td className="px-3 py-2 text-slate-900">
// //                                         <div className="flex items-center gap-1.5">
// //                                           <Calendar className="w-3.5 h-3.5 text-slate-500" />
// //                                           {formatDate(collection.Date)}
// //                                         </div>
// //                                       </td>
// //                                       <td className="px-3 py-2">
// //                                         <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${
// //                                           collection.Upload_Method === 'excel'
// //                                             ? 'bg-green-100 text-green-700'
// //                                             : 'bg-purple-100 text-purple-700'
// //                                         }`}>
// //                                           <FileSpreadsheet className="w-3 h-3" />
// //                                           {collection.Upload_Method === 'excel' ? 'Excel' : 'Manual'}
// //                                         </span>
// //                                       </td>
// //                                       <td className="px-3 py-2 font-medium text-slate-900">
// //                                         {collection.Entries?.length || 0}
// //                                       </td>
// //                                       <td className="px-3 py-2 font-semibold text-slate-900">
// //                                         {formatCurrency(collectionStats.totalOutstanding)}
// //                                       </td>
// //                                       <td className="px-3 py-2 font-semibold text-green-700">
// //                                         {formatCurrency(collectionStats.totalCollected)}
// //                                       </td>
// //                                       <td className="px-3 py-2">
// //                                         <span className={`inline-flex px-2 py-1 rounded text-xs font-medium ${
// //                                           collection.Status === 'Submitted'
// //                                             ? 'bg-emerald-100 text-emerald-700'
// //                                             : collection.Status === 'Approved'
// //                                             ? 'bg-blue-100 text-blue-700'
// //                                             : collection.Status === 'Pending'
// //                                             ? 'bg-amber-100 text-amber-700'
// //                                             : 'bg-red-100 text-red-700'
// //                                         }`}>
// //                                           {collection.Status || 'N/A'}
// //                                         </span>
// //                                       </td>
// //                                       <td className="px-3 py-2">
// //                                         <div className="flex items-center gap-2">
// //                                           <button
// //                                             type="button"
// //                                             onClick={(e) => {
// //                                               e.stopPropagation();
// //                                               onEdit && onEdit(collection);
// //                                             }}
// //                                             className="inline-flex items-center text-slate-600 hover:text-blue-600 transition-colors cursor-pointer p-1.5 hover:bg-blue-50 rounded-lg"
// //                                             title="Edit Collection"
// //                                           >
// //                                             <Edit2 className="w-3.5 h-3.5" />
// //                                           </button>
// //                                           <button
// //                                             type="button"
// //                                             onClick={(e) => {
// //                                               e.stopPropagation();
// //                                               onDelete && onDelete(collection._id);
// //                                             }}
// //                                             className="inline-flex items-center text-slate-600 hover:text-red-600 transition-colors cursor-pointer p-1.5 hover:bg-red-50 rounded-lg"
// //                                             title="Delete Collection"
// //                                           >
// //                                             <Trash2 className="w-3.5 h-3.5" />
// //                                           </button>
// //                                         </div>
// //                                       </td>
// //                                     </tr>
// //                                   );
// //                                 })}
// //                               </tbody>
// //                             </table>
// //                           </div>
// //                         </div>
// //                       </td>
// //                     </tr>
// //                   )}
// //                 </React.Fragment>
// //               );
// //             })}
// //           </tbody>
// //         </table>
// //       </div>
// //     </div>
// //   );
// // }

// import React, { useState } from 'react';
// import { Search, User, Edit2, Trash2, Eye, Calendar, TrendingUp, TrendingDown, DollarSign, Clock, CheckCircle, AlertCircle, ChevronRight, ChevronDown, ChevronUp, FileSpreadsheet, MapPin, Phone, Wallet } from 'lucide-react';

// const formatDate = (date) => {
//   if (!date) return 'N/A';
//   const dateObj = new Date(date);
//   return dateObj.toLocaleDateString('en-IN', {
//     day: '2-digit',
//     month: 'short',
//     year: 'numeric'
//   });
// };

// const formatCurrency = (amount) => {
//   return new Intl.NumberFormat('en-IN', {
//     style: 'currency',
//     currency: 'INR',
//     maximumFractionDigits: 0
//   }).format(amount);
// };

// const formatNumber = (num) => {
//   if (!num && num !== 0) return '';
//   return new Intl.NumberFormat('en-IN').format(num);
// };

// const parseFormattedNumber = (str) => {
//   if (!str) return 0;
//   return parseFloat(str.toString().replace(/,/g, '')) || 0;
// };

// // Helper function to safely parse numbers
// const parseNumber = (value) => {
//   if (value === null || value === undefined || value === '') return 0;
//   const parsed = typeof value === 'string' ? parseFloat(value) : Number(value);
//   return isNaN(parsed) ? 0 : parsed;
// };

// const calculateEmployeeStats = (collections) => {
//   let totalDPDCount = 0;
//   let pendingCount = 0;
//   let collectedCount = 0;
//   let totalOutstanding = 0;
//   let totalCollected = 0;

//   collections.forEach(collection => {
//     if (collection.Entries && Array.isArray(collection.Entries)) {
//       collection.Entries.forEach(entry => {
//         totalDPDCount++;
        
//         const outstanding = parseNumber(entry.Sum_Of_Total_Outstanding);
//         const collected = parseNumber(entry.Collecting_Money);
        
//         totalOutstanding += outstanding;
//         totalCollected += collected;

//         const status = entry.Status || 'Pending';
//         if (status === 'Collected') {
//           collectedCount++;
//         } else if (status === 'Pending' || status === 'Contacted' || status === 'Failed') {
//           pendingCount++;
//         }
//       });
//     }
//   });

//   return {
//     totalDPDCount,
//     pendingCount,
//     collectedCount,
//     totalOutstanding,
//     totalCollected,
//     collectionRate: totalDPDCount > 0 ? ((collectedCount / totalDPDCount) * 100).toFixed(1) : 0
//   };
// };

// export default function AdminDpdTable({ 
//   dailyupdates, 
//   loading, 
//   title, 
//   sub_title, 
//   onEmployeeClick, 
//   onEdit, 
//   onDelete,
//   onUpdateEntry,
//   currentPage = 1,
//   itemsPerPage = 10,
//   first = 0,
//   selectedDate 
// }) {
//   const [expandedRow, setExpandedRow] = useState(null);
//   const [editingField, setEditingField] = useState(null);
//   const [editValues, setEditValues] = useState({});

//   const getSerialNumber = (index) => {
//     const startIndex = first !== undefined ? first : (currentPage - 1) * itemsPerPage;
//     return startIndex + index + 1;
//   };

//   const groupedByEmployee = dailyupdates || [];

//   const handleEmployeeClick = (employeeId) => {
//     if (onEmployeeClick) {
//       onEmployeeClick(employeeId, selectedDate);
//     } else {
//       window.location.href = `/dashboard/dpd-collection/employee/${employeeId}?date=${selectedDate}`;
//     }
//   };

//   const toggleRow = (employeeId) => {
//     setExpandedRow(expandedRow === employeeId ? null : employeeId);
//   };

//   // Auto-save for inline editing
//   const autoSave = async (collectionId, entryIndex, field, value) => {
//     try {
//       // Find the collection and entry
//       let targetEntry = null;
//       for (const employee of groupedByEmployee) {
//         for (const collection of employee.collections || []) {
//           if (collection._id === collectionId) {
//             targetEntry = collection.Entries[entryIndex];
//             break;
//           }
//         }
//         if (targetEntry) break;
//       }

//       if (!targetEntry) {
//         console.error('Entry not found');
//         return;
//       }

//       let updatedEntry = { ...targetEntry };
      
//       if (field === 'Collecting_Money') {
//         const numValue = parseFormattedNumber(value);
//         if (numValue < 0) {
//           alert('Collecting money cannot be negative');
//           return;
//         }
//         updatedEntry.Collecting_Money = numValue;
//       } else {
//         updatedEntry[field] = value;
//       }

//       if (onUpdateEntry) {
//         await onUpdateEntry(collectionId, entryIndex, updatedEntry);
//       }
      
//       setEditingField(null);
//     } catch (error) {
//       console.error('Error auto-saving entry:', error);
//       alert('Failed to update entry');
//     }
//   };

//   const handleNumberInput = (e, collectionId, entryIndex) => {
//     const value = e.target.value;
//     const rawValue = value.replace(/,/g, '');
    
//     if (rawValue === '' || /^\d*\.?\d*$/.test(rawValue)) {
//       setEditValues({
//         ...editValues,
//         [`${collectionId}-${entryIndex}`]: rawValue
//       });
//     }
//   };

//   if (!groupedByEmployee || groupedByEmployee.length === 0) {
//     return (
//       <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
//         <div className="max-w-sm mx-auto">
//           <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
//             <Search className="w-8 h-8 text-gray-400" />
//           </div>
//           <h3 className="text-lg font-semibold text-slate-900 mb-2">No {title} found</h3>
//           <p className="text-slate-500 text-sm">Try adjusting your search or add new {sub_title}</p>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden relative mb-6">
//       {loading && (
//         <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
//           <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
//         </div>
//       )}
      
//       <div className="overflow-x-auto">
//         <table className="w-full">
//           <thead>
//             <tr className="bg-gradient-to-r from-blue-50 to-cyan-50 border-b border-gray-200">
//               <th className="px-4 py-4 text-left w-12">
//                 <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">S.No</span>
//               </th>
//               <th className="px-4 py-4 text-left">
//                 <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Employee</span>
//               </th>
//               <th className="px-4 py-4 text-left">
//                 <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Total DPD</span>
//               </th>
//               <th className="px-4 py-4 text-left">
//                 <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Pending</span>
//               </th>
//               <th className="px-4 py-4 text-left">
//                 <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Collected</span>
//               </th>
//               <th className="px-4 py-4 text-left">
//                 <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Total Outstanding</span>
//               </th>
//               <th className="px-4 py-4 text-left">
//                 <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Collected Amount</span>
//               </th>
//               <th className="px-4 py-4 text-left">
//                 <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Collection Rate</span>
//               </th>
//               <th className="px-4 py-4 text-left">
//                 <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Actions</span>
//               </th>
//             </tr>
//           </thead>
//           <tbody className="divide-y divide-gray-200">
//             {groupedByEmployee.map((employee, index) => {
//               const stats = calculateEmployeeStats(employee.collections || []);
//               const isExpanded = expandedRow === employee.employeeId;
              
//               return (
//                 <React.Fragment key={employee.employeeId}>
//                   <tr className="hover:bg-gray-50 transition-colors">
//                     <td className="px-4 py-4">
//                       <div className="flex items-center gap-2">
//                         <span className="text-sm font-semibold text-slate-900">{getSerialNumber(index)}</span>
//                         <button
//                           onClick={() => toggleRow(employee.employeeId)}
//                           className="text-slate-600 hover:text-slate-900 transition-colors"
//                         >
//                           {isExpanded ? (
//                             <ChevronUp className="w-4 h-4" />
//                           ) : (
//                             <ChevronDown className="w-4 h-4" />
//                           )}
//                         </button>
//                       </div>
//                     </td>
                    
//                     <td className="px-4 py-4">
//                       <div className="flex items-center gap-3">
//                         <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
//                           <span className="text-white font-semibold text-sm">
//                             {employee.employeeName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
//                           </span>
//                         </div>
//                         <div>
//                           <p className="text-sm font-semibold text-slate-900">{employee.employeeName}</p>
//                           <p className="text-xs text-slate-500">{employee.employeeEmail || 'N/A'}</p>
//                         </div>
//                       </div>
//                     </td>
                    
//                     <td className="px-4 py-4">
//                       <div className="flex items-center gap-2">
//                         <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
//                           <span className="text-sm font-bold text-blue-700">{stats.totalDPDCount}</span>
//                         </div>
//                         <span className="text-xs text-slate-600">customers</span>
//                       </div>
//                     </td>
                    
//                     <td className="px-4 py-4">
//                       <div className="flex items-center gap-2">
//                         <AlertCircle className="w-5 h-5 text-orange-500" />
//                         <span className="text-sm font-semibold text-orange-700">{stats.pendingCount}</span>
//                       </div>
//                     </td>
                    
//                     <td className="px-4 py-4">
//                       <div className="flex items-center gap-2">
//                         <CheckCircle className="w-5 h-5 text-green-500" />
//                         <span className="text-sm font-semibold text-green-700">{stats.collectedCount}</span>
//                       </div>
//                     </td>
                    
//                     <td className="px-4 py-4">
//                       <div className="flex items-center gap-1.5">
//                         <TrendingUp className="w-4 h-4 text-red-600" />
//                         <span className="text-sm font-semibold text-slate-900">
//                           {formatCurrency(stats.totalOutstanding)}
//                         </span>
//                       </div>
//                     </td>
                    
//                     <td className="px-4 py-4">
//                       <div className="flex items-center gap-1.5">
//                         <TrendingDown className="w-4 h-4 text-green-600" />
//                         <span className="text-sm font-semibold text-green-700">
//                           {formatCurrency(stats.totalCollected)}
//                         </span>
//                       </div>
//                     </td>
                    
//                     <td className="px-4 py-4">
//                       <div className="flex items-center gap-2">
//                         <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-[100px]">
//                           <div 
//                             className={`h-2 rounded-full transition-all ${
//                               stats.collectionRate >= 75 ? 'bg-green-500' :
//                               stats.collectionRate >= 50 ? 'bg-yellow-500' :
//                               'bg-red-500'
//                             }`}
//                             style={{ width: `${Math.min(stats.collectionRate, 100)}%` }}
//                           ></div>
//                         </div>
//                         <span className={`text-sm font-semibold ${
//                           stats.collectionRate >= 75 ? 'text-green-700' :
//                           stats.collectionRate >= 50 ? 'text-yellow-700' :
//                           'text-red-700'
//                         }`}>
//                           {stats.collectionRate}%
//                         </span>
//                       </div>
//                     </td>
                    
//                     <td className="px-4 py-4">
//                       <div className="flex items-center gap-2">
//                         <button
//                           onClick={(e) => {
//                             e.stopPropagation();
//                             handleEmployeeClick(employee.employeeId);
//                           }}
//                           className="inline-flex items-center justify-center p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
//                           title="View Employee Details"
//                         >
//                           <Eye className="w-4 h-4" />
//                         </button>
//                       </div>
//                     </td>
//                   </tr>

//                   {/* Expanded Row - Show Individual Collections with Editable Fields */}
//                   {isExpanded && employee.collections && employee.collections.length > 0 && (
//                     <tr>
//                       <td colSpan="9" className="px-4 py-4 bg-gray-50">
//                         <div className="space-y-4">
//                           <h4 className="text-sm font-semibold text-slate-700 mb-3">Customer Collection Details</h4>
                          
//                           {employee.collections.map((collection) => (
//                             <div key={collection._id} className="bg-white rounded-lg border border-gray-200 p-4">
//                               <div className="flex items-center justify-between mb-3 pb-3 border-b border-gray-200">
//                                 <div className="flex items-center gap-3">
//                                   <Calendar className="w-4 h-4 text-slate-500" />
//                                   <span className="text-sm font-semibold text-slate-900">
//                                     {formatDate(collection.Date)}
//                                   </span>
//                                   <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${
//                                     collection.Upload_Method === 'excel'
//                                       ? 'bg-green-100 text-green-700'
//                                       : 'bg-purple-100 text-purple-700'
//                                   }`}>
//                                     <FileSpreadsheet className="w-3 h-3" />
//                                     {collection.Upload_Method === 'excel' ? 'Excel' : 'Manual'}
//                                   </span>
//                                   <span className={`inline-flex px-2 py-1 rounded text-xs font-medium ${
//                                     collection.Status === 'Submitted'
//                                       ? 'bg-emerald-100 text-emerald-700'
//                                       : collection.Status === 'Approved'
//                                       ? 'bg-blue-100 text-blue-700'
//                                       : collection.Status === 'Pending'
//                                       ? 'bg-amber-100 text-amber-700'
//                                       : 'bg-red-100 text-red-700'
//                                   }`}>
//                                     {collection.Status || 'N/A'}
//                                   </span>
//                                 </div>
//                                 <div className="flex items-center gap-2">
//                                   <button
//                                     type="button"
//                                     onClick={(e) => {
//                                       e.stopPropagation();
//                                       onEdit && onEdit(collection);
//                                     }}
//                                     className="inline-flex items-center text-slate-600 hover:text-blue-600 transition-colors cursor-pointer p-1.5 hover:bg-blue-50 rounded-lg"
//                                     title="Edit Collection"
//                                   >
//                                     <Edit2 className="w-3.5 h-3.5" />
//                                   </button>
//                                   <button
//                                     type="button"
//                                     onClick={(e) => {
//                                       e.stopPropagation();
//                                       onDelete && onDelete(collection._id);
//                                     }}
//                                     className="inline-flex items-center text-slate-600 hover:text-red-600 transition-colors cursor-pointer p-1.5 hover:bg-red-50 rounded-lg"
//                                     title="Delete Collection"
//                                   >
//                                     <Trash2 className="w-3.5 h-3.5" />
//                                   </button>
//                                 </div>
//                               </div>

//                               {/* Customer Entries Table */}
//                               <div className="overflow-x-auto">
//                                 <table className="w-full text-sm">
//                                   <thead>
//                                     <tr className="border-b border-gray-300 bg-gray-50">
//                                       <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">#</th>
//                                       <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Customer</th>
//                                       <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Location</th>
//                                       <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Contact</th>
//                                       <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Outstanding</th>
//                                       <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Collected (₹)</th>
//                                       <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">DPD</th>
//                                       <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Status</th>
//                                       <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Remarks</th>
//                                     </tr>
//                                   </thead>
//                                   <tbody>
//                                     {collection.Entries?.map((entry, idx) => (
//                                       <tr key={idx} className="border-b border-gray-200 hover:bg-gray-50">
//                                         <td className="px-3 py-2 text-slate-600">{idx + 1}</td>
                                        
//                                         <td className="px-3 py-2">
//                                           <p className="text-sm font-semibold text-slate-900">{entry.Customer_Name}</p>
//                                         </td>
                                        
//                                         <td className="px-3 py-2">
//                                           <div className="flex items-start gap-1.5">
//                                             <MapPin className="w-3.5 h-3.5 text-slate-500 mt-0.5 flex-shrink-0" />
//                                             <div>
//                                               <p className="text-xs text-slate-900">{entry.City}</p>
//                                               <p className="text-xs text-slate-500">{entry.State}</p>
//                                             </div>
//                                           </div>
//                                         </td>
                                        
//                                         <td className="px-3 py-2">
//                                           <div className="flex items-center gap-1">
//                                             <Phone className="w-3 h-3 text-slate-500" />
//                                             <span className="text-xs text-slate-900">{entry.Contact_No || '-'}</span>
//                                           </div>
//                                         </td>
                                        
//                                         <td className="px-3 py-2">
//                                           <div className="flex items-center gap-1">
//                                             <DollarSign className="w-3 h-3 text-green-600" />
//                                             <span className="text-xs font-semibold text-slate-900">
//                                               {formatCurrency(entry.Sum_Of_Total_Outstanding)}
//                                             </span>
//                                           </div>
//                                         </td>
                                        
//                                         <td className="px-3 py-2">
//                                           {editingField === `money-${collection._id}-${idx}` ? (
//                                             <input
//                                               type="text"
//                                               value={editValues[`${collection._id}-${idx}`] === '' ? '' : formatNumber(editValues[`${collection._id}-${idx}`] !== undefined ? editValues[`${collection._id}-${idx}`] : entry.Collecting_Money || 0)}
//                                               onChange={(e) => handleNumberInput(e, collection._id, idx)}
//                                               onBlur={() => {
//                                                 const value = editValues[`${collection._id}-${idx}`];
//                                                 autoSave(collection._id, idx, 'Collecting_Money', value !== undefined && value !== '' ? value : 0);
//                                               }}
//                                               onKeyDown={(e) => {
//                                                 if (e.key === 'Enter') {
//                                                   const value = editValues[`${collection._id}-${idx}`];
//                                                   autoSave(collection._id, idx, 'Collecting_Money', value !== undefined && value !== '' ? value : 0);
//                                                 } else if (e.key === 'Escape') {
//                                                   setEditingField(null);
//                                                 }
//                                               }}
//                                               onFocus={(e) => e.target.select()}
//                                               className="w-full px-2 py-1 border border-blue-300 rounded focus:ring-2 focus:ring-blue-500 text-xs font-semibold"
//                                               placeholder="Amount"
//                                               autoFocus
//                                             />
//                                           ) : (
//                                             <div 
//                                               className="flex items-center gap-1 cursor-pointer hover:bg-blue-50 px-2 py-1 rounded transition-colors"
//                                               onClick={() => {
//                                                 setEditingField(`money-${collection._id}-${idx}`);
//                                                 setEditValues({
//                                                   ...editValues,
//                                                   [`${collection._id}-${idx}`]: entry.Collecting_Money || 0
//                                                 });
//                                               }}
//                                             >
//                                               <Wallet className="w-3 h-3 text-blue-600" />
//                                               <span className="text-xs font-semibold text-blue-700">
//                                                 {formatCurrency(entry.Collecting_Money || 0)}
//                                               </span>
//                                             </div>
//                                           )}
//                                         </td>
                                        
//                                         <td className="px-3 py-2">
//                                           <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold ${
//                                             entry.Max_of_DPD > 30 ? 'bg-red-100 text-red-700' : 
//                                             entry.Max_of_DPD > 15 ? 'bg-orange-100 text-orange-700' : 
//                                             'bg-green-100 text-green-700'
//                                           }`}>
//                                             <Clock className="w-3 h-3" />
//                                             {entry.Max_of_DPD} days
//                                           </span>
//                                         </td>
                                        
//                                         <td className="px-3 py-2">
//                                           {editingField === `status-${collection._id}-${idx}` ? (
//                                             <select
//                                               value={editValues[`status-${collection._id}-${idx}`] || entry.Status}
//                                               onChange={(e) => {
//                                                 setEditValues({
//                                                   ...editValues,
//                                                   [`status-${collection._id}-${idx}`]: e.target.value
//                                                 });
//                                                 autoSave(collection._id, idx, 'Status', e.target.value);
//                                               }}
//                                               onBlur={() => setEditingField(null)}
//                                               onKeyDown={(e) => {
//                                                 if (e.key === 'Escape') {
//                                                   setEditingField(null);
//                                                 }
//                                               }}
//                                               className="w-full px-2 py-1 border border-blue-300 rounded focus:ring-2 focus:ring-blue-500 text-xs font-semibold"
//                                               autoFocus
//                                             >
//                                               <option value="Collected">Collected</option>
//                                               <option value="Pending">Pending</option>
//                                               <option value="Partial">Partial-Collected</option>
//                                             </select>
//                                           ) : (
//                                             <span 
//                                               className={`inline-flex px-2 py-1 rounded text-xs font-semibold cursor-pointer hover:ring-2 hover:ring-blue-300 transition-all ${
//                                                 entry.Status === 'Collected' ? 'bg-green-50 text-green-700 border border-green-200' :
//                                                 entry.Status === 'Contacted' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
//                                                 entry.Status === 'Failed' ? 'bg-red-50 text-red-700 border border-red-200' :
//                                                 entry.Status === 'Partial' ? 'bg-yellow-50 text-yellow-700 border border-yellow-200' :
//                                                 'bg-orange-50 text-orange-700 border border-orange-200'
//                                               }`}
//                                               onClick={() => {
//                                                 setEditingField(`status-${collection._id}-${idx}`);
//                                                 setEditValues({
//                                                   ...editValues,
//                                                   [`status-${collection._id}-${idx}`]: entry.Status
//                                                 });
//                                               }}
//                                             >
//                                               {entry.Status}
//                                             </span>
//                                           )}
//                                         </td>
                                        
//                                         <td className="px-3 py-2">
//                                           {editingField === `remarks-${collection._id}-${idx}` ? (
//                                             <textarea
//                                               value={editValues[`remarks-${collection._id}-${idx}`] !== undefined ? editValues[`remarks-${collection._id}-${idx}`] : entry.Remarks || ''}
//                                               onChange={(e) => setEditValues({
//                                                 ...editValues,
//                                                 [`remarks-${collection._id}-${idx}`]: e.target.value
//                                               })}
//                                               onBlur={() => {
//                                                 autoSave(collection._id, idx, 'Remarks', editValues[`remarks-${collection._id}-${idx}`] || '');
//                                               }}
//                                               onKeyDown={(e) => {
//                                                 if (e.key === 'Enter' && e.ctrlKey) {
//                                                   autoSave(collection._id, idx, 'Remarks', editValues[`remarks-${collection._id}-${idx}`] || '');
//                                                 } else if (e.key === 'Escape') {
//                                                   setEditingField(null);
//                                                 }
//                                               }}
//                                               onFocus={(e) => e.target.select()}
//                                               className="w-full px-2 py-1 border border-blue-300 rounded focus:ring-2 focus:ring-blue-500 text-xs resize-none"
//                                               rows="2"
//                                               placeholder="Remarks..."
//                                               autoFocus
//                                             />
//                                           ) : (
//                                             <p 
//                                               className="text-xs text-slate-600 max-w-xs truncate cursor-pointer hover:bg-blue-50 px-2 py-1 rounded transition-colors" 
//                                               title={entry.Remarks}
//                                               onClick={() => {
//                                                 setEditingField(`remarks-${collection._id}-${idx}`);
//                                                 setEditValues({
//                                                   ...editValues,
//                                                   [`remarks-${collection._id}-${idx}`]: entry.Remarks || ''
//                                                 });
//                                               }}
//                                             >
//                                               {entry.Remarks || '-'}
//                                             </p>
//                                           )}
//                                         </td>
//                                       </tr>
//                                     ))}
//                                   </tbody>
//                                 </table>
//                               </div>
//                             </div>
//                           ))}
//                         </div>
//                       </td>
//                     </tr>
//                   )}
//                 </React.Fragment>
//               );
//             })}
//           </tbody>
//         </table>
//       </div>
//     </div>
//   );
// }


import React, { useState } from 'react';
import { Search, User, Edit2, Trash2, Eye, Calendar, TrendingUp, TrendingDown, DollarSign, Clock, CheckCircle, AlertCircle, ChevronRight, ChevronDown, ChevronUp, FileSpreadsheet, MapPin, Phone, Wallet, X } from 'lucide-react';

const formatDate = (date) => {
  if (!date) return 'N/A';
  const dateObj = new Date(date);
  return dateObj.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
};

const formatNumber = (num) => {
  if (!num && num !== 0) return '';
  return new Intl.NumberFormat('en-IN').format(num);
};

const parseFormattedNumber = (str) => {
  if (!str) return 0;
  return parseFloat(str.toString().replace(/,/g, '')) || 0;
};

// Helper function to safely parse numbers
const parseNumber = (value) => {
  if (value === null || value === undefined || value === '') return 0;
  const parsed = typeof value === 'string' ? parseFloat(value) : Number(value);
  return isNaN(parsed) ? 0 : parsed;
};

const calculateEmployeeStats = (collections) => {
  let totalDPDCount = 0;
  let pendingCount = 0;
  let collectedCount = 0;
  let totalOutstanding = 0;
  let totalCollected = 0;

  collections.forEach(collection => {
    if (collection.Entries && Array.isArray(collection.Entries)) {
      collection.Entries.forEach(entry => {
        totalDPDCount++;
        
        const outstanding = parseNumber(entry.Sum_Of_Total_Outstanding);
        const collected = parseNumber(entry.Collecting_Money);
        
        totalOutstanding += outstanding;
        totalCollected += collected;

        const status = entry.Status || 'Pending';
        if (status === 'Collected') {
          collectedCount++;
        } else if (status === 'Pending' || status === 'Contacted' || status === 'Failed') {
          pendingCount++;
        }
      });
    }
  });

  return {
    totalDPDCount,
    pendingCount,
    collectedCount,
    totalOutstanding,
    totalCollected,
    collectionRate: totalDPDCount > 0 ? ((collectedCount / totalDPDCount) * 100).toFixed(1) : 0
  };
};

export default function AdminDpdTable({ 
  dailyupdates, 
  loading, 
  title, 
  sub_title, 
  onEmployeeClick, 
  onEdit, 
  onDelete,
  onUpdateEntry,
  onDeleteEntry, // NEW: Handler for deleting individual entries
  currentPage = 1,
  itemsPerPage = 10,
  first = 0,
  selectedDate 
}) {
  const [expandedRow, setExpandedRow] = useState(null);
  const [editingField, setEditingField] = useState(null);
  const [editValues, setEditValues] = useState({});

  const getSerialNumber = (index) => {
    const startIndex = first !== undefined ? first : (currentPage - 1) * itemsPerPage;
    return startIndex + index + 1;
  };

  const groupedByEmployee = dailyupdates || [];

  const handleEmployeeClick = (employeeId) => {
    if (onEmployeeClick) {
      onEmployeeClick(employeeId, selectedDate);
    } else {
      window.location.href = `/dashboard/dpd-collection/employee/${employeeId}?date=${selectedDate}`;
    }
  };

  const toggleRow = (employeeId) => {
    setExpandedRow(expandedRow === employeeId ? null : employeeId);
  };

  // Handle delete individual entry
  const handleDeleteEntry = async (collectionId, entryIndex, customerName) => {
    if (window.confirm(`Are you sure you want to delete ${customerName} from this collection?`)) {
      if (onDeleteEntry) {
        await onDeleteEntry(collectionId, entryIndex);
      }
    }
  };

  // Auto-save for inline editing
  const autoSave = async (collectionId, entryIndex, field, value) => {
    try {
      // Find the collection and entry
      let targetEntry = null;
      for (const employee of groupedByEmployee) {
        for (const collection of employee.collections || []) {
          if (collection._id === collectionId) {
            targetEntry = collection.Entries[entryIndex];
            break;
          }
        }
        if (targetEntry) break;
      }

      if (!targetEntry) {
        console.error('Entry not found');
        return;
      }

      let updatedEntry = { ...targetEntry };
      
      if (field === 'Collecting_Money') {
        const numValue = parseFormattedNumber(value);
        if (numValue < 0) {
          alert('Collecting money cannot be negative');
          return;
        }
        updatedEntry.Collecting_Money = numValue;
      } else {
        updatedEntry[field] = value;
      }

      if (onUpdateEntry) {
        await onUpdateEntry(collectionId, entryIndex, updatedEntry);
      }
      
      setEditingField(null);
    } catch (error) {
      console.error('Error auto-saving entry:', error);
      alert('Failed to update entry');
    }
  };

  const handleNumberInput = (e, collectionId, entryIndex) => {
    const value = e.target.value;
    const rawValue = value.replace(/,/g, '');
    
    if (rawValue === '' || /^\d*\.?\d*$/.test(rawValue)) {
      setEditValues({
        ...editValues,
        [`${collectionId}-${entryIndex}`]: rawValue
      });
    }
  };

  if (!groupedByEmployee || groupedByEmployee.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
        <div className="max-w-sm mx-auto">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No {title} found</h3>
          <p className="text-slate-500 text-sm">Try adjusting your search or add new {sub_title}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden relative mb-6">
      {loading && (
        <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
        </div>
      )}
      
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="bg-gradient-to-r from-blue-50 to-cyan-50 border-b border-gray-200">
              <th className="px-4 py-4 text-left w-12">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">S.No</span>
              </th>
              <th className="px-4 py-4 text-left">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Employee</span>
              </th>
              <th className="px-4 py-4 text-left">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Total DPD</span>
              </th>
              <th className="px-4 py-4 text-left">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Pending</span>
              </th>
              <th className="px-4 py-4 text-left">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Collected</span>
              </th>
              <th className="px-4 py-4 text-left">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Total Outstanding</span>
              </th>
              <th className="px-4 py-4 text-left">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Collected Amount</span>
              </th>
              <th className="px-4 py-4 text-left">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Collection Rate</span>
              </th>
              <th className="px-4 py-4 text-left">
                <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-200">
            {groupedByEmployee.map((employee, index) => {
              const stats = calculateEmployeeStats(employee.collections || []);
              const isExpanded = expandedRow === employee.employeeId;
              
              return (
                <React.Fragment key={employee.employeeId}>
                  <tr className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-slate-900">{getSerialNumber(index)}</span>
                        <button
                          onClick={() => toggleRow(employee.employeeId)}
                          className="text-slate-600 hover:text-slate-900 transition-colors"
                        >
                          {isExpanded ? (
                            <ChevronUp className="w-4 h-4" />
                          ) : (
                            <ChevronDown className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </td>
                    
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                          <span className="text-white font-semibold text-sm">
                            {employee.employeeName.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                          </span>
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-slate-900">{employee.employeeName}</p>
                          <p className="text-xs text-slate-500">{employee.employeeEmail || 'N/A'}</p>
                        </div>
                      </div>
                    </td>
                    
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                          <span className="text-sm font-bold text-blue-700">{stats.totalDPDCount}</span>
                        </div>
                        <span className="text-xs text-slate-600">customers</span>
                      </div>
                    </td>
                    
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <AlertCircle className="w-5 h-5 text-orange-500" />
                        <span className="text-sm font-semibold text-orange-700">{stats.pendingCount}</span>
                      </div>
                    </td>
                    
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <CheckCircle className="w-5 h-5 text-green-500" />
                        <span className="text-sm font-semibold text-green-700">{stats.collectedCount}</span>
                      </div>
                    </td>
                    
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5">
                        <TrendingUp className="w-4 h-4 text-red-600" />
                        <span className="text-sm font-semibold text-slate-900">
                          {formatCurrency(stats.totalOutstanding)}
                        </span>
                      </div>
                    </td>
                    
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5">
                        <TrendingDown className="w-4 h-4 text-green-600" />
                        <span className="text-sm font-semibold text-green-700">
                          {formatCurrency(stats.totalCollected)}
                        </span>
                      </div>
                    </td>
                    
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-[100px]">
                          <div 
                            className={`h-2 rounded-full transition-all ${
                              stats.collectionRate >= 75 ? 'bg-green-500' :
                              stats.collectionRate >= 50 ? 'bg-yellow-500' :
                              'bg-red-500'
                            }`}
                            style={{ width: `${Math.min(stats.collectionRate, 100)}%` }}
                          ></div>
                        </div>
                        <span className={`text-sm font-semibold ${
                          stats.collectionRate >= 75 ? 'text-green-700' :
                          stats.collectionRate >= 50 ? 'text-yellow-700' :
                          'text-red-700'
                        }`}>
                          {stats.collectionRate}%
                        </span>
                      </div>
                    </td>
                    
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-2">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleEmployeeClick(employee.employeeId);
                          }}
                          className="inline-flex items-center justify-center p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
                          title="View Employee Details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>

                  {/* Expanded Row - Show Individual Collections with Editable Fields */}
                  {isExpanded && employee.collections && employee.collections.length > 0 && (
                    <tr>
                      <td colSpan="9" className="px-4 py-4 bg-gray-50">
                        <div className="space-y-4">
                          <h4 className="text-sm font-semibold text-slate-700 mb-3">Customer Collection Details</h4>
                          
                          {employee.collections.map((collection) => (
                            <div key={collection._id} className="bg-white rounded-lg border border-gray-200 p-4">
                              <div className="flex items-center justify-between mb-3 pb-3 border-b border-gray-200">
                                <div className="flex items-center gap-3">
                                  <Calendar className="w-4 h-4 text-slate-500" />
                                  <span className="text-sm font-semibold text-slate-900">
                                    {formatDate(collection.Date)}
                                  </span>
                                  <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium ${
                                    collection.Upload_Method === 'excel'
                                      ? 'bg-green-100 text-green-700'
                                      : 'bg-purple-100 text-purple-700'
                                  }`}>
                                    <FileSpreadsheet className="w-3 h-3" />
                                    {collection.Upload_Method === 'excel' ? 'Excel' : 'Manual'}
                                  </span>
                                  <span className={`inline-flex px-2 py-1 rounded text-xs font-medium ${
                                    collection.Status === 'Submitted'
                                      ? 'bg-emerald-100 text-emerald-700'
                                      : collection.Status === 'Approved'
                                      ? 'bg-blue-100 text-blue-700'
                                      : collection.Status === 'Pending'
                                      ? 'bg-amber-100 text-amber-700'
                                      : 'bg-red-100 text-red-700'
                                  }`}>
                                    {collection.Status || 'N/A'}
                                  </span>
                                </div>
                                <div className="flex items-center gap-2">
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onEdit && onEdit(collection);
                                    }}
                                    className="inline-flex items-center text-slate-600 hover:text-blue-600 transition-colors cursor-pointer p-1.5 hover:bg-blue-50 rounded-lg"
                                    title="Edit Collection"
                                  >
                                    <Edit2 className="w-3.5 h-3.5" />
                                  </button>
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onDelete && onDelete(collection._id);
                                    }}
                                    className="inline-flex items-center text-slate-600 hover:text-red-600 transition-colors cursor-pointer p-1.5 hover:bg-red-50 rounded-lg"
                                    title="Delete Collection"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </div>

                              {/* Customer Entries Table */}
                              <div className="overflow-x-auto">
                                <table className="w-full text-sm">
                                  <thead>
                                    <tr className="border-b border-gray-300 bg-gray-50">
                                      <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">#</th>
                                      <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Customer</th>
                                      <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Location</th>
                                      <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Contact</th>
                                      <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Outstanding</th>
                                      <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Collected (₹)</th>
                                      <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">DPD</th>
                                      <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Status</th>
                                      <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Remarks</th>
                                      <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Action</th>
                                    </tr>
                                  </thead>
                                  <tbody>
                                    {collection.Entries?.map((entry, idx) => (
                                      <tr key={idx} className="border-b border-gray-200 hover:bg-gray-50">
                                        <td className="px-3 py-2 text-slate-600">{idx + 1}</td>
                                        
                                        <td className="px-3 py-2">
                                          <p className="text-sm font-semibold text-slate-900">{entry.Customer_Name}</p>
                                        </td>
                                        
                                        <td className="px-3 py-2">
                                          <div className="flex items-start gap-1.5">
                                            <MapPin className="w-3.5 h-3.5 text-slate-500 mt-0.5 flex-shrink-0" />
                                            <div>
                                              <p className="text-xs text-slate-900">{entry.City}</p>
                                              <p className="text-xs text-slate-500">{entry.State}</p>
                                            </div>
                                          </div>
                                        </td>
                                        
                                        <td className="px-3 py-2">
                                          <div className="flex items-center gap-1">
                                            <Phone className="w-3 h-3 text-slate-500" />
                                            <span className="text-xs text-slate-900">{entry.Contact_No || '-'}</span>
                                          </div>
                                        </td>
                                        
                                        <td className="px-3 py-2">
                                          <div className="flex items-center gap-1">
                                            <DollarSign className="w-3 h-3 text-green-600" />
                                            <span className="text-xs font-semibold text-slate-900">
                                              {formatCurrency(entry.Sum_Of_Total_Outstanding)}
                                            </span>
                                          </div>
                                        </td>
                                        
                                        <td className="px-3 py-2">
                                          {editingField === `money-${collection._id}-${idx}` ? (
                                            <input
                                              type="text"
                                              value={editValues[`${collection._id}-${idx}`] === '' ? '' : formatNumber(editValues[`${collection._id}-${idx}`] !== undefined ? editValues[`${collection._id}-${idx}`] : entry.Collecting_Money || 0)}
                                              onChange={(e) => handleNumberInput(e, collection._id, idx)}
                                              onBlur={() => {
                                                const value = editValues[`${collection._id}-${idx}`];
                                                autoSave(collection._id, idx, 'Collecting_Money', value !== undefined && value !== '' ? value : 0);
                                              }}
                                              onKeyDown={(e) => {
                                                if (e.key === 'Enter') {
                                                  const value = editValues[`${collection._id}-${idx}`];
                                                  autoSave(collection._id, idx, 'Collecting_Money', value !== undefined && value !== '' ? value : 0);
                                                } else if (e.key === 'Escape') {
                                                  setEditingField(null);
                                                }
                                              }}
                                              onFocus={(e) => e.target.select()}
                                              className="w-full px-2 py-1 border border-blue-300 rounded focus:ring-2 focus:ring-blue-500 text-xs font-semibold"
                                              placeholder="Amount"
                                              autoFocus
                                            />
                                          ) : (
                                            <div 
                                              className="flex items-center gap-1 cursor-pointer hover:bg-blue-50 px-2 py-1 rounded transition-colors"
                                              onClick={() => {
                                                setEditingField(`money-${collection._id}-${idx}`);
                                                setEditValues({
                                                  ...editValues,
                                                  [`${collection._id}-${idx}`]: entry.Collecting_Money || 0
                                                });
                                              }}
                                            >
                                              <Wallet className="w-3 h-3 text-blue-600" />
                                              <span className="text-xs font-semibold text-blue-700">
                                                {formatCurrency(entry.Collecting_Money || 0)}
                                              </span>
                                            </div>
                                          )}
                                        </td>
                                        
                                        <td className="px-3 py-2">
                                          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-bold ${
                                            entry.Max_of_DPD > 30 ? 'bg-red-100 text-red-700' : 
                                            entry.Max_of_DPD > 15 ? 'bg-orange-100 text-orange-700' : 
                                            'bg-green-100 text-green-700'
                                          }`}>
                                            <Clock className="w-3 h-3" />
                                            {entry.Max_of_DPD} days
                                          </span>
                                        </td>
                                        
                                        <td className="px-3 py-2">
                                          {editingField === `status-${collection._id}-${idx}` ? (
                                            <select
                                              value={editValues[`status-${collection._id}-${idx}`] || entry.Status}
                                              onChange={(e) => {
                                                setEditValues({
                                                  ...editValues,
                                                  [`status-${collection._id}-${idx}`]: e.target.value
                                                });
                                                autoSave(collection._id, idx, 'Status', e.target.value);
                                              }}
                                              onBlur={() => setEditingField(null)}
                                              onKeyDown={(e) => {
                                                if (e.key === 'Escape') {
                                                  setEditingField(null);
                                                }
                                              }}
                                              className="w-full px-2 py-1 border border-blue-300 rounded focus:ring-2 focus:ring-blue-500 text-xs font-semibold"
                                              autoFocus
                                            >
                                              <option value="Collected">Collected</option>
                                              <option value="Pending">Pending</option>
                                              <option value="Partial">Partial-Collected</option>
                                            </select>
                                          ) : (
                                            <span 
                                              className={`inline-flex px-2 py-1 rounded text-xs font-semibold cursor-pointer hover:ring-2 hover:ring-blue-300 transition-all ${
                                                entry.Status === 'Collected' ? 'bg-green-50 text-green-700 border border-green-200' :
                                                entry.Status === 'Contacted' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                                                entry.Status === 'Failed' ? 'bg-red-50 text-red-700 border border-red-200' :
                                                entry.Status === 'Partial' ? 'bg-yellow-50 text-yellow-700 border border-yellow-200' :
                                                'bg-orange-50 text-orange-700 border border-orange-200'
                                              }`}
                                              onClick={() => {
                                                setEditingField(`status-${collection._id}-${idx}`);
                                                setEditValues({
                                                  ...editValues,
                                                  [`status-${collection._id}-${idx}`]: entry.Status
                                                });
                                              }}
                                            >
                                              {entry.Status}
                                            </span>
                                          )}
                                        </td>
                                        
                                        <td className="px-3 py-2">
                                          {editingField === `remarks-${collection._id}-${idx}` ? (
                                            <textarea
                                              value={editValues[`remarks-${collection._id}-${idx}`] !== undefined ? editValues[`remarks-${collection._id}-${idx}`] : entry.Remarks || ''}
                                              onChange={(e) => setEditValues({
                                                ...editValues,
                                                [`remarks-${collection._id}-${idx}`]: e.target.value
                                              })}
                                              onBlur={() => {
                                                autoSave(collection._id, idx, 'Remarks', editValues[`remarks-${collection._id}-${idx}`] || '');
                                              }}
                                              onKeyDown={(e) => {
                                                if (e.key === 'Enter' && e.ctrlKey) {
                                                  autoSave(collection._id, idx, 'Remarks', editValues[`remarks-${collection._id}-${idx}`] || '');
                                                } else if (e.key === 'Escape') {
                                                  setEditingField(null);
                                                }
                                              }}
                                              onFocus={(e) => e.target.select()}
                                              className="w-full px-2 py-1 border border-blue-300 rounded focus:ring-2 focus:ring-blue-500 text-xs resize-none"
                                              rows="2"
                                              placeholder="Remarks..."
                                              autoFocus
                                            />
                                          ) : (
                                            <p 
                                              className="text-xs text-slate-600 max-w-xs truncate cursor-pointer hover:bg-blue-50 px-2 py-1 rounded transition-colors" 
                                              title={entry.Remarks}
                                              onClick={() => {
                                                setEditingField(`remarks-${collection._id}-${idx}`);
                                                setEditValues({
                                                  ...editValues,
                                                  [`remarks-${collection._id}-${idx}`]: entry.Remarks || ''
                                                });
                                              }}
                                            >
                                              {entry.Remarks || '-'}
                                            </p>
                                          )}
                                        </td>
                                        
                                        {/* NEW: Delete Entry Button */}
                                        <td className="px-3 py-2">
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              handleDeleteEntry(collection._id, idx, entry.Customer_Name);
                                            }}
                                            className="inline-flex items-center justify-center p-1.5 text-red-600 hover:text-red-700 hover:bg-red-50 rounded-lg transition-colors"
                                            title="Delete Entry"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              </div>
                            </div>
                          ))}
                        </div>
                      </td>
                    </tr>
                  )}
                </React.Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}