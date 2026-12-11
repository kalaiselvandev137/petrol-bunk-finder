import React, { useCallback, useEffect, useState } from 'react';
import BorrowersHeader from '../shared/components/Borrowers/BorrowersHeader';
import BorrowerTable from '../shared/components/Borrowers/BorrowerTable';
import BorrowerBulkUpload from '../shared/components/Borrowers/BorrowerBulkUpload';
import Pagination from '../shared/utils/Pagination';
import toast from 'react-hot-toast';
import { getallborrowers, saveborrowers, 
  updateborrowers, 
  deleteborrowers  } from '../shared/services/apiborrowers/apiborrowers';

export default function BorrowersPage() {
  const [loading, setLoading] = useState(false);
  const [formdata, setFormdata] = useState({});
  const [visible, setVisible] = useState(false);
  const [showBulkUpload, setShowBulkUpload] = useState(false);
  const [first, setFirst] = useState(0);
  const [rows, setRows] = useState(10);
  const [tabledata, setTabledata] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [globalfilter, setglobalfilter] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState(null);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalLength, setTotalLength] = useState(0);

  let isMounted = true;

  const getborrowers = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getallborrowers({ first, rows, globalfilter });
      setTabledata(res?.resdata || []);
      setTotalLength(res?.totallength || 0);
    } catch (error) {
      console.error('Error fetching data:', error);
      setTabledata([]);
      setTotalLength(0);
    } finally {
      setLoading(false);
    }
  }, [first, rows, globalfilter]);

  useEffect(() => {
    if (isMounted) {
      getborrowers();
    }
    return () => (isMounted = false);
  }, [first, rows, globalfilter]);

  // Update pagination when page changes
  useEffect(() => {
    setFirst((currentPage - 1) * rowsPerPage);
    setRows(rowsPerPage);
  }, [currentPage, rowsPerPage]);

  const handlechange = (e) => {
    if (e.target.name === "Image" && e.target.files) {
      const file = e.target.files[0];
      const reader = new FileReader();
      reader.onload = function(eve) {
        setImageDataUrl(eve.target.result); 
      };
      reader.readAsDataURL(file);
      setFormdata({...formdata, [e.target.name]: file});
    } else {
      setFormdata({...formdata, [e.target.name]: e.target.value});
    }
  };

  const handleRowsPerPageChange = useCallback((rows) => {
    setRowsPerPage(rows);
    setCurrentPage(1);
  }, []);

  const handleExport = () => {
    try {
      // Create CSV content from borrowers data
      const headers = ['S.No', 'Lead ID', 'Business Name', 'Primary Mobile', 'Business PAN', 'Name', 'Email', 'Status'];
      const csvRows = [headers.join(',')];
      
      tabledata.forEach((borrower, index) => {
        const row = [
          index + 1,
          borrower.Lead_ID || '',
          borrower.Business_Name || '',
          borrower.Primary_Mobile || '',
          borrower.Business_PAN || '',
          borrower.Name || '',
          borrower.Primary_Email || '',
          borrower.Status || ''
        ];
        csvRows.push(row.join(','));
      });

      const csvContent = csvRows.join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `borrowers_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
      toast.success('Data exported successfully');
    } catch (err) {
      console.error('Error exporting:', err);
      toast.error('Error exporting data');
    }
  };

  const handleRefresh = () => {
    getborrowers();
    toast.success('Data refreshed');
  };

  const handlesave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await saveborrowers(formdata);
      toast.success('Successfully saved');
      getborrowers();
      setVisible(false);
      setFormdata({});
    } catch (error) {
      console.error('Error saving:', error);
      toast.error('Error saving borrower');
    } finally {
      setLoading(false);
    }
  };

  const newform = () => {
    setFormdata({});
    setVisible(true);
  };

  const editfrom = (data) => {
    setFormdata(data);
    setVisible(true);
  };

  const handleupdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await updateborrowers(formdata);
      toast.success('Successfully updated');
      getborrowers();
      setVisible(false);
      setFormdata({});
    } catch (error) {
      console.error('Error updating:', error);
      toast.error('Error updating borrower');
    } finally {
      setLoading(false);
    }
  };

  const handledelete = async (id) => {
    if (window.confirm('Do you want to delete this record?')) {
      setLoading(true);
      try {
        await deleteborrowers(id);
        toast.success('Successfully deleted');
        getborrowers();
      } catch (error) {
        console.error('Error deleting:', error);
        toast.error('Error deleting borrower');
      } finally {
        setLoading(false);
      }
    }
  };

  const handleBulkUploadComplete = () => {
    getborrowers();
    setShowBulkUpload(false);
  };

  return (
    <>
      <BorrowersHeader
        title="Borrowers Management"
        description="Manage and monitor all Borrowers Data"
        onRefresh={handleRefresh}
        onExport={handleExport}
        loading={loading}
        newform={newform}
        onBulkUpload={() => setShowBulkUpload(!showBulkUpload)}
        showBulkUpload={showBulkUpload}
      />

      {showBulkUpload && (
        <BorrowerBulkUpload onUploadComplete={handleBulkUploadComplete} />
      )}

 <BorrowerTable 
  borrowers={tabledata} 
  loading={loading}
  onEdit={editfrom}
  onDelete={handledelete}
  currentPage={currentPage}
  itemsPerPage={rowsPerPage}
  first={first}
/>
      {totalLength > 0 && (
        <Pagination
          currentPage={currentPage}
          totalItems={totalLength}
          itemsPerPage={rowsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={handleRowsPerPageChange}
          itemLabel="borrowers"
        />
      )}
    </>
  );
}