
// import React, { useCallback, useEffect, useState } from 'react';
// import { useNavigate } from 'react-router-dom';
// import Pagination from '../shared/utils/Pagination';
// import toast from 'react-hot-toast';
// import DpdCollectionsForm from '../shared/components/Dpdcollections/DpdcollectionsAddandEditform';
// import DpdcollectionsHeader from '../shared/components/Dpdcollections/DpdcollectionsHeader';
// import AdminDpdTable from '../shared/components/Dpdcollections/AdminDpdTable';
// import SalespersonDpdTable from '../shared/components/Dpdcollections/SalespersonDpdTable';
// import { 
//   getAdminDpdCollections, 
//   getSalespersonDpdCollections,
//   savedpdcollection, 
//   updatedpdcollection, 
//   deletedpdcollection, 
//   deleteDpdEntry
// } from '../shared/services/apidpdcollection/apidpdcollection';
// import { getuserdetails } from '../../shared/services/Token/token';
// import DpdUploadSummary from '../shared/components/Dpdcollections/DpdUploadSummary';

// export default function DPDCollectionPage() {
//   const navigate = useNavigate();
//   const [loading, setLoading] = useState(false);
//   const [formdata, setFormdata] = useState({});
//   const [visible, setVisible] = useState(false);
//   const [first, setFirst] = useState(0);
//   const [rows, setRows] = useState(10);
//   const [tabledata, setTabledata] = useState([]);
//   const [currentPage, setCurrentPage] = useState(1);
//   const [globalfilter, setGlobalfilter] = useState('');
//   const [rowsPerPage, setRowsPerPage] = useState(10);
//   const [totalLength, setTotalLength] = useState(0);
//   const [userRole, setUserRole] = useState('');
//   const [uploadSummary, setUploadSummary] = useState(null);
//   const [showSummary, setShowSummary] = useState(false);
//   const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]); // Today's date
//   let isMounted = true;

//   // Get user details
//   const userDetails = getuserdetails();
//   const isSalesman = userDetails?.Role === 'Sales_Man';

//   const getdpdcollections = useCallback(async () => {
//     setLoading(true);
//     try {
//       let res;

//       // Call different endpoints based on user role
//       if (isSalesman) {
//         res = await getSalespersonDpdCollections({ first, rows, globalfilter, selectedDate });
//       } else {
//         res = await getAdminDpdCollections({ first, rows, globalfilter, selectedDate });
//       }

//       console.log('Fetched DPD Collections:', res);
//       setTabledata(res?.resdata || []);
//       setTotalLength(res?.totallength || 0);
//       setUserRole(res?.userRole || '');
//     } catch (error) {
//       console.error('Error fetching data:', error);
//       setTabledata([]);
//       setTotalLength(0);
//       toast.error('Failed to fetch DPD collections');
//     } finally {
//       setLoading(false);
//     }
//    }, [first, rows, globalfilter, selectedDate, isSalesman]);

//  useEffect(() => {
//     if (isMounted) {
//       getdpdcollections();
//     }
//     return () => (isMounted = false);
//   }, [first, rows, globalfilter, selectedDate, getdpdcollections]);

//   useEffect(() => {
//     setFirst((currentPage - 1) * rowsPerPage);
//     setRows(rowsPerPage);
//   }, [currentPage, rowsPerPage]);



//   const handlechange = (e) => {
//     setFormdata({...formdata, [e.target.name]: e.target.value});
//   };

//   const handleRowsPerPageChange = useCallback((rows) => {
//     setRowsPerPage(rows);
//     setCurrentPage(1);
//   }, []);

//    const handleDateChange = (date) => {
//     setSelectedDate(date);
//     setCurrentPage(1); // Reset to first page when date changes
//   };

//   const handleExport = () => {
//     try {
//       if (isSalesman) {
//         // Export for salesperson - individual entries
//         const headers = ['S.No', 'Customer Name', 'City', 'State', 'Contact', 'Outstanding', 'Collected', 'DPD', 'Status', 'Date', 'Remarks'];
//         const csvRows = [headers.join(',')];

//         tabledata.forEach((entry, index) => {
//           const row = [
//             index + 1,
//             `"${entry.Customer_Name || ''}"`,
//             entry.City || '',
//             entry.State || '',
//             entry.Contact_No || '',
//             entry.Sum_Of_Total_Outstanding || 0,
//             entry.Collecting_Money || 0,
//             entry.Max_of_DPD || 0,
//             entry.Status || '',
//             new Date(entry.collectionDate).toLocaleDateString(),
//             `"${entry.Remarks || ''}"`
//           ];
//           csvRows.push(row.join(','));
//         });

//         const csvContent = csvRows.join('\n');
//         const blob = new Blob([csvContent], { type: 'text/csv' });
//         const url = window.URL.createObjectURL(blob);
//         const a = document.createElement('a');
//         a.href = url;
//         a.download = `My_DPD_Collections_${new Date().toISOString().split('T')[0]}.csv`;
//         a.click();
//         window.URL.revokeObjectURL(url);
//       } else {
//         // Export for admin - employee summary
//         const headers = ['S.No', 'Employee Name', 'Email', 'Total Collections', 'Total DPD Count', 'Pending', 'Collected'];
//         const csvRows = [headers.join(',')];

//         tabledata.forEach((employee, index) => {
//           const row = [
//             index + 1,
//             `"${employee.employeeName || ''}"`,
//             employee.employeeEmail || '',
//             employee.collections?.length || 0,
//             employee.collections?.reduce((sum, c) => sum + (c.Entries?.length || 0), 0) || 0,
//             // Calculate pending and collected counts
//             0, // You can add stats calculation here
//             0
//           ];
//           csvRows.push(row.join(','));
//         });

//         const csvContent = csvRows.join('\n');
//         const blob = new Blob([csvContent], { type: 'text/csv' });
//         const url = window.URL.createObjectURL(blob);
//         const a = document.createElement('a');
//         a.href = url;
//         a.download = `Admin_DPD_Collections_${new Date().toISOString().split('T')[0]}.csv`;
//         a.click();
//         window.URL.revokeObjectURL(url);
//       }

//       toast.success('Data exported successfully');
//     } catch (err) {
//       console.error('Error exporting:', err);
//       toast.error('Error exporting data');
//     }
//   };

//   const handleRefresh = () => {
//     getdpdcollections();
//     toast.success('Data refreshed');
//   };

//   // const handlesave = async (e) => {
//   //   if (e && e.preventDefault) {
//   //     e.preventDefault();
//   //   }

//   //   setLoading(true);

//   //   try {
//   //     const dataToSave = (e && !e.preventDefault) ? e : formdata;

//   //     console.log('Saving DPD Collection:', dataToSave);

//   //     const response = await savedpdcollection(dataToSave);
//   //     console.log('Save response:', response);

//   //     if (response.success) {
//   //       toast.success(`DPD Collection saved with ${dataToSave.Entries?.length || 0} entries`);
//   //       getdpdcollections();
//   //       setVisible(false);
//   //       setFormdata({});
//   //     } else {
//   //       toast.error(response.message || 'Failed to save');
//   //     }
//   //   } catch (error) {
//   //     console.error('Error saving:', error);
//   //     toast.error(error?.message || 'Error saving DPD collection');
//   //   } finally {
//   //     setLoading(false);
//   //   }
//   // };

//   const newform = () => {
//     setFormdata({});
//     setVisible(true);
//   };

//   const editfrom = (data) => {
//     console.log('Editing DPD Collection:', data);
//     setFormdata(data);
//     setVisible(true);
//   };

//   const handlesave = async (data) => {
//   setLoading(true);

//   try {
//     console.log('Saving DPD Collection:', data);
//     console.log('Entries being saved:', data.Entries);

//     // Validate data
//     if (!data.Entries || data.Entries.length === 0) {
//       toast.error('No entries to save');
//       setLoading(false);
//       return;
//     }

//     const response = await savedpdcollection(data);
//     console.log('Save response:', response);

//     if (response.success) {
//       toast.success(`DPD Collection saved with ${data.Entries.length} entries`);
//       getdpdcollections();
//       setVisible(false);
//       setFormdata({});
//     } else {
//       toast.error(response.message || 'Failed to save');
//     }
//   } catch (error) {
//     console.error('Error saving:', error);
//     toast.error(error?.response?.data?.message || error?.message || 'Error saving DPD collection');
//   } finally {
//     setLoading(false);
//   }
// };





// // const handlesave = async (data) => {
// //   setLoading(true);

// //   try {
// //     console.log('Saving DPD Collection:', data);
// //     console.log('Entries being saved:', data.Entries);

// //     if (!data.Entries || data.Entries.length === 0) {
// //       toast.error('No entries to save');
// //       setLoading(false);
// //       return;
// //     }

// //     const response = await savedpdcollection(data);
// //     console.log('Save response:', response);

// //     if (response.success) {
// //       // Show detailed success message with summary
// //       const summary = response.summary;

// //       toast.success(
// //         <div className="space-y-1">
// //           <div className="font-bold">DPD Collection Saved Successfully!</div>
// //           <div className="text-sm">
// //             <div>✅ {summary.newCustomers} new customers added</div>
// //             <div>🔄 {summary.updatedCustomers} customers updated</div>
// //             <div>📋 {summary.continuingCustomers} continuing customers</div>
// //             <div className="mt-1 font-semibold">Total: {summary.totalEntries} entries</div>
// //           </div>
// //         </div>,
// //         { duration: 5000 }
// //       );

// //       getdpdcollections();
// //       setVisible(false);
// //       setFormdata({});
// //     } else {
// //       toast.error(response.message || 'Failed to save');
// //     }
// //   } catch (error) {
// //     console.error('Error saving:', error);
// //     toast.error(error?.response?.data?.message || error?.message || 'Error saving DPD collection');
// //   } finally {
// //     setLoading(false);
// //   }
// // };
// const handleupdate = async (data) => {
//   setLoading(true);

//   try {
//     console.log('Updating DPD Collection:', data);
//     console.log('Entries being updated:', data.Entries);

//     // Validate data
//     if (!data.Entries || data.Entries.length === 0) {
//       toast.error('No entries to update');
//       setLoading(false);
//       return;
//     }

//     const response = await updatedpdcollection(data);

//     if (response.success) {
//       toast.success('DPD Collection updated successfully');
//       getdpdcollections();
//       setVisible(false);
//       setFormdata({});
//     } else {
//       toast.error(response.message || 'Failed to update');
//     }
//   } catch (error) {
//     console.error('Error updating:', error);
//     toast.error(error?.response?.data?.message || 'Error updating DPD collection');
//   } finally {
//     setLoading(false);
//   }
// };

//   // const handleupdate = async (e) => {
//   //   if (e && e.preventDefault) {
//   //     e.preventDefault();
//   //   }

//   //   setLoading(true);

//   //   try {
//   //     const dataToUpdate = (e && !e.preventDefault) ? e : formdata;

//   //     console.log('Updating DPD Collection:', dataToUpdate);

//   //     const response = await updatedpdcollection(dataToUpdate);

//   //     if (response.success) {
//   //       toast.success('DPD Collection updated successfully');
//   //       getdpdcollections();
//   //       setVisible(false);
//   //       setFormdata({});
//   //     } else {
//   //       toast.error(response.message || 'Failed to update');
//   //     }
//   //   } catch (error) {
//   //     console.error('Error updating:', error);
//   //     toast.error('Error updating DPD collection');
//   //   } finally {
//   //     setLoading(false);
//   //   }
//   // };

//   const handleUpdateEntry = async (collectionId, entryIndex, updatedEntry) => {
//     setLoading(true);

//     try {
//       // For salesperson, we need to update the specific entry in the collection
//       const response = await updatedpdcollection({
//         collectionId,
//         entryIndex,
//         updatedEntry
//       });

//       if (response.success) {
//         toast.success('Entry updated successfully');
//         getdpdcollections();
//       } else {
//         toast.error(response.message || 'Failed to update entry');
//       }
//     } catch (error) {
//       console.error('Error updating entry:', error);
//       toast.error('Failed to update entry');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handledelete = async (id) => {
//     if (window.confirm('Do you want to delete this record?')) {
//       setLoading(true);
//       try {
//         const response = await deletedpdcollection(id);

//         if (response.success) {
//           toast.success('DPD Collection deleted successfully');
//           getdpdcollections();
//         } else {
//           toast.error(response.message || 'Failed to delete');
//         }
//       } catch (error) {
//         console.error('Error deleting:', error);
//         toast.error('Error deleting DPD collection');
//       } finally {
//         setLoading(false);
//       }
//     }
//   };

//   const handleDeleteEntry = async (collectionId, entryIndex) => {
//   setLoading(true);

//   try {
//     const response = await deleteDpdEntry(collectionId, entryIndex);

//     if (response.success) {
//       toast.success(response.message || 'Entry deleted successfully');

//       // Check if entire collection was deleted
//       if (response.collectionDeleted) {
//         toast.info('Collection removed as it had no remaining entries');
//       }

//       // Refresh the data
//       getdpdcollections();
//     } else {
//       toast.error(response.message || 'Failed to delete entry');
//     }
//   } catch (error) {
//     console.error('Error deleting entry:', error);
//     toast.error('Failed to delete entry');
//   } finally {
//     setLoading(false);
//   }
// };

//   return (
//     <>
//         <DpdcollectionsHeader
//         title="DPD Collection Management"
//         description={isSalesman ? "Manage your DPD collection entries" : "Manage and monitor all DPD collection data"}
//         add_title="DPD Collection"
//         onRefresh={handleRefresh}
//         onExport={handleExport}
//         loading={loading}
//         newform={newform}
//         searchValue={globalfilter}
//         onSearchChange={setGlobalfilter}
//         selectedDate={selectedDate}
//         onDateChange={handleDateChange}
//       />

//       {!isSalesman && (
//         <DpdCollectionsForm
//           visible={visible}
//           setVisible={setVisible}
//           loading={loading}
//           formdata={formdata}
//           setFormdata={setFormdata}
//           handlechange={handlechange}
//           handlesave={handlesave}
//           handleupdate={handleupdate}
//         />
//       )}

//       {/* {isSalesman ? (
//         <SalespersonDpdTable 
//           title="DPD Collection"
//           sub_title="dpd collection"
//           dailyupdates={tabledata}
//           loading={loading}
//           onUpdateEntry={handleUpdateEntry}
//         /> */}
//         {isSalesman ? (
//   <SalespersonDpdTable 
//     title="DPD Collection"
//     sub_title="dpd collection"
//     dailyupdates={tabledata}
//     loading={loading}
//     onUpdateEntry={handleUpdateEntry}
//     currentPage={currentPage}
//     itemsPerPage={rowsPerPage}
//     first={first}
//   />
//       ) : (
//         <AdminDpdTable 
//           title="DPD Collection"
//           sub_title="dpd collection"
//           dailyupdates={tabledata}
//           loading={loading}

//              onEmployeeClick={(employeeId, date) => {
//     navigate(`/dashboard/dpd-collection/employee/${employeeId}?date=${date || selectedDate}`);
//       }}
//           onEdit={editfrom}
//           onDelete={handledelete}
//           onUpdateEntry={handleUpdateEntry} 
//           onDeleteEntry={handleDeleteEntry}
//            currentPage={currentPage}
//     itemsPerPage={rowsPerPage}
//     first={first}
//      selectedDate={selectedDate}
//         />
//       )}

//       {totalLength > 0 && (
//         <Pagination
//           currentPage={currentPage}
//           totalItems={totalLength}
//           itemsPerPage={rowsPerPage}
//           onPageChange={setCurrentPage}
//           onItemsPerPageChange={handleRowsPerPageChange}
//           itemLabel={isSalesman ? "Entries" : "Employees"}
//         />
//       )}

//       {showSummary && uploadSummary && (
//   <DpdUploadSummary 
//     summary={uploadSummary}
//     onClose={() => {
//       setShowSummary(false);
//       setUploadSummary(null);
//     }}
//   />
// )}
//     </>
//   );
// }


import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import ExcelJS from 'exceljs';
import Pagination from '../shared/utils/Pagination';
import toast from 'react-hot-toast';
import DpdCollectionsForm from '../shared/components/Dpdcollections/DpdcollectionsAddandEditform';
import DpdcollectionsHeader from '../shared/components/Dpdcollections/DpdcollectionsHeader';
import AdminDpdTable from '../shared/components/Dpdcollections/AdminDpdTable';
import SalespersonDpdTable from '../shared/components/Dpdcollections/SalespersonDpdTable';
import {
  getAdminDpdCollections,
  getAdminDpdCollectionsRange,
  getSalespersonDpdCollections,
  savedpdcollection,
  updatedpdcollection,
  deletedpdcollection,
  deleteDpdEntry
} from '../shared/services/apidpdcollection/apidpdcollection';
import { getuserdetails } from '../../shared/services/Token/token';
import DpdUploadSummary from '../shared/components/Dpdcollections/DpdUploadSummary';

export default function DPDCollectionPage() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [formdata, setFormdata] = useState({});
  const [visible, setVisible] = useState(false);
  const [first, setFirst] = useState(0);
  const [rows, setRows] = useState(10);
  const [tabledata, setTabledata] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [globalfilter, setGlobalfilter] = useState('');
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalLength, setTotalLength] = useState(0);
  const [userRole, setUserRole] = useState('');
  const [uploadSummary, setUploadSummary] = useState(null);
  const [showSummary, setShowSummary] = useState(false);
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split('T')[0]); // Today's date
  let isMounted = true;

  // Get user details
  const userDetails = getuserdetails();
  const isSalesman = userDetails?.Role === 'Sales_Man';

  const getdpdcollections = useCallback(async () => {
    setLoading(true);
    try {
      let res;

      // Call different endpoints based on user role
      if (isSalesman) {
        res = await getSalespersonDpdCollections({ first, rows, globalfilter, selectedDate });
      } else {
        res = await getAdminDpdCollections({ first, rows, globalfilter, selectedDate });
      }

      console.log('Fetched DPD Collections:', res);
      setTabledata(res?.resdata || []);
      setTotalLength(res?.totallength || 0);
      setUserRole(res?.userRole || '');
    } catch (error) {
      console.error('Error fetching data:', error);
      setTabledata([]);
      setTotalLength(0);
      toast.error('Failed to fetch DPD collections');
    } finally {
      setLoading(false);
    }
  }, [first, rows, globalfilter, selectedDate, isSalesman]);

  useEffect(() => {
    if (isMounted) {
      getdpdcollections();
    }
    return () => (isMounted = false);
  }, [first, rows, globalfilter, selectedDate, getdpdcollections]);

  useEffect(() => {
    setFirst((currentPage - 1) * rowsPerPage);
    setRows(rowsPerPage);
  }, [currentPage, rowsPerPage]);



  const handlechange = (e) => {
    setFormdata({ ...formdata, [e.target.name]: e.target.value });
  };

  const handleRowsPerPageChange = useCallback((rows) => {
    setRowsPerPage(rows);
    setCurrentPage(1);
  }, []);

  const handleDateChange = (date) => {
    setSelectedDate(date);
    setCurrentPage(1); // Reset to first page when date changes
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

  const parseNumber = (value) => {
    if (value === null || value === undefined || value === '') return 0;
    const parsed = typeof value === 'string' ? parseFloat(value) : Number(value);
    return isNaN(parsed) ? 0 : parsed;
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

  // Admin uses a single backend query for the whole range, so it can handle a much wider span
  const MAX_EXPORT_RANGE_DAYS = 366;

  // DPD entries live nested inside Entries[] on each collection, and each collection carries
  // the actual date — this pulls every entry out into a flat list tagged with its collection's date.
  const flattenEmployeeCollections = (employee) => {
    const entries = [];
    (employee.collections || []).forEach((collection) => {
      (collection.Entries || []).forEach((entry) => {
        entries.push({
          ...entry,
          _collectionDate: collection.Date,
          _collectionStatus: collection.Status
        });
      });
    });
    return entries;
  };

  // Sorts entries chronologically by collection date, tie-broken alphabetically by customer name
  const sortEntriesByDate = (entries) => {
    return [...entries].sort((a, b) => {
      const dateDiff = new Date(a._collectionDate) - new Date(b._collectionDate);
      if (dateDiff !== 0) return dateDiff;
      return (a.Customer_Name || '').localeCompare(b.Customer_Name || '');
    });
  };

  const ENTRY_COLUMNS = [
    { header: 'S.No', key: 'sno', width: 6 },
    { header: 'Collection Date', key: 'collectionDate', width: 16 },
    { header: 'Customer Name', key: 'customerName', width: 28 },
    { header: 'City', key: 'city', width: 16 },
    { header: 'State', key: 'state', width: 16 },
    { header: 'Contact No', key: 'contact', width: 14 },
    { header: 'Outstanding', key: 'outstanding', width: 16 },
    { header: 'Collected', key: 'collected', width: 16 },
    { header: 'DPD (days)', key: 'dpd', width: 12 },
    { header: 'Status', key: 'status', width: 14 },
    { header: 'Remarks', key: 'remarks', width: 32 }
  ];

  // Builds one worksheet of customer entries, sorted date-wise
  const buildEntriesSheet = (workbook, sheetName, entries) => {
    const ws = workbook.addWorksheet(sheetName);
    ws.columns = ENTRY_COLUMNS;
    ws.getRow(1).font = { bold: true };
    ws.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE2E8F0' }
    };

    const sortedEntries = sortEntriesByDate(entries);

    sortedEntries.forEach((entry, i) => {
      const row = ws.addRow({
        sno: i + 1,
        collectionDate: formatExcelDate(entry._collectionDate),
        customerName: entry.Customer_Name || '',
        city: entry.City || '',
        state: entry.State || '',
        contact: entry.Contact_No || '',
        outstanding: parseNumber(entry.Sum_Of_Total_Outstanding),
        collected: parseNumber(entry.Collecting_Money),
        dpd: parseNumber(entry.Max_of_DPD),
        status: entry.Status || '',
        remarks: entry.Remarks || ''
      });
      row.alignment = { vertical: 'middle', wrapText: true };
    });

    return ws;
  };

  // Summary sheet across all employees + one sub-sheet per employee with their flattened,
  // date-sorted customer entries.
  const buildSummaryAndSheets = (workbook, employeesData, dateLabel) => {
    const summaryWs = workbook.addWorksheet('Summary');
    summaryWs.columns = [
      { header: 'S.No', key: 'sno', width: 6 },
      { header: 'Employee Name', key: 'name', width: 22 },
      { header: 'Email', key: 'email', width: 28 },
      { header: 'Total Customers', key: 'total', width: 14 },
      { header: 'Pending', key: 'pending', width: 12 },
      { header: 'Partial', key: 'partial', width: 12 },
      { header: 'Collected', key: 'collected', width: 12 },
      { header: 'Total Outstanding', key: 'totalOutstanding', width: 18 },
      { header: 'Total Collected', key: 'totalCollected', width: 18 },
      { header: 'Collection Rate %', key: 'rate', width: 16 },
      { header: 'Report Date', key: 'reportDate', width: 18 }
    ];
    summaryWs.getRow(1).font = { bold: true };
    summaryWs.getRow(1).fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: 'FFE2E8F0' }
    };

    const usedNames = new Set(['Summary']);

    employeesData.forEach((emp, index) => {
      const flatEntries = flattenEmployeeCollections(emp);
      const pending = flatEntries.filter((e) => e.Status === 'Pending').length;
      const partial = flatEntries.filter((e) => e.Status === 'Partial').length;
      const collected = flatEntries.filter((e) => e.Status === 'Collected').length;
      const totalOutstanding = flatEntries.reduce((sum, e) => sum + parseNumber(e.Sum_Of_Total_Outstanding), 0);
      const totalCollected = flatEntries.reduce((sum, e) => sum + parseNumber(e.Collecting_Money), 0);
      const rate = flatEntries.length > 0 ? Number((((collected + partial) / flatEntries.length) * 100).toFixed(1)) : 0;

      summaryWs.addRow({
        sno: index + 1,
        name: emp.employeeName || '',
        email: emp.employeeEmail || '',
        total: flatEntries.length,
        pending,
        partial,
        collected,
        totalOutstanding: Math.round(totalOutstanding),
        totalCollected: Math.round(totalCollected),
        rate,
        reportDate: dateLabel
      });

      // One sheet per employee who has at least one entry in the export window
      if (flatEntries.length) {
        const sheetName = sanitizeSheetName(emp.employeeName, usedNames);
        buildEntriesSheet(workbook, sheetName, flatEntries);
      }
    });
  };

  // exportOptions: { mode: 'current' | 'range', startDate?, endDate?, label? }
  // Admin only — the Export button is already hidden for salespeople.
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
      workbook.creator = 'DPD Collections';
      workbook.created = new Date();

      let dateLabel;
      let fileDateStamp;

      if (mode === 'range') {
        const days = Math.round((new Date(endDate) - new Date(startDate)) / (1000 * 60 * 60 * 24)) + 1;
        if (days > MAX_EXPORT_RANGE_DAYS) {
          toast.error(`Please choose a span of ${MAX_EXPORT_RANGE_DAYS} days or fewer`);
          setExporting(false);
          return;
        }

        dateLabel = label || `${formatExcelDate(startDate)} to ${formatExcelDate(endDate)}`;
        fileDateStamp = `${startDate}_to_${endDate}`;

        // Single query for the whole range, already grouped per employee by the backend
        const res = await getAdminDpdCollectionsRange({ startDate, endDate, globalfilter });
        buildSummaryAndSheets(workbook, res?.resdata || [], dateLabel);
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

        buildSummaryAndSheets(workbook, tabledata, dateLabel);
      }

      const buffer = await workbook.xlsx.writeBuffer();
      const blob = new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Admin_DPD_Collections_${fileDateStamp}.xlsx`;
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
    getdpdcollections();
    toast.success('Data refreshed');
  };

  const newform = () => {
    setFormdata({});
    setVisible(true);
  };

  const editfrom = (data) => {
    console.log('Editing DPD Collection:', data);
    setFormdata(data);
    setVisible(true);
  };

  const handlesave = async (data) => {
    setLoading(true);

    try {
      console.log('Saving DPD Collection:', data);
      console.log('Entries being saved:', data.Entries);

      // Validate data
      if (!data.Entries || data.Entries.length === 0) {
        toast.error('No entries to save');
        setLoading(false);
        return;
      }

      const response = await savedpdcollection(data);
      console.log('Save response:', response);

      if (response.success) {
        toast.success(`DPD Collection saved with ${data.Entries.length} entries`);
        getdpdcollections();
        setVisible(false);
        setFormdata({});
      } else {
        toast.error(response.message || 'Failed to save');
      }
    } catch (error) {
      console.error('Error saving:', error);
      toast.error(error?.response?.data?.message || error?.message || 'Error saving DPD collection');
    } finally {
      setLoading(false);
    }
  };

  const handleupdate = async (data) => {
    setLoading(true);

    try {
      console.log('Updating DPD Collection:', data);
      console.log('Entries being updated:', data.Entries);

      // Validate data
      if (!data.Entries || data.Entries.length === 0) {
        toast.error('No entries to update');
        setLoading(false);
        return;
      }

      const response = await updatedpdcollection(data);

      if (response.success) {
        toast.success('DPD Collection updated successfully');
        getdpdcollections();
        setVisible(false);
        setFormdata({});
      } else {
        toast.error(response.message || 'Failed to update');
      }
    } catch (error) {
      console.error('Error updating:', error);
      toast.error(error?.response?.data?.message || 'Error updating DPD collection');
    } finally {
      setLoading(false);
    }
  };

  const handleUpdateEntry = async (collectionId, entryIndex, updatedEntry) => {
    setLoading(true);

    try {
      // For salesperson, we need to update the specific entry in the collection
      const response = await updatedpdcollection({
        collectionId,
        entryIndex,
        updatedEntry
      });

      if (response.success) {
        toast.success('Entry updated successfully');
        getdpdcollections();
      } else {
        toast.error(response.message || 'Failed to update entry');
      }
    } catch (error) {
      console.error('Error updating entry:', error);
      toast.error('Failed to update entry');
    } finally {
      setLoading(false);
    }
  };

  const handledelete = async (id) => {
    if (window.confirm('Do you want to delete this record?')) {
      setLoading(true);
      try {
        const response = await deletedpdcollection(id);

        if (response.success) {
          toast.success('DPD Collection deleted successfully');
          getdpdcollections();
        } else {
          toast.error(response.message || 'Failed to delete');
        }
      } catch (error) {
        console.error('Error deleting:', error);
        toast.error('Error deleting DPD collection');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleDeleteEntry = async (collectionId, entryIndex) => {
    setLoading(true);

    try {
      const response = await deleteDpdEntry(collectionId, entryIndex);

      if (response.success) {
        toast.success(response.message || 'Entry deleted successfully');

        // Check if entire collection was deleted
        if (response.collectionDeleted) {
          toast.info('Collection removed as it had no remaining entries');
        }

        // Refresh the data
        getdpdcollections();
      } else {
        toast.error(response.message || 'Failed to delete entry');
      }
    } catch (error) {
      console.error('Error deleting entry:', error);
      toast.error('Failed to delete entry');
    } finally {
      setLoading(false);
    }
  };

  return (
    <>
      <DpdcollectionsHeader
        title="DPD Collection Management"
        description={isSalesman ? "Manage your DPD collection entries" : "Manage and monitor all DPD collection data"}
        add_title="DPD Collection"
        onRefresh={handleRefresh}
        onExport={handleExport}
        loading={loading || exporting}
        newform={newform}
        searchValue={globalfilter}
        onSearchChange={setGlobalfilter}
        selectedDate={selectedDate}
        onDateChange={handleDateChange}
      />

      {!isSalesman && (
        <DpdCollectionsForm
          visible={visible}
          setVisible={setVisible}
          loading={loading}
          formdata={formdata}
          setFormdata={setFormdata}
          handlechange={handlechange}
          handlesave={handlesave}
          handleupdate={handleupdate}
        />
      )}

      {isSalesman ? (
        <SalespersonDpdTable
          title="DPD Collection"
          sub_title="dpd collection"
          dailyupdates={tabledata}
          loading={loading}
          onUpdateEntry={handleUpdateEntry}
          currentPage={currentPage}
          itemsPerPage={rowsPerPage}
          first={first}
        />
      ) : (
        <AdminDpdTable
          title="DPD Collection"
          sub_title="dpd collection"
          dailyupdates={tabledata}
          loading={loading}

          onEmployeeClick={(employeeId, date) => {
            navigate(`/dashboard/dpd-collection/employee/${employeeId}?date=${date || selectedDate}`);
          }}
          onEdit={editfrom}
          onDelete={handledelete}
          onUpdateEntry={handleUpdateEntry}
          onDeleteEntry={handleDeleteEntry}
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
          itemLabel={isSalesman ? "Entries" : "Employees"}
        />
      )}

      {showSummary && uploadSummary && (
        <DpdUploadSummary
          summary={uploadSummary}
          onClose={() => {
            setShowSummary(false);
            setUploadSummary(null);
          }}
        />
      )}
    </>
  );
}