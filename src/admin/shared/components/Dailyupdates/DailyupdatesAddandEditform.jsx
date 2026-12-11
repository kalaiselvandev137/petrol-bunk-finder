
// import React, { useState, useEffect } from 'react';
// import { X, Check, Calendar, FileText, Clock, Image as ImageIcon, Upload, Briefcase, Target } from 'lucide-react';
// import { getuserdetails } from '../../../../shared/services/Token/token';

// export default function DailyupdatesAddandEditform({ visible, setVisible, loading, formdata, handlechange, handlesave, handleupdate }) {
//   const [errors, setErrors] = useState({});
//   const [imagePreview, setImagePreview] = useState(null);

//   // Get current user details from token
//   const userDetails = getuserdetails();
//   const currentUserName = userDetails?.Name || '';

//   // Get current date in YYYY-MM-DD format
//   const getCurrentDate = () => {
//     const today = new Date();
//     const year = today.getFullYear();
//     const month = String(today.getMonth() + 1).padStart(2, '0');
//     const day = String(today.getDate()).padStart(2, '0');
//     return `${year}-${month}-${day}`;
//   };

//   useEffect(() => {
//     // Set image preview if editing and image exists
//     if (formdata?.Image) {
//       setImagePreview(formdata.Image);
//     } else {
//       setImagePreview(null);
//     }

//     // Auto-fill employee name and date for new entries
//     if (!formdata?._id && visible) {
//       // Set employee name from token
//       if (!formdata?.Employee_Name) {
//         const event = { target: { name: 'Employee_Name', value: currentUserName } };
//         handlechange(event);
//       }
      
//       // Set current date
//       if (!formdata?.Date) {
//         const event = { target: { name: 'Date', value: getCurrentDate() } };
//         handlechange(event);
//       }
//     }
//   }, [formdata, visible, currentUserName]);

//   const handleImageChange = (e) => {
//     if (e.target.files && e.target.files[0]) {
//       const file = e.target.files[0];
//       const reader = new FileReader();
      
//       reader.onload = (event) => {
//         setImagePreview(event.target.result);
//       };
      
//       reader.readAsDataURL(file);
//       handlechange(e);
//     }
//   };

//   const handleClose = () => {
//     setVisible(false);
//     setErrors({});
//     setImagePreview(null);
//   };

//   const handleFormSubmit = (e) => {
//     if (formdata?._id) {
//       handleupdate(e);
//     } else {
//       handlesave(e);
//     }
//   };

//   if (!visible) return null;

//   const isEditMode = !!formdata?._id;

//   return (
//     <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
//       <div className="bg-white rounded-xl shadow-2xl max-w-3xl w-full max-h-[85vh] flex flex-col">
//         {/* Modal Header - Fixed */}
//         <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
//           <div className="flex items-center gap-3">
//             <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
//               isEditMode ? 'bg-amber-100' : 'bg-blue-100'
//             }`}>
//               <Target className={`w-5 h-5 ${isEditMode ? 'text-amber-600' : 'text-blue-600'}`} />
//             </div>
//             <div>
//               <h3 className="text-xl font-semibold text-slate-900">
//                 {isEditMode ? 'Edit Daily Plan' : 'Daily Work Plan'}
//               </h3>
//               <p className="text-sm text-slate-500">
//                 {isEditMode ? 'Update your work plan' : 'Plan your work activities for today'}
//               </p>
//             </div>
//           </div>
//           <button
//             onClick={handleClose}
//             className="text-gray-400 hover:text-gray-600 transition-colors"
//           >
//             <X className="w-6 h-6" />
//           </button>
//         </div>

//         {/* Modal Body - Scrollable */}
//         <div className="p-6 overflow-y-auto flex-1">
//           <div className="space-y-5">
//             {/* Date and Employee Name */}
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-2">
//                   Date <span className="text-red-500">*</span>
//                 </label>
//                 <div className="relative">
//                   <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
//                   <input
//                     type="date"
//                     name="Date"
//                     value={formdata?.Date || getCurrentDate()}
//                     onChange={handlechange}
//                     className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
//                     required
//                   />
//                 </div>
//               </div>

//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-2">
//                   Employee Name <span className="text-red-500">*</span>
//                 </label>
//                 <div className="relative">
//                   <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
//                   <input
//                     type="text"
//                     name="Employee_Name"
//                     value={formdata?.Employee_Name || currentUserName}
//                     onChange={handlechange}
//                     disabled
//                     className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed transition-all"
//                     placeholder="Employee name"
//                     required
//                   />
//                 </div>
//                 <p className="text-xs text-gray-500 mt-1">Auto-filled from your profile</p>
//               </div>
//             </div>

//             {/* Work Title */}
//             <div>
//               <label className="block text-sm font-medium text-gray-700 mb-2">
//                 Work Title <span className="text-red-500">*</span>
//               </label>
//               <div className="relative">
//                 <FileText className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
//                 <input
//                   type="text"
//                   name="Work_Title"
//                   value={formdata?.Work_Title || ''}
//                   onChange={handlechange}
//                   className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
//                   placeholder="Brief title of today's work"
//                   required
//                 />
//               </div>
//             </div>

//             {/* Today's Work Plan */}
//             <div>
//               <label className="block text-sm font-medium text-gray-700 mb-2">
//                 Today's Work Plan <span className="text-red-500">*</span>
//               </label>
//               <div className="relative">
//                 <textarea
//                   name="Work_Description"
//                   value={formdata?.Work_Description || ''}
//                   onChange={handlechange}
//                   rows="4"
//                   className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
//                   placeholder="Describe what you plan to work on today..."
//                   required
//                 />
//               </div>
//               <p className="text-xs text-gray-500 mt-1">
//                 Include meetings, client visits, tasks to complete, and goals for the day
//               </p>
//             </div>

//             {/* Work Category and Expected Hours */}
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-2">
//                   Work Category <span className="text-red-500">*</span>
//                 </label>
//                 <div className="relative">
//                   <select
//                     name="Work_Category"
//                     value={formdata?.Work_Category || ''}
//                     onChange={handlechange}
//                     className="w-full px-4 pr-10 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white cursor-pointer transition-all"
//                     required
//                   >
//                     <option value="">---Select category---</option>
//                     <option value="Client Meeting">Client Meeting</option>
//                     <option value="Sales Activity">Sales Activity</option>
//                     <option value="Documentation">Documentation</option>
//                     <option value="Follow-up">Follow-up</option>
//                     <option value="Training">Training</option>
//                     <option value="Field Visit">Field Visit</option>
//                     <option value="Administrative">Administrative</option>
//                     <option value="Other">Other</option>
//                   </select>
//                   <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
//                     <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                       <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
//                     </svg>
//                   </div>
//                 </div>
//               </div>

//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-2">
//                   Expected Hours <span className="text-red-500">*</span>
//                 </label>
//                 <div className="relative">
//                   <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
//                   <input
//                     type="number"
//                     name="Hours_Worked"
//                     value={formdata?.Hours_Worked || ''}
//                     onChange={handlechange}
//                     min="0"
//                     max="24"
//                     step="0.5"
//                     className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
//                     placeholder="8"
//                     required
//                   />
//                 </div>
//               </div>
//             </div>

//             {/* Today's Goals and Priorities */}
//             <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-2">
//                   Today's Goals/Targets
//                 </label>
//                 <textarea
//                   name="Achievements"
//                   value={formdata?.Achievements || ''}
//                   onChange={handlechange}
//                   rows="3"
//                   className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
//                   placeholder="Key targets to achieve today..."
//                 />
//               </div>

//               <div>
//                 <label className="block text-sm font-medium text-gray-700 mb-2">
//                   Expected Challenges
//                 </label>
//                 <textarea
//                   name="Challenges"
//                   value={formdata?.Challenges || ''}
//                   onChange={handlechange}
//                   rows="3"
//                   className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
//                   placeholder="Any anticipated obstacles..."
//                 />
//               </div>
//             </div>

//             {/* Additional Notes */}
//             <div>
//               <label className="block text-sm font-medium text-gray-700 mb-2">
//                 Additional Notes
//               </label>
//               <textarea
//                 name="Next_Day_Plan"
//                 value={formdata?.Next_Day_Plan || ''}
//                 onChange={handlechange}
//                 rows="2"
//                 className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
//                 placeholder="Any additional information or notes..."
//               />
//             </div>

//             {/* Image Upload Section */}
//             <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 bg-gray-50">
//               <label className="block text-sm font-medium text-gray-700 mb-3">
//                 Attach Work Screenshot/Image (Optional)
//               </label>
              
//               {imagePreview ? (
//                 <div className="relative inline-block">
//                   <img 
//                     src={imagePreview} 
//                     alt="Preview" 
//                     className="max-w-full h-32 object-contain rounded-lg border-2 border-gray-200"
//                   />
//                   <button
//                     type="button"
//                     onClick={() => {
//                       setImagePreview(null);
//                       const event = { target: { name: 'Image', value: '' } };
//                       handlechange(event);
//                     }}
//                     className="absolute -top-2 -right-2 bg-red-500 text-white p-1.5 rounded-full hover:bg-red-600 transition-colors shadow-lg"
//                   >
//                     <X className="w-4 h-4" />
//                   </button>
//                 </div>
//               ) : (
//                 <div className="flex flex-col items-center justify-center py-4">
//                   <ImageIcon className="w-10 h-10 text-gray-400 mb-2" />
//                   <label className="cursor-pointer">
//                     <div className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-all">
//                       <Upload className="w-4 h-4" />
//                       Upload Image
//                     </div>
//                     <input
//                       type="file"
//                       name="Image"
//                       accept="image/*"
//                       onChange={handleImageChange}
//                       className="hidden"
//                     />
//                   </label>
//                   <p className="text-xs text-gray-500 mt-2">PNG, JPG up to 5MB</p>
//                 </div>
//               )}
//             </div>

//             {/* Status */}
//             <div>
//               <label className="block text-sm font-medium text-gray-700 mb-2">
//                 Status <span className="text-red-500">*</span>
//               </label>
//               <div className="relative">
//                 <select
//                   name="Status"
//                   value={formdata?.Status || 'Submitted'}
//                   onChange={handlechange}
//                   className="w-full px-4 pr-10 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white cursor-pointer transition-all"
//                   required
//                 >
//                   <option value="Submitted">Submitted</option>
//                   <option value="In Review">In Review</option>
//                   <option value="Approved">Approved</option>
//                   <option value="Needs Clarification">Needs Clarification</option>
//                 </select>
//                 <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
//                   <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
//                     <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
//                   </svg>
//                 </div>
//               </div>
//             </div>
//           </div>
//         </div>

//         {/* Modal Footer - Fixed */}
//         <div className="flex gap-3 p-6 border-t border-gray-200 bg-gray-50 flex-shrink-0">
//           <button
//             type="button"
//             onClick={handleClose}
//             disabled={loading}
//             className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-all hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
//           >
//             Cancel
//           </button>
//           <button
//             type="button"
//             onClick={handleFormSubmit}
//             disabled={loading}
//             className={`flex-1 px-4 py-2.5 text-white rounded-lg text-sm font-medium transition-all hover:shadow-lg inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
//               isEditMode ? 'bg-amber-600 hover:bg-amber-700' : 'bg-blue-600 hover:bg-blue-700'
//             }`}
//           >
//             {loading ? (
//               <>
//                 <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
//                   <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
//                   <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
//                 </svg>
//                 {isEditMode ? 'Updating...' : 'Submitting...'}
//               </>
//             ) : (
//               <>
//                 <Check className="w-4 h-4" />
//                 {isEditMode ? 'Update Plan' : 'Submit Plan'}
//               </>
//             )}
//           </button>
//         </div>
//       </div>
//     </div>
//   );
// }

import React, { useState, useEffect } from 'react';
import { X, Check, Calendar, FileText, Clock, Image as ImageIcon, Upload, Briefcase, Target, Sun, Moon } from 'lucide-react';
import { getuserdetails } from '../../../../shared/services/Token/token';

export default function DailyupdatesAddandEditform({ visible, setVisible, loading, formdata, handlechange, handlesave, handleupdate }) {
  const [errors, setErrors] = useState({});
  const [imagePreview, setImagePreview] = useState(null);

  // Get current user details from token
  const userDetails = getuserdetails();
  const currentUserName = userDetails?.Name || '';

  // Get current date in YYYY-MM-DD format
  const getCurrentDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Format date to YYYY-MM-DD for input field
  const formatDateForInput = (date) => {
    if (!date) return getCurrentDate();
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    const year = dateObj.getFullYear();
    const month = String(dateObj.getMonth() + 1).padStart(2, '0');
    const day = String(dateObj.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  useEffect(() => {
    // Set image preview if editing and image exists
    if (formdata?.Image) {
      setImagePreview(formdata.Image);
    } else {
      setImagePreview(null);
    }

    // Auto-fill employee name and date for new entries
    if (!formdata?._id && visible) {
      // Set employee name from token
      if (!formdata?.Employee_Name) {
        const event = { target: { name: 'Employee_Name', value: currentUserName } };
        handlechange(event);
      }
      
      // Set current date
      if (!formdata?.Date) {
        const event = { target: { name: 'Date', value: getCurrentDate() } };
        handlechange(event);
      }
    }
  }, [formdata, visible, currentUserName]);

  const handleImageChange = (e) => {
    if (e.target.files && e.target.files[0]) {
      const file = e.target.files[0];
      const reader = new FileReader();
      
      reader.onload = (event) => {
        setImagePreview(event.target.result);
      };
      
      reader.readAsDataURL(file);
      handlechange(e);
    }
  };

  const handleClose = () => {
    setVisible(false);
    setErrors({});
    setImagePreview(null);
  };

  const handleFormSubmit = (e) => {
    if (formdata?._id) {
      handleupdate(e);
    } else {
      handlesave(e);
    }
  };

  if (!visible) return null;

  const isEditMode = !!formdata?._id;
  const workType = formdata?.Work_Type || 'Planned';

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col">
        {/* Modal Header - Fixed */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className={`w-10 h-10 rounded-full flex items-center justify-center ${
              workType === 'Planned' ? 'bg-blue-100' : 'bg-purple-100'
            }`}>
              {workType === 'Planned' ? (
                <Sun className="w-5 h-5 text-blue-600" />
              ) : (
                <Moon className="w-5 h-5 text-purple-600" />
              )}
            </div>
            <div>
              <h3 className="text-xl font-semibold text-slate-900">
                {isEditMode ? 'Edit Daily Update' : 'Daily Work Update'}
              </h3>
              <p className="text-sm text-slate-500">
                {workType === 'Planned' 
                  ? 'Plan your work activities for today' 
                  : 'Record your actual work completed today'}
              </p>
            </div>
          </div>
          <button
            onClick={handleClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Modal Body - Scrollable */}
        <div className="p-6 overflow-y-auto flex-1">
          <div className="space-y-5">
            {/* Work Type Selection - Prominent */}
            <div className="bg-gradient-to-r from-blue-50 to-purple-50 border-2 border-blue-200 rounded-xl p-4">
              <label className="block text-sm font-semibold text-gray-800 mb-3">
                Work Type <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handlechange({ target: { name: 'Work_Type', value: 'Planned' } })}
                  className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 transition-all ${
                    workType === 'Planned'
                      ? 'bg-blue-600 border-blue-600 text-white shadow-lg'
                      : 'bg-white border-gray-300 text-gray-700 hover:border-blue-400'
                  }`}
                >
                  <Sun className="w-5 h-5" />
                  <span className="font-medium">Planned (Start of Day)</span>
                </button>
                <button
                  type="button"
                  onClick={() => handlechange({ target: { name: 'Work_Type', value: 'Actual' } })}
                  className={`flex items-center justify-center gap-2 px-4 py-3 rounded-lg border-2 transition-all ${
                    workType === 'Actual'
                      ? 'bg-purple-600 border-purple-600 text-white shadow-lg'
                      : 'bg-white border-gray-300 text-gray-700 hover:border-purple-400'
                  }`}
                >
                  <Moon className="w-5 h-5" />
                  <span className="font-medium">Actual (End of Day)</span>
                </button>
              </div>
            </div>

            {/* Date and Employee Name */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  <input
                    type="date"
                    name="Date"
                    value={formatDateForInput(formdata?.Date)}
                    onChange={handlechange}
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Employee Name <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Briefcase className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="text"
                    name="Employee_Name"
                    value={formdata?.Employee_Name || currentUserName}
                    onChange={handlechange}
                    disabled
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed transition-all"
                    placeholder="Employee name"
                    required
                  />
                </div>
                <p className="text-xs text-gray-500 mt-1">Auto-filled from your profile</p>
              </div>
            </div>

            {/* Work Title */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Work Title <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <FileText className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  name="Work_Title"
                  value={formdata?.Work_Title || ''}
                  onChange={handlechange}
                  className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  placeholder={workType === 'Planned' ? "Brief title of planned work" : "Brief title of completed work"}
                  required
                />
              </div>
            </div>

            {/* Work Category and Hours */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Work Category <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <select
                    name="Work_Category"
                    value={formdata?.Work_Category || ''}
                    onChange={handlechange}
                    className="w-full px-4 pr-10 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white cursor-pointer transition-all"
                    required
                  >
                    <option value="">---Select category---</option>
                    <option value="Client Meeting">Client Meeting</option>
                    <option value="Sales Activity">Sales Activity</option>
                    <option value="Documentation">Documentation</option>
                    <option value="Follow-up">Follow-up</option>
                    <option value="Training">Training</option>
                    <option value="Field Visit">Field Visit</option>
                    <option value="Administrative">Administrative</option>
                    <option value="Other">Other</option>
                  </select>
                  <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                    <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                    </svg>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  {workType === 'Planned' ? 'Expected Hours' : 'Actual Hours Worked'} <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Clock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="number"
                    name="Hours_Worked"
                    value={formdata?.Hours_Worked || ''}
                    onChange={handlechange}
                    min="0"
                    max="24"
                    step="0.5"
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                    placeholder="8"
                    required
                  />
                </div>
              </div>
            </div>

            {/* Conditional Fields Based on Work Type */}
            {workType === 'Planned' ? (
              // PLANNED WORK FIELDS
              <>
                {/* Planned Work Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Planned Work Description <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <textarea
                      name="Work_Description"
                      value={formdata?.Work_Description || ''}
                      onChange={handlechange}
                      rows="4"
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                      placeholder="Describe what you plan to work on today..."
                      required
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Include meetings, client visits, tasks to complete, and goals for the day
                  </p>
                </div>

                {/* Planned Goals and Expected Challenges */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Today's Goals/Targets <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      name="Planned_Goals"
                      value={formdata?.Planned_Goals || ''}
                      onChange={handlechange}
                      rows="4"
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                      placeholder="Key targets to achieve today..."
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Expected Challenges
                    </label>
                    <textarea
                      name="Expected_Challenges"
                      value={formdata?.Expected_Challenges || ''}
                      onChange={handlechange}
                      rows="4"
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                      placeholder="Any anticipated obstacles..."
                    />
                  </div>
                </div>

                {/* Key Tasks to Complete */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Key Tasks to Complete
                  </label>
                  <textarea
                    name="Key_Tasks"
                    value={formdata?.Key_Tasks || ''}
                    onChange={handlechange}
                    rows="3"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                    placeholder="List main tasks (e.g., Task 1, Task 2, Task 3)..."
                  />
                </div>
              </>
            ) : (
              // ACTUAL WORK FIELDS
              <>
                {/* Actual Work Description */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Actual Work Completed <span className="text-red-500">*</span>
                  </label>
                  <div className="relative">
                    <textarea
                      name="Work_Description"
                      value={formdata?.Work_Description || ''}
                      onChange={handlechange}
                      rows="4"
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all resize-none"
                      placeholder="Describe what you actually completed today..."
                      required
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Detail the actual work performed, meetings attended, and tasks completed
                  </p>
                </div>

                {/* Achievements and Challenges Faced */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Achievements/Results <span className="text-red-500">*</span>
                    </label>
                    <textarea
                      name="Achievements"
                      value={formdata?.Achievements || ''}
                      onChange={handlechange}
                      rows="4"
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all resize-none"
                      placeholder="What did you accomplish today?"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Challenges Faced
                    </label>
                    <textarea
                      name="Challenges"
                      value={formdata?.Challenges || ''}
                      onChange={handlechange}
                      rows="4"
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all resize-none"
                      placeholder="Any obstacles encountered..."
                    />
                  </div>
                </div>

                {/* Tasks Completed and Pending */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Tasks Completed
                    </label>
                    <textarea
                      name="Tasks_Completed"
                      value={formdata?.Tasks_Completed || ''}
                      onChange={handlechange}
                      rows="3"
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all resize-none"
                      placeholder="List completed tasks..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Pending/Carry Forward
                    </label>
                    <textarea
                      name="Pending_Tasks"
                      value={formdata?.Pending_Tasks || ''}
                      onChange={handlechange}
                      rows="3"
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all resize-none"
                      placeholder="Tasks to carry forward..."
                    />
                  </div>
                </div>

                {/* Next Day Plan */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Next Day Plan
                  </label>
                  <textarea
                    name="Next_Day_Plan"
                    value={formdata?.Next_Day_Plan || ''}
                    onChange={handlechange}
                    rows="3"
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all resize-none"
                    placeholder="Plan for tomorrow's work..."
                  />
                </div>

                {/* Client/Location Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Client/Company Name
                    </label>
                    <input
                      type="text"
                      name="Client_Name"
                      value={formdata?.Client_Name || ''}
                      onChange={handlechange}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                      placeholder="If applicable..."
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Location Visited
                    </label>
                    <input
                      type="text"
                      name="Location_Visited"
                      value={formdata?.Location_Visited || ''}
                      onChange={handlechange}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent transition-all"
                      placeholder="If field visit..."
                    />
                  </div>
                </div>
              </>
            )}

            {/* Image Upload Section */}
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-4 bg-gray-50">
              <label className="block text-sm font-medium text-gray-700 mb-3">
                Attach Work Screenshot/Image (Optional)
              </label>
              
              {imagePreview ? (
                <div className="relative inline-block">
                  <img 
                    src={imagePreview} 
                    alt="Preview" 
                    className="max-w-full h-32 object-contain rounded-lg border-2 border-gray-200"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      setImagePreview(null);
                      const event = { target: { name: 'Image', value: '' } };
                      handlechange(event);
                    }}
                    className="absolute -top-2 -right-2 bg-red-500 text-white p-1.5 rounded-full hover:bg-red-600 transition-colors shadow-lg"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-4">
                  <ImageIcon className="w-10 h-10 text-gray-400 mb-2" />
                  <label className="cursor-pointer">
                    <div className={`flex items-center gap-2 px-4 py-2 text-white rounded-lg text-sm font-medium transition-all ${
                      workType === 'Planned' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-purple-600 hover:bg-purple-700'
                    }`}>
                      <Upload className="w-4 h-4" />
                      Upload Image
                    </div>
                    <input
                      type="file"
                      name="Image"
                      accept="image/*"
                      onChange={handleImageChange}
                      className="hidden"
                    />
                  </label>
                  <p className="text-xs text-gray-500 mt-2">PNG, JPG up to 5MB</p>
                </div>
              )}
            </div>

            {/* Status */}
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Status <span className="text-red-500">*</span>
              </label>
              <div className="relative">
                <select
                  name="Status"
                  value={formdata?.Status || 'Submitted'}
                  onChange={handlechange}
                  className="w-full px-4 pr-10 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white cursor-pointer transition-all"
                  required
                >
                  <option value="Submitted">Submitted</option>
                  <option value="In Review">In Review</option>
                  <option value="Approved">Approved</option>
                  <option value="Needs Clarification">Needs Clarification</option>
                </select>
                <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none">
                  <svg className="w-4 h-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M19 9l-7 7-7-7" />
                  </svg>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Modal Footer - Fixed */}
        <div className="flex gap-3 p-6 border-t border-gray-200 bg-gray-50 flex-shrink-0">
          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-all hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleFormSubmit}
            disabled={loading}
            className={`flex-1 px-4 py-2.5 text-white rounded-lg text-sm font-medium transition-all hover:shadow-lg inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed ${
              workType === 'Planned' ? 'bg-blue-600 hover:bg-blue-700' : 'bg-purple-600 hover:bg-purple-700'
            }`}
          >
            {loading ? (
              <>
                <svg className="animate-spin w-4 h-4" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                {isEditMode ? 'Updating...' : 'Submitting...'}
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                {isEditMode ? 'Update' : `Submit ${workType}`}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}