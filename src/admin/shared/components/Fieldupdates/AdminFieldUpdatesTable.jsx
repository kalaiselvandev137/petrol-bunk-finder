// import React, { useState } from 'react';
// import { Search, Edit2, Trash2, Eye, MapPin, Building2, Calendar, ChevronDown, ChevronUp, Phone, User, CheckCircle, Clock, AlertCircle, Camera } from 'lucide-react';
// import apiendpoint from '../../../../shared/services/apiendpoint/apiendpoint';

// const formatDate = (date) => {
//   if (!date) return 'N/A';
//   const dateObj = new Date(date);
//   return dateObj.toLocaleDateString('en-IN', {
//     day: '2-digit',
//     month: 'short',
//     year: 'numeric'
//   });
// };

// const calculateEmployeeStats = (visits) => {
//   let totalVisits = visits.length;
//   let submittedCount = 0;
//   let approvedCount = 0;
//   let pendingCount = 0;
//   let withPhotos = 0;

//   visits.forEach(visit => {
//     const status = visit.Status || 'Submitted';
//     if (status === 'Submitted') submittedCount++;
//     else if (status === 'Approved') approvedCount++;
//     else if (status === 'In Review' || status === 'Needs Clarification') pendingCount++;
    
//     if (visit.Visit_Image) withPhotos++;
//   });

//   return {
//     totalVisits,
//     submittedCount,
//     approvedCount,
//     pendingCount,
//     withPhotos,
//     approvalRate: totalVisits > 0 ? ((approvedCount / totalVisits) * 100).toFixed(1) : 0,
//     photoRate: totalVisits > 0 ? ((withPhotos / totalVisits) * 100).toFixed(1) : 0
//   };
// };



// export default function AdminFieldUpdatesTable({ 
//   dailyupdates, 
//   loading, 
//   title, 
//   sub_title, 
//   onEmployeeClick, 
//   onEdit, 
//   onDelete,
//   currentPage = 1,
//   itemsPerPage = 10,
//   first = 0,
//   selectedDate 
// }) {
//   const [expandedRow, setExpandedRow] = useState(null);
//   const [imageModalOpen, setImageModalOpen] = useState(false);
//   const [selectedImage, setSelectedImage] = useState(null);

//   const getSerialNumber = (index) => {
//     const startIndex = first !== undefined ? first : (currentPage - 1) * itemsPerPage;
//     return startIndex + index + 1;
//   };

//   const employeeList = Array.isArray(dailyupdates) ? dailyupdates : [];

//   const handleEmployeeClick = (employeeId) => {
//     if (onEmployeeClick) {
//       onEmployeeClick(employeeId, selectedDate);
//     }
//   };

//   const toggleRow = (employeeId) => {
//     setExpandedRow(expandedRow === employeeId ? null : employeeId);
//   };

//   const openImageModal = (imageUrl) => {
//     setSelectedImage(imageUrl);
//     setImageModalOpen(true);
//   };

//   const closeImageModal = () => {
//     setImageModalOpen(false);
//     setSelectedImage(null);
//   };

//   if (!employeeList || employeeList.length === 0) {
//     return (
//       <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
//         <div className="max-w-sm mx-auto">
//           <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
//             <Search className="w-8 h-8 text-gray-400" />
//           </div>
//           <h3 className="text-lg font-semibold text-slate-900 mb-2">No {title} found</h3>
//           <p className="text-slate-500 text-sm">Try adjusting your search or filters</p>
//         </div>
//       </div>
//     );
//   }

//   return (
//     <>
//       <div className="bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden relative mb-6">
//         {loading && (
//           <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
//             <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
//           </div>
//         )}
        
//         <div className="overflow-x-auto">
//           <table className="w-full">
//             <thead>
//               <tr className="bg-gradient-to-r from-blue-50 to-cyan-50 border-b border-gray-200">
//                 <th className="px-4 py-4 text-left w-12">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">S.No</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Employee</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Total Visits</span>
//                 </th>
//                 {/* <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Submitted</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Approved</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Pending Review</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Approval Rate</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Actions</span>
//                 </th> */}
//               </tr>
//             </thead>
//             <tbody className="divide-y divide-gray-200">
//               {employeeList.map((employee, index) => {
//                 const stats = calculateEmployeeStats(employee.visits || []);
//                 const isExpanded = expandedRow === employee.employeeId;
                
//                 return (
//                   <React.Fragment key={employee.employeeId || index}>
//                     <tr className="hover:bg-gray-50 transition-colors">
//                       <td className="px-4 py-4">
//                         <div className="flex items-center gap-2">
//                           <span className="text-sm font-semibold text-slate-900">{getSerialNumber(index)}</span>
//                           <button
//                             onClick={() => toggleRow(employee.employeeId)}
//                             className="text-slate-600 hover:text-slate-900 transition-colors"
//                           >
//                             {isExpanded ? (
//                               <ChevronUp className="w-4 h-4" />
//                             ) : (
//                               <ChevronDown className="w-4 h-4" />
//                             )}
//                           </button>
//                         </div>
//                       </td>
                      
//                       <td className="px-4 py-4">
//                         <div className="flex items-center gap-3">
//                           <div className="w-10 h-10 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
//                             <span className="text-white font-semibold text-sm">
//                               {employee.employeeName?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'NA'}
//                             </span>
//                           </div>
//                           <div>
//                             <p className="text-sm font-semibold text-slate-900">{employee.employeeName || 'Unknown'}</p>
//                             <p className="text-xs text-slate-500">{employee.employeeEmail || 'N/A'}</p>
//                           </div>
//                         </div>
//                       </td>
                      
//                       <td className="px-4 py-4">
//                         <div className="flex items-center gap-2">
//                           <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
//                             <span className="text-sm font-bold text-blue-700">{stats.totalVisits}</span>
//                           </div>
//                           <span className="text-xs text-slate-600">visits</span>
//                         </div>
//                       </td>
                      
//                       {/* <td className="px-4 py-4">
//                         <div className="flex items-center gap-2">
//                           <Clock className="w-5 h-5 text-blue-500" />
//                           <span className="text-sm font-semibold text-blue-700">{stats.submittedCount}</span>
//                         </div>
//                       </td> */}
                      
//                       {/* <td className="px-4 py-4">
//                         <div className="flex items-center gap-2">
//                           <CheckCircle className="w-5 h-5 text-green-500" />
//                           <span className="text-sm font-semibold text-green-700">{stats.approvedCount}</span>
//                         </div>
//                       </td> */}
                      
//                       {/* <td className="px-4 py-4">
//                         <div className="flex items-center gap-2">
//                           <AlertCircle className="w-5 h-5 text-orange-500" />
//                           <span className="text-sm font-semibold text-orange-700">{stats.pendingCount}</span>
//                         </div>
//                       </td> */}
                      
//                       {/* <td className="px-4 py-4">
//                         <div className="flex items-center gap-2">
//                           <div className="flex-1 bg-gray-200 rounded-full h-2 max-w-[100px]">
//                             <div 
//                               className={`h-2 rounded-full transition-all ${
//                                 stats.approvalRate >= 75 ? 'bg-green-500' :
//                                 stats.approvalRate >= 50 ? 'bg-yellow-500' :
//                                 'bg-red-500'
//                               }`}
//                               style={{ width: `${Math.min(stats.approvalRate, 100)}%` }}
//                             ></div>
//                           </div>
//                           <span className={`text-sm font-semibold ${
//                             stats.approvalRate >= 75 ? 'text-green-700' :
//                             stats.approvalRate >= 50 ? 'text-yellow-700' :
//                             'text-red-700'
//                           }`}>
//                             {stats.approvalRate}%
//                           </span>
//                         </div>
//                       </td> */}
                      
//                       {/* <td className="px-4 py-4">
//                         <div className="flex items-center gap-2">
//                           <button
//                             onClick={(e) => {
//                               e.stopPropagation();
//                               handleEmployeeClick(employee.employeeId);
//                             }}
//                             className="inline-flex items-center justify-center p-2 text-blue-600 hover:text-blue-700 hover:bg-blue-50 rounded-lg transition-colors"
//                             title="View Employee Details"
//                           >
//                             <Eye className="w-4 h-4" />
//                           </button>
//                         </div>
//                       </td> */}
//                     </tr>

//                     {/* Expanded Row - Show Individual Visits with Images */}
//                     {isExpanded && employee.visits && employee.visits.length > 0 && (
//                       <tr>
//                         <td colSpan="8" className="px-4 py-4 bg-gray-50">
//                           <div className="space-y-2">
//                             <h4 className="text-sm font-semibold text-slate-700 mb-3">Field Visit Records</h4>
//                             <div className="overflow-x-auto">
//                               <table className="w-full text-sm">
//                                 <thead>
//                                   <tr className="border-b border-gray-300">
//                                     <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">#</th>
//                                     <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Image</th>
//                                     <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Visit Date</th>
//                                     <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Location</th>
//                                     <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Petrol Bunk</th>
//                                     <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Oil Company</th>
//                                     <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Dealer</th>
//                                     <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Status</th>
//                                     <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Actions</th>
//                                   </tr>
//                                 </thead>
//                                 <tbody>
//                                   {employee.visits.map((visit, idx) => (
//                                     <tr key={visit._id} className="border-b border-gray-200 hover:bg-white">
//                                       <td className="px-3 py-2 text-slate-600">{idx + 1}</td>
//                                       <td className="px-3 py-2">
//                                         {visit.Visit_Image ? (
//                                           <div 
//                                             className="w-16 h-16 rounded-lg overflow-hidden cursor-pointer hover:ring-2 hover:ring-blue-500 transition-all"
//                                             onClick={() => openImageModal(`${apiendpoint()}/${visit.Visit_Image}`)}
//                                           >
//                                             <img 
//                                               src={`${apiendpoint()}/${visit.Visit_Image}`} 
//                                               alt={visit.Bunk_Name}
//                                               className="w-full h-full object-cover"
//                                               onError={(e) => {
//                                                 e.target.parentElement.innerHTML = `<div class="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center"><svg class="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg></div>`;
//                                               }}
//                                             />
//                                           </div>
//                                         ) : (
//                                           <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center">
//                                             <Camera className="w-6 h-6 text-gray-400" />
//                                           </div>
//                                         )}
//                                       </td>
//                                       <td className="px-3 py-2 text-slate-900">
//                                         <div className="flex items-center gap-1.5">
//                                           <Calendar className="w-3.5 h-3.5 text-slate-500" />
//                                           {formatDate(visit.Visit_Date)}
//                                         </div>
//                                       </td>
//                                       <td className="px-3 py-2">
//                                         <div className="flex items-start gap-1.5">
//                                           <MapPin className="w-3.5 h-3.5 text-slate-500 mt-0.5" />
//                                           <div>
//                                             <p className="text-slate-900 font-medium">{visit.City_Name}</p>
//                                             <p className="text-xs text-slate-500">{visit.State_Name}</p>
//                                           </div>
//                                         </div>
//                                       </td>
//                                       <td className="px-3 py-2 font-medium text-slate-900">
//                                         {visit.Bunk_Name}
//                                       </td>
//                                       <td className="px-3 py-2">
//                                         <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-orange-100 text-orange-700">
//                                           <Building2 className="w-3 h-3" />
//                                           {visit.Oil_Company}
//                                         </span>
//                                       </td>
//                                       <td className="px-3 py-2">
//                                         <div>
//                                           <p className="text-slate-900 font-medium">{visit.Dealer_Name}</p>
//                                           <div className="flex items-center gap-1 text-xs text-slate-500">
//                                             <Phone className="w-3 h-3" />
//                                             {visit.Dealer_Contact}
//                                           </div>
//                                         </div>
//                                       </td>
//                                       <td className="px-3 py-2">
//                                         <span className={`inline-flex px-2 py-1 rounded text-xs font-medium ${
//                                           visit.Status === 'Submitted'
//                                             ? 'bg-blue-100 text-blue-700'
//                                             : visit.Status === 'Approved'
//                                             ? 'bg-green-100 text-green-700'
//                                             : visit.Status === 'In Review'
//                                             ? 'bg-amber-100 text-amber-700'
//                                             : 'bg-red-100 text-red-700'
//                                         }`}>
//                                           {visit.Status || 'N/A'}
//                                         </span>
//                                       </td>
//                                       <td className="px-3 py-2">
//                                         <div className="flex items-center gap-2">
//                                           <button
//                                             type="button"
//                                             onClick={(e) => {
//                                               e.stopPropagation();
//                                               onEdit && onEdit(visit);
//                                             }}
//                                             className="inline-flex items-center text-slate-600 hover:text-blue-600 transition-colors cursor-pointer p-1.5 hover:bg-blue-50 rounded-lg"
//                                             title="Edit Visit"
//                                           >
//                                             <Edit2 className="w-3.5 h-3.5" />
//                                           </button>
//                                           <button
//                                             type="button"
//                                             onClick={(e) => {
//                                               e.stopPropagation();
//                                               onDelete && onDelete(visit._id);
//                                             }}
//                                             className="inline-flex items-center text-slate-600 hover:text-red-600 transition-colors cursor-pointer p-1.5 hover:bg-red-50 rounded-lg"
//                                             title="Delete Visit"
//                                           >
//                                             <Trash2 className="w-3.5 h-3.5" />
//                                           </button>
//                                         </div>
//                                       </td>
//                                     </tr>
//                                   ))}
//                                 </tbody>
//                               </table>
//                             </div>
//                           </div>
//                         </td>
//                       </tr>
//                     )}
//                   </React.Fragment>
//                 );
//               })}
//             </tbody>
//           </table>
//         </div>
//       </div>

//       {/* Image Modal */}
//       {imageModalOpen && selectedImage && (
//         <div 
//           className="fixed inset-0 bg-black/40 backdrop-blur-sm  flex items-center justify-center z-50 p-4"
//           onClick={closeImageModal}
//         >
//           <div className="relative max-w-6xl max-h-full">
//             <button
//               onClick={closeImageModal}
//               className="absolute -top-12 right-0 text-white hover:text-gray-300 transition-colors"
//             >
//               <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                 <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
//               </svg>
//             </button>
//             <img 
//               src={selectedImage} 
//               alt="Visit" 
//               className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
//               onClick={(e) => e.stopPropagation()}
//             />
//           </div>
//         </div>
//       )}
//     </>
//   );
// }

import React, { useState } from 'react';
import { Search, Edit2, Trash2, Eye, MapPin, Building2, Calendar, ChevronDown, ChevronUp, Phone, User, CheckCircle, Clock, AlertCircle, Camera } from 'lucide-react';
import apiendpoint from '../../../../shared/services/apiendpoint/apiendpoint';

const formatDate = (date) => {
  if (!date) return 'N/A';
  const dateObj = new Date(date);
  return dateObj.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const formatDateTime = (date) => {
  if (!date) return 'N/A';
  const dateObj = new Date(date);
  return dateObj.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
};

const calculateEmployeeStats = (visits) => {
  let totalVisits = visits.length;
  let submittedCount = 0;
  let approvedCount = 0;
  let pendingCount = 0;
  let withPhotos = 0;

  visits.forEach(visit => {
    const status = visit.Status || 'Submitted';
    if (status === 'Submitted') submittedCount++;
    else if (status === 'Approved') approvedCount++;
    else if (status === 'In Review' || status === 'Needs Clarification') pendingCount++;
    
    if (visit.Visit_Image) withPhotos++;
  });

  return {
    totalVisits,
    submittedCount,
    approvedCount,
    pendingCount,
    withPhotos,
    approvalRate: totalVisits > 0 ? ((approvedCount / totalVisits) * 100).toFixed(1) : 0,
    photoRate: totalVisits > 0 ? ((withPhotos / totalVisits) * 100).toFixed(1) : 0
  };
};



export default function AdminFieldUpdatesTable({ 
  dailyupdates, 
  loading, 
  title, 
  sub_title, 
  onEmployeeClick, 
  onEdit, 
  onDelete,
  currentPage = 1,
  itemsPerPage = 10,
  first = 0,
  selectedDate 
}) {
  const [expandedRow, setExpandedRow] = useState(null);
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);

  const getSerialNumber = (index) => {
    const startIndex = first !== undefined ? first : (currentPage - 1) * itemsPerPage;
    return startIndex + index + 1;
  };

  const employeeList = Array.isArray(dailyupdates) ? dailyupdates : [];

  const handleEmployeeClick = (employeeId) => {
    if (onEmployeeClick) {
      onEmployeeClick(employeeId, selectedDate);
    }
  };

  const toggleRow = (employeeId) => {
    setExpandedRow(expandedRow === employeeId ? null : employeeId);
  };

  const openImageModal = (imageUrl) => {
    setSelectedImage(imageUrl);
    setImageModalOpen(true);
  };

  const closeImageModal = () => {
    setImageModalOpen(false);
    setSelectedImage(null);
  };

  if (!employeeList || employeeList.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
        <div className="max-w-sm mx-auto">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No {title} found</h3>
          <p className="text-slate-500 text-sm">Try adjusting your search or filters</p>
        </div>
      </div>
    );
  }

  return (
    <>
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
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Total Visits</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {employeeList.map((employee, index) => {
                const stats = calculateEmployeeStats(employee.visits || []);
                const isExpanded = expandedRow === employee.employeeId;
                
                return (
                  <React.Fragment key={employee.employeeId || index}>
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
                              {employee.employeeName?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'NA'}
                            </span>
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">{employee.employeeName || 'Unknown'}</p>
                            <p className="text-xs text-slate-500">{employee.employeeEmail || 'N/A'}</p>
                          </div>
                        </div>
                      </td>
                      
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-10 h-10 rounded-full bg-blue-100 flex items-center justify-center">
                            <span className="text-sm font-bold text-blue-700">{stats.totalVisits}</span>
                          </div>
                          <span className="text-xs text-slate-600">visits</span>
                        </div>
                      </td>
                    </tr>

                    {/* Expanded Row - Show Individual Visits with Images */}
                    {isExpanded && employee.visits && employee.visits.length > 0 && (
                      <tr>
                        <td colSpan="8" className="px-4 py-4 bg-gray-50">
                          <div className="space-y-2">
                            <h4 className="text-sm font-semibold text-slate-700 mb-3">Field Visit Records</h4>
                            <div className="overflow-x-auto">
                              <table className="w-full text-sm">
                                <thead>
                                  <tr className="border-b border-gray-300">
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">#</th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Image</th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Visit Date</th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Created Time</th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Location</th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Petrol Bunk</th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Oil Company</th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Dealer</th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Status</th>
                                    <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Actions</th>
                                  </tr>
                                </thead>
                                <tbody>
                                  {employee.visits.map((visit, idx) => (
                                    <tr key={visit._id} className="border-b border-gray-200 hover:bg-white">
                                      <td className="px-3 py-2 text-slate-600">{idx + 1}</td>
                                      <td className="px-3 py-2">
                                        {visit.Visit_Image ? (
                                          <div 
                                            className="w-16 h-16 rounded-lg overflow-hidden cursor-pointer hover:ring-2 hover:ring-blue-500 transition-all"
                                            onClick={() => openImageModal(`${apiendpoint()}/${visit.Visit_Image}`)}
                                          >
                                            <img 
                                              src={`${apiendpoint()}/${visit.Visit_Image}`} 
                                              alt={visit.Bunk_Name}
                                              className="w-full h-full object-cover"
                                              onError={(e) => {
                                                e.target.parentElement.innerHTML = `<div class="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center"><svg class="w-6 h-6 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"></path></svg></div>`;
                                              }}
                                            />
                                          </div>
                                        ) : (
                                          <div className="w-16 h-16 bg-gray-100 rounded-lg flex items-center justify-center">
                                            <Camera className="w-6 h-6 text-gray-400" />
                                          </div>
                                        )}
                                      </td>
                                      <td className="px-3 py-2 text-slate-900">
                                        <div className="flex items-center gap-1.5">
                                          <Calendar className="w-3.5 h-3.5 text-slate-500" />
                                          {formatDate(visit.Visit_Date)}
                                        </div>
                                      </td>
                                      <td className="px-3 py-2 text-slate-900">
                                        <div className="flex items-center gap-1.5">
                                          <Clock className="w-3.5 h-3.5 text-blue-500" />
                                          <span className="text-xs">{formatDateTime(visit.createdAt)}</span>
                                        </div>
                                      </td>
                                      <td className="px-3 py-2">
                                        <div className="flex items-start gap-1.5">
                                          <MapPin className="w-3.5 h-3.5 text-slate-500 mt-0.5" />
                                          <div>
                                            <p className="text-slate-900 font-medium">{visit.City_Name}</p>
                                            <p className="text-xs text-slate-500">{visit.State_Name}</p>
                                          </div>
                                        </div>
                                      </td>
                                      <td className="px-3 py-2 font-medium text-slate-900">
                                        {visit.Bunk_Name}
                                      </td>
                                      <td className="px-3 py-2">
                                        <span className="inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium bg-orange-100 text-orange-700">
                                          <Building2 className="w-3 h-3" />
                                          {visit.Oil_Company}
                                        </span>
                                      </td>
                                      <td className="px-3 py-2">
                                        <div>
                                          <p className="text-slate-900 font-medium">{visit.Dealer_Name}</p>
                                          <div className="flex items-center gap-1 text-xs text-slate-500">
                                            <Phone className="w-3 h-3" />
                                            {visit.Dealer_Contact}
                                          </div>
                                        </div>
                                      </td>
                                      <td className="px-3 py-2">
                                        <span className={`inline-flex px-2 py-1 rounded text-xs font-medium ${
                                          visit.Status === 'Submitted'
                                            ? 'bg-blue-100 text-blue-700'
                                            : visit.Status === 'Approved'
                                            ? 'bg-green-100 text-green-700'
                                            : visit.Status === 'In Review'
                                            ? 'bg-amber-100 text-amber-700'
                                            : 'bg-red-100 text-red-700'
                                        }`}>
                                          {visit.Status || 'N/A'}
                                        </span>
                                      </td>
                                      <td className="px-3 py-2">
                                        <div className="flex items-center gap-2">
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              onEdit && onEdit(visit);
                                            }}
                                            className="inline-flex items-center text-slate-600 hover:text-blue-600 transition-colors cursor-pointer p-1.5 hover:bg-blue-50 rounded-lg"
                                            title="Edit Visit"
                                          >
                                            <Edit2 className="w-3.5 h-3.5" />
                                          </button>
                                          <button
                                            type="button"
                                            onClick={(e) => {
                                              e.stopPropagation();
                                              onDelete && onDelete(visit._id);
                                            }}
                                            className="inline-flex items-center text-slate-600 hover:text-red-600 transition-colors cursor-pointer p-1.5 hover:bg-red-50 rounded-lg"
                                            title="Delete Visit"
                                          >
                                            <Trash2 className="w-3.5 h-3.5" />
                                          </button>
                                        </div>
                                      </td>
                                    </tr>
                                  ))}
                                </tbody>
                              </table>
                            </div>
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

      {/* Image Modal */}
      {imageModalOpen && selectedImage && (
        <div 
          className="fixed inset-0 bg-black/40 backdrop-blur-sm  flex items-center justify-center z-50 p-4"
          onClick={closeImageModal}
        >
          <div className="relative max-w-6xl max-h-full">
            <button
              onClick={closeImageModal}
              className="absolute -top-12 right-0 text-white hover:text-gray-300 transition-colors"
            >
              <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
            <img 
              src={selectedImage} 
              alt="Visit" 
              className="max-w-full max-h-[90vh] object-contain rounded-lg shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}
    </>
  );
}