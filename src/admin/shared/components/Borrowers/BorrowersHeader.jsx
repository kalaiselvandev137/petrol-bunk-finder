
// import React, { useState, useRef } from 'react';
// import { RefreshCw, Download, X, Check, Upload, FileSpreadsheet, AlertCircle } from 'lucide-react';
// import { bulkUploadBorrowers } from '../../services/apiborrowers/apiborrowers';
// import toast from 'react-hot-toast';
// import * as XLSX from 'xlsx';

// export default function BorrowersHeader({ 
//   title, 
//   description, 
//   onRefresh, 
//   onExport, 
//   newform,
//   loading,
//   onUploadComplete 
// }) {
//   const [showExportConfirm, setShowExportConfirm] = useState(false);
//   const [showImportModal, setShowImportModal] = useState(false);
//   const [selectedFile, setSelectedFile] = useState(null);
//   const [uploading, setUploading] = useState(false);
//   const [excelHeaders, setExcelHeaders] = useState([]);
//   const [missingHeaders, setMissingHeaders] = useState([]);
//   const fileInputRef = useRef(null);

//   // Required headers that must be present
//   const requiredHeaders = [
//     'Lead ID',
//     'Business Name',
//     'Primary Mobile',
//     'Sales Man', // or 'Sales_Man'
//     'Current Address State',
//     'Line Activation Date',
//     'Approved Line Amount'
//   ];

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

//   const handleImportClick = () => {
//     setShowImportModal(true);
//   };

//   const handleCloseImportModal = () => {
//     setShowImportModal(false);
//     setSelectedFile(null);
//     setExcelHeaders([]);
//     setMissingHeaders([]);
//     if (fileInputRef.current) {
//       fileInputRef.current.value = '';
//     }
//   };

//   const validateExcelHeaders = async (file) => {
//     return new Promise((resolve, reject) => {
//       const reader = new FileReader();
      
//       reader.onload = (e) => {
//         try {
//           const data = new Uint8Array(e.target.result);
//           const workbook = XLSX.read(data, { type: 'array' });
//           const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
//           const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
          
//           if (jsonData.length === 0) {
//             reject(new Error('Excel file is empty'));
//             return;
//           }

//           // Get headers from first row
//           const headers = jsonData[0];
//           setExcelHeaders(headers);

//           // Check for missing required headers
//           const missing = requiredHeaders.filter(required => {
//             // Check for exact match or variations (with/without underscore)
//             const hasExactMatch = headers.includes(required);
//             const hasUnderscoreVersion = headers.includes(required.replace(/ /g, '_'));
//             const hasSpaceVersion = headers.includes(required.replace(/_/g, ' '));
            
//             return !hasExactMatch && !hasUnderscoreVersion && !hasSpaceVersion;
//           });

//           setMissingHeaders(missing);

//           // Check specifically for Sales_Man
//           const hasSalesMan = headers.some(h => 
//             h === 'Sales Man' || 
//             h === 'Sales_Man' || 
//             h === 'sales man' || 
//             h === 'sales_man'
//           );

//           if (!hasSalesMan) {
//             toast.error('❌ Sales Man column is missing in Excel file!');
//           }

//           resolve({
//             headers,
//             missing,
//             hasSalesMan
//           });
//         } catch (error) {
//           reject(error);
//         }
//       };

//       reader.onerror = () => {
//         reject(new Error('Failed to read file'));
//       };

//       reader.readAsArrayBuffer(file);
//     });
//   };

//   const handleFileSelect = async (e) => {
//     const file = e.target.files[0];
//     if (file) {
//       const validTypes = [
//         'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
//         'application/vnd.ms-excel'
//       ];
      
//       if (!validTypes.includes(file.type)) {
//         toast.error('Please upload a valid Excel file (.xlsx or .xls)');
//         return;
//       }

//       if (file.size > 10 * 1024 * 1024) {
//         toast.error('File size must be less than 10MB');
//         return;
//       }

//       try {
//         // Validate headers
//         const validation = await validateExcelHeaders(file);
        
//         if (validation.missing.length > 0) {
//           toast.error(`Missing columns: ${validation.missing.join(', ')}`);
//         } else {
//           toast.success('✅ All required columns found!');
//         }

//         if (validation.hasSalesMan) {
//           toast.success('✅ Sales Man column detected!');
//         }

//         setSelectedFile(file);
//       } catch (error) {
//         toast.error('Error reading Excel file: ' + error.message);
//         console.error('Validation error:', error);
//       }
//     }
//   };

//   const handleUpload = async () => {
//     if (!selectedFile) {
//       toast.error('Please select a file first');
//       return;
//     }

//     if (missingHeaders.length > 0) {
//       const confirm = window.confirm(
//         `Warning: Missing columns: ${missingHeaders.join(', ')}\n\nDo you want to continue anyway?`
//       );
//       if (!confirm) return;
//     }

//     setUploading(true);
//     try {
//       const result = await bulkUploadBorrowers(selectedFile);
      
//       if (result.success) {
//         toast.success(`Successfully uploaded ${result.insertedCount} borrowers!`);
//         handleCloseImportModal();
//         if (onUploadComplete) {
//           onUploadComplete();
//         }
//       } else {
//         toast.error(result.message || 'Upload failed');
//       }
//     } catch (error) {
//       console.error('Upload error:', error);
//       toast.error(error.response?.data?.message || 'Error uploading file');
//     } finally {
//       setUploading(false);
//     }
//   };

//   const downloadTemplate = () => {
//     const headers = [
//       'Lead ID', 'Program ID', 'Program Name', 'Routed Program Name', 'RM Name',
//       'Business Name', 'Primary Mobile', 'Business PAN', 'Business GSTin',
//       'Business Type', 'CIN Number', 'Business Sector', 'Industry Type',
//       'Sub Industry Type', 'Date of Incorporation', 'Overall Vintage in Months',
//       'Name', 'Father\'s Name', 'Aadhaar', 'PAN', 'DOB', 'Gender',
//       'Employment Status', 'Designation', 'Primary Email', 'Secondary Mobile',
//       'Disbursement Bank IFSC', 'Disbursement Bank Account No.',
//       'Disbursement Bank Account Holder Name', 'Disbursement Bank Account Type',
//       'Current Address Line', 'Current Address Locality', 'Sales Man',
//       'Current Address Pincode', 'Current Address State',
//       'Line Activation Date', 'Approved Line Amount', 'Operative Line Amount',
//       'Line Expiry Date', 'Tenure Period', 'Tenure Value', 'ROI Value'
//     ];

//     const csvContent = headers.join(',') + '\n';
//     const blob = new Blob([csvContent], { type: 'text/csv' });
//     const url = window.URL.createObjectURL(blob);
//     const a = document.createElement('a');
//     a.href = url;
//     a.download = 'borrowers_upload_template.csv';
//     a.click();
//     window.URL.revokeObjectURL(url);
//     toast.success('Template downloaded successfully');
//   };

//   return (
//     <>
//       {/* HEADER */}
//       <div className="bg-white border-b border-gray-200 relative">
//         <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
//           <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
//             <div>
//               <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
//               <p className="text-sm text-slate-500 mt-1">{description}</p>
//             </div>

//             <div className="flex gap-3">
//               <button
//                 onClick={onRefresh}
//                 disabled={loading}
//                 className="group inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-all disabled:opacity-50 cursor-pointer hover:shadow-md"
//               >
//                 <RefreshCw
//                   className={`w-4 h-4 mr-2 ${
//                     loading ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'
//                   }`}
//                 />
//                 Refresh
//               </button>

//               <button
//                 onClick={handleExportClick}
//                 className="inline-flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-all cursor-pointer hover:shadow-lg"
//               >
//                 <Download className="w-4 h-4 mr-2" />
//                 Export
//               </button>

//               <button
//                 onClick={handleImportClick}
//                 className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-all cursor-pointer hover:shadow-lg"
//               >
//                 <Upload className="w-4 h-4 mr-2" />
//                 Import
//               </button>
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

//       {/* IMPORT MODAL */}
//       {showImportModal && (
//         <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fadeIn">
//           <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full mx-4 animate-scaleIn max-h-[90vh] overflow-y-auto">
//             {/* Modal Header */}
//             <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
//               <div className="flex items-center gap-3">
//                 <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
//                   <FileSpreadsheet className="w-5 h-5 text-blue-600" />
//                 </div>
//                 <div>
//                   <h3 className="text-lg font-semibold text-slate-900">Import Borrowers</h3>
//                   <p className="text-sm text-slate-500">Upload Excel file to add multiple borrowers</p>
//                 </div>
//               </div>
//               <button
//                 onClick={handleCloseImportModal}
//                 disabled={uploading}
//                 className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
//               >
//                 <X className="w-5 h-5" />
//               </button>
//             </div>

//             {/* Modal Body */}
//             <div className="p-6 space-y-6">
//               {/* Download Template Section */}
//               <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
//                 <div className="flex items-start gap-3">
//                   <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
//                   <div className="flex-1">
//                     <h4 className="text-sm font-medium text-blue-900 mb-1">
//                       First time importing?
//                     </h4>
//                     <p className="text-sm text-blue-700 mb-3">
//                       Download our template to ensure your data is formatted correctly.
//                     </p>
//                     <button
//                       onClick={downloadTemplate}
//                       className="inline-flex items-center px-3 py-1.5 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
//                     >
//                       <Download className="w-4 h-4 mr-2" />
//                       Download Template
//                     </button>
//                   </div>
//                 </div>
//               </div>

//               {/* File Upload Area */}
//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-2">
//                   Upload Excel File
//                 </label>
//                 <input
//                   ref={fileInputRef}
//                   type="file"
//                   accept=".xlsx,.xls"
//                   onChange={handleFileSelect}
//                   className="hidden"
//                   id="import-file-input"
//                   disabled={uploading}
//                 />
                
//                 {!selectedFile ? (
//                   <label
//                     htmlFor="import-file-input"
//                     className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors"
//                   >
//                     <Upload className="w-10 h-10 text-gray-400 mb-3" />
//                     <p className="text-sm font-medium text-gray-700">Click to upload or drag and drop</p>
//                     <p className="text-xs text-gray-500 mt-1">Excel files only (.xlsx, .xls) • Max 10MB</p>
//                   </label>
//                 ) : (
//                   <div className="space-y-3">
//                     <div className="flex items-center justify-between p-4 bg-green-50 border-2 border-green-200 rounded-lg">
//                       <div className="flex items-center gap-3">
//                         <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
//                           <FileSpreadsheet className="w-5 h-5 text-green-600" />
//                         </div>
//                         <div>
//                           <p className="text-sm font-medium text-gray-900">{selectedFile.name}</p>
//                           <p className="text-xs text-gray-500">
//                             {(selectedFile.size / 1024).toFixed(2)} KB
//                           </p>
//                         </div>
//                       </div>
//                       {!uploading && (
//                         <button
//                           onClick={() => {
//                             setSelectedFile(null);
//                             setExcelHeaders([]);
//                             setMissingHeaders([]);
//                             if (fileInputRef.current) {
//                               fileInputRef.current.value = '';
//                             }
//                           }}
//                           className="text-gray-400 hover:text-red-600 transition-colors"
//                         >
//                           <X className="w-5 h-5" />
//                         </button>
//                       )}
//                     </div>

//                     {/* Excel Headers Preview */}
//                     {excelHeaders.length > 0 && (
//                       <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
//                         <h4 className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
//                           <FileSpreadsheet className="w-4 h-4" />
//                           Detected Columns ({excelHeaders.length})
//                         </h4>
//                         <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
//                           {excelHeaders.map((header, index) => {
//                             const isSalesMan = header === 'Sales Man' || header === 'Sales_Man';
//                             const isMissing = missingHeaders.some(m => 
//                               m === header || m.replace(/ /g, '_') === header || m.replace(/_/g, ' ') === header
//                             );
                            
//                             return (
//                               <div
//                                 key={index}
//                                 className={`text-xs px-2 py-1 rounded flex items-center gap-1 ${
//                                   isSalesMan
//                                     ? 'bg-green-100 text-green-800 font-medium'
//                                     : isMissing
//                                     ? 'bg-red-100 text-red-800'
//                                     : 'bg-white text-gray-600 border border-gray-200'
//                                 }`}
//                               >
//                                 {isSalesMan && <Check className="w-3 h-3" />}
//                                 {header}
//                               </div>
//                             );
//                           })}
//                         </div>
//                       </div>
//                     )}

//                     {/* Missing Headers Warning */}
//                     {missingHeaders.length > 0 && (
//                       <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
//                         <div className="flex items-start gap-3">
//                           <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
//                           <div className="flex-1">
//                             <h4 className="text-sm font-medium text-yellow-900 mb-1">
//                               ⚠️ Missing Required Columns
//                             </h4>
//                             <p className="text-sm text-yellow-700 mb-2">
//                               The following columns are missing:
//                             </p>
//                             <div className="flex flex-wrap gap-2">
//                               {missingHeaders.map((header, index) => (
//                                 <span
//                                   key={index}
//                                   className="text-xs px-2 py-1 bg-yellow-100 text-yellow-800 rounded font-medium"
//                                 >
//                                   {header}
//                                 </span>
//                               ))}
//                             </div>
//                           </div>
//                         </div>
//                       </div>
//                     )}
//                   </div>
//                 )}
//               </div>

//               {/* Instructions */}
//               <div className="bg-gray-50 rounded-lg p-4">
//                 <h4 className="text-sm font-medium text-gray-900 mb-2">📋 Upload Guidelines:</h4>
//                 <ul className="space-y-1 text-sm text-gray-600">
//                   <li className="flex items-start gap-2">
//                     <span className="text-blue-600 mt-0.5">•</span>
//                     <span>Download and fill the template with your borrower data</span>
//                   </li>
//                   <li className="flex items-start gap-2">
//                     <span className="text-blue-600 mt-0.5">•</span>
//                     <span>Ensure all required fields are completed (especially <strong>Sales Man</strong>)</span>
//                   </li>
//                   <li className="flex items-start gap-2">
//                     <span className="text-blue-600 mt-0.5">•</span>
//                     <span>Date format should be: DD-MM-YYYY</span>
//                   </li>
//                   <li className="flex items-start gap-2">
//                     <span className="text-blue-600 mt-0.5">•</span>
//                     <span>Numeric fields should not contain currency symbols</span>
//                   </li>
//                   <li className="flex items-start gap-2">
//                     <span className="text-green-600 mt-0.5">•</span>
//                     <span className="font-medium">Column name should be exactly "Sales Man" (with space)</span>
//                   </li>
//                 </ul>
//               </div>
//             </div>

//             {/* Modal Footer */}
//             <div className="flex gap-3 p-6 border-t border-gray-200 bg-gray-50 sticky bottom-0">
//               <button
//                 onClick={handleCloseImportModal}
//                 disabled={uploading}
//                 className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-all disabled:opacity-50"
//               >
//                 Cancel
//               </button>
//               <button
//                 onClick={handleUpload}
//                 disabled={!selectedFile || uploading}
//                 className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
//               >
//                 {uploading ? (
//                   <>
//                     <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
//                       <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
//                       <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
//                     </svg>
//                     Uploading...
//                   </>
//                 ) : (
//                   <>
//                     <Check className="w-4 h-4" />
//                     Upload & Import
//                   </>
//                 )}
//               </button>
//             </div>
//           </div>
//         </div>
//       )}
//     </>
//   );
// }


import React, { useState, useRef } from 'react';
import { RefreshCw, Download, X, Check, Upload, FileSpreadsheet, AlertCircle } from 'lucide-react';
import { bulkUploadBorrowers } from '../../services/apiborrowers/apiborrowers';
import { getuserdetails } from '../../../../shared/services/Token/token';
import toast from 'react-hot-toast';
import * as XLSX from 'xlsx';

export default function BorrowersHeader({ 
  title, 
  description, 
  onRefresh, 
  onExport, 
  newform,
  loading,
  onUploadComplete 
}) {
  const [showExportConfirm, setShowExportConfirm] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [excelHeaders, setExcelHeaders] = useState([]);
  const [missingHeaders, setMissingHeaders] = useState([]);
  const fileInputRef = useRef(null);

  // Get user role
  const userRole = getuserdetails()?.Role || '';
  const isAdmin = userRole === 'Admin';

  // Required headers that must be present
  const requiredHeaders = [
    'Lead ID',
    'Business Name',
    'Primary Mobile',
    'Sales Man',
    'Current Address State',
    'Line Activation Date',
    'Approved Line Amount'
  ];

  const handleExportClick = () => {
    setShowExportConfirm(true);
  };

  const handleConfirmExport = () => {
    onExport();
    setShowExportConfirm(false);
  };

  const handleCancelExport = () => {
    setShowExportConfirm(false);
  };

  const handleImportClick = () => {
    setShowImportModal(true);
  };

  const handleCloseImportModal = () => {
    setShowImportModal(false);
    setSelectedFile(null);
    setExcelHeaders([]);
    setMissingHeaders([]);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const validateExcelHeaders = async (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = (e) => {
        try {
          const data = new Uint8Array(e.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
          const jsonData = XLSX.utils.sheet_to_json(firstSheet, { header: 1 });
          
          if (jsonData.length === 0) {
            reject(new Error('Excel file is empty'));
            return;
          }

          const headers = jsonData[0];
          setExcelHeaders(headers);

          const missing = requiredHeaders.filter(required => {
            const hasExactMatch = headers.includes(required);
            const hasUnderscoreVersion = headers.includes(required.replace(/ /g, '_'));
            const hasSpaceVersion = headers.includes(required.replace(/_/g, ' '));
            
            return !hasExactMatch && !hasUnderscoreVersion && !hasSpaceVersion;
          });

          setMissingHeaders(missing);

          const hasSalesMan = headers.some(h => 
            h === 'Sales Man' || 
            h === 'Sales_Man' || 
            h === 'sales man' || 
            h === 'sales_man'
          );

          if (!hasSalesMan) {
            toast.error('❌ Sales Man column is missing in Excel file!');
          }

          resolve({
            headers,
            missing,
            hasSalesMan
          });
        } catch (error) {
          reject(error);
        }
      };

      reader.onerror = () => {
        reject(new Error('Failed to read file'));
      };

      reader.readAsArrayBuffer(file);
    });
  };

  const handleFileSelect = async (e) => {
    const file = e.target.files[0];
    if (file) {
      const validTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel'
      ];
      
      if (!validTypes.includes(file.type)) {
        toast.error('Please upload a valid Excel file (.xlsx or .xls)');
        return;
      }

      if (file.size > 10 * 1024 * 1024) {
        toast.error('File size must be less than 10MB');
        return;
      }

      try {
        const validation = await validateExcelHeaders(file);
        
        if (validation.missing.length > 0) {
          toast.error(`Missing columns: ${validation.missing.join(', ')}`);
        } else {
          toast.success('✅ All required columns found!');
        }

        if (validation.hasSalesMan) {
          toast.success('✅ Sales Man column detected!');
        }

        setSelectedFile(file);
      } catch (error) {
        toast.error('Error reading Excel file: ' + error.message);
        console.error('Validation error:', error);
      }
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error('Please select a file first');
      return;
    }

    if (missingHeaders.length > 0) {
      const confirm = window.confirm(
        `Warning: Missing columns: ${missingHeaders.join(', ')}\n\nDo you want to continue anyway?`
      );
      if (!confirm) return;
    }

    setUploading(true);
    try {
      const result = await bulkUploadBorrowers(selectedFile);
      
      if (result.success) {
        toast.success(`Successfully uploaded ${result.insertedCount} borrowers!`);
        handleCloseImportModal();
        if (onUploadComplete) {
          onUploadComplete();
        }
      } else {
        toast.error(result.message || 'Upload failed');
      }
    } catch (error) {
      console.error('Upload error:', error);
      toast.error(error.response?.data?.message || 'Error uploading file');
    } finally {
      setUploading(false);
    }
  };

  const downloadTemplate = () => {
    const headers = [
      'Lead ID', 'Program ID', 'Program Name', 'Routed Program Name', 'RM Name',
      'Business Name', 'Primary Mobile', 'Business PAN', 'Business GSTin',
      'Business Type', 'CIN Number', 'Business Sector', 'Industry Type',
      'Sub Industry Type', 'Date of Incorporation', 'Overall Vintage in Months',
      'Name', 'Father\'s Name', 'Aadhaar', 'PAN', 'DOB', 'Gender',
      'Employment Status', 'Designation', 'Primary Email', 'Secondary Mobile',
      'Disbursement Bank IFSC', 'Disbursement Bank Account No.',
      'Disbursement Bank Account Holder Name', 'Disbursement Bank Account Type',
      'Current Address Line', 'Current Address Locality', 'Sales Man',
      'Current Address Pincode', 'Current Address State',
      'Line Activation Date', 'Approved Line Amount', 'Operative Line Amount',
      'Line Expiry Date', 'Tenure Period', 'Tenure Value', 'ROI Value'
    ];

    const csvContent = headers.join(',') + '\n';
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'borrowers_upload_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('Template downloaded successfully');
  };

  return (
    <>
      {/* HEADER */}
      <div className="bg-white border-b border-gray-200 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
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

              {/* Only show Export and Import buttons for Admin */}
              {isAdmin && (
                <>
                  <button
                    onClick={handleExportClick}
                    className="inline-flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-all cursor-pointer hover:shadow-lg"
                  >
                    <Download className="w-4 h-4 mr-2" />
                    Export
                  </button>

                  <button
                    onClick={handleImportClick}
                    className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-all cursor-pointer hover:shadow-lg"
                  >
                    <Upload className="w-4 h-4 mr-2" />
                    Import
                  </button>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* EXPORT CONFIRM MODAL - Only for Admin */}
      {isAdmin && showExportConfirm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fadeIn">
          <div className="bg-white rounded-xl shadow-2xl p-6 max-w-md w-full mx-4 animate-scaleIn">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center">
                  <Download className="w-5 h-5 text-slate-900" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Confirm Export</h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Are you sure you want to export this data?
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

            <div className="flex gap-3 mt-6">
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

      {/* IMPORT MODAL - Only for Admin */}
      {isAdmin && showImportModal && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fadeIn">
          <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full mx-4 animate-scaleIn max-h-[90vh] overflow-y-auto">
            {/* Modal Header */}
            <div className="flex items-center justify-between p-6 border-b border-gray-200 sticky top-0 bg-white z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                  <FileSpreadsheet className="w-5 h-5 text-blue-600" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Import Borrowers</h3>
                  <p className="text-sm text-slate-500">Upload Excel file to add multiple borrowers</p>
                </div>
              </div>
              <button
                onClick={handleCloseImportModal}
                disabled={uploading}
                className="text-gray-400 hover:text-gray-600 transition-colors disabled:opacity-50"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-6 space-y-6">
              {/* Download Template Section */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
                  <div className="flex-1">
                    <h4 className="text-sm font-medium text-blue-900 mb-1">
                      First time importing?
                    </h4>
                    <p className="text-sm text-blue-700 mb-3">
                      Download our template to ensure your data is formatted correctly.
                    </p>
                    <button
                      onClick={downloadTemplate}
                      className="inline-flex items-center px-3 py-1.5 bg-blue-600 text-white rounded-md text-sm font-medium hover:bg-blue-700 transition-colors"
                    >
                      <Download className="w-4 h-4 mr-2" />
                      Download Template
                    </button>
                  </div>
                </div>
              </div>

              {/* File Upload Area */}
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Upload Excel File
                </label>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".xlsx,.xls"
                  onChange={handleFileSelect}
                  className="hidden"
                  id="import-file-input"
                  disabled={uploading}
                />
                
                {!selectedFile ? (
                  <label
                    htmlFor="import-file-input"
                    className="flex flex-col items-center justify-center w-full h-40 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors"
                  >
                    <Upload className="w-10 h-10 text-gray-400 mb-3" />
                    <p className="text-sm font-medium text-gray-700">Click to upload or drag and drop</p>
                    <p className="text-xs text-gray-500 mt-1">Excel files only (.xlsx, .xls) • Max 10MB</p>
                  </label>
                ) : (
                  <div className="space-y-3">
                    <div className="flex items-center justify-between p-4 bg-green-50 border-2 border-green-200 rounded-lg">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                          <FileSpreadsheet className="w-5 h-5 text-green-600" />
                        </div>
                        <div>
                          <p className="text-sm font-medium text-gray-900">{selectedFile.name}</p>
                          <p className="text-xs text-gray-500">
                            {(selectedFile.size / 1024).toFixed(2)} KB
                          </p>
                        </div>
                      </div>
                      {!uploading && (
                        <button
                          onClick={() => {
                            setSelectedFile(null);
                            setExcelHeaders([]);
                            setMissingHeaders([]);
                            if (fileInputRef.current) {
                              fileInputRef.current.value = '';
                            }
                          }}
                          className="text-gray-400 hover:text-red-600 transition-colors"
                        >
                          <X className="w-5 h-5" />
                        </button>
                      )}
                    </div>

                    {/* Excel Headers Preview */}
                    {excelHeaders.length > 0 && (
                      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                        <h4 className="text-sm font-semibold text-gray-900 mb-2 flex items-center gap-2">
                          <FileSpreadsheet className="w-4 h-4" />
                          Detected Columns ({excelHeaders.length})
                        </h4>
                        <div className="grid grid-cols-2 gap-2 max-h-40 overflow-y-auto">
                          {excelHeaders.map((header, index) => {
                            const isSalesMan = header === 'Sales Man' || header === 'Sales_Man';
                            const isMissing = missingHeaders.some(m => 
                              m === header || m.replace(/ /g, '_') === header || m.replace(/_/g, ' ') === header
                            );
                            
                            return (
                              <div
                                key={index}
                                className={`text-xs px-2 py-1 rounded flex items-center gap-1 ${
                                  isSalesMan
                                    ? 'bg-green-100 text-green-800 font-medium'
                                    : isMissing
                                    ? 'bg-red-100 text-red-800'
                                    : 'bg-white text-gray-600 border border-gray-200'
                                }`}
                              >
                                {isSalesMan && <Check className="w-3 h-3" />}
                                {header}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Missing Headers Warning */}
                    {missingHeaders.length > 0 && (
                      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                        <div className="flex items-start gap-3">
                          <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                          <div className="flex-1">
                            <h4 className="text-sm font-medium text-yellow-900 mb-1">
                              ⚠️ Missing Required Columns
                            </h4>
                            <p className="text-sm text-yellow-700 mb-2">
                              The following columns are missing:
                            </p>
                            <div className="flex flex-wrap gap-2">
                              {missingHeaders.map((header, index) => (
                                <span
                                  key={index}
                                  className="text-xs px-2 py-1 bg-yellow-100 text-yellow-800 rounded font-medium"
                                >
                                  {header}
                                </span>
                              ))}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Instructions */}
              <div className="bg-gray-50 rounded-lg p-4">
                <h4 className="text-sm font-medium text-gray-900 mb-2">📋 Upload Guidelines:</h4>
                <ul className="space-y-1 text-sm text-gray-600">
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 mt-0.5">•</span>
                    <span>Download and fill the template with your borrower data</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 mt-0.5">•</span>
                    <span>Ensure all required fields are completed (especially <strong>Sales Man</strong>)</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 mt-0.5">•</span>
                    <span>Date format should be: DD-MM-YYYY</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-blue-600 mt-0.5">•</span>
                    <span>Numeric fields should not contain currency symbols</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="text-green-600 mt-0.5">•</span>
                    <span className="font-medium">Column name should be exactly "Sales Man" (with space)</span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Modal Footer */}
            <div className="flex gap-3 p-6 border-t border-gray-200 bg-gray-50 sticky bottom-0">
              <button
                onClick={handleCloseImportModal}
                disabled={uploading}
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-all disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                onClick={handleUpload}
                disabled={!selectedFile || uploading}
                className="flex-1 px-4 py-2.5 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-all disabled:opacity-50 disabled:cursor-not-allowed inline-flex items-center justify-center gap-2"
              >
                {uploading ? (
                  <>
                    <svg className="animate-spin h-4 w-4" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Uploading...
                  </>
                ) : (
                  <>
                    <Check className="w-4 h-4" />
                    Upload & Import
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}