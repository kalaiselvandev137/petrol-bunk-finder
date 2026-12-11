import React, { useCallback, useEffect, useState } from 'react';
import EmployeeHeader from '../shared/components/Employee/EmployeeHeader';
import EmployeeAddandEditForm from '../shared/components/Employee/EmployeeAddandEditForm';
import EmployeeTable from '../shared/components/Employee/EmployeeTable';
import Pagination from '../shared/utils/Pagination';
import { getallemployees, saveemployees, updateemployees, deleteemployees } from '../shared/services/apiemployee/apiemployee';
import toast from 'react-hot-toast';

export default function EmployeePage() {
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

  const getemployees = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getallemployees({ first, rows, globalfilter });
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
      getemployees();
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
      // Create CSV content from employees data
      const headers = ['S.No', 'First Name', 'Last Name', 'Email', 'Mobile', 'Role', 'Status'];
      const csvRows = [headers.join(',')];
      
      tabledata.forEach((emp, index) => {
        const row = [
          index + 1,
          emp.First_Name,
          emp.Last_Name,
          emp.Email,
          emp.Mobilenumber,
          emp.Role,
          emp.Status
        ];
        csvRows.push(row.join(','));
      });

      const csvContent = csvRows.join('\n');
      const blob = new Blob([csvContent], { type: 'text/csv' });
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Employees_${new Date().toISOString().split('T')[0]}.csv`;
      a.click();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      console.error('Error exporting:', err);
      toast.error('Error exporting data');
    }
  };

  const handleRefresh = () => {
    getemployees();
  };

  const handlesave = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await saveemployees(formdata);
      if (!res?._id) {
        toast.error(res?.message || 'Error saving employee');
        return;
      }
      toast.success('Successfully saved');
      getemployees();
      setVisible(false);
      setFormdata({});
    } catch (error) {
      console.error('Error saving:', error);
      toast.error('Error saving employee');
    } finally {
      setLoading(false);
    }
  };

  const newform = () => {
    setFormdata({});
    setVisible(true);
  };

  const editfrom = (data) => {
    // v2: populated refs → plain ids for the form
    const idOf = (v) => (v && typeof v === 'object' ? v._id : v);
    // Super Admin gets the readable password (Password_View) → show it in the Password field
    const { Password_View, ...rest } = data;
    setFormdata({ ...rest, Password: Password_View || '', Department: idOf(data.Department), Team: idOf(data.Team), Reports_To: idOf(data.Reports_To) });
    setVisible(true);
  };

  const handleupdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await updateemployees(formdata);
      // server answers { message } (no _id) when it refuses the change
      if (res && res.message && !res._id) {
        toast.error(res.message);
        return;
      }
      toast.success('Successfully updated');
      getemployees();
      setVisible(false);
      setFormdata({});
    } catch (error) {
      console.error('Error updating:', error);
      toast.error('Error updating employee');
    } finally {
      setLoading(false);
    }
  };

  const handledelete = async (id) => {
    if (window.confirm('Do you want to delete this record?')) {
      setLoading(true);
      try {
        await deleteemployees(id);
        toast.success('Successfully deleted');
        getemployees();
      } catch (error) {
        console.error('Error deleting:', error);
        toast.error('Error deleting employee');
      } finally {
        setLoading(false);
      }
    }
  };

  return (
    <>
      <EmployeeHeader
        title="Employee Management"
        description="Manage and monitor all Employee Data"
        onRefresh={handleRefresh}
        onExport={handleExport}
        loading={loading}
        newform={newform}
      />

      <EmployeeAddandEditForm
        visible={visible}
        setVisible={setVisible}
        loading={loading}
        formdata={formdata}
        setFormdata={setFormdata}
        handlechange={handlechange}
        handlesave={handlesave}
        handleupdate={handleupdate}
      />

      <EmployeeTable 
        title="Employees"
        sub_title="employees"
        employees={tabledata} 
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
          itemLabel="Employees"
        />
      )}
    </>
  );
}