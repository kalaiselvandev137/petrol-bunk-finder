import React, { useCallback, useEffect, useState } from 'react';
import EmployeeHeader from '../shared/components/Employee/EmployeeHeader';
import EmployeeAddandEditForm from '../shared/components/Employee/EmployeeAddandEditForm';
import EmployeeTable from '../shared/components/Employee/EmployeeTable';
import Pagination from '../shared/utils/Pagination';
import toast from 'react-hot-toast';
import DailyUpdatesHeader from '../shared/components/Dailyupdates/DailyupdatesTableHeader';
import DailyupdatesAddandEditform from '../shared/components/Dailyupdates/DailyupdatesAddandEditform';
import DailyupdatesTable from '../shared/components/Dailyupdates/DailyupdatesTable';
import { deletedailyupdates, getalldailyupdates, savedailyupdates, updatedailyupdates } from '../shared/services/apidailyupdates/apidailyupdates';

export default function DailyupdatesPage() {
  const [loading, setLoading] = useState(false);
  const [formdata, setFormdata] = useState({});
  const [visible, setVisible] = useState(false);
  const [first, setFirst] = useState(0);
  const [rows, setRows] = useState(10);
  const [tabledata, setTabledata] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [globalfilter, setglobalfilter] = useState('');
  const [imageDataUrl, setImageDataUrl] = useState(null);
  const [rowsPerPage, setRowsPerPage] = useState(10);
  const [totalLength, setTotalLength] = useState(0);

  let isMounted = true;

  const getdailyupdates = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getalldailyupdates({ first, rows, globalfilter });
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
      getdailyupdates();
    }
    return () => (isMounted = false);
  }, [first, rows, globalfilter, getdailyupdates]);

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
      // Create CSV content from daily updates data
      const headers = ['S.No', 'Employee Name', 'Date', 'Work Type', 'Work Title', 'Category', 'Hours', 'Status'];
      const csvRows = [headers.join(',')];
      
      tabledata.forEach((update, index) => {
        const row = [
          index + 1,
          `${update.Employee_ID?.First_Name || ''} ${update.Employee_ID?.Last_Name || ''}`,
          new Date(update.Date).toLocaleDateString(),
          update.Work_Type,
          update.Work_Title,
          update.Work_Category,
          update.Hours_Worked,
          update.Status
        ];
        csvRows.push(row.join(','));
      });

      const csvContent = csvRows.join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `DailyUpdates_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error exporting:', err);
      toast.error('Error exporting data');
    }
  };

  const handleRefresh = () => {
    getdailyupdates();
  };

  const handlesave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await savedailyupdates(formdata);
      toast.success('Successfully saved');
      getdailyupdates();
      setVisible(false);
      setFormdata({});
      setImageDataUrl(null);
    } catch (error) {
      console.error('Error saving:', error);
      toast.error('Error saving daily update');
    } finally {
      setLoading(false);
    }
  };

  const newform = () => {
    setFormdata({});
    setImageDataUrl(null);
    setVisible(true);
  };

  const editfrom = (data) => {
    setFormdata(data);
    setImageDataUrl(data.Image || null);
    setVisible(true);
  };

  const handleupdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await updatedailyupdates(formdata);
      toast.success('Successfully updated');
      getdailyupdates();
      setVisible(false);
      setFormdata({});
      setImageDataUrl(null);
    } catch (error) {
      console.error('Error updating:', error);
      toast.error('Error updating daily update');
    } finally {
      setLoading(false);
    }
  };

  const handledelete = async (id) => {
    if (window.confirm('Do you want to delete this record?')) {
      setLoading(true);
      try {
        await deletedailyupdates(id);
        toast.success('Successfully deleted');
        getdailyupdates();
      } catch (error) {
        console.error('Error deleting:', error);
        toast.error('Error deleting daily update');
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <>
      <DailyUpdatesHeader
        title="Daily Updates Management"
        description="Manage and monitor all daily updates Data"
        add_title="Daily Update"
        onRefresh={handleRefresh}
        onExport={handleExport}
        loading={loading}
        newform={newform}
      />

      <DailyupdatesAddandEditform
        visible={visible}
        setVisible={setVisible}
        loading={loading}
        formdata={formdata}
        setFormdata={setFormdata}
        handlechange={handlechange}
        handlesave={handlesave}
        handleupdate={handleupdate}
      />

      <DailyupdatesTable 
        title="Daily Updates"
        sub_title="daily updates"
        dailyupdates={tabledata}
        loading={loading}
        onEdit={editfrom}
        onDelete={handledelete}
      />

      {totalLength > 0 && (
        <Pagination
          currentPage={currentPage}
          totalItems={totalLength}
          itemsPerPage={rowsPerPage}
          onPageChange={setCurrentPage}
          onItemsPerPageChange={handleRowsPerPageChange}
          itemLabel="Updates"
        />
      )}
    </>
  );
}