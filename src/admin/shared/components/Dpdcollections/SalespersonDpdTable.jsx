// import React, { useState } from 'react';
// import { Search, Edit2, Calendar, MapPin, Phone, DollarSign, Clock, Wallet, Check, X } from 'lucide-react';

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

// // Edit Modal Component
// const EditModal = ({ entry, editValues, setEditValues, onSave, onCancel }) => {

//   const [rawMoneyValue, setRawMoneyValue] = React.useState(editValues.Collecting_Money?.toString() || '0');

//   const handleMoneyInput = (e) => {
//     const input = e.target;
//     const value = e.target.value;
    
//     // Remove all commas to get raw value
//     const rawValue = value.replace(/,/g, '');
    
//     // Allow empty string or valid numbers (including decimals)
//     if (rawValue === '' || /^\d*\.?\d*$/.test(rawValue)) {
//       setRawMoneyValue(rawValue);
//       setEditValues({...editValues, Collecting_Money: rawValue});
//     }
//   };
//   return (
//     <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
//       <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
//         <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4">
//           <h3 className="text-lg font-semibold text-slate-900">Edit Entry</h3>
//           <p className="text-sm text-slate-600 mt-1">{entry.Customer_Name}</p>
//         </div>
        
//         <div className="px-6 py-4 space-y-4">
//           {/* <div>
//             <label className="block text-sm font-medium text-slate-700 mb-2">
//               Collecting Money (₹)
//             </label>
//             <input
//               type="number" 
//               value={editValues.Collecting_Money}
//               onChange={(e) => setEditValues({...editValues, Collecting_Money: e.target.value})}
//               className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
//               min="0"
//               step="0.01"
//               placeholder="Enter amount"
//             />
//           </div> */}
//              <div>
//             <label className="block text-sm font-medium text-slate-700 mb-2">
//               Collecting Money (₹)
//             </label>
//             <input
//               type="text" 
//               value={rawMoneyValue === '' ? '' : formatNumber(rawMoneyValue)}
//               onChange={handleMoneyInput}
//               className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
//               placeholder="Enter amount"
//             />
//           </div>

//           <div>
//             <label className="block text-sm font-medium text-slate-700 mb-2">
//               Status
//             </label>
//             <select
//               value={editValues.Status}
//               onChange={(e) => setEditValues({...editValues, Status: e.target.value})}
//               className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
//             >
//               <option value="Collected">Collected</option>
//               {/* <option value="Contacted">Contacted</option>
//               <option value="Failed">Failed</option> */}
//               <option value="Pending">Pending</option>
//               <option value="Partial">Partial-Collected</option>
//             </select>
//           </div>

//           <div>
//             <label className="block text-sm font-medium text-slate-700 mb-2">
//               Remarks
//             </label>
//             <textarea
//               value={editValues.Remarks}
//               onChange={(e) => setEditValues({...editValues, Remarks: e.target.value})}
//               className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm resize-none"
//               rows="3"
//               placeholder="Enter remarks..."
//             />
//           </div>
//         </div>

//         <div className="sticky bottom-0 bg-gray-50 px-6 py-4 flex gap-3 border-t border-gray-200">
//           <button
//             onClick={onCancel}
//             className="flex-1 px-4 py-2 text-slate-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors font-medium"
//           >
//             Cancel
//           </button>
//           <button
//             onClick={onSave}
//             className="flex-1 px-4 py-2 text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors font-medium"
//           >
//             Save Changes
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// };

// // Mobile Card Component
// const MobileCard = ({ entry, serialNumber, onEdit }) => {
//   return (
//     <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
//       <div className="flex items-start justify-between mb-3">
//         <div className="flex-1">
//           <div className="flex items-center gap-2 mb-1">
//             <span className="text-xs font-semibold text-slate-500">#{serialNumber}</span>
//             <span className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${
//               entry.Status === 'Collected' ? 'bg-green-50 text-green-700' :
//               entry.Status === 'Contacted' ? 'bg-blue-50 text-blue-700' :
//               entry.Status === 'Failed' ? 'bg-red-50 text-red-700' :
//               'bg-yellow-50 text-yellow-700'
//             }`}>
//               {entry.Status}
//             </span>
//           </div>
//           <h3 className="text-base font-semibold text-slate-900">{entry.Customer_Name}</h3>
//         </div>
//         <button
//           onClick={onEdit}
//           className="p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
//         >
//           <Edit2 className="w-5 h-5" />
//         </button>
//       </div>

//       <div className="space-y-2">
//         <div className="flex items-start gap-2">
//           <MapPin className="w-4 h-4 text-slate-500 mt-0.5 flex-shrink-0" />
//           <div className="flex-1">
//             <p className="text-sm text-slate-900">{entry.City}</p>
//             <p className="text-xs text-slate-500">{entry.State}</p>
//           </div>
//         </div>

//         <div className="flex items-center gap-2">
//           <Phone className="w-4 h-4 text-slate-500 flex-shrink-0" />
//           <span className="text-sm text-slate-900">{entry.Contact_No || '-'}</span>
//         </div>

//         <div className="flex items-center gap-2">
//           <Calendar className="w-4 h-4 text-slate-500 flex-shrink-0" />
//           <span className="text-sm text-slate-900">{formatDate(entry.collectionDate)}</span>
//         </div>
//       </div>

//       <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-gray-200">
//         <div>
//           <p className="text-xs text-slate-500 mb-1">Outstanding</p>
//           <div className="flex items-center gap-1">
//             <DollarSign className="w-4 h-4 text-green-600" />
//             <span className="text-sm font-semibold text-slate-900">
//               {formatCurrency(entry.Sum_Of_Total_Outstanding)}
//             </span>
//           </div>
//         </div>

//         <div>
//           <p className="text-xs text-slate-500 mb-1">Collected</p>
//           <div className="flex items-center gap-1">
//             <Wallet className="w-4 h-4 text-blue-600" />
//             <span className="text-sm font-semibold text-blue-700">
//               {formatCurrency(entry.Collecting_Money || 0)}
//             </span>
//           </div>
//         </div>
//       </div>

//       <div className="mt-3 pt-3 border-t border-gray-200">
//         <div className="flex items-center justify-between">
//           <span className="text-xs text-slate-500">DPD</span>
//           <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold ${
//             entry.Max_of_DPD > 30 ? 'bg-red-100 text-red-700' : 
//             entry.Max_of_DPD > 15 ? 'bg-orange-100 text-orange-700' : 
//             'bg-green-100 text-green-700'
//           }`}>
//             <Clock className="w-3 h-3" />
//             {entry.Max_of_DPD} days
//           </span>
//         </div>
//       </div>

//       {entry.Remarks && (
//         <div className="mt-3 pt-3 border-t border-gray-200">
//           <p className="text-xs text-slate-500 mb-1">Remarks</p>
//           <p className="text-sm text-slate-600">{entry.Remarks}</p>
//         </div>
//       )}
//     </div>
//   );
// };

// export default function SalespersonDpdTable({ 
//   dailyupdates, 
//   loading, 
//   onUpdateEntry, 
//   title, 
//   sub_title,
//   currentPage = 1,
//   itemsPerPage = 10,
//   first = 0 
// }) {
//   const [editingEntry, setEditingEntry] = useState(null);
//   const [editValues, setEditValues] = useState({});
//   const [showModal, setShowModal] = useState(false);
//   const [editingField, setEditingField] = useState(null); // Track which field is being edited

//   const getSerialNumber = (index) => {
//     const startIndex = first !== undefined ? first : (currentPage - 1) * itemsPerPage;
//     return startIndex + index + 1;
//   };

//   const startEdit = (collectionId, entryIndex, entry) => {
//     setEditingEntry({ collectionId, entryIndex, entry });
//     setEditValues({
//       Collecting_Money: entry.Collecting_Money || 0,
//       Remarks: entry.Remarks || '',
//       Status: entry.Status || 'Pending'
//     });
//     setShowModal(true);
//   };

//   const cancelEdit = () => {
//     setEditingEntry(null);
//     setEditValues({});
//     setShowModal(false);
//   };

//   const saveEdit = async () => {
//     try {
//       if (editValues.Collecting_Money < 0) {
//         alert('Collecting money cannot be negative');
//         return;
//       }

//       if (!editingEntry) return;

//       const updatedEntry = {
//         ...editingEntry.entry,
//         Collecting_Money: parseFloat(editValues.Collecting_Money) || 0,
//         Remarks: editValues.Remarks,
//         Status: editValues.Status
//       };

//       await onUpdateEntry(editingEntry.collectionId, editingEntry.entryIndex, updatedEntry);
      
//       setEditingEntry(null);
//       setEditValues({});
//       setShowModal(false);
//     } catch (error) {
//       console.error('Error saving entry:', error);
//       alert('Failed to update entry');
//     }
//   };

//   // Auto-save for inline editing
//   const autoSave = async (collectionId, entryIndex, field, value) => {
//     try {
//       const entry = dailyupdates.find(e => e.collectionId === collectionId && e.entryIndex === entryIndex);
//       if (!entry) return;

//       let updatedEntry = { ...entry };
      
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

//       await onUpdateEntry(collectionId, entryIndex, updatedEntry);
//       setEditingField(null);
//     } catch (error) {
//       console.error('Error auto-saving entry:', error);
//       alert('Failed to update entry');
//     }
//   };

//   const handleNumberInput = (e, collectionId, entryIndex) => {
//     const input = e.target;
//     const cursorPosition = input.selectionStart;
//     const value = e.target.value;
    
//     // Remove all commas to get raw value
//     const rawValue = value.replace(/,/g, '');
    
//     // Allow empty string or valid numbers (including decimals)
//     if (rawValue === '' || /^\d*\.?\d*$/.test(rawValue)) {
//       setEditValues({
//         ...editValues,
//         [`${collectionId}-${entryIndex}`]: rawValue
//       });
      
//       // Restore cursor position after formatting
//       setTimeout(() => {
//         const formattedValue = formatNumber(rawValue);
//         const commasBeforeCursor = (value.substring(0, cursorPosition).match(/,/g) || []).length;
//         const newFormattedValue = formatNumber(rawValue);
//         const newCommasBeforeCursor = (newFormattedValue.substring(0, cursorPosition).match(/,/g) || []).length;
//         const adjustment = newCommasBeforeCursor - commasBeforeCursor;
//         const newPosition = Math.max(0, cursorPosition + adjustment);
        
//         if (input) {
//           input.setSelectionRange(newPosition, newPosition);
//         }
//       }, 0);
//     }
//   };

//   const flattenedEntries = dailyupdates || [];

//   if (!flattenedEntries || flattenedEntries.length === 0) {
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
//     <>
//       {/* Mobile View - Cards */}
//       <div className="block lg:hidden space-y-4 mb-6">
//         {loading && (
//           <div className="flex items-center justify-center py-8">
//             <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
//           </div>
//         )}
//         {flattenedEntries.map((entry, index) => (
//           <MobileCard
//             key={index}
//             entry={entry}
//             serialNumber={getSerialNumber(index)}
//             onEdit={() => startEdit(entry.collectionId, entry.entryIndex, entry)}
//           />
//         ))}
//       </div>

//       {/* Desktop View - Table */}
//       <div className="hidden lg:block bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden relative mb-6">
//         {loading && (
//           <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
//             <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
//           </div>
//         )}
        
//         <div className="overflow-x-auto">
//           <table className="w-full">
//             <thead>
//               <tr className="bg-gradient-to-r from-purple-50 to-pink-50 border-b border-gray-200">
//                 <th className="px-4 py-4 text-left w-12">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">S.No</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Customer Name</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Location</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Contact</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Outstanding</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Collected (₹)</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">DPD</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Status</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Date</span>
//                 </th>
//                 <th className="px-4 py-4 text-left">
//                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Remarks</span>
//                 </th>
//               </tr>
//             </thead>
//             <tbody className="divide-y divide-gray-200">
//               {flattenedEntries.map((entry, index) => {
//                 return (
//                   <tr key={index} className="hover:bg-gray-50 transition-colors">
//                     <td className="px-4 py-4">
//                       <span className="text-sm font-semibold text-slate-900">{getSerialNumber(index)}</span>
//                     </td>
                    
//                     <td className="px-4 py-4">
//                       <p className="text-sm font-semibold text-slate-900">{entry.Customer_Name}</p>
//                     </td>
                    
//                     <td className="px-4 py-4">
//                       <div className="flex items-start gap-1.5">
//                         <MapPin className="w-4 h-4 text-slate-500 mt-0.5 flex-shrink-0" />
//                         <div>
//                           <p className="text-sm text-slate-900">{entry.City}</p>
//                           <p className="text-xs text-slate-500">{entry.State}</p>
//                         </div>
//                       </div>
//                     </td>
                    
//                     <td className="px-4 py-4">
//                       <div className="flex items-center gap-1.5">
//                         <Phone className="w-4 h-4 text-slate-500" />
//                         <span className="text-sm text-slate-900">{entry.Contact_No || '-'}</span>
//                       </div>
//                     </td>
                    
//                     <td className="px-4 py-4">
//                       <div className="flex items-center gap-1.5">
//                         <DollarSign className="w-4 h-4 text-green-600" />
//                         <span className="text-sm font-semibold text-slate-900">
//                           {formatCurrency(entry.Sum_Of_Total_Outstanding)}
//                         </span>
//                       </div>
//                     </td>
                    
//                     <td className="px-4 py-4">
//                       {editingField === `money-${entry.collectionId}-${entry.entryIndex}` ? (
//                         <input
//                           type="text"
//                           value={editValues[`${entry.collectionId}-${entry.entryIndex}`] === '' ? '' : formatNumber(editValues[`${entry.collectionId}-${entry.entryIndex}`] !== undefined ? editValues[`${entry.collectionId}-${entry.entryIndex}`] : entry.Collecting_Money || 0)}
//                           onChange={(e) => handleNumberInput(e, entry.collectionId, entry.entryIndex)}
//                           onBlur={() => {
//                             const value = editValues[`${entry.collectionId}-${entry.entryIndex}`];
//                             autoSave(entry.collectionId, entry.entryIndex, 'Collecting_Money', value !== undefined && value !== '' ? value : 0);
//                           }}
//                           onKeyDown={(e) => {
//                             if (e.key === 'Enter') {
//                               const value = editValues[`${entry.collectionId}-${entry.entryIndex}`];
//                               autoSave(entry.collectionId, entry.entryIndex, 'Collecting_Money', value !== undefined && value !== '' ? value : 0);
//                             } else if (e.key === 'Escape') {
//                               setEditingField(null);
//                             }
//                           }}
//                           onFocus={(e) => e.target.select()}
//                           className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm font-semibold"
//                           placeholder="Enter amount"
//                           autoFocus
//                         />
//                       ) : (
//                         <div 
//                           className="flex items-center gap-1.5 cursor-pointer hover:bg-blue-50 px-2 py-1 rounded transition-colors"
//                           onClick={() => {
//                             setEditingField(`money-${entry.collectionId}-${entry.entryIndex}`);
//                             setEditValues({
//                               ...editValues,
//                               [`${entry.collectionId}-${entry.entryIndex}`]: entry.Collecting_Money || 0
//                             });
//                           }}
//                         >
//                           <Wallet className="w-4 h-4 text-blue-600" />
//                           <span className="text-sm font-semibold text-blue-700">
//                             {formatCurrency(entry.Collecting_Money || 0)}
//                           </span>
//                         </div>
//                       )}
//                     </td>
                    
//                     <td className="px-4 py-4">
//                       <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold ${
//                         entry.Max_of_DPD > 30 ? 'bg-red-100 text-red-700 border border-red-200' : 
//                         entry.Max_of_DPD > 15 ? 'bg-orange-100 text-orange-700 border border-orange-200' : 
//                         'bg-green-100 text-green-700 border border-green-200'
//                       }`}>
//                         <Clock className="w-4 h-4" />
//                         {entry.Max_of_DPD} days
//                       </span>
//                     </td>
                    
//                     <td className="px-4 py-4">
//                       {editingField === `status-${entry.collectionId}-${entry.entryIndex}` ? (
//                         <select
//                           value={editValues[`status-${entry.collectionId}-${entry.entryIndex}`] || entry.Status}
//                           onChange={(e) => {
//                             setEditValues({
//                               ...editValues,
//                               [`status-${entry.collectionId}-${entry.entryIndex}`]: e.target.value
//                             });
//                             autoSave(entry.collectionId, entry.entryIndex, 'Status', e.target.value);
//                           }}
//                           onBlur={() => setEditingField(null)}
//                           onKeyDown={(e) => {
//                             if (e.key === 'Escape') {
//                               setEditingField(null);
//                             }
//                           }}
//                           className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm font-semibold"
//                           autoFocus
//                         >
//                           <option value="Collected">Collected</option>
//                           {/* <option value="Contacted">Contacted</option>
//                           <option value="Failed">Failed</option> */}
//                           <option value="Pending">Pending</option>
//                           <option value="Partial">Partial-Collected</option>
//                         </select>
//                       ) : (
//                         <span 
//                           className={`inline-flex px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer hover:ring-2 hover:ring-blue-300 transition-all ${
//                             entry.Status === 'Collected' ? 'bg-green-50 text-green-700 border border-green-200' :
//                             entry.Status === 'Contacted' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
//                             entry.Status === 'Failed' ? 'bg-red-50 text-red-700 border border-red-200' :
//                             'bg-yellow-50 text-yellow-700 border border-yellow-200'
//                           }`}
//                           onClick={() => {
//                             setEditingField(`status-${entry.collectionId}-${entry.entryIndex}`);
//                             setEditValues({
//                               ...editValues,
//                               [`status-${entry.collectionId}-${entry.entryIndex}`]: entry.Status
//                             });
//                           }}
//                         >
//                           {entry.Status}
//                         </span>
//                       )}
//                     </td>
                    
//                     <td className="px-4 py-4">
//                       <div className="flex items-center gap-1.5">
//                         <Calendar className="w-4 h-4 text-slate-500" />
//                         <span className="text-sm text-slate-900">{formatDate(entry.collectionDate)}</span>
//                       </div>
//                     </td>
                    
//                     <td className="px-4 py-4">
//                       {editingField === `remarks-${entry.collectionId}-${entry.entryIndex}` ? (
//                         <textarea
//                           value={editValues[`remarks-${entry.collectionId}-${entry.entryIndex}`] !== undefined ? editValues[`remarks-${entry.collectionId}-${entry.entryIndex}`] : entry.Remarks || ''}
//                           onChange={(e) => setEditValues({
//                             ...editValues,
//                             [`remarks-${entry.collectionId}-${entry.entryIndex}`]: e.target.value
//                           })}
//                           onBlur={() => {
//                             autoSave(entry.collectionId, entry.entryIndex, 'Remarks', editValues[`remarks-${entry.collectionId}-${entry.entryIndex}`] || '');
//                           }}
//                           onKeyDown={(e) => {
//                             if (e.key === 'Enter' && e.ctrlKey) {
//                               autoSave(entry.collectionId, entry.entryIndex, 'Remarks', editValues[`remarks-${entry.collectionId}-${entry.entryIndex}`] || '');
//                             } else if (e.key === 'Escape') {
//                               setEditingField(null);
//                             }
//                           }}
//                           onFocus={(e) => e.target.select()}
//                           className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm resize-none"
//                           rows="2"
//                           placeholder="Enter remarks..."
//                           autoFocus
//                         />
//                       ) : (
//                         <p 
//                           className="text-sm text-slate-600 max-w-xs truncate cursor-pointer hover:bg-blue-50 px-2 py-1 rounded transition-colors" 
//                           title={entry.Remarks}
//                           onClick={() => {
//                             setEditingField(`remarks-${entry.collectionId}-${entry.entryIndex}`);
//                             setEditValues({
//                               ...editValues,
//                               [`remarks-${entry.collectionId}-${entry.entryIndex}`]: entry.Remarks || ''
//                             });
//                           }}
//                         >
//                           {entry.Remarks || '-'}
//                         </p>
//                       )}
//                     </td>
//                   </tr>
//                 );
//               })}
//             </tbody>
//           </table>
//         </div>
//       </div>

//       {/* Edit Modal for Mobile */}
//       {showModal && editingEntry && (
//         <EditModal
//           entry={editingEntry.entry}
//           editValues={editValues}
//           setEditValues={setEditValues}
//           onSave={saveEdit}
//           onCancel={cancelEdit}
//         />
//       )}
//     </>
//   );
// }


// // import React, { useState } from 'react';
// // import { Search, Edit2, Calendar, MapPin, Phone, DollarSign, Clock, Wallet, Check, X, TrendingUp, Users, AlertCircle, CheckCircle } from 'lucide-react';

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

// // const formatNumber = (num) => {
// //   if (!num && num !== 0) return '';
// //   return new Intl.NumberFormat('en-IN').format(num);
// // };

// // const parseFormattedNumber = (str) => {
// //   if (!str) return 0;
// //   return parseFloat(str.toString().replace(/,/g, '')) || 0;
// // };

// // // Summary Stats Component - Now receives summary from API
// // const SummaryStats = ({ summary }) => {
// //   if (!summary) return null;

// //   return (
// //     <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
// //       {/* Total Outstanding */}
// //       <div className="bg-gradient-to-br from-red-50 to-red-100 border border-red-200 rounded-lg p-5 shadow-sm">
// //         <div className="flex items-center justify-between mb-3">
// //           <div className="p-2 bg-red-200 rounded-lg">
// //             <TrendingUp className="w-5 h-5 text-red-700" />
// //           </div>
// //           <span className="text-xs font-semibold text-red-600 bg-red-200 px-2 py-1 rounded-full">
// //             Total
// //           </span>
// //         </div>
// //         <div>
// //           <p className="text-xs font-medium text-red-700 mb-1">Total Outstanding</p>
// //           <p className="text-2xl font-bold text-red-900">{formatCurrency(summary.totalOutstanding)}</p>
// //           <p className="text-xs text-red-600 mt-2">
// //             Remaining: {formatCurrency(summary.remainingOutstanding)}
// //           </p>
// //         </div>
// //       </div>

// //       {/* Total Collected */}
// //       <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-lg p-5 shadow-sm">
// //         <div className="flex items-center justify-between mb-3">
// //           <div className="p-2 bg-green-200 rounded-lg">
// //             <Wallet className="w-5 h-5 text-green-700" />
// //           </div>
// //           <span className="text-xs font-semibold text-green-600 bg-green-200 px-2 py-1 rounded-full">
// //             {summary.collectionRate}%
// //           </span>
// //         </div>
// //         <div>
// //           <p className="text-xs font-medium text-green-700 mb-1">Total Collected</p>
// //           <p className="text-2xl font-bold text-green-900">{formatCurrency(summary.totalCollected)}</p>
// //           <p className="text-xs text-green-600 mt-2">
// //             {summary.collectedCount + summary.partialCount} of {summary.totalCustomers} accounts
// //           </p>
// //         </div>
// //       </div>

// //       {/* Status Breakdown */}
// //       <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-lg p-5 shadow-sm">
// //         <div className="flex items-center justify-between mb-3">
// //           <div className="p-2 bg-blue-200 rounded-lg">
// //             <Users className="w-5 h-5 text-blue-700" />
// //           </div>
// //           <span className="text-xs font-semibold text-blue-600 bg-blue-200 px-2 py-1 rounded-full">
// //             {summary.totalCustomers}
// //           </span>
// //         </div>
// //         <div>
// //           <p className="text-xs font-medium text-blue-700 mb-2">Status Summary</p>
// //           <div className="space-y-1">
// //             <div className="flex items-center justify-between">
// //               <span className="text-xs text-blue-600 flex items-center gap-1">
// //                 <CheckCircle className="w-3 h-3" />
// //                 Collected
// //               </span>
// //               <span className="text-xs font-bold text-blue-900">{summary.collectedCount}</span>
// //             </div>
// //             <div className="flex items-center justify-between">
// //               <span className="text-xs text-blue-600 flex items-center gap-1">
// //                 <Clock className="w-3 h-3" />
// //                 Partial
// //               </span>
// //               <span className="text-xs font-bold text-blue-900">{summary.partialCount}</span>
// //             </div>
// //             <div className="flex items-center justify-between">
// //               <span className="text-xs text-blue-600 flex items-center gap-1">
// //                 <AlertCircle className="w-3 h-3" />
// //                 Pending
// //               </span>
// //               <span className="text-xs font-bold text-blue-900">{summary.pendingCount}</span>
// //             </div>
// //           </div>
// //         </div>
// //       </div>

// //       {/* Average DPD */}
// //       <div className="bg-gradient-to-br from-purple-50 to-purple-100 border border-purple-200 rounded-lg p-5 shadow-sm">
// //         <div className="flex items-center justify-between mb-3">
// //           <div className="p-2 bg-purple-200 rounded-lg">
// //             <Clock className="w-5 h-5 text-purple-700" />
// //           </div>
// //           <span className={`text-xs font-semibold px-2 py-1 rounded-full ${
// //             summary.avgDPD > 20 ? 'text-red-600 bg-red-200' : 
// //             summary.avgDPD > 10 ? 'text-orange-600 bg-orange-200' : 
// //             'text-green-600 bg-green-200'
// //           }`}>
// //             Avg
// //           </span>
// //         </div>
// //         <div>
// //           <p className="text-xs font-medium text-purple-700 mb-1">Average DPD</p>
// //           <p className="text-2xl font-bold text-purple-900">{summary.avgDPD} days</p>
// //           <p className="text-xs text-purple-600 mt-2">
// //             Across {summary.totalCustomers} customers
// //           </p>
// //         </div>
// //       </div>
// //     </div>
// //   );
// // };

// // // Edit Modal Component
// // const EditModal = ({ entry, editValues, setEditValues, onSave, onCancel }) => {
// //   const [rawMoneyValue, setRawMoneyValue] = React.useState(editValues.Collecting_Money?.toString() || '0');

// //   const handleMoneyInput = (e) => {
// //     const value = e.target.value;
// //     const rawValue = value.replace(/,/g, '');
    
// //     if (rawValue === '' || /^\d*\.?\d*$/.test(rawValue)) {
// //       setRawMoneyValue(rawValue);
// //       setEditValues({...editValues, Collecting_Money: rawValue});
// //     }
// //   };

// //   return (
// //     <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
// //       <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
// //         <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4">
// //           <h3 className="text-lg font-semibold text-slate-900">Edit Entry</h3>
// //           <p className="text-sm text-slate-600 mt-1">{entry.Customer_Name}</p>
// //         </div>
        
// //         <div className="px-6 py-4 space-y-4">
// //           <div>
// //             <label className="block text-sm font-medium text-slate-700 mb-2">
// //               Collecting Money (₹)
// //             </label>
// //             <input
// //               type="text" 
// //               value={rawMoneyValue === '' ? '' : formatNumber(rawMoneyValue)}
// //               onChange={handleMoneyInput}
// //               className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
// //               placeholder="Enter amount"
// //             />
// //           </div>

// //           <div>
// //             <label className="block text-sm font-medium text-slate-700 mb-2">
// //               Status
// //             </label>
// //             <select
// //               value={editValues.Status}
// //               onChange={(e) => setEditValues({...editValues, Status: e.target.value})}
// //               className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
// //             >
// //               <option value="Collected">Collected</option>
// //               <option value="Pending">Pending</option>
// //               <option value="Partial">Partial-Collected</option>
// //             </select>
// //           </div>

// //           <div>
// //             <label className="block text-sm font-medium text-slate-700 mb-2">
// //               Remarks
// //             </label>
// //             <textarea
// //               value={editValues.Remarks}
// //               onChange={(e) => setEditValues({...editValues, Remarks: e.target.value})}
// //               className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm resize-none"
// //               rows="3"
// //               placeholder="Enter remarks..."
// //             />
// //           </div>
// //         </div>

// //         <div className="sticky bottom-0 bg-gray-50 px-6 py-4 flex gap-3 border-t border-gray-200">
// //           <button
// //             onClick={onCancel}
// //             className="flex-1 px-4 py-2 text-slate-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors font-medium"
// //           >
// //             Cancel
// //           </button>
// //           <button
// //             onClick={onSave}
// //             className="flex-1 px-4 py-2 text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors font-medium"
// //           >
// //             Save Changes
// //           </button>
// //         </div>
// //       </div>
// //     </div>
// //   );
// // };

// // // Mobile Card Component
// // const MobileCard = ({ entry, serialNumber, onEdit }) => {
// //   return (
// //     <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
// //       <div className="flex items-start justify-between mb-3">
// //         <div className="flex-1">
// //           <div className="flex items-center gap-2 mb-1">
// //             <span className="text-xs font-semibold text-slate-500">#{serialNumber}</span>
// //             <span className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${
// //               entry.Status === 'Collected' ? 'bg-green-50 text-green-700' :
// //               entry.Status === 'Contacted' ? 'bg-blue-50 text-blue-700' :
// //               entry.Status === 'Failed' ? 'bg-red-50 text-red-700' :
// //               entry.Status === 'Partial' ? 'bg-orange-50 text-orange-700' :
// //               'bg-yellow-50 text-yellow-700'
// //             }`}>
// //               {entry.Status}
// //             </span>
// //           </div>
// //           <h3 className="text-base font-semibold text-slate-900">{entry.Customer_Name}</h3>
// //         </div>
// //         <button
// //           onClick={onEdit}
// //           className="p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
// //         >
// //           <Edit2 className="w-5 h-5" />
// //         </button>
// //       </div>

// //       <div className="space-y-2">
// //         <div className="flex items-start gap-2">
// //           <MapPin className="w-4 h-4 text-slate-500 mt-0.5 flex-shrink-0" />
// //           <div className="flex-1">
// //             <p className="text-sm text-slate-900">{entry.City}</p>
// //             <p className="text-xs text-slate-500">{entry.State}</p>
// //           </div>
// //         </div>

// //         <div className="flex items-center gap-2">
// //           <Phone className="w-4 h-4 text-slate-500 flex-shrink-0" />
// //           <span className="text-sm text-slate-900">{entry.Contact_No || '-'}</span>
// //         </div>

// //         <div className="flex items-center gap-2">
// //           <Calendar className="w-4 h-4 text-slate-500 flex-shrink-0" />
// //           <span className="text-sm text-slate-900">{formatDate(entry.collectionDate)}</span>
// //         </div>
// //       </div>

// //       <div className="grid grid-cols-2 gap-3 mt-4 pt-4 border-t border-gray-200">
// //         <div>
// //           <p className="text-xs text-slate-500 mb-1">Outstanding</p>
// //           <div className="flex items-center gap-1">
// //             <DollarSign className="w-4 h-4 text-green-600" />
// //             <span className="text-sm font-semibold text-slate-900">
// //               {formatCurrency(entry.Sum_Of_Total_Outstanding)}
// //             </span>
// //           </div>
// //         </div>

// //         <div>
// //           <p className="text-xs text-slate-500 mb-1">Collected</p>
// //           <div className="flex items-center gap-1">
// //             <Wallet className="w-4 h-4 text-blue-600" />
// //             <span className="text-sm font-semibold text-blue-700">
// //               {formatCurrency(entry.Collecting_Money || 0)}
// //             </span>
// //           </div>
// //         </div>
// //       </div>

// //       <div className="mt-3 pt-3 border-t border-gray-200">
// //         <div className="flex items-center justify-between">
// //           <span className="text-xs text-slate-500">DPD</span>
// //           <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold ${
// //             entry.Max_of_DPD > 30 ? 'bg-red-100 text-red-700' : 
// //             entry.Max_of_DPD > 15 ? 'bg-orange-100 text-orange-700' : 
// //             'bg-green-100 text-green-700'
// //           }`}>
// //             <Clock className="w-3 h-3" />
// //             {entry.Max_of_DPD} days
// //           </span>
// //         </div>
// //       </div>

// //       {entry.Remarks && (
// //         <div className="mt-3 pt-3 border-t border-gray-200">
// //           <p className="text-xs text-slate-500 mb-1">Remarks</p>
// //           <p className="text-sm text-slate-600">{entry.Remarks}</p>
// //         </div>
// //       )}
// //     </div>
// //   );
// // };

// // export default function SalespersonDpdTable({ 
// //   dailyupdates, 
// //   loading, 
// //   onUpdateEntry, 
// //   title, 
// //   sub_title,
// //   currentPage = 1,
// //   itemsPerPage = 10,
// //   first = 0,
// //   summary = null  // Add summary prop from API
// // }) {
// //   const [editingEntry, setEditingEntry] = useState(null);
// //   const [editValues, setEditValues] = useState({});
// //   const [showModal, setShowModal] = useState(false);
// //   const [editingField, setEditingField] = useState(null);

// //   const getSerialNumber = (index) => {
// //     const startIndex = first !== undefined ? first : (currentPage - 1) * itemsPerPage;
// //     return startIndex + index + 1;
// //   };

// //   const startEdit = (collectionId, entryIndex, entry) => {
// //     setEditingEntry({ collectionId, entryIndex, entry });
// //     setEditValues({
// //       Collecting_Money: entry.Collecting_Money || 0,
// //       Remarks: entry.Remarks || '',
// //       Status: entry.Status || 'Pending'
// //     });
// //     setShowModal(true);
// //   };

// //   const cancelEdit = () => {
// //     setEditingEntry(null);
// //     setEditValues({});
// //     setShowModal(false);
// //   };

// //   const saveEdit = async () => {
// //     try {
// //       if (editValues.Collecting_Money < 0) {
// //         alert('Collecting money cannot be negative');
// //         return;
// //       }

// //       if (!editingEntry) return;

// //       const updatedEntry = {
// //         ...editingEntry.entry,
// //         Collecting_Money: parseFloat(editValues.Collecting_Money) || 0,
// //         Remarks: editValues.Remarks,
// //         Status: editValues.Status
// //       };

// //       await onUpdateEntry(editingEntry.collectionId, editingEntry.entryIndex, updatedEntry);
      
// //       setEditingEntry(null);
// //       setEditValues({});
// //       setShowModal(false);
// //     } catch (error) {
// //       console.error('Error saving entry:', error);
// //       alert('Failed to update entry');
// //     }
// //   };

// //   const autoSave = async (collectionId, entryIndex, field, value) => {
// //     try {
// //       const entry = dailyupdates.find(e => e.collectionId === collectionId && e.entryIndex === entryIndex);
// //       if (!entry) return;

// //       let updatedEntry = { ...entry };
      
// //       if (field === 'Collecting_Money') {
// //         const numValue = parseFormattedNumber(value);
// //         if (numValue < 0) {
// //           alert('Collecting money cannot be negative');
// //           return;
// //         }
// //         updatedEntry.Collecting_Money = numValue;
// //       } else {
// //         updatedEntry[field] = value;
// //       }

// //       await onUpdateEntry(collectionId, entryIndex, updatedEntry);
// //       setEditingField(null);
// //     } catch (error) {
// //       console.error('Error auto-saving entry:', error);
// //       alert('Failed to update entry');
// //     }
// //   };

// //   const handleNumberInput = (e, collectionId, entryIndex) => {
// //     const input = e.target;
// //     const cursorPosition = input.selectionStart;
// //     const value = e.target.value;
    
// //     const rawValue = value.replace(/,/g, '');
    
// //     if (rawValue === '' || /^\d*\.?\d*$/.test(rawValue)) {
// //       setEditValues({
// //         ...editValues,
// //         [`${collectionId}-${entryIndex}`]: rawValue
// //       });
      
// //       setTimeout(() => {
// //         const formattedValue = formatNumber(rawValue);
// //         const commasBeforeCursor = (value.substring(0, cursorPosition).match(/,/g) || []).length;
// //         const newFormattedValue = formatNumber(rawValue);
// //         const newCommasBeforeCursor = (newFormattedValue.substring(0, cursorPosition).match(/,/g) || []).length;
// //         const adjustment = newCommasBeforeCursor - commasBeforeCursor;
// //         const newPosition = Math.max(0, cursorPosition + adjustment);
        
// //         if (input) {
// //           input.setSelectionRange(newPosition, newPosition);
// //         }
// //       }, 0);
// //     }
// //   };

// //   const flattenedEntries = dailyupdates || [];

// //   if (!flattenedEntries || flattenedEntries.length === 0) {
// //     return (
// //       <>
// //         {/* Show summary even when no data */}
// //         {summary && <SummaryStats summary={summary} />}
        
// //         <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
// //           <div className="max-w-sm mx-auto">
// //             <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
// //               <Search className="w-8 h-8 text-gray-400" />
// //             </div>
// //             <h3 className="text-lg font-semibold text-slate-900 mb-2">No {title} found</h3>
// //             <p className="text-slate-500 text-sm">Try adjusting your search or add new {sub_title}</p>
// //           </div>
// //         </div>
// //       </>
// //     );
// //   }

// //   return (
// //     <>
// //       {/* Summary Statistics - Only show if summary data is provided */}
// //       {summary && <SummaryStats summary={summary} />}

// //       {/* Mobile View - Cards */}
// //       <div className="block lg:hidden space-y-4 mb-6">
// //         {loading && (
// //           <div className="flex items-center justify-center py-8">
// //             <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
// //           </div>
// //         )}
// //         {flattenedEntries.map((entry, index) => (
// //           <MobileCard
// //             key={index}
// //             entry={entry}
// //             serialNumber={getSerialNumber(index)}
// //             onEdit={() => startEdit(entry.collectionId, entry.entryIndex, entry)}
// //           />
// //         ))}
// //       </div>

// //       {/* Desktop View - Table */}
// //       <div className="hidden lg:block bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden relative mb-6">
// //         {loading && (
// //           <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
// //             <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
// //           </div>
// //         )}
        
// //         <div className="overflow-x-auto">
// //           <table className="w-full">
// //             <thead>
// //               <tr className="bg-gradient-to-r from-purple-50 to-pink-50 border-b border-gray-200">
// //                 <th className="px-4 py-4 text-left w-12">
// //                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">S.No</span>
// //                 </th>
// //                 <th className="px-4 py-4 text-left">
// //                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Customer Name</span>
// //                 </th>
// //                 <th className="px-4 py-4 text-left">
// //                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Location</span>
// //                 </th>
// //                 <th className="px-4 py-4 text-left">
// //                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Contact</span>
// //                 </th>
// //                 <th className="px-4 py-4 text-left">
// //                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Outstanding</span>
// //                 </th>
// //                 <th className="px-4 py-4 text-left">
// //                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Collected (₹)</span>
// //                 </th>
// //                 <th className="px-4 py-4 text-left">
// //                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">DPD</span>
// //                 </th>
// //                 <th className="px-4 py-4 text-left">
// //                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Status</span>
// //                 </th>
// //                 <th className="px-4 py-4 text-left">
// //                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Date</span>
// //                 </th>
// //                 <th className="px-4 py-4 text-left">
// //                   <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Remarks</span>
// //                 </th>
// //               </tr>
// //             </thead>
// //             <tbody className="divide-y divide-gray-200">
// //               {flattenedEntries.map((entry, index) => {
// //                 return (
// //                   <tr key={index} className="hover:bg-gray-50 transition-colors">
// //                     <td className="px-4 py-4">
// //                       <span className="text-sm font-semibold text-slate-900">{getSerialNumber(index)}</span>
// //                     </td>
                    
// //                     <td className="px-4 py-4">
// //                       <p className="text-sm font-semibold text-slate-900">{entry.Customer_Name}</p>
// //                     </td>
                    
// //                     <td className="px-4 py-4">
// //                       <div className="flex items-start gap-1.5">
// //                         <MapPin className="w-4 h-4 text-slate-500 mt-0.5 flex-shrink-0" />
// //                         <div>
// //                           <p className="text-sm text-slate-900">{entry.City}</p>
// //                           <p className="text-xs text-slate-500">{entry.State}</p>
// //                         </div>
// //                       </div>
// //                     </td>
                    
// //                     <td className="px-4 py-4">
// //                       <div className="flex items-center gap-1.5">
// //                         <Phone className="w-4 h-4 text-slate-500" />
// //                         <span className="text-sm text-slate-900">{entry.Contact_No || '-'}</span>
// //                       </div>
// //                     </td>
                    
// //                     <td className="px-4 py-4">
// //                       <div className="flex items-center gap-1.5">
// //                         <DollarSign className="w-4 h-4 text-green-600" />
// //                         <span className="text-sm font-semibold text-slate-900">
// //                           {formatCurrency(entry.Sum_Of_Total_Outstanding)}
// //                         </span>
// //                       </div>
// //                     </td>
                    
// //                     <td className="px-4 py-4">
// //                       {editingField === `money-${entry.collectionId}-${entry.entryIndex}` ? (
// //                         <input
// //                           type="text"
// //                           value={editValues[`${entry.collectionId}-${entry.entryIndex}`] === '' ? '' : formatNumber(editValues[`${entry.collectionId}-${entry.entryIndex}`] !== undefined ? editValues[`${entry.collectionId}-${entry.entryIndex}`] : entry.Collecting_Money || 0)}
// //                           onChange={(e) => handleNumberInput(e, entry.collectionId, entry.entryIndex)}
// //                           onBlur={() => {
// //                             const value = editValues[`${entry.collectionId}-${entry.entryIndex}`];
// //                             autoSave(entry.collectionId, entry.entryIndex, 'Collecting_Money', value !== undefined && value !== '' ? value : 0);
// //                           }}
// //                           onKeyDown={(e) => {
// //                             if (e.key === 'Enter') {
// //                               const value = editValues[`${entry.collectionId}-${entry.entryIndex}`];
// //                               autoSave(entry.collectionId, entry.entryIndex, 'Collecting_Money', value !== undefined && value !== '' ? value : 0);
// //                             } else if (e.key === 'Escape') {
// //                               setEditingField(null);
// //                             }
// //                           }}
// //                           onFocus={(e) => e.target.select()}
// //                           className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm font-semibold"
// //                           placeholder="Enter amount"
// //                           autoFocus
// //                         />
// //                       ) : (
// //                         <div 
// //                           className="flex items-center gap-1.5 cursor-pointer hover:bg-blue-50 px-2 py-1 rounded transition-colors"
// //                           onClick={() => {
// //                             setEditingField(`money-${entry.collectionId}-${entry.entryIndex}`);
// //                             setEditValues({
// //                               ...editValues,
// //                               [`${entry.collectionId}-${entry.entryIndex}`]: entry.Collecting_Money || 0
// //                             });
// //                           }}
// //                         >
// //                           <Wallet className="w-4 h-4 text-blue-600" />
// //                           <span className="text-sm font-semibold text-blue-700">
// //                             {formatCurrency(entry.Collecting_Money || 0)}
// //                           </span>
// //                         </div>
// //                       )}
// //                     </td>
                    
// //                     <td className="px-4 py-4">
// //                       <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold ${
// //                         entry.Max_of_DPD > 30 ? 'bg-red-100 text-red-700 border border-red-200' : 
// //                         entry.Max_of_DPD > 15 ? 'bg-orange-100 text-orange-700 border border-orange-200' : 
// //                         'bg-green-100 text-green-700 border border-green-200'
// //                       }`}>
// //                         <Clock className="w-4 h-4" />
// //                         {entry.Max_of_DPD} days
// //                       </span>
// //                     </td>
                    
// //                     <td className="px-4 py-4">
// //                       {editingField === `status-${entry.collectionId}-${entry.entryIndex}` ? (
// //                         <select
// //                           value={editValues[`status-${entry.collectionId}-${entry.entryIndex}`] || entry.Status}
// //                           onChange={(e) => {
// //                             setEditValues({
// //                               ...editValues,
// //                               [`status-${entry.collectionId}-${entry.entryIndex}`]: e.target.value
// //                             });
// //                             autoSave(entry.collectionId, entry.entryIndex, 'Status', e.target.value);
// //                           }}
// //                           onBlur={() => setEditingField(null)}
// //                           onKeyDown={(e) => {
// //                             if (e.key === 'Escape') {
// //                               setEditingField(null);
// //                             }
// //                           }}
// //                           className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm font-semibold"
// //                           autoFocus
// //                         >
// //                           <option value="Collected">Collected</option>
// //                           <option value="Pending">Pending</option>
// //                           <option value="Partial">Partial-Collected</option>
// //                         </select>
// //                       ) : (
// //                         <span 
// //                           className={`inline-flex px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer hover:ring-2 hover:ring-blue-300 transition-all ${
// //                             entry.Status === 'Collected' ? 'bg-green-50 text-green-700 border border-green-200' :
// //                             entry.Status === 'Contacted' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
// //                             entry.Status === 'Failed' ? 'bg-red-50 text-red-700 border border-red-200' :
// //                             entry.Status === 'Partial' ? 'bg-orange-50 text-orange-700 border border-orange-200' :
// //                             'bg-yellow-50 text-yellow-700 border border-yellow-200'
// //                           }`}
// //                           onClick={() => {
// //                             setEditingField(`status-${entry.collectionId}-${entry.entryIndex}`);
// //                             setEditValues({
// //                               ...editValues,
// //                               [`status-${entry.collectionId}-${entry.entryIndex}`]: entry.Status
// //                             });
// //                           }}
// //                         >
// //                           {entry.Status}
// //                         </span>
// //                       )}
// //                     </td>
                    
// //                     <td className="px-4 py-4">
// //                       <div className="flex items-center gap-1.5">
// //                         <Calendar className="w-4 h-4 text-slate-500" />
// //                         <span className="text-sm text-slate-900">{formatDate(entry.collectionDate)}</span>
// //                       </div>
// //                     </td>
                    
// //                     <td className="px-4 py-4">
// //                       {editingField === `remarks-${entry.collectionId}-${entry.entryIndex}` ? (
// //                         <textarea
// //                           value={editValues[`remarks-${entry.collectionId}-${entry.entryIndex}`] !== undefined ? editValues[`remarks-${entry.collectionId}-${entry.entryIndex}`] : entry.Remarks || ''}
// //                           onChange={(e) => setEditValues({
// //                             ...editValues,
// //                             [`remarks-${entry.collectionId}-${entry.entryIndex}`]: e.target.value
// //                           })}
// //                           onBlur={() => {
// //                             autoSave(entry.collectionId, entry.entryIndex, 'Remarks', editValues[`remarks-${entry.collectionId}-${entry.entryIndex}`] || '');
// //                           }}
// //                           onKeyDown={(e) => {
// //                             if (e.key === 'Enter' && e.ctrlKey) {
// //                               autoSave(entry.collectionId, entry.entryIndex, 'Remarks', editValues[`remarks-${entry.collectionId}-${entry.entryIndex}`] || '');
// //                             } else if (e.key === 'Escape') {
// //                               setEditingField(null);
// //                             }
// //                           }}
// //                           onFocus={(e) => e.target.select()}
// //                           className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm resize-none"
// //                           rows="2"
// //                           placeholder="Enter remarks..."
// //                           autoFocus
// //                         />
// //                       ) : (
// //                         <p 
// //                           className="text-sm text-slate-600 max-w-xs truncate cursor-pointer hover:bg-blue-50 px-2 py-1 rounded transition-colors" 
// //                           title={entry.Remarks}
// //                           onClick={() => {
// //                             setEditingField(`remarks-${entry.collectionId}-${entry.entryIndex}`);
// //                             setEditValues({
// //                               ...editValues,
// //                               [`remarks-${entry.collectionId}-${entry.entryIndex}`]: entry.Remarks || ''
// //                             });
// //                           }}
// //                         >
// //                           {entry.Remarks || '-'}
// //                         </p>
// //                       )}
// //                     </td>
// //                   </tr>
// //                 );
// //               })}
// //             </tbody>
// //           </table>
// //         </div>
// //       </div>

// //       {/* Edit Modal for Mobile */}
// //       {showModal && editingEntry && (
// //         <EditModal
// //           entry={editingEntry.entry}
// //           editValues={editValues}
// //           setEditValues={setEditValues}
// //           onSave={saveEdit}
// //           onCancel={cancelEdit}
// //         />
// //       )}
// //     </>
// //   );
// // }


import React, { useState } from 'react';
import { Search, Edit2, Calendar, MapPin, Phone, DollarSign, Clock, Wallet, Check, X, CheckCircle, IndianRupee } from 'lucide-react';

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

// Edit Modal Component
const EditModal = ({ entry, editValues, setEditValues, onSave, onCancel }) => {

  const [rawMoneyValue, setRawMoneyValue] = React.useState(editValues.Collecting_Money?.toString() || '0');

  const handleMoneyInput = (e) => {
    const value = e.target.value;
    
    // Remove all commas to get raw value
    const rawValue = value.replace(/,/g, '');
    
    // Allow empty string or valid numbers (including decimals)
    if (rawValue === '' || /^\d*\.?\d*$/.test(rawValue)) {
      setRawMoneyValue(rawValue);
      setEditValues({...editValues, Collecting_Money: rawValue});
    }
  };
  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4">
          <h3 className="text-lg font-semibold text-slate-900">Edit Entry</h3>
          <p className="text-sm text-slate-600 mt-1">{entry.Customer_Name}</p>
        </div>
        
        <div className="px-6 py-4 space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Collecting Money (₹)
            </label>
            <input
              type="text" 
              value={rawMoneyValue === '' ? '' : formatNumber(rawMoneyValue)}
              onChange={handleMoneyInput}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
              placeholder="Enter amount"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Status
            </label>
            <select
              value={editValues.Status}
              onChange={(e) => setEditValues({...editValues, Status: e.target.value})}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm"
            >
              <option value="Collected">Collected</option>
              <option value="Pending">Pending</option>
              <option value="Partial">Partial-Collected</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-2">
              Remarks
            </label>
            <textarea
              value={editValues.Remarks}
              onChange={(e) => setEditValues({...editValues, Remarks: e.target.value})}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent text-sm resize-none"
              rows="3"
              placeholder="Enter remarks..."
            />
          </div>
        </div>

        <div className="sticky bottom-0 bg-gray-50 px-6 py-4 flex gap-3 border-t border-gray-200">
          <button
            onClick={onCancel}
            className="flex-1 px-4 py-2 text-slate-700 bg-white border border-gray-300 hover:bg-gray-50 rounded-lg transition-colors font-medium"
          >
            Cancel
          </button>
          <button
            onClick={onSave}
            className="flex-1 px-4 py-2 text-white bg-blue-600 hover:bg-blue-700 rounded-lg transition-colors font-medium"
          >
            Save Changes
          </button>
        </div>
      </div>
    </div>
  );
};

// Balance Display Component (reusable for both mobile and desktop)
const BalanceDisplay = ({ outstanding, collecting }) => {
  const balance = outstanding - collecting;

  if (balance === 0) {
    return (
      <div className="flex items-center gap-1.5">
        <CheckCircle className="w-4 h-4 text-green-600" />
        <span className="text-sm font-semibold text-green-700">Cleared</span>
      </div>
    );
  }

  if (balance > 0) {
    return (
      <div>
        <span className="text-sm font-bold text-orange-700">
          {formatCurrency(balance)}
        </span>
        <p className="text-xs text-orange-600 mt-0.5">Remaining</p>
      </div>
    );
  }

  // balance < 0 → extra paid
  return (
    <div>
      <span className="text-sm font-bold text-blue-700">
        {formatCurrency(Math.abs(balance))}
      </span>
      <p className="text-xs text-blue-600 mt-0.5">Extra Paid</p>
    </div>
  );
};

// Mobile Card Component
const MobileCard = ({ entry, serialNumber, onEdit }) => {
  const outstanding = parseFloat(entry.Sum_Of_Total_Outstanding) || 0;
  const collecting = parseFloat(entry.Collecting_Money) || 0;

  return (
    <div className="bg-white border border-gray-200 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow">
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-1">
            <span className="text-xs font-semibold text-slate-500">#{serialNumber}</span>
            <span className={`inline-flex px-2 py-1 rounded-full text-xs font-semibold ${
              entry.Status === 'Collected' ? 'bg-green-50 text-green-700' :
              entry.Status === 'Contacted' ? 'bg-blue-50 text-blue-700' :
              entry.Status === 'Failed' ? 'bg-red-50 text-red-700' :
              'bg-yellow-50 text-yellow-700'
            }`}>
              {entry.Status}
            </span>
          </div>
          <h3 className="text-base font-semibold text-slate-900">{entry.Customer_Name}</h3>
        </div>
        <button
          onClick={onEdit}
          className="p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
        >
          <Edit2 className="w-5 h-5" />
        </button>
      </div>

      <div className="space-y-2">
        <div className="flex items-start gap-2">
          <MapPin className="w-4 h-4 text-slate-500 mt-0.5 flex-shrink-0" />
          <div className="flex-1">
            <p className="text-sm text-slate-900">{entry.City}</p>
            <p className="text-xs text-slate-500">{entry.State}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Phone className="w-4 h-4 text-slate-500 flex-shrink-0" />
          <span className="text-sm text-slate-900">{entry.Contact_No || '-'}</span>
        </div>

        <div className="flex items-center gap-2">
          <Calendar className="w-4 h-4 text-slate-500 flex-shrink-0" />
          <span className="text-sm text-slate-900">{formatDate(entry.collectionDate)}</span>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 mt-4 pt-4 border-t border-gray-200">
        <div>
          <p className="text-xs text-slate-500 mb-1">Outstanding</p>
          <div className="flex items-center gap-1">
            <IndianRupee className="w-4 h-4 text-green-600" />
            <span className="text-sm font-semibold text-slate-900">
              {formatCurrency(outstanding)}
            </span>
          </div>
        </div>

        <div>
          <p className="text-xs text-slate-500 mb-1">Collected</p>
          <div className="flex items-center gap-1">
            <Wallet className="w-4 h-4 text-blue-600" />
            <span className="text-sm font-semibold text-blue-700">
              {formatCurrency(collecting)}
            </span>
          </div>
        </div>

        <div>
          <p className="text-xs text-slate-500 mb-1">Balance</p>
          <BalanceDisplay outstanding={outstanding} collecting={collecting} />
        </div>
      </div>

      <div className="mt-3 pt-3 border-t border-gray-200">
        <div className="flex items-center justify-between">
          <span className="text-xs text-slate-500">DPD</span>
          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-lg text-xs font-bold ${
            entry.Max_of_DPD > 30 ? 'bg-red-100 text-red-700' : 
            entry.Max_of_DPD > 15 ? 'bg-orange-100 text-orange-700' : 
            'bg-green-100 text-green-700'
          }`}>
            <Clock className="w-3 h-3" />
            {entry.Max_of_DPD} days
          </span>
        </div>
      </div>

      {entry.Remarks && (
        <div className="mt-3 pt-3 border-t border-gray-200">
          <p className="text-xs text-slate-500 mb-1">Remarks</p>
          <p className="text-sm text-slate-600">{entry.Remarks}</p>
        </div>
      )}
    </div>
  );
};

export default function SalespersonDpdTable({ 
  dailyupdates, 
  loading, 
  onUpdateEntry, 
  title, 
  sub_title,
  currentPage = 1,
  itemsPerPage = 10,
  first = 0 
}) {
  const [editingEntry, setEditingEntry] = useState(null);
  const [editValues, setEditValues] = useState({});
  const [showModal, setShowModal] = useState(false);
  const [editingField, setEditingField] = useState(null);

  const getSerialNumber = (index) => {
    const startIndex = first !== undefined ? first : (currentPage - 1) * itemsPerPage;
    return startIndex + index + 1;
  };

  const startEdit = (collectionId, entryIndex, entry) => {
    setEditingEntry({ collectionId, entryIndex, entry });
    setEditValues({
      Collecting_Money: entry.Collecting_Money || 0,
      Remarks: entry.Remarks || '',
      Status: entry.Status || 'Pending'
    });
    setShowModal(true);
  };

  const cancelEdit = () => {
    setEditingEntry(null);
    setEditValues({});
    setShowModal(false);
  };

  const saveEdit = async () => {
    try {
      if (editValues.Collecting_Money < 0) {
        alert('Collecting money cannot be negative');
        return;
      }

      if (!editingEntry) return;

      const updatedEntry = {
        ...editingEntry.entry,
        Collecting_Money: parseFloat(editValues.Collecting_Money) || 0,
        Remarks: editValues.Remarks,
        Status: editValues.Status
      };

      await onUpdateEntry(editingEntry.collectionId, editingEntry.entryIndex, updatedEntry);
      
      setEditingEntry(null);
      setEditValues({});
      setShowModal(false);
    } catch (error) {
      console.error('Error saving entry:', error);
      alert('Failed to update entry');
    }
  };

  // Auto-save for inline editing
  const autoSave = async (collectionId, entryIndex, field, value) => {
    try {
      const entry = dailyupdates.find(e => e.collectionId === collectionId && e.entryIndex === entryIndex);
      if (!entry) return;

      let updatedEntry = { ...entry };
      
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

      await onUpdateEntry(collectionId, entryIndex, updatedEntry);
      setEditingField(null);
    } catch (error) {
      console.error('Error auto-saving entry:', error);
      alert('Failed to update entry');
    }
  };

  const handleNumberInput = (e, collectionId, entryIndex) => {
    const input = e.target;
    const cursorPosition = input.selectionStart;
    const value = e.target.value;
    
    const rawValue = value.replace(/,/g, '');
    
    if (rawValue === '' || /^\d*\.?\d*$/.test(rawValue)) {
      setEditValues({
        ...editValues,
        [`${collectionId}-${entryIndex}`]: rawValue
      });
      
      setTimeout(() => {
        const commasBeforeCursor = (value.substring(0, cursorPosition).match(/,/g) || []).length;
        const newFormattedValue = formatNumber(rawValue);
        const newCommasBeforeCursor = (newFormattedValue.substring(0, cursorPosition).match(/,/g) || []).length;
        const adjustment = newCommasBeforeCursor - commasBeforeCursor;
        const newPosition = Math.max(0, cursorPosition + adjustment);
        
        if (input) {
          input.setSelectionRange(newPosition, newPosition);
        }
      }, 0);
    }
  };

  const flattenedEntries = dailyupdates || [];

  if (!flattenedEntries || flattenedEntries.length === 0) {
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
    <>
      {/* Mobile View - Cards */}
      <div className="block lg:hidden space-y-4 mb-6">
        {loading && (
          <div className="flex items-center justify-center py-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
          </div>
        )}
        {flattenedEntries.map((entry, index) => (
          <MobileCard
            key={index}
            entry={entry}
            serialNumber={getSerialNumber(index)}
            onEdit={() => startEdit(entry.collectionId, entry.entryIndex, entry)}
          />
        ))}
      </div>

      {/* Desktop View - Table */}
      <div className="hidden lg:block bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden relative mb-6">
        {loading && (
          <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
          </div>
        )}
        
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gradient-to-r from-purple-50 to-pink-50 border-b border-gray-200">
                <th className="px-4 py-4 text-left w-12">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">S.No</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Customer Name</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Location</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Contact</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Outstanding</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Collected (₹)</span>
                </th>
                {/* ── NEW BALANCE COLUMN ── */}
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Balance</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">DPD</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Status</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Date</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Remarks</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {flattenedEntries.map((entry, index) => {
                const outstanding = parseFloat(entry.Sum_Of_Total_Outstanding) || 0;
                const collecting = parseFloat(entry.Collecting_Money) || 0;

                return (
                  <tr key={index} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-4">
                      <span className="text-sm font-semibold text-slate-900">{getSerialNumber(index)}</span>
                    </td>
                    
                    <td className="px-4 py-4">
                      <p className="text-sm font-semibold text-slate-900">{entry.Customer_Name}</p>
                    </td>
                    
                    <td className="px-4 py-4">
                      <div className="flex items-start gap-1.5">
                        <MapPin className="w-4 h-4 text-slate-500 mt-0.5 flex-shrink-0" />
                        <div>
                          <p className="text-sm text-slate-900">{entry.City}</p>
                          <p className="text-xs text-slate-500">{entry.State}</p>
                        </div>
                      </div>
                    </td>
                    
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5">
                        <Phone className="w-4 h-4 text-slate-500" />
                        <span className="text-sm text-slate-900">{entry.Contact_No || '-'}</span>
                      </div>
                    </td>
                    
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5">
                        <IndianRupee className="w-4 h-4 text-green-600" />
                        <span className="text-sm font-semibold text-slate-900">
                          {formatCurrency(outstanding)}
                        </span>
                      </div>
                    </td>
                    
                    <td className="px-4 py-4">
                      {editingField === `money-${entry.collectionId}-${entry.entryIndex}` ? (
                        <input
                          type="text"
                          value={editValues[`${entry.collectionId}-${entry.entryIndex}`] === '' ? '' : formatNumber(editValues[`${entry.collectionId}-${entry.entryIndex}`] !== undefined ? editValues[`${entry.collectionId}-${entry.entryIndex}`] : entry.Collecting_Money || 0)}
                          onChange={(e) => handleNumberInput(e, entry.collectionId, entry.entryIndex)}
                          onBlur={() => {
                            const value = editValues[`${entry.collectionId}-${entry.entryIndex}`];
                            autoSave(entry.collectionId, entry.entryIndex, 'Collecting_Money', value !== undefined && value !== '' ? value : 0);
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') {
                              const value = editValues[`${entry.collectionId}-${entry.entryIndex}`];
                              autoSave(entry.collectionId, entry.entryIndex, 'Collecting_Money', value !== undefined && value !== '' ? value : 0);
                            } else if (e.key === 'Escape') {
                              setEditingField(null);
                            }
                          }}
                          onFocus={(e) => e.target.select()}
                          className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm font-semibold"
                          placeholder="Enter amount"
                          autoFocus
                        />
                      ) : (
                        <div 
                          className="flex items-center gap-1.5 cursor-pointer hover:bg-blue-50 px-2 py-1 rounded transition-colors"
                          onClick={() => {
                            setEditingField(`money-${entry.collectionId}-${entry.entryIndex}`);
                            setEditValues({
                              ...editValues,
                              [`${entry.collectionId}-${entry.entryIndex}`]: entry.Collecting_Money || 0
                            });
                          }}
                        >
                          <Wallet className="w-4 h-4 text-blue-600" />
                          <span className="text-sm font-semibold text-blue-700">
                            {formatCurrency(collecting)}
                          </span>
                        </div>
                      )}
                    </td>

                    {/* ── BALANCE CELL ── */}
                    <td className="px-4 py-4">
                      <BalanceDisplay outstanding={outstanding} collecting={collecting} />
                    </td>
                    
                    <td className="px-4 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold ${
                        entry.Max_of_DPD > 30 ? 'bg-red-100 text-red-700 border border-red-200' : 
                        entry.Max_of_DPD > 15 ? 'bg-orange-100 text-orange-700 border border-orange-200' : 
                        'bg-green-100 text-green-700 border border-green-200'
                      }`}>
                        <Clock className="w-4 h-4" />
                        {entry.Max_of_DPD} days
                      </span>
                    </td>
                    
                    <td className="px-4 py-4">
                      {editingField === `status-${entry.collectionId}-${entry.entryIndex}` ? (
                        <select
                          value={editValues[`status-${entry.collectionId}-${entry.entryIndex}`] || entry.Status}
                          onChange={(e) => {
                            setEditValues({
                              ...editValues,
                              [`status-${entry.collectionId}-${entry.entryIndex}`]: e.target.value
                            });
                            autoSave(entry.collectionId, entry.entryIndex, 'Status', e.target.value);
                          }}
                          onBlur={() => setEditingField(null)}
                          onKeyDown={(e) => {
                            if (e.key === 'Escape') {
                              setEditingField(null);
                            }
                          }}
                          className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm font-semibold"
                          autoFocus
                        >
                          <option value="Collected">Collected</option>
                          <option value="Pending">Pending</option>
                          <option value="Partial">Partial-Collected</option>
                        </select>
                      ) : (
                        <span 
                          className={`inline-flex px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer hover:ring-2 hover:ring-blue-300 transition-all ${
                            entry.Status === 'Collected' ? 'bg-green-50 text-green-700 border border-green-200' :
                            entry.Status === 'Contacted' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                            entry.Status === 'Failed' ? 'bg-red-50 text-red-700 border border-red-200' :
                            'bg-yellow-50 text-yellow-700 border border-yellow-200'
                          }`}
                          onClick={() => {
                            setEditingField(`status-${entry.collectionId}-${entry.entryIndex}`);
                            setEditValues({
                              ...editValues,
                              [`status-${entry.collectionId}-${entry.entryIndex}`]: entry.Status
                            });
                          }}
                        >
                          {entry.Status}
                        </span>
                      )}
                    </td>
                    
                    <td className="px-4 py-4">
                      <div className="flex items-center gap-1.5">
                        <Calendar className="w-4 h-4 text-slate-500" />
                        <span className="text-sm text-slate-900">{formatDate(entry.collectionDate)}</span>
                      </div>
                    </td>
                    
                    <td className="px-4 py-4">
                      {editingField === `remarks-${entry.collectionId}-${entry.entryIndex}` ? (
                        <textarea
                          value={editValues[`remarks-${entry.collectionId}-${entry.entryIndex}`] !== undefined ? editValues[`remarks-${entry.collectionId}-${entry.entryIndex}`] : entry.Remarks || ''}
                          onChange={(e) => setEditValues({
                            ...editValues,
                            [`remarks-${entry.collectionId}-${entry.entryIndex}`]: e.target.value
                          })}
                          onBlur={() => {
                            autoSave(entry.collectionId, entry.entryIndex, 'Remarks', editValues[`remarks-${entry.collectionId}-${entry.entryIndex}`] || '');
                          }}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' && e.ctrlKey) {
                              autoSave(entry.collectionId, entry.entryIndex, 'Remarks', editValues[`remarks-${entry.collectionId}-${entry.entryIndex}`] || '');
                            } else if (e.key === 'Escape') {
                              setEditingField(null);
                            }
                          }}
                          onFocus={(e) => e.target.select()}
                          className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm resize-none"
                          rows="2"
                          placeholder="Enter remarks..."
                          autoFocus
                        />
                      ) : (
                        <p 
                          className="text-sm text-slate-600 max-w-xs truncate cursor-pointer hover:bg-blue-50 px-2 py-1 rounded transition-colors" 
                          title={entry.Remarks}
                          onClick={() => {
                            setEditingField(`remarks-${entry.collectionId}-${entry.entryIndex}`);
                            setEditValues({
                              ...editValues,
                              [`remarks-${entry.collectionId}-${entry.entryIndex}`]: entry.Remarks || ''
                            });
                          }}
                        >
                          {entry.Remarks || '-'}
                        </p>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Edit Modal for Mobile */}
      {showModal && editingEntry && (
        <EditModal
          entry={editingEntry.entry}
          editValues={editValues}
          setEditValues={setEditValues}
          onSave={saveEdit}
          onCancel={cancelEdit}
        />
      )}
    </>
  );
}