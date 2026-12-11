// import React, { useCallback, useEffect, useState } from 'react';
// import RouteMapsHeader from '../shared/components/Routemaps/RouteMapsHeader';
// import RouteMapsBulkUpload from '../shared/components/Routemaps/RouteMapsBulkUpload';
// import RouteMapsTable from '../shared/components/Routemaps/RouteMapsTable';
// import RouteMapView from '../shared/components/Routemaps/RouteMapView';
// import Pagination from '../shared/utils/Pagination';
// import toast from 'react-hot-toast';
// import { 
//   getallapiroutemaps, 
//   saveroutemaps, 
//   updateroutemaps, 
//   deleteroutemaps,
//   getRouteMapsForMapView 
// } from '../shared/services/apiroutemaps/apiroutemaps';

// export default function RouteMapPage() {
//   const [loading, setLoading] = useState(false);
//   const [formdata, setFormdata] = useState({});
//   const [visible, setVisible] = useState(false);
//   const [showBulkUpload, setShowBulkUpload] = useState(false);
//   const [first, setFirst] = useState(0);
//   const [rows, setRows] = useState(10);
//   const [tabledata, setTabledata] = useState([]);
//   const [currentPage, setCurrentPage] = useState(1);
//   const [globalfilter, setglobalfilter] = useState('');
//   const [rowsPerPage, setRowsPerPage] = useState(10);
//   const [totalLength, setTotalLength] = useState(0);
//   const [viewMode, setViewMode] = useState('table'); // 'table' or 'map'
//   const [mapData, setMapData] = useState([]);

//   let isMounted = true;

//   const getroutemaps = useCallback(async () => {
//     setLoading(true);
//     try {
//       const res = await getallapiroutemaps({ first, rows, globalfilter });
//       setTabledata(res?.resdata || []);
//       setTotalLength(res?.totallength || 0);
//     } catch (error) {
//       console.error('Error fetching data:', error);
//       setTabledata([]);
//       setTotalLength(0);
//       toast.error('Error fetching route maps');
//     } finally {
//       setLoading(false);
//     }
//   }, [first, rows, globalfilter]);

//   const getMapData = useCallback(async () => {
//     setLoading(true);
//     try {
//       const res = await getRouteMapsForMapView();
//       setMapData(res?.data || []);
//     } catch (error) {
//       console.error('Error fetching map data:', error);
//       setMapData([]);
//       toast.error('Error fetching map data');
//     } finally {
//       setLoading(false);
//     }
//   }, []);

//   useEffect(() => {
//     if (isMounted) {
//       if (viewMode === 'table') {
//         getroutemaps();
//       } else {
//         getMapData();
//       }
//     }
//     return () => (isMounted = false);
//   }, [first, rows, globalfilter, viewMode]);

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

//   const handleExport = () => {
//     try {
//       const headers = [
//         'S.No', 'Lead ID', 'Business Name', 'Sales Man', 'Primary Mobile', 
//         'City', 'State', 'Address', 'Approved Limit', 'Active Line', 'Status'
//       ];
//       const csvRows = [headers.join(',')];
      
//       tabledata.forEach((route, index) => {
//         const row = [
//           index + 1,
//           route.Lead_ID || '',
//           `"${route.Business_Name || ''}"`,
//           route.Sales_Man || '',
//           route.Primary_Mobile || '',
//           route.City || '',
//           route.State || '',
//           `"${route.Address || ''}"`,
//           route.Approved_Line_Amount || 0,
//           route.Active_Line_Amount || 0,
//           route.Status || ''
//         ];
//         csvRows.push(row.join(','));
//       });

//       const csvContent = csvRows.join('\n');
//       const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
//       const url = window.URL.createObjectURL(blob);
//       const a = document.createElement('a');
//       a.href = url;
//       a.download = `route_maps_${new Date().toISOString().split('T')[0]}.csv`;
//       a.click();
//       window.URL.revokeObjectURL(url);
//       toast.success('Data exported successfully');
//     } catch (err) {
//       console.error('Error exporting:', err);
//       toast.error('Error exporting data');
//     }
//   };

//   const handleRefresh = () => {
//     if (viewMode === 'table') {
//       getroutemaps();
//     } else {
//       getMapData();
//     }
//     toast.success('Data refreshed');
//   };

//   const handlesave = async (e) => {
//     e.preventDefault();
//     setLoading(true);
//     try {
//       await saveroutemaps(formdata);
//       toast.success('Successfully saved');
//       getroutemaps();
//       setVisible(false);
//       setFormdata({});
//     } catch (error) {
//       console.error('Error saving:', error);
//       toast.error('Error saving route map');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const newform = () => {
//     setFormdata({});
//     setVisible(true);
//   };

//   const editfrom = (data) => {
//     setFormdata(data);
//     setVisible(true);
//   };

//   const handleupdate = async (e) => {
//     e.preventDefault();
//     setLoading(true);
//     try {
//       await updateroutemaps(formdata);
//       toast.success('Successfully updated');
//       getroutemaps();
//       setVisible(false);
//       setFormdata({});
//     } catch (error) {
//       console.error('Error updating:', error);
//       toast.error('Error updating route map');
//     } finally {
//       setLoading(false);
//     }
//   };

//   const handledelete = async (id) => {
//     if (window.confirm('Do you want to delete this record?')) {
//       setLoading(true);
//       try {
//         await deleteroutemaps(id);
//         toast.success('Successfully deleted');
//         getroutemaps();
//       } catch (error) {
//         console.error('Error deleting:', error);
//         toast.error('Error deleting route map');
//       } finally {
//         setLoading(false);
//       }
//     }
//   };

//   const handleBulkUploadComplete = () => {
//     getroutemaps();
//     setShowBulkUpload(false);
//     toast.success('Bulk upload completed! Addresses are being geocoded in the background.');
//   };

//   return (
//     <>
//       {viewMode === 'table' ? (
//         <>
//           <RouteMapsHeader
//             title="Route Map Management"
//             description="Manage and monitor all route's Data"
//             onRefresh={handleRefresh}
//             onExport={handleExport}
//             loading={loading}
//             newform={newform}
//             onBulkUpload={() => setShowBulkUpload(!showBulkUpload)}
//             showBulkUpload={showBulkUpload}
//             viewMode={viewMode}
//             onViewModeChange={setViewMode}
//           />

//           {showBulkUpload && (
//             <RouteMapsBulkUpload onUploadComplete={handleBulkUploadComplete} />
//           )}

//           <RouteMapsTable 
//             borrowers={tabledata} 
//             loading={loading}
//             onEdit={editfrom}
//             onDelete={handledelete}
//             currentPage={currentPage}
//             itemsPerPage={rowsPerPage}
//             first={first}
//           />
          
//           {totalLength > 0 && (
//             <Pagination
//               currentPage={currentPage}
//               totalItems={totalLength}
//               itemsPerPage={rowsPerPage}
//               onPageChange={setCurrentPage}
//               onItemsPerPageChange={handleRowsPerPageChange}
//               itemLabel="routes"
//             />
//           )}
//         </>
//       ) : (
//         <RouteMapView routeData={mapData} />
//       )}
//     </>
//   );
// }

import React from 'react';
import RouteMapView from '../shared/components/Routemaps/RouteMapView';

export default function RouteMapPage() {
  return <RouteMapView />;
}