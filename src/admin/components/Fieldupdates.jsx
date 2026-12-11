// // // import React, { useCallback, useEffect, useState } from 'react';
// // // import { useNavigate } from 'react-router-dom';
// // // import Pagination from '../shared/utils/Pagination';
// // // import toast from 'react-hot-toast';
// // // import { 
// // //   deletefieldupdates, 
// // //   getAdminFieldupdates, 
// // //   getSalespersonFieldupdates, 
// // //   savefieldupdates, 
// // //   updatefieldupdates 
// // // } from '../shared/services/apifieldupdates/apifieldupdates';
// // // import FieldupdatesHeader from '../shared/components/Fieldupdates/FieldupdatesHeader';
// // // import AdminFieldUpdatesTable from '../shared/components/Fieldupdates/AdminFieldUpdatesTable';
// // // import SalespersonFieldUpdatesTable from '../shared/components/Fieldupdates/SalespersonFieldUpdatesTable';
// // // import PetrolBunkFieldVisitForm from '../shared/components/Fieldupdates/FieldupdatesAddandEditform';
// // // import { getuserdetails } from '../../shared/services/Token/token';

// // // export default function Fieldupdates() {
// // //   const navigate = useNavigate();
// // //   const [loading, setLoading] = useState(false);
// // //   const [formdata, setFormdata] = useState({});
// // //   const [visible, setVisible] = useState(false);
// // //   const [first, setFirst] = useState(0);
// // //   const [rows, setRows] = useState(10);
// // //   const [tabledata, setTabledata] = useState([]);
// // //   const [currentPage, setCurrentPage] = useState(1);
// // //   const [globalfilter, setglobalfilter] = useState('');
// // //   const [rowsPerPage, setRowsPerPage] = useState(10);
// // //   const [totalLength, setTotalLength] = useState(0);
// // //   const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

// // //   let isMounted = true;

// // //   // Get user details
// // //   const userDetails = getuserdetails();
// // //   const isSalesman = userDetails?.Role === 'Sales_Man';

// // //   const getfieldupdates = useCallback(async () => {
// // //     setLoading(true);
// // //     try {
// // //       let res;
      
// // //       // Call different endpoints based on user role
// // //       if (isSalesman) {
// // //         res = await getSalespersonFieldupdates({ first, rows, globalfilter, selectedDate });
// // //       } else {
// // //         res = await getAdminFieldupdates({ first, rows, globalfilter, selectedDate });
// // //       }
      
// // //       console.log('Field Updates Response:', res);
// // //       setTabledata(res?.resdata || []);
// // //       setTotalLength(res?.totallength || 0);
// // //     } catch (error) {
// // //       console.error('Error fetching data:', error);
// // //       setTabledata([]);
// // //       setTotalLength(0);
// // //       toast.error('Failed to fetch field updates');
// // //     } finally {
// // //       setLoading(false);
// // //     }
// // //   }, [first, rows, globalfilter, selectedDate, isSalesman]);

// // //   useEffect(() => {
// // //     if (isMounted) {
// // //       getfieldupdates();
// // //     }
// // //     return () => (isMounted = false);
// // //   }, [first, rows, globalfilter, selectedDate, getfieldupdates]);

// // //   // Update pagination when page changes
// // //   useEffect(() => {
// // //     setFirst((currentPage - 1) * rowsPerPage);
// // //     setRows(rowsPerPage);
// // //   }, [currentPage, rowsPerPage]);

// // //   // Simple handlechange - only for regular inputs, NOT for file uploads
// // //   const handlechange = (e) => {
// // //     setFormdata({...formdata, [e.target.name]: e.target.value});
// // //   };

// // //   const handleRowsPerPageChange = useCallback((rows) => {
// // //     setRowsPerPage(rows);
// // //     setCurrentPage(1);
// // //   }, []);

// // //   const handleDateChange = (date) => {
// // //     setSelectedDate(date);
// // //     setCurrentPage(1);
// // //   };

// // //   const handleExport = () => {
// // //     try {
// // //       if (isSalesman) {
// // //         // Export for salesperson - individual visits
// // //         const headers = ['S.No', 'Visit Date', 'City', 'State', 'Petrol Bunk', 'Oil Company', 'Dealer Name', 'Dealer Contact', 'Status'];
// // //         const csvRows = [headers.join(',')];
        
// // //         tabledata.forEach((visit, index) => {
// // //           const row = [
// // //             index + 1,
// // //             new Date(visit.Visit_Date).toLocaleDateString(),
// // //             visit.City_Name || '',
// // //             visit.State_Name || '',
// // //             `"${visit.Bunk_Name || ''}"`,
// // //             visit.Oil_Company || '',
// // //             `"${visit.Dealer_Name || ''}"`,
// // //             visit.Dealer_Contact || '',
// // //             visit.Status || ''
// // //           ];
// // //           csvRows.push(row.join(','));
// // //         });

// // //         const csvContent = csvRows.join('\n');
// // //         const blob = new Blob([csvContent], { type: 'text/csv' });
// // //         const url = window.URL.createObjectURL(blob);
// // //         const a = document.createElement('a');
// // //         a.href = url;
// // //         a.download = `My_Field_Visits_${new Date().toISOString().split('T')[0]}.csv`;
// // //         a.click();
// // //         window.URL.revokeObjectURL(url);
// // //       } else {
// // //         // Export for admin - employee summary
// // //         const headers = ['S.No', 'Employee Name', 'Email', 'Total Visits', 'Submitted', 'Approved', 'Pending'];
// // //         const csvRows = [headers.join(',')];
        
// // //         // Group by employee for export
// // //         const grouped = tabledata.reduce((acc, visit) => {
// // //           const employeeId = visit.Employee_ID?._id || visit.Employee_ID;
// // //           if (!acc[employeeId]) {
// // //             acc[employeeId] = {
// // //               name: visit.Employee_Name,
// // //               email: visit.Employee_ID?.Email || '',
// // //               visits: []
// // //             };
// // //           }
// // //           acc[employeeId].visits.push(visit);
// // //           return acc;
// // //         }, {});

// // //         Object.values(grouped).forEach((employee, index) => {
// // //           const submitted = employee.visits.filter(v => v.Status === 'Submitted').length;
// // //           const approved = employee.visits.filter(v => v.Status === 'Approved').length;
// // //           const pending = employee.visits.filter(v => v.Status === 'In Review' || v.Status === 'Needs Clarification').length;
          
// // //           const row = [
// // //             index + 1,
// // //             `"${employee.name}"`,
// // //             employee.email,
// // //             employee.visits.length,
// // //             submitted,
// // //             approved,
// // //             pending
// // //           ];
// // //           csvRows.push(row.join(','));
// // //         });

// // //         const csvContent = csvRows.join('\n');
// // //         const blob = new Blob([csvContent], { type: 'text/csv' });
// // //         const url = window.URL.createObjectURL(blob);
// // //         const a = document.createElement('a');
// // //         a.href = url;
// // //         a.download = `Admin_Field_Visits_${new Date().toISOString().split('T')[0]}.csv`;
// // //         a.click();
// // //         window.URL.revokeObjectURL(url);
// // //       }
      
// // //       toast.success('Data exported successfully');
// // //     } catch (err) {
// // //       console.error('Error exporting:', err);
// // //       toast.error('Error exporting data');
// // //     }
// // //   };

// // //   const handleRefresh = () => {
// // //     getfieldupdates();
// // //     toast.success('Data refreshed');
// // //   };

// // //   // Modified handlesave to accept complete data from form component
// // //   // const handlesave = async (e, completeData = null) => {
// // //   //   e.preventDefault();
// // //   //   setLoading(true);
    
// // //   //   try {
// // //   //     // Use completeData if provided (from form), otherwise use formdata state
// // //   //     const dataToSubmit = completeData || formdata;
// // //   //     console.log('=== HANDLESAVE ===');
// // //   //     console.log('Data to submit:', dataToSubmit);
      
// // //   //     // Create FormData for file upload
// // //   //     const submitData = new FormData();
      
// // //   //     // Append all form fields
// // //   //     Object.keys(dataToSubmit).forEach(key => {
// // //   //       if (key !== 'Visit_Image_Preview') { // Don't send preview
// // //   //         const value = dataToSubmit[key];
// // //   //         if (value !== null && value !== undefined && value !== '') {
// // //   //           submitData.append(key, value);
// // //   //           console.log(`Added to FormData: ${key} = `, value instanceof File ? `[File: ${value.name}]` : value);
// // //   //         }
// // //   //       }
// // //   //     });
      
// // //   //     // Log FormData contents
// // //   //     console.log('FormData contents:');
// // //   //     for (let pair of submitData.entries()) {
// // //   //       console.log(pair[0], pair[1] instanceof File ? `[File: ${pair[1].name}]` : pair[1]);
// // //   //     }
      
// // //   //     await savefieldupdates(submitData);
// // //   //     toast.success('Field visit successfully saved');
// // //   //     getfieldupdates();
// // //   //     setVisible(false);
// // //   //     setFormdata({});
// // //   //   } catch (error) {
// // //   //     console.error('Error saving:', error);
// // //   //     toast.error(error?.response?.data?.message || 'Error saving field visit');
// // //   //   } finally {
// // //   //     setLoading(false);
// // //   //   }
// // //   // };

// // //   const handlesave = async (e, completeData = null) => {
// // //   e.preventDefault();
// // //   setLoading(true);
  
// // //   try {
// // //     const dataToSubmit = completeData || formdata;
// // //     console.log('=== HANDLESAVE ===');
// // //     console.log('Data to submit:', dataToSubmit);
    
// // //     // Create FormData for file upload
// // //     const submitData = new FormData();
    
// // //     // Append all form fields
// // //     Object.keys(dataToSubmit).forEach(key => {
// // //       // Skip preview field and handle Visit_Image separately
// // //       if (key === 'Visit_Image_Preview') {
// // //         return;
// // //       }
      
// // //       if (key === 'Visit_Image') {
// // //         // Only add if it's a File object (new upload)
// // //         if (dataToSubmit[key] instanceof File) {
// // //           submitData.append('Visit_Image', dataToSubmit[key]);
// // //           console.log('✅ Added image file:', dataToSubmit[key].name);
// // //         }
// // //       } else {
// // //         // Add all other fields
// // //         const value = dataToSubmit[key];
// // //         if (value !== null && value !== undefined && value !== '') {
// // //           submitData.append(key, value);
// // //           console.log(`Added field: ${key} =`, value);
// // //         }
// // //       }
// // //     });
    
// // //     // Log FormData contents for debugging
// // //     console.log('📦 FormData contents:');
// // //     for (let pair of submitData.entries()) {
// // //       console.log(pair[0], pair[1] instanceof File ? `[File: ${pair[1].name}, Size: ${pair[1].size}]` : pair[1]);
// // //     }
    
// // //     // Call API
// // //     const result = await savefieldupdates(submitData);
// // //     console.log('✅ Save successful:', result);
    
// // //     toast.success('Field visit successfully saved');
// // //     await getfieldupdates();
// // //     setVisible(false);
// // //     setFormdata({});
// // //   } catch (error) {
// // //     console.error('❌ Error saving:', error);
// // //     console.error('Error response:', error?.response);
// // //     console.error('Error data:', error?.response?.data);
// // //     toast.error(error?.response?.data?.message || 'Error saving field visit');
// // //   } finally {
// // //     setLoading(false);
// // //   }
// // // };


// // //   const newform = () => {
// // //     setFormdata({});
// // //     setVisible(true);
// // //   };

// // //   const editfrom = (data) => {
// // //     console.log('Editing visit:', data);
// // //     setFormdata(data);
// // //     setVisible(true);
// // //   };

// // //   // Modified handleupdate to accept complete data from form component
// // //   // const handleupdate = async (e, completeData = null) => {
// // //   //   e.preventDefault();
// // //   //   setLoading(true);
    
// // //   //   try {
// // //   //     // Use completeData if provided (from form), otherwise use formdata state
// // //   //     const dataToSubmit = completeData || formdata;
// // //   //     console.log('=== HANDLEUPDATE ===');
// // //   //     console.log('Data to submit:', dataToSubmit);
      
// // //   //     // Create FormData for file upload
// // //   //     const submitData = new FormData();
      
// // //   //     // Append all form fields including _id
// // //   //     Object.keys(dataToSubmit).forEach(key => {
// // //   //       if (key !== 'Visit_Image_Preview') {
// // //   //         const value = dataToSubmit[key];
// // //   //         if (value !== null && value !== undefined && value !== '') {
// // //   //           submitData.append(key, value);
// // //   //           console.log(`Added to FormData: ${key} = `, value instanceof File ? `[File: ${value.name}]` : value);
// // //   //         }
// // //   //       }
// // //   //     });
      
// // //   //     // Log FormData contents
// // //   //     console.log('FormData contents:');
// // //   //     for (let pair of submitData.entries()) {
// // //   //       console.log(pair[0], pair[1] instanceof File ? `[File: ${pair[1].name}]` : pair[1]);
// // //   //     }
      
// // //   //     await updatefieldupdates(submitData);
// // //   //     toast.success('Field visit successfully updated');
// // //   //     getfieldupdates();
// // //   //     setVisible(false);
// // //   //     setFormdata({});
// // //   //   } catch (error) {
// // //   //     console.error('Error updating:', error);
// // //   //     toast.error(error?.response?.data?.message || 'Error updating field visit');
// // //   //   } finally {
// // //   //     setLoading(false);
// // //   //   }
// // //   // };

// // //   const handleupdate = async (e, completeData = null) => {
// // //   e.preventDefault();
// // //   setLoading(true);
  
// // //   try {
// // //     const dataToSubmit = completeData || formdata;
// // //     console.log('=== HANDLEUPDATE ===');
// // //     console.log('Data to submit:', dataToSubmit);
    
// // //     if (!dataToSubmit._id) {
// // //       toast.error('Missing record ID for update');
// // //       setLoading(false);
// // //       return;
// // //     }
    
// // //     // Create FormData for file upload
// // //     const submitData = new FormData();
    
// // //     // Append all form fields including _id
// // //     Object.keys(dataToSubmit).forEach(key => {
// // //       // Skip preview field and handle Visit_Image separately
// // //       if (key === 'Visit_Image_Preview') {
// // //         return;
// // //       }
      
// // //       if (key === 'Visit_Image') {
// // //         // Only add if it's a NEW File object (user uploaded new image)
// // //         if (dataToSubmit[key] instanceof File) {
// // //           submitData.append('Visit_Image', dataToSubmit[key]);
// // //           console.log('✅ Added NEW image file:', dataToSubmit[key].name);
// // //         }
// // //         // If it's a string (existing image path), don't add it
// // //         // The backend will keep the existing image
// // //       } else {
// // //         // Add all other fields
// // //         const value = dataToSubmit[key];
// // //         if (value !== null && value !== undefined && value !== '') {
// // //           submitData.append(key, value);
// // //           console.log(`Added field: ${key} =`, value);
// // //         }
// // //       }
// // //     });
    
// // //     // Log FormData contents
// // //     console.log('📦 FormData contents:');
// // //     for (let pair of submitData.entries()) {
// // //       console.log(pair[0], pair[1] instanceof File ? `[File: ${pair[1].name}, Size: ${pair[1].size}]` : pair[1]);
// // //     }
    
// // //     // Call API
// // //     const result = await updatefieldupdates(submitData);
// // //     console.log('✅ Update successful:', result);
    
// // //     toast.success('Field visit successfully updated');
// // //     await getfieldupdates();
// // //     setVisible(false);
// // //     setFormdata({});
// // //   } catch (error) {
// // //     console.error('❌ Error updating:', error);
// // //     console.error('Error response:', error?.response);
// // //     console.error('Error data:', error?.response?.data);
// // //     toast.error(error?.response?.data?.message || 'Error updating field visit');
// // //   } finally {
// // //     setLoading(false);
// // //   }
// // // };

// // //   const handledelete = async (id) => {
// // //     if (window.confirm('Do you want to delete this record?')) {
// // //       setLoading(true);
// // //       try {
// // //         await deletefieldupdates(id);
// // //         toast.success('Successfully deleted');
// // //         getfieldupdates();
// // //       } catch (error) {
// // //         console.error('Error deleting:', error);
// // //         toast.error('Error deleting field visit');
// // //       } finally {
// // //         setLoading(false);
// // //       }
// // //     }
// // //   };

// // //   const handleEmployeeClick = (employeeId, date) => {
// // //     navigate(`/dashboard/field-updates/employee/${employeeId}?date=${date || selectedDate}`);
// // //   };

// // //   return (
// // //     <>
// // //       <FieldupdatesHeader
// // //         title="Field Updates Management"
// // //         description={isSalesman ? "Manage your field visit records" : "Manage and monitor all field updates data"}
// // //         add_title="Field Visit"
// // //         onRefresh={handleRefresh}
// // //         onExport={handleExport}
// // //         loading={loading}
// // //         newform={newform}
// // //         searchValue={globalfilter}
// // //         onSearchChange={setglobalfilter}
// // //         selectedDate={selectedDate}
// // //         onDateChange={handleDateChange}
// // //       />

// // //       <PetrolBunkFieldVisitForm
// // //         visible={visible}
// // //         setVisible={setVisible}
// // //         loading={loading}
// // //         formdata={formdata}
// // //         setFormdata={setFormdata}
// // //         handlechange={handlechange}
// // //         handlesave={handlesave}
// // //         handleupdate={handleupdate}
// // //       />

// // //       {isSalesman ? (
// // //         <SalespersonFieldUpdatesTable 
// // //           title="Field Visits"
// // //           sub_title="field visits"
// // //           dailyupdates={tabledata}
// // //           loading={loading}
// // //           onEdit={editfrom}
// // //           onDelete={handledelete} 
// // //           currentPage={currentPage}
// // //           itemsPerPage={rowsPerPage}
// // //           first={first}
// // //         />
// // //       ) : (
// // //         <AdminFieldUpdatesTable 
// // //           title="Field Visits"
// // //           sub_title="field visits"
// // //           dailyupdates={tabledata}
// // //           loading={loading}
// // //           onEmployeeClick={handleEmployeeClick}
// // //           onEdit={editfrom}
// // //           onDelete={handledelete}
// // //           currentPage={currentPage}
// // //           itemsPerPage={rowsPerPage}
// // //           first={first}
// // //           selectedDate={selectedDate}
// // //         />
// // //       )}

// // //       {totalLength > 0 && (
// // //         <Pagination
// // //           currentPage={currentPage}
// // //           totalItems={totalLength}
// // //           itemsPerPage={rowsPerPage}
// // //           onPageChange={setCurrentPage}
// // //           onItemsPerPageChange={handleRowsPerPageChange}
// // //           itemLabel={isSalesman ? "Visits" : "Employees"}
// // //         />
// // //       )}
// // //     </>
// // //   );
// // // }


// // import React, { useCallback, useEffect, useState } from 'react';
// // import { useNavigate } from 'react-router-dom';
// // import * as XLSX from 'xlsx';
// // import Pagination from '../shared/utils/Pagination';
// // import toast from 'react-hot-toast';
// // import { 
// //   deletefieldupdates, 
// //   getAdminFieldupdates, 
// //   getSalespersonFieldupdates, 
// //   savefieldupdates, 
// //   updatefieldupdates 
// // } from '../shared/services/apifieldupdates/apifieldupdates';
// // import FieldupdatesHeader from '../shared/components/Fieldupdates/FieldupdatesHeader';
// // import AdminFieldUpdatesTable from '../shared/components/Fieldupdates/AdminFieldUpdatesTable';
// // import SalespersonFieldUpdatesTable from '../shared/components/Fieldupdates/SalespersonFieldUpdatesTable';
// // import PetrolBunkFieldVisitForm from '../shared/components/Fieldupdates/FieldupdatesAddandEditform';
// // import { getuserdetails } from '../../shared/services/Token/token';

// // export default function Fieldupdates() {
// //   const navigate = useNavigate();
// //   const [loading, setLoading] = useState(false);
// //   const [formdata, setFormdata] = useState({});
// //   const [visible, setVisible] = useState(false);
// //   const [first, setFirst] = useState(0);
// //   const [rows, setRows] = useState(10);
// //   const [tabledata, setTabledata] = useState([]);
// //   const [currentPage, setCurrentPage] = useState(1);
// //   const [globalfilter, setglobalfilter] = useState('');
// //   const [rowsPerPage, setRowsPerPage] = useState(10);
// //   const [totalLength, setTotalLength] = useState(0);
// //   const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

// //   let isMounted = true;

// //   // Get user details
// //   const userDetails = getuserdetails();
// //   const isSalesman = userDetails?.Role === 'Sales_Man';

// //   const getfieldupdates = useCallback(async () => {
// //     setLoading(true);
// //     try {
// //       let res;
      
// //       // Call different endpoints based on user role
// //       if (isSalesman) {
// //         res = await getSalespersonFieldupdates({ first, rows, globalfilter, selectedDate });
// //       } else {
// //         res = await getAdminFieldupdates({ first, rows, globalfilter, selectedDate });
// //       }
      
// //       console.log('Field Updates Response:', res);
// //       setTabledata(res?.resdata || []);
// //       setTotalLength(res?.totallength || 0);
// //     } catch (error) {
// //       console.error('Error fetching data:', error);
// //       setTabledata([]);
// //       setTotalLength(0);
// //       toast.error('Failed to fetch field updates');
// //     } finally {
// //       setLoading(false);
// //     }
// //   }, [first, rows, globalfilter, selectedDate, isSalesman]);

// //   useEffect(() => {
// //     if (isMounted) {
// //       getfieldupdates();
// //     }
// //     return () => (isMounted = false);
// //   }, [first, rows, globalfilter, selectedDate, getfieldupdates]);

// //   // Update pagination when page changes
// //   useEffect(() => {
// //     setFirst((currentPage - 1) * rowsPerPage);
// //     setRows(rowsPerPage);
// //   }, [currentPage, rowsPerPage]);

// //   // Simple handlechange - only for regular inputs, NOT for file uploads
// //   const handlechange = (e) => {
// //     setFormdata({...formdata, [e.target.name]: e.target.value});
// //   };

// //   const handleRowsPerPageChange = useCallback((rows) => {
// //     setRowsPerPage(rows);
// //     setCurrentPage(1);
// //   }, []);

// //   const handleDateChange = (date) => {
// //     setSelectedDate(date);
// //     setCurrentPage(1);
// //   };

// //   // ---------- EXPORT HELPERS ----------

// //   // Formats a date value into a readable dd-Mon-yyyy string
// //   const formatExcelDate = (value) => {
// //     if (!value) return '';
// //     const d = new Date(value);
// //     if (isNaN(d.getTime())) return '';
// //     return d.toLocaleDateString('en-IN', {
// //       day: '2-digit',
// //       month: 'short',
// //       year: 'numeric'
// //     });
// //   };

// //   // Excel sheet names: max 31 chars, no \ / ? * [ ] :, and must be unique
// //   const sanitizeSheetName = (name, usedNames) => {
// //     let clean = (name || 'Employee').replace(/[\\/?*[\]:]/g, '').trim();
// //     if (!clean) clean = 'Employee';
// //     clean = clean.substring(0, 28); // leave room for a numeric suffix
// //     let finalName = clean;
// //     let counter = 2;
// //     while (usedNames.has(finalName)) {
// //       finalName = `${clean} (${counter})`;
// //       counter++;
// //     }
// //     usedNames.add(finalName);
// //     return finalName;
// //   };

// //   const visitColumns = (visit, index) => ({
// //     'S.No': index + 1,
// //     'Visit Date': formatExcelDate(visit.Visit_Date),
// //     'Country': visit.Country_Name || '',
// //     'State': visit.State_Name || '',
// //     'City': visit.City_Name || '',
// //     'Region': visit.Region || '',
// //     'Pincode': visit.Pincode || '',
// //     'Complete Address': visit.Complete_Address || '',
// //     'Petrol Bunk': visit.Bunk_Name || '',
// //     'Oil Company': visit.Oil_Company || '',
// //     'Dealer Name': visit.Dealer_Name || '',
// //     'Dealer Contact': visit.Dealer_Contact || '',
// //     'Visit Notes': visit.Visit_Notes || '',
// //     'Status': visit.Status || '',
// //     'Submitted On': formatExcelDate(visit.createdAt)
// //   });

// //   const visitColumnWidths = [
// //     { wch: 6 }, { wch: 12 }, { wch: 12 }, { wch: 16 }, { wch: 16 },
// //     { wch: 16 }, { wch: 10 }, { wch: 30 }, { wch: 22 }, { wch: 16 },
// //     { wch: 18 }, { wch: 14 }, { wch: 30 }, { wch: 14 }, { wch: 12 }
// //   ];

// //   const handleExport = () => {
// //     try {
// //       const wb = XLSX.utils.book_new();
// //       const dateLabel = selectedDate
// //         ? new Date(selectedDate).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' })
// //         : formatExcelDate(new Date());
// //       const fileDateStamp = selectedDate || new Date().toISOString().split('T')[0];

// //       if (isSalesman) {
// //         // Salesperson: single sheet, their own visits for the selected date
// //         const rows = tabledata.map((visit, index) => visitColumns(visit, index));

// //         const ws = XLSX.utils.json_to_sheet(
// //           rows.length ? rows : [{ 'No Data': `No visits found for ${dateLabel}` }]
// //         );
// //         if (rows.length) ws['!cols'] = visitColumnWidths;

// //         XLSX.utils.book_append_sheet(wb, ws, `My Visits (${dateLabel})`.substring(0, 31));
// //         XLSX.writeFile(wb, `My_Field_Visits_${fileDateStamp}.xlsx`);
// //       } else {
// //         // Admin: Summary sheet (all employees) + one sub-sheet per employee with visits
// //         const summaryRows = tabledata.map((emp, index) => {
// //           const visits = emp.visits || [];
// //           const submitted = visits.filter(v => v.Status === 'Submitted').length;
// //           const approved = visits.filter(v => v.Status === 'Approved').length;
// //           const inReview = visits.filter(v => v.Status === 'In Review').length;
// //           const needsClarification = visits.filter(v => v.Status === 'Needs Clarification').length;

// //           return {
// //             'S.No': index + 1,
// //             'Employee Name': emp.employeeName || '',
// //             'Email': emp.employeeEmail || '',
// //             'Total Visits': visits.length,
// //             'Submitted': submitted,
// //             'Approved': approved,
// //             'In Review': inReview,
// //             'Needs Clarification': needsClarification,
// //             'Report Date': dateLabel
// //           };
// //         });

// //         const summaryWs = XLSX.utils.json_to_sheet(summaryRows);
// //         summaryWs['!cols'] = [
// //           { wch: 6 }, { wch: 22 }, { wch: 28 }, { wch: 12 },
// //           { wch: 12 }, { wch: 12 }, { wch: 12 }, { wch: 18 }, { wch: 14 }
// //         ];
// //         XLSX.utils.book_append_sheet(wb, summaryWs, 'Summary');

// //         // One sheet per employee who has at least one visit on the selected date
// //         const usedNames = new Set(['Summary']);
// //         tabledata.forEach((emp) => {
// //           const visits = emp.visits || [];
// //           if (!visits.length) return; // skip employees with no visits that day

// //           const rows = visits.map((visit, index) => visitColumns(visit, index));
// //           const ws = XLSX.utils.json_to_sheet(rows);
// //           ws['!cols'] = visitColumnWidths;

// //           const sheetName = sanitizeSheetName(emp.employeeName, usedNames);
// //           XLSX.utils.book_append_sheet(wb, ws, sheetName);
// //         });

// //         XLSX.writeFile(wb, `Admin_Field_Visits_${fileDateStamp}.xlsx`);
// //       }

// //       toast.success('Data exported successfully');
// //     } catch (err) {
// //       console.error('Error exporting:', err);
// //       toast.error('Error exporting data');
// //     }
// //   };

// //   // ---------- END EXPORT HELPERS ----------

// //   const handleRefresh = () => {
// //     getfieldupdates();
// //     toast.success('Data refreshed');
// //   };

// //   const handlesave = async (e, completeData = null) => {
// //     e.preventDefault();
// //     setLoading(true);

// //     try {
// //       const dataToSubmit = completeData || formdata;
// //       console.log('=== HANDLESAVE ===');
// //       console.log('Data to submit:', dataToSubmit);

// //       // Create FormData for file upload
// //       const submitData = new FormData();

// //       // Append all form fields
// //       Object.keys(dataToSubmit).forEach(key => {
// //         // Skip preview field and handle Visit_Image separately
// //         if (key === 'Visit_Image_Preview') {
// //           return;
// //         }

// //         if (key === 'Visit_Image') {
// //           // Only add if it's a File object (new upload)
// //           if (dataToSubmit[key] instanceof File) {
// //             submitData.append('Visit_Image', dataToSubmit[key]);
// //             console.log('✅ Added image file:', dataToSubmit[key].name);
// //           }
// //         } else {
// //           // Add all other fields
// //           const value = dataToSubmit[key];
// //           if (value !== null && value !== undefined && value !== '') {
// //             submitData.append(key, value);
// //             console.log(`Added field: ${key} =`, value);
// //           }
// //         }
// //       });

// //       // Log FormData contents for debugging
// //       console.log('📦 FormData contents:');
// //       for (let pair of submitData.entries()) {
// //         console.log(pair[0], pair[1] instanceof File ? `[File: ${pair[1].name}, Size: ${pair[1].size}]` : pair[1]);
// //       }

// //       // Call API
// //       const result = await savefieldupdates(submitData);
// //       console.log('✅ Save successful:', result);

// //       toast.success('Field visit successfully saved');
// //       await getfieldupdates();
// //       setVisible(false);
// //       setFormdata({});
// //     } catch (error) {
// //       console.error('❌ Error saving:', error);
// //       console.error('Error response:', error?.response);
// //       console.error('Error data:', error?.response?.data);
// //       toast.error(error?.response?.data?.message || 'Error saving field visit');
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   const newform = () => {
// //     setFormdata({});
// //     setVisible(true);
// //   };

// //   const editfrom = (data) => {
// //     console.log('Editing visit:', data);
// //     setFormdata(data);
// //     setVisible(true);
// //   };

// //   const handleupdate = async (e, completeData = null) => {
// //     e.preventDefault();
// //     setLoading(true);

// //     try {
// //       const dataToSubmit = completeData || formdata;
// //       console.log('=== HANDLEUPDATE ===');
// //       console.log('Data to submit:', dataToSubmit);

// //       if (!dataToSubmit._id) {
// //         toast.error('Missing record ID for update');
// //         setLoading(false);
// //         return;
// //       }

// //       // Create FormData for file upload
// //       const submitData = new FormData();

// //       // Append all form fields including _id
// //       Object.keys(dataToSubmit).forEach(key => {
// //         // Skip preview field and handle Visit_Image separately
// //         if (key === 'Visit_Image_Preview') {
// //           return;
// //         }

// //         if (key === 'Visit_Image') {
// //           // Only add if it's a NEW File object (user uploaded new image)
// //           if (dataToSubmit[key] instanceof File) {
// //             submitData.append('Visit_Image', dataToSubmit[key]);
// //             console.log('✅ Added NEW image file:', dataToSubmit[key].name);
// //           }
// //           // If it's a string (existing image path), don't add it
// //           // The backend will keep the existing image
// //         } else {
// //           // Add all other fields
// //           const value = dataToSubmit[key];
// //           if (value !== null && value !== undefined && value !== '') {
// //             submitData.append(key, value);
// //             console.log(`Added field: ${key} =`, value);
// //           }
// //         }
// //       });

// //       // Log FormData contents
// //       console.log('📦 FormData contents:');
// //       for (let pair of submitData.entries()) {
// //         console.log(pair[0], pair[1] instanceof File ? `[File: ${pair[1].name}, Size: ${pair[1].size}]` : pair[1]);
// //       }

// //       // Call API
// //       const result = await updatefieldupdates(submitData);
// //       console.log('✅ Update successful:', result);

// //       toast.success('Field visit successfully updated');
// //       await getfieldupdates();
// //       setVisible(false);
// //       setFormdata({});
// //     } catch (error) {
// //       console.error('❌ Error updating:', error);
// //       console.error('Error response:', error?.response);
// //       console.error('Error data:', error?.response?.data);
// //       toast.error(error?.response?.data?.message || 'Error updating field visit');
// //     } finally {
// //       setLoading(false);
// //     }
// //   };

// //   const handledelete = async (id) => {
// //     if (window.confirm('Do you want to delete this record?')) {
// //       setLoading(true);
// //       try {
// //         await deletefieldupdates(id);
// //         toast.success('Successfully deleted');
// //         getfieldupdates();
// //       } catch (error) {
// //         console.error('Error deleting:', error);
// //         toast.error('Error deleting field visit');
// //       } finally {
// //         setLoading(false);
// //       }
// //     }
// //   };

// //   const handleEmployeeClick = (employeeId, date) => {
// //     navigate(`/dashboard/field-updates/employee/${employeeId}?date=${date || selectedDate}`);
// //   };

// //   return (
// //     <>
// //       <FieldupdatesHeader
// //         title="Field Updates Management"
// //         description={isSalesman ? "Manage your field visit records" : "Manage and monitor all field updates data"}
// //         add_title="Field Visit"
// //         onRefresh={handleRefresh}
// //         onExport={handleExport}
// //         loading={loading}
// //         newform={newform}
// //         searchValue={globalfilter}
// //         onSearchChange={setglobalfilter}
// //         selectedDate={selectedDate}
// //         onDateChange={handleDateChange}
// //       />

// //       <PetrolBunkFieldVisitForm
// //         visible={visible}
// //         setVisible={setVisible}
// //         loading={loading}
// //         formdata={formdata}
// //         setFormdata={setFormdata}
// //         handlechange={handlechange}
// //         handlesave={handlesave}
// //         handleupdate={handleupdate}
// //       />

// //       {isSalesman ? (
// //         <SalespersonFieldUpdatesTable 
// //           title="Field Visits"
// //           sub_title="field visits"
// //           dailyupdates={tabledata}
// //           loading={loading}
// //           onEdit={editfrom}
// //           onDelete={handledelete} 
// //           currentPage={currentPage}
// //           itemsPerPage={rowsPerPage}
// //           first={first}
// //         />
// //       ) : (
// //         <AdminFieldUpdatesTable 
// //           title="Field Visits"
// //           sub_title="field visits"
// //           dailyupdates={tabledata}
// //           loading={loading}
// //           onEmployeeClick={handleEmployeeClick}
// //           onEdit={editfrom}
// //           onDelete={handledelete}
// //           currentPage={currentPage}
// //           itemsPerPage={rowsPerPage}
// //           first={first}
// //           selectedDate={selectedDate}
// //         />
// //       )}

// //       {totalLength > 0 && (
// //         <Pagination
// //           currentPage={currentPage}
// //           totalItems={totalLength}
// //           itemsPerPage={rowsPerPage}
// //           onPageChange={setCurrentPage}
// //           onItemsPerPageChange={handleRowsPerPageChange}
// //           itemLabel={isSalesman ? "Visits" : "Employees"}
// //         />
// //       )}
// //     </>
// //   );
// // }


// import React, { useCallback, useEffect, useState } from 'react';
// import { useNavigate } from 'react-router-dom';
// import ExcelJS from 'exceljs';
// import Pagination from '../shared/utils/Pagination';
// import toast from 'react-hot-toast';
// import { 
//   deletefieldupdates, 
//   getAdminFieldupdates, 
//   getSalespersonFieldupdates, 
//   savefieldupdates, 
//   updatefieldupdates 
// } from '../shared/services/apifieldupdates/apifieldupdates';
// import FieldupdatesHeader from '../shared/components/Fieldupdates/FieldupdatesHeader';
// import AdminFieldUpdatesTable from '../shared/components/Fieldupdates/AdminFieldUpdatesTable';
// import SalespersonFieldUpdatesTable from '../shared/components/Fieldupdates/SalespersonFieldUpdatesTable';
// import PetrolBunkFieldVisitForm from '../shared/components/Fieldupdates/FieldupdatesAddandEditform';
// import { getuserdetails } from '../../shared/services/Token/token';

// export default function Fieldupdates() {
//   const navigate = useNavigate();
//   const [loading, setLoading] = useState(false);
//   const [exporting, setExporting] = useState(false);
//   const [formdata, setFormdata] = useState({});
//   const [visible, setVisible] = useState(false);
//   const [first, setFirst] = useState(0);
//   const [rows, setRows] = useState(10);
//   const [tabledata, setTabledata] = useState([]);
//   const [currentPage, setCurrentPage] = useState(1);
//   const [globalfilter, setglobalfilter] = useState('');
//   const [rowsPerPage, setRowsPerPage] = useState(10);
//   const [totalLength, setTotalLength] = useState(0);
//   const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

//   let isMounted = true;

//   // Get user details
//   const userDetails = getuserdetails();
//   const isSalesman = userDetails?.Role === 'Sales_Man';

//   const getfieldupdates = useCallback(async () => {
//     setLoading(true);
//     try {
//       let res;

//       // Call different endpoints based on user role
//       if (isSalesman) {
//         res = await getSalespersonFieldupdates({ first, rows, globalfilter, selectedDate });
//       } else {
//         res = await getAdminFieldupdates({ first, rows, globalfilter, selectedDate });
//       }

//       console.log('Field Updates Response:', res);
//       setTabledata(res?.resdata || []);
//       setTotalLength(res?.totallength || 0);
//     } catch (error) {
//       console.error('Error fetching data:', error);
//       setTabledata([]);
//       setTotalLength(0);
//       toast.error('Failed to fetch field updates');
//     } finally {
//       setLoading(false);
//     }
//   }, [first, rows, globalfilter, selectedDate, isSalesman]);

//   useEffect(() => {
//     if (isMounted) {
//       getfieldupdates();
//     }
//     return () => (isMounted = false);
//   }, [first, rows, globalfilter, selectedDate, getfieldupdates]);

//   // Update pagination when page changes
//   useEffect(() => {
//     setFirst((currentPage - 1) * rowsPerPage);
//     setRows(rowsPerPage);
//   }, [currentPage, rowsPerPage]);

//   // Simple handlechange - only for regular inputs, NOT for file uploads
//   const handlechange = (e) => {
//     setFormdata({ ...formdata, [e.target.name]: e.target.value });
//   };

//   const handleRowsPerPageChange = useCallback((rows) => {
//     setRowsPerPage(rows);
//     setCurrentPage(1);
//   }, []);

//   const handleDateChange = (date) => {
//     setSelectedDate(date);
//     setCurrentPage(1);
//   };

//   // ---------- EXPORT HELPERS ----------

//   // "03 Jul 2026"
//   const formatExcelDate = (value) => {
//     if (!value) return '';
//     const d = new Date(value);
//     if (isNaN(d.getTime())) return '';
//     return d.toLocaleDateString('en-IN', {
//       day: '2-digit',
//       month: 'short',
//       year: 'numeric'
//     });
//   };

//   // "03 Jul 2026, 03:57 pm"
//   const formatExcelDateTime = (value) => {
//     if (!value) return '';
//     const d = new Date(value);
//     if (isNaN(d.getTime())) return '';
//     const datePart = d.toLocaleDateString('en-IN', {
//       day: '2-digit',
//       month: 'short',
//       year: 'numeric'
//     });
//     const timePart = d.toLocaleTimeString('en-IN', {
//       hour: '2-digit',
//       minute: '2-digit',
//       hour12: true
//     });
//     return `${datePart}, ${timePart}`;
//   };

//   // Excel sheet names: max 31 chars, no \ / ? * [ ] :, must be unique
//   const sanitizeSheetName = (name, usedNames) => {
//     let clean = (name || 'Employee').replace(/[\\/?*[\]:]/g, '').trim();
//     if (!clean) clean = 'Employee';
//     clean = clean.substring(0, 28); // leave room for numeric suffix
//     let finalName = clean;
//     let counter = 2;
//     while (usedNames.has(finalName)) {
//       finalName = `${clean} (${counter})`;
//       counter++;
//     }
//     usedNames.add(finalName);
//     return finalName;
//   };

//   // Column layout shared by the salesperson sheet and each per-employee sheet
//   const VISIT_COLUMNS = [
//     { header: 'S.No', key: 'sno', width: 6 },
//     { header: 'Visit Date', key: 'visitDate', width: 14 },
//     { header: 'Created Time', key: 'createdTime', width: 20 },
//     { header: 'City', key: 'city', width: 16 },
//     { header: 'State', key: 'state', width: 16 },
//     { header: 'Region', key: 'region', width: 16 },
//     { header: 'Pincode', key: 'pincode', width: 10 },
//     { header: 'Complete Address', key: 'address', width: 30 },
//     { header: 'Petrol Bunk', key: 'bunk', width: 22 },
//     { header: 'Oil Company', key: 'oilCompany', width: 16 },
//     { header: 'Dealer Name', key: 'dealerName', width: 18 },
//     { header: 'Dealer Contact', key: 'dealerContact', width: 14 },
//     { header: 'Visit Notes', key: 'notes', width: 30 },
//     { header: 'Status', key: 'status', width: 14 }
//   ];

//   // Builds one worksheet of visit rows (no images — kept fast for large exports)
//   const buildVisitSheet = (workbook, sheetName, visits) => {
//     const ws = workbook.addWorksheet(sheetName);
//     ws.columns = VISIT_COLUMNS;
//     ws.getRow(1).font = { bold: true };
//     ws.getRow(1).fill = {
//       type: 'pattern',
//       pattern: 'solid',
//       fgColor: { argb: 'FFE2E8F0' }
//     };

//     visits.forEach((visit, i) => {
//       const row = ws.addRow({
//         sno: i + 1,
//         visitDate: formatExcelDate(visit.Visit_Date),
//         createdTime: formatExcelDateTime(visit.createdAt),
//         city: visit.City_Name || '',
//         state: visit.State_Name || '',
//         region: visit.Region || '',
//         pincode: visit.Pincode || '',
//         address: visit.Complete_Address || '',
//         bunk: visit.Bunk_Name || '',
//         oilCompany: visit.Oil_Company || '',
//         dealerName: visit.Dealer_Name || '',
//         dealerContact: visit.Dealer_Contact || '',
//         notes: visit.Visit_Notes || '',
//         status: visit.Status || ''
//       });
//       row.alignment = { vertical: 'middle', wrapText: true };
//     });

//     return ws;
//   };

//   const handleExport = async () => {
//     if (exporting) return;
//     setExporting(true);
//     try {
//       const workbook = new ExcelJS.Workbook();
//       workbook.creator = 'Field Updates';
//       workbook.created = new Date();

//       const dateLabel = selectedDate
//         ? new Date(selectedDate).toLocaleDateString('en-IN', {
//             day: '2-digit',
//             month: 'short',
//             year: 'numeric'
//           })
//         : formatExcelDate(new Date());
//       const fileDateStamp = selectedDate || new Date().toISOString().split('T')[0];

//       if (isSalesman) {
//         // Salesperson: single sheet, their own visits for the selected date
//         buildVisitSheet(workbook, `My Visits (${dateLabel})`.substring(0, 31), tabledata);
//       } else {
//         // Admin: Summary sheet (all employees) + one sub-sheet per employee with visits
//         const summaryWs = workbook.addWorksheet('Summary');
//         summaryWs.columns = [
//           { header: 'S.No', key: 'sno', width: 6 },
//           { header: 'Employee Name', key: 'name', width: 22 },
//           { header: 'Email', key: 'email', width: 28 },
//           { header: 'Total Visits', key: 'total', width: 12 },
//           { header: 'Submitted', key: 'submitted', width: 12 },
//           { header: 'Approved', key: 'approved', width: 12 },
//           { header: 'In Review', key: 'inReview', width: 12 },
//           { header: 'Needs Clarification', key: 'needsClarification', width: 18 },
//           { header: 'Report Date', key: 'reportDate', width: 14 }
//         ];
//         summaryWs.getRow(1).font = { bold: true };
//         summaryWs.getRow(1).fill = {
//           type: 'pattern',
//           pattern: 'solid',
//           fgColor: { argb: 'FFE2E8F0' }
//         };

//         tabledata.forEach((emp, index) => {
//           const visits = emp.visits || [];
//           summaryWs.addRow({
//             sno: index + 1,
//             name: emp.employeeName || '',
//             email: emp.employeeEmail || '',
//             total: visits.length,
//             submitted: visits.filter((v) => v.Status === 'Submitted').length,
//             approved: visits.filter((v) => v.Status === 'Approved').length,
//             inReview: visits.filter((v) => v.Status === 'In Review').length,
//             needsClarification: visits.filter((v) => v.Status === 'Needs Clarification').length,
//             reportDate: dateLabel
//           });
//         });

//         // One sheet per employee who has at least one visit on the selected date
//         const usedNames = new Set(['Summary']);
//         tabledata.forEach((emp) => {
//           const visits = emp.visits || [];
//           if (!visits.length) return;
//           const sheetName = sanitizeSheetName(emp.employeeName, usedNames);
//           buildVisitSheet(workbook, sheetName, visits);
//         });
//       }

//       const buffer = await workbook.xlsx.writeBuffer();
//       const blob = new Blob([buffer], {
//         type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
//       });
//       const url = window.URL.createObjectURL(blob);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = isSalesman
//         ? `My_Field_Visits_${fileDateStamp}.xlsx`
//         : `Admin_Field_Visits_${fileDateStamp}.xlsx`;
//       a.click();
//       window.URL.revokeObjectURL(url);

//       toast.success('Data exported successfully');
//     } catch (err) {
//       console.error('Error exporting:', err);
//       toast.error('Error exporting data');
//     } finally {
//       setExporting(false);
//     }
//   };

//   // ---------- END EXPORT HELPERS ----------

//   const handleRefresh = () => {
//     getfieldupdates();
//     toast.success('Data refreshed');
//   };

//   const handlesave = async (e, completeData = null) => {
//     e.preventDefault();
//     setLoading(true);

//     try {
//       const dataToSubmit = completeData || formdata;
//       console.log('=== HANDLESAVE ===');
//       console.log('Data to submit:', dataToSubmit);

//       // Create FormData for file upload
//       const submitData = new FormData();

//       // Append all form fields
//       Object.keys(dataToSubmit).forEach((key) => {
//         // Skip preview field and handle Visit_Image separately
//         if (key === 'Visit_Image_Preview') {
//           return;
//         }

//         if (key === 'Visit_Image') {
//           // Only add if it's a File object (new upload)
//           if (dataToSubmit[key] instanceof File) {
//             submitData.append('Visit_Image', dataToSubmit[key]);
//             console.log('✅ Added image file:', dataToSubmit[key].name);
//           }
//         } else {
//           // Add all other fields
//           const value = dataToSubmit[key];
//           if (value !== null && value !== undefined && value !== '') {
//             submitData.append(key, value);
//             console.log(`Added field: ${key} =`, value);
//           }
//         }
//       });

//       // Log FormData contents for debugging
//       console.log('📦 FormData contents:');
//       for (let pair of submitData.entries()) {
//         console.log(pair[0], pair[1] instanceof File ? `[File: ${pair[1].name}, Size: ${pair[1].size}]` : pair[1]);
//       }

//       // Call API
//       const result = await savefieldupdates(submitData);
//       console.log('✅ Save successful:', result);

//       toast.success('Field visit successfully saved');
//       await getfieldupdates();
//       setVisible(false);
//       setFormdata({});
//     } catch (error) {
//       console.error('❌ Error saving:', error);
//       console.error('Error response:', error?.response);
//       console.error('Error data:', error?.response?.data);
//       toast.error(error?.response?.data?.message || 'Error saving field visit');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const newform = () => {
//     setFormdata({});
//     setVisible(true);
//   };

//   const editfrom = (data) => {
//     console.log('Editing visit:', data);
//     setFormdata(data);
//     setVisible(true);
//   };

//   const handleupdate = async (e, completeData = null) => {
//     e.preventDefault();
//     setLoading(true);

//     try {
//       const dataToSubmit = completeData || formdata;
//       console.log('=== HANDLEUPDATE ===');
//       console.log('Data to submit:', dataToSubmit);

//       if (!dataToSubmit._id) {
//         toast.error('Missing record ID for update');
//         setLoading(false);
//         return;
//       }

//       // Create FormData for file upload
//       const submitData = new FormData();

//       // Append all form fields including _id
//       Object.keys(dataToSubmit).forEach((key) => {
//         // Skip preview field and handle Visit_Image separately
//         if (key === 'Visit_Image_Preview') {
//           return;
//         }

//         if (key === 'Visit_Image') {
//           // Only add if it's a NEW File object (user uploaded new image)
//           if (dataToSubmit[key] instanceof File) {
//             submitData.append('Visit_Image', dataToSubmit[key]);
//             console.log('✅ Added NEW image file:', dataToSubmit[key].name);
//           }
//           // If it's a string (existing image path), don't add it
//           // The backend will keep the existing image
//         } else {
//           // Add all other fields
//           const value = dataToSubmit[key];
//           if (value !== null && value !== undefined && value !== '') {
//             submitData.append(key, value);
//             console.log(`Added field: ${key} =`, value);
//           }
//         }
//       });

//       // Log FormData contents
//       console.log('📦 FormData contents:');
//       for (let pair of submitData.entries()) {
//         console.log(pair[0], pair[1] instanceof File ? `[File: ${pair[1].name}, Size: ${pair[1].size}]` : pair[1]);
//       }

//       // Call API
//       const result = await updatefieldupdates(submitData);
//       console.log('✅ Update successful:', result);

//       toast.success('Field visit successfully updated');
//       await getfieldupdates();
//       setVisible(false);
//       setFormdata({});
//     } catch (error) {
//       console.error('❌ Error updating:', error);
//       console.error('Error response:', error?.response);
//       console.error('Error data:', error?.response?.data);
//       toast.error(error?.response?.data?.message || 'Error updating field visit');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handledelete = async (id) => {
//     if (window.confirm('Do you want to delete this record?')) {
//       setLoading(true);
//       try {
//         await deletefieldupdates(id);
//         toast.success('Successfully deleted');
//         getfieldupdates();
//       } catch (error) {
//         console.error('Error deleting:', error);
//         toast.error('Error deleting field visit');
//       } finally {
//         setLoading(false);
//       }
//     }
//   };

//   const handleEmployeeClick = (employeeId, date) => {
//     navigate(`/dashboard/field-updates/employee/${employeeId}?date=${date || selectedDate}`);
//   };

//   return (
//     <>
//       <FieldupdatesHeader
//         title="Field Updates Management"
//         description={isSalesman ? "Manage your field visit records" : "Manage and monitor all field updates data"}
//         add_title="Field Visit"
//         onRefresh={handleRefresh}
//         onExport={handleExport}
//         loading={loading || exporting}
//         newform={newform}
//         searchValue={globalfilter}
//         onSearchChange={setglobalfilter}
//         selectedDate={selectedDate}
//         onDateChange={handleDateChange}
//       />

//       <PetrolBunkFieldVisitForm
//         visible={visible}
//         setVisible={setVisible}
//         loading={loading}
//         formdata={formdata}
//         setFormdata={setFormdata}
//         handlechange={handlechange}
//         handlesave={handlesave}
//         handleupdate={handleupdate}
//       />

//       {isSalesman ? (
//         <SalespersonFieldUpdatesTable 
//           title="Field Visits"
//           sub_title="field visits"
//           dailyupdates={tabledata}
//           loading={loading}
//           onEdit={editfrom}
//           onDelete={handledelete} 
//           currentPage={currentPage}
//           itemsPerPage={rowsPerPage}
//           first={first}
//         />
//       ) : (
//         <AdminFieldUpdatesTable 
//           title="Field Visits"
//           sub_title="field visits"
//           dailyupdates={tabledata}
//           loading={loading}
//           onEmployeeClick={handleEmployeeClick}
//           onEdit={editfrom}
//           onDelete={handledelete}
//           currentPage={currentPage}
//           itemsPerPage={rowsPerPage}
//           first={first}
//           selectedDate={selectedDate}
//         />
//       )}

//       {totalLength > 0 && (
//         <Pagination
//           currentPage={currentPage}
//           totalItems={totalLength}
//           itemsPerPage={rowsPerPage}
//           onPageChange={setCurrentPage}
//           onItemsPerPageChange={handleRowsPerPageChange}
//           itemLabel={isSalesman ? "Visits" : "Employees"}
//         />
//       )}
//     </>
//   );
// }

import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ExcelJS from 'exceljs';
import Pagination from '../shared/utils/Pagination';
import toast from 'react-hot-toast';
import { 
  deletefieldupdates, 
  getAdminFieldupdates, 
  getSalespersonFieldupdates, 
  getAdminFieldupdatesRange,
  savefieldupdates, 
  updatefieldupdates 
} from '../shared/services/apifieldupdates/apifieldupdates';
import FieldupdatesHeader from '../shared/components/Fieldupdates/FieldupdatesHeader';
import AdminFieldUpdatesTable from '../shared/components/Fieldupdates/AdminFieldUpdatesTable';
import SalespersonFieldUpdatesTable from '../shared/components/Fieldupdates/SalespersonFieldUpdatesTable';
import PetrolBunkFieldVisitForm from '../shared/components/Fieldupdates/FieldupdatesAddandEditform';
import { getuserdetails } from '../../shared/services/Token/token';

export default function Fieldupdates() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [formdata, setFormdata] = useState({});
  const [visible, setVisible] = useState(false);
  const [first, setFirst] = useState(0);
  const [rows, setRows] = useState(10);
  const [tabledata, setTabledata] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [globalfilter, setglobalfilter] = useState('');
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalLength, setTotalLength] = useState(0);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]);

  let isMounted = true;

  // Get user details
  const userDetails = getuserdetails();
  const isSalesman = userDetails?.Role === 'Sales_Man';

  const getfieldupdates = useCallback(async () => {
    setLoading(true);
    try {
      let res;

      // Call different endpoints based on user role
      if (isSalesman) {
        res = await getSalespersonFieldupdates({ first, rows, globalfilter, selectedDate });
      } else {
        res = await getAdminFieldupdates({ first, rows, globalfilter, selectedDate });
      }

      console.log('Field Updates Response:', res);
      setTabledata(res?.resdata || []);
      setTotalLength(res?.totallength || 0);
    } catch (error) {
      console.error('Error fetching data:', error);
      setTabledata([]);
      setTotalLength(0);
      toast.error('Failed to fetch field updates');
    } finally {
      setLoading(false);
    }
  }, [first, rows, globalfilter, selectedDate, isSalesman]);

  useEffect(() => {
    if (isMounted) {
      getfieldupdates();
    }
    return () => (isMounted = false);
  }, [first, rows, globalfilter, selectedDate, getfieldupdates]);

  // Update pagination when page changes
  useEffect(() => {
    setFirst((currentPage - 1) * rowsPerPage);
    setRows(rowsPerPage);
  }, [currentPage, rowsPerPage]);

  // Simple handlechange - only for regular inputs, NOT for file uploads
  const handlechange = (e) => {
    setFormdata({ ...formdata, [e.target.name]: e.target.value });
  };

  const handleRowsPerPageChange = useCallback((rows) => {
    setRowsPerPage(rows);
    setCurrentPage(1);
  }, []);

  const handleDateChange = (date) => {
    setSelectedDate(date);
    setCurrentPage(1);
  };

  // ---------- EXPORT HELPERS ----------

  // "03 Jul 2026"
  const formatExcelDate = (value) => {
    if (!value) return '';
    const d = new Date(value);
    if (isNaN(d.getTime())) return '';
    return d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  // "03 Jul 2026, 03:57 pm"
  const formatExcelDateTime = (value) => {
    if (!value) return '';
    const d = new Date(value);
    if (isNaN(d.getTime())) return '';
    const datePart = d.toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
    const timePart = d.toLocaleTimeString('en-IN', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true
    });
    return `${datePart}, ${timePart}`;
  };

  // Excel sheet names: max 31 chars, no \ / ? * [ ] :, must be unique
  const sanitizeSheetName = (name, usedNames) => {
    let clean = (name || 'Employee').replace(/[\\/?*[\]:]/g, '').trim();
    if (!clean) clean = 'Employee';
    clean = clean.substring(0, 28); // leave room for numeric suffix
    let finalName = clean;
    let counter = 2;
    while (usedNames.has(finalName)) {
      finalName = `${clean} (${counter})`;
      counter++;
    }
    usedNames.add(finalName);
    return finalName;
  };

  // Returns ['YYYY-MM-DD', ...] inclusive of both endpoints — only needed for
  // the salesperson fallback below, since there's no range endpoint for that role yet.
  const getDatesInRange = (startStr, endStr) => {
    const dates = [];
    const current = new Date(startStr);
    const end = new Date(endStr);
    while (current <= end) {
      dates.push(current.toISOString().split('T')[0]);
      current.setDate(current.getDate() + 1);
    }
    return dates;
  };

  // Admin uses a single backend query for the whole range, so it can handle a much
  // wider span. Salesperson still loops day-by-day, so keep that one tighter.
  const MAX_EXPORT_RANGE_DAYS_ADMIN = 366;
  const MAX_EXPORT_RANGE_DAYS_SALESMAN = 92;

  // Column layout shared by the salesperson sheet and each per-employee sheet
  const VISIT_COLUMNS = [
    { header: 'S.No', key: 'sno', width: 6 },
    { header: 'Visit Date', key: 'visitDate', width: 14 },
    { header: 'Created Time', key: 'createdTime', width: 20 },
    { header: 'City', key: 'city', width: 16 },
    { header: 'State', key: 'state', width: 16 },
    { header: 'Region', key: 'region', width: 16 },
    { header: 'Pincode', key: 'pincode', width: 10 },
    { header: 'Complete Address', key: 'address', width: 30 },
    { header: 'Petrol Bunk', key: 'bunk', width: 22 },
    { header: 'Oil Company', key: 'oilCompany', width: 16 },
    { header: 'Dealer Name', key: 'dealerName', width: 18 },
    { header: 'Dealer Contact', key: 'dealerContact', width: 14 },
    { header: 'Visit Notes', key: 'notes', width: 30 },
    { header: 'Purpose of Visit', key: 'Purpose_of_Visit', width: 30 },
    { header: 'Status', key: 'status', width: 14 }
  ];

  // Sorts visits chronologically (Visit_Date, then createdAt as tiebreaker for same-day
  // visits) — keeps a copy so the caller's original array/order is untouched.
  const sortVisitsByDate = (visits) => {
    return [...visits].sort((a, b) => {
      const dateDiff = new Date(a.Visit_Date) - new Date(b.Visit_Date);
      if (dateDiff !== 0) return dateDiff;
      return new Date(a.createdAt) - new Date(b.createdAt);
    });
  };

  // Builds one worksheet of visit rows (no images — kept fast for large exports)
  const buildVisitSheet = (workbook, sheetName, visits) => {
    const ws = workbook.addWorksheet(sheetName);
    ws.columns = VISIT_COLUMNS;
    ws.getRow(1).font = { bold: true };
    ws.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE2E8F0' }
    };

    const sortedVisits = sortVisitsByDate(visits);

    sortedVisits.forEach((visit, i) => {
      const row = ws.addRow({
        sno: i + 1,
        visitDate: formatExcelDate(visit.Visit_Date),
        createdTime: formatExcelDateTime(visit.createdAt),
        city: visit.City_Name || '',
        state: visit.State_Name || '',
        region: visit.Region || '',
        pincode: visit.Pincode || '',
        address: visit.Complete_Address || '',
        bunk: visit.Bunk_Name || '',
        oilCompany: visit.Oil_Company || '',
        dealerName: visit.Dealer_Name || '',
        dealerContact: visit.Dealer_Contact || '',
        notes: visit.Visit_Notes || '',
        Purpose_of_Visit: visit.Purpose_of_Visit || '',
        status: visit.Status || ''
      });
      row.alignment = { vertical: 'middle', wrapText: true };
    });

    return ws;
  };

  // Admin only: Summary sheet across all employees + one sub-sheet per employee with visits.
  // employeesData: [{ employeeId, employeeName, employeeEmail, visits: [...] }]
  const buildSummaryAndSheets = (workbook, employeesData, dateLabel) => {
    const summaryWs = workbook.addWorksheet('Summary');
    summaryWs.columns = [
      { header: 'S.No', key: 'sno', width: 6 },
      { header: 'Employee Name', key: 'name', width: 22 },
      { header: 'Email', key: 'email', width: 28 },
      { header: 'Total Visits', key: 'total', width: 12 },
      { header: 'Submitted', key: 'submitted', width: 12 },
      { header: 'Approved', key: 'approved', width: 12 },
      { header: 'In Review', key: 'inReview', width: 12 },
      { header: 'Needs Clarification', key: 'needsClarification', width: 18 },
      { header: 'Report Date', key: 'reportDate', width: 18 }
    ];
    summaryWs.getRow(1).font = { bold: true };
    summaryWs.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE2E8F0' }
    };

    employeesData.forEach((emp, index) => {
      const visits = emp.visits || [];
      summaryWs.addRow({
        sno: index + 1,
        name: emp.employeeName || '',
        email: emp.employeeEmail || '',
        total: visits.length,
        submitted: visits.filter((v) => v.Status === 'Submitted').length,
        approved: visits.filter((v) => v.Status === 'Approved').length,
        inReview: visits.filter((v) => v.Status === 'In Review').length,
        needsClarification: visits.filter((v) => v.Status === 'Needs Clarification').length,
        reportDate: dateLabel
      });
    });

    // One sheet per employee who has at least one visit in the export window
    const usedNames = new Set(['Summary']);
    employeesData.forEach((emp) => {
      const visits = emp.visits || [];
      if (!visits.length) return;
      const sheetName = sanitizeSheetName(emp.employeeName, usedNames);
      buildVisitSheet(workbook, sheetName, visits);
    });
  };

  // exportOptions: { mode: 'current' | 'range', startDate?, endDate? }
  const handleExport = async (exportOptions = {}) => {
    if (exporting) return;
    const { mode = 'current', startDate, endDate, label } = exportOptions;

    if (mode === 'range') {
      if (!startDate || !endDate) {
        toast.error('Please choose both a start and end date');
        return;
      }
      if (new Date(startDate) > new Date(endDate)) {
        toast.error('Start date must be on or before the end date');
        return;
      }
    }

    setExporting(true);
    try {
      const workbook = new ExcelJS.Workbook();
      workbook.creator = 'Field Updates';
      workbook.created = new Date();

      let dateLabel;
      let fileDateStamp;

      if (mode === 'range') {
        const days = Math.round((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)) + 1;
        const maxDays = isSalesman ? MAX_EXPORT_RANGE_DAYS_SALESMAN : MAX_EXPORT_RANGE_DAYS_ADMIN;
        if (days > maxDays) {
          toast.error(`Please choose a span of ${maxDays} days or fewer`);
          setExporting(false);
          return;
        }

        dateLabel = label || `${formatExcelDate(startDate)} to ${formatExcelDate(endDate)}`;
        fileDateStamp = `${startDate}_to_${endDate}`;

        if (isSalesman) {
          // No range endpoint for this role yet — fetch each day and merge
          const dates = getDatesInRange(startDate, endDate);
          let allVisits = [];
          for (const d of dates) {
            const res = await getSalespersonFieldupdates({
              first: 0,
              rows: 100000,
              globalfilter,
              selectedDate: d
            });
            allVisits = allVisits.concat(res?.resdata || []);
          }
          buildVisitSheet(workbook, `My Visits (${dateLabel})`.substring(0, 31), allVisits);
        } else {
          // Single query for the whole range, already grouped per employee by the backend
          const res = await getAdminFieldupdatesRange({ startDate, endDate, globalfilter });
          buildSummaryAndSheets(workbook, res?.resdata || [], dateLabel);
        }
      } else {
        // Current date already loaded in tabledata — no extra fetching needed
        dateLabel = selectedDate
          ? new Date(selectedDate).toLocaleDateString('en-IN', {
              day: '2-digit',
              month: 'short',
              year: 'numeric'
            })
          : formatExcelDate(new Date());
        fileDateStamp = selectedDate || new Date().toISOString().split('T')[0];

        if (isSalesman) {
          buildVisitSheet(workbook, `My Visits (${dateLabel})`.substring(0, 31), tabledata);
        } else {
          buildSummaryAndSheets(workbook, tabledata, dateLabel);
        }
      }

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = isSalesman
        ? `My_Field_Visits_${fileDateStamp}.xlsx`
        : `Admin_Field_Visits_${fileDateStamp}.xlsx`;
      a.click();
      window.URL.revokeObjectURL(url);

      toast.success('Data exported successfully');
    } catch (err) {
      console.error('Error exporting:', err);
      toast.error('Error exporting data');
    } finally {
      setExporting(false);
    }
  };

  // ---------- END EXPORT HELPERS ----------

  const handleRefresh = () => {
    getfieldupdates();
    toast.success('Data refreshed');
  };

  const handlesave = async (e, completeData = null) => {
    e.preventDefault();
    setLoading(true);

    try {
      const dataToSubmit = completeData || formdata;
      console.log('=== HANDLESAVE ===');
      console.log('Data to submit:', dataToSubmit);

      // Create FormData for file upload
      const submitData = new FormData();

      // Append all form fields
      Object.keys(dataToSubmit).forEach((key) => {
        // Skip preview field and handle Visit_Image separately
        if (key === 'Visit_Image_Preview') {
          return;
        }

        if (key === 'Visit_Image') {
          // Only add if it's a File object (new upload)
          if (dataToSubmit[key] instanceof File) {
            submitData.append('Visit_Image', dataToSubmit[key]);
            console.log('✅ Added image file:', dataToSubmit[key].name);
          }
        } else {
          // Add all other fields
          const value = dataToSubmit[key];
          if (value !== null && value !== undefined && value !== '') {
            submitData.append(key, value);
            console.log(`Added field: ${key} =`, value);
          }
        }
      });

      // Log FormData contents for debugging
      console.log('📦 FormData contents:');
      for (let pair of submitData.entries()) {
        console.log(pair[0], pair[1] instanceof File ? `[File: ${pair[1].name}, Size: ${pair[1].size}]` : pair[1]);
      }

      // Call API
      const result = await savefieldupdates(submitData);
      console.log('✅ Save successful:', result);

      toast.success('Field visit successfully saved');
      await getfieldupdates();
      setVisible(false);
      setFormdata({});
    } catch (error) {
      console.error('❌ Error saving:', error);
      console.error('Error response:', error?.response);
      console.error('Error data:', error?.response?.data);
      toast.error(error?.response?.data?.message || 'Error saving field visit');
    } finally {
      setLoading(false);
    }
  };

  const newform = () => {
    setFormdata({});
    setVisible(true);
  };

  const editfrom = (data) => {
    console.log('Editing visit:', data);
    setFormdata(data);
    setVisible(true);
  };

  const handleupdate = async (e, completeData = null) => {
    e.preventDefault();
    setLoading(true);

    try {
      const dataToSubmit = completeData || formdata;
      console.log('=== HANDLEUPDATE ===');
      console.log('Data to submit:', dataToSubmit);

      if (!dataToSubmit._id) {
        toast.error('Missing record ID for update');
        setLoading(false);
        return;
      }

      // Create FormData for file upload
      const submitData = new FormData();

      // Append all form fields including _id
      Object.keys(dataToSubmit).forEach((key) => {
        // Skip preview field and handle Visit_Image separately
        if (key === 'Visit_Image_Preview') {
          return;
        }

        if (key === 'Visit_Image') {
          // Only add if it's a NEW File object (user uploaded new image)
          if (dataToSubmit[key] instanceof File) {
            submitData.append('Visit_Image', dataToSubmit[key]);
            console.log('✅ Added NEW image file:', dataToSubmit[key].name);
          }
          // If it's a string (existing image path), don't add it
          // The backend will keep the existing image
        } else {
          // Add all other fields
          const value = dataToSubmit[key];
          if (value !== null && value !== undefined && value !== '') {
            submitData.append(key, value);
            console.log(`Added field: ${key} =`, value);
          }
        }
      });

      // Log FormData contents
      console.log('📦 FormData contents:');
      for (let pair of submitData.entries()) {
        console.log(pair[0], pair[1] instanceof File ? `[File: ${pair[1].name}, Size: ${pair[1].size}]` : pair[1]);
      }

      // Call API
      const result = await updatefieldupdates(submitData);
      console.log('✅ Update successful:', result);

      toast.success('Field visit successfully updated');
      await getfieldupdates();
      setVisible(false);
      setFormdata({});
    } catch (error) {
      console.error('❌ Error updating:', error);
      console.error('Error response:', error?.response);
      console.error('Error data:', error?.response?.data);
      toast.error(error?.response?.data?.message || 'Error updating field visit');
    } finally {
      setLoading(false);
    }
  };

  const handledelete = async (id) => {
    if (window.confirm('Do you want to delete this record?')) {
      setLoading(true);
      try {
        await deletefieldupdates(id);
        toast.success('Successfully deleted');
        getfieldupdates();
      } catch (error) {
        console.error('Error deleting:', error);
        toast.error('Error deleting field visit');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleEmployeeClick = (employeeId, date) => {
    navigate(`/dashboard/field-updates/employee/${employeeId}?date=${date || selectedDate}`);
  };

  return (
    <>
      <FieldupdatesHeader
        title="Field Updates Management"
        description={isSalesman ? "Manage your field visit records" : "Manage and monitor all field updates data"}
        add_title="Field Visit"
        onRefresh={handleRefresh}
        onExport={handleExport}
        loading={loading || exporting}
        newform={newform}
        searchValue={globalfilter}
        onSearchChange={setglobalfilter}
        selectedDate={selectedDate}
        onDateChange={handleDateChange}
      />

      <PetrolBunkFieldVisitForm
        visible={visible}
        setVisible={setVisible}
        loading={loading}
        formdata={formdata}
        setFormdata={setFormdata}
        handlechange={handlechange}
        handlesave={handlesave}
        handleupdate={handleupdate}
      />

      {isSalesman ? (
        <SalespersonFieldUpdatesTable 
          title="Field Visits"
          sub_title="field visits"
          dailyupdates={tabledata}
          loading={loading}
          onEdit={editfrom}
          onDelete={handledelete} 
          currentPage={currentPage}
          itemsPerPage={rowsPerPage}
          first={first}
        />
      ) : (
        <AdminFieldUpdatesTable 
          title="Field Visits"
          sub_title="field visits"
          dailyupdates={tabledata}
          loading={loading}
          onEmployeeClick={handleEmployeeClick}
          onEdit={editfrom}
          onDelete={handledelete}
          currentPage={currentPage}
          itemsPerPage={rowsPerPage}
          first={first}
          selectedDate={selectedDate}
        />
      )}

      {totalLength > 0 && (
        <Pagination
          currentPage={currentPage}
          totalItems={totalLength}
          itemsPerPage={rowsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={handleRowsPerPageChange}
          itemLabel={isSalesman ? "Visits" : "Employees"}
        />
      )}
    </>
  );
}