
import React, { useState, useEffect } from 'react';
import { X, Check, Calendar, Upload, FileSpreadsheet, Plus, Trash2, AlertCircle, User, ChevronDown } from 'lucide-react';
import * as XLSX from 'xlsx';
import toast from 'react-hot-toast';
import { getemployees } from '../../services/apiemployee/apiemployee';

export default function DpdCollectionsForm({ visible, setVisible, loading, formdata, setFormdata, handlechange, handlesave, handleupdate }) {
  const [uploadMethod, setUploadMethod] = useState('excel');
  const [excelFile, setExcelFile] = useState(null);
  const [excelData, setExcelData] = useState([]);
  const [employees, setEmployees] = useState([]);
  const [loadingEmployees, setLoadingEmployees] = useState(false);
  const [manualEntries, setManualEntries] = useState([{
    Customer_Name: '',
    City: '',
    State: '',
    Sum_Of_Total_Outstanding: '',
    Max_of_DPD: '',
    Contact_No: '',
    Remarks: '',
    Status: 'Pending'
  }]);

  // Get current date
  const getCurrentDate = () => {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  // Fetch employees
  const fetchEmployees = async () => {
    try {
      setLoadingEmployees(true);
      const res = await getemployees();
      // Filter only Sales_Man role
      const salesmen = res.filter(emp => emp.Role === 'Sales_Man');
      setEmployees(salesmen || []);
    } catch (error) {
      console.error('Error fetching employees:', error);
      setEmployees([]);
      toast.error('Failed to load employees');
    } finally {
      setLoadingEmployees(false);
    }
  };

  useEffect(() => {
    if (visible) {
      fetchEmployees();
    }
  }, [visible]);

  useEffect(() => {
    if (visible && !formdata?._id) {
      // Initialize form for new entry
      setFormdata({
        Date: getCurrentDate(),
        Employee_ID: '',
        Employee_Name: '',
        Status: 'Submitted'
      });
      setExcelData([]);
      setExcelFile(null);
      setManualEntries([{
        Customer_Name: '',
        City: '',
        State: '',
        Sum_Of_Total_Outstanding: '',
        Max_of_DPD: '',
        Contact_No: '',
        Remarks: '',
        Status: 'Pending'
      }]);
    }

    // If editing, check if it has entries
    if (formdata?.Entries && formdata.Entries.length > 0) {
      if (formdata.Upload_Method === 'excel') {
        setExcelData(formdata.Entries);
        setUploadMethod('excel');
      } else {
        setManualEntries(formdata.Entries);
        setUploadMethod('manual');
      }
    }
  }, [visible, formdata?._id]);

  // Handle Excel file upload and parse
  const handleExcelUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setExcelFile(file);
      
      const reader = new FileReader();
      reader.onload = (event) => {
        try {
          const data = new Uint8Array(event.target.result);
          const workbook = XLSX.read(data, { type: 'array' });
          
          // Get first sheet
          const sheetName = workbook.SheetNames[0];
          const worksheet = workbook.Sheets[sheetName];
          
          // Convert to JSON
          const jsonData = XLSX.utils.sheet_to_json(worksheet);
          
          console.log('Parsed Excel Data:', jsonData);
          
          // Map to required format
          const mappedData = jsonData.map((row) => ({
            Customer_Name: row['Customer Name'] || row['Customer_Name'] || '',
            City: row['City'] || '',
            State: row['State'] || '',
            Sum_Of_Total_Outstanding: row['Sum of Total Outstanding'] || row['Sum_Of_Total_Outstanding'] || '',
            Max_of_DPD: row['Max of DPD'] || row['Max_of_DPD'] || '',
            Contact_No: row['Contact No'] || row['Contact_No'] || '',
            Remarks: row['Remarks'] || '',
            Status: row['Status'] || 'Pending'
          }));
          
          setExcelData(mappedData);
          toast.success(`Successfully loaded ${mappedData.length} records from Excel`);
        } catch (error) {
          console.error('Error parsing Excel:', error);
          toast.error('Error parsing Excel file. Please check the format.');
        }
      };
      
      reader.readAsArrayBuffer(file);
    } catch (error) {
      console.error('Error reading file:', error);
      toast.error('Error reading Excel file');
    }
  };

  // Add new manual entry row
  const addManualEntry = () => {
    setManualEntries([...manualEntries, {
      Customer_Name: '',
      City: '',
      State: '',
      Sum_Of_Total_Outstanding: '',
      Max_of_DPD: '',
      Contact_No: '',
      Remarks: '',
      Status: 'Pending'
    }]);
  };

  // Remove manual entry row
  const removeManualEntry = (index) => {
    if (manualEntries.length > 1) {
      const updated = manualEntries.filter((_, i) => i !== index);
      setManualEntries(updated);
    }
  };

  // Update manual entry
  const updateManualEntry = (index, field, value) => {
    const updated = [...manualEntries];
    updated[index][field] = value;
    setManualEntries(updated);
  };

  // Handle employee selection
  const handleEmployeeChange = (e) => {
    const selectedId = e.target.value;
    const selectedEmployee = employees.find(emp => emp._id === selectedId);
    
    if (selectedEmployee) {
      setFormdata({
        ...formdata,
        Employee_ID: selectedEmployee._id,
        Employee_Name: selectedEmployee.First_Name
      });
    }
  };

  // Validate form
  const validateForm = () => {
    if (!formdata.Date || !formdata.Employee_ID || !formdata.Employee_Name) {
      toast.error('Please fill in Date and select Employee');
      return false;
    }

    if (uploadMethod === 'excel' && excelData.length === 0) {
      toast.error('Please upload an Excel file with data');
      return false;
    }

    if (uploadMethod === 'manual') {
      for (let i = 0; i < manualEntries.length; i++) {
        const entry = manualEntries[i];
        if (!entry.Customer_Name || !entry.City || !entry.State || 
            !entry.Sum_Of_Total_Outstanding || !entry.Max_of_DPD || 
            !entry.Contact_No) {
          toast.error(`Please fill all required fields in Entry #${i + 1}`);
          return false;
        }
      }
    }

    return true;
  };

  // Handle form submit
  // const handleFormSubmit = (e) => {
  //   e.preventDefault();
    
  //   if (!validateForm()) return;

  //   // Prepare complete data with entries
  //   const submitData = {
  //     Employee_ID: formdata.Employee_ID,
  //     Employee_Name: formdata.Employee_Name,
  //     Date: formdata.Date,
  //     Upload_Method: uploadMethod,
  //     Entries: uploadMethod === 'excel' ? excelData : manualEntries,
  //     Status: formdata.Status || 'Submitted'
  //   };

  //   // If editing, add the _id
  //   if (formdata?._id) {
  //     submitData._id = formdata._id;
  //   }

  //   console.log('Form Submit Data:', submitData);
  //   console.log('Entries Count:', submitData.Entries.length);
    
  //   // Update formdata state
  //   setFormdata(submitData);

  //   // Call appropriate handler - pass data directly through the event
  //   if (formdata?._id) {
  //     handleupdate({ preventDefault: () => {}, ...submitData });
  //   } else {
  //     handlesave({ preventDefault: () => {}, ...submitData });
  //   }
  // };

  const handleFormSubmit = (e) => {
  e.preventDefault();
  
  if (!validateForm()) return;

  // Prepare complete data with entries
  const submitData = {
    Employee_ID: formdata.Employee_ID,
    Employee_Name: formdata.Employee_Name,
    Date: formdata.Date,
    Upload_Method: uploadMethod,
    Entries: uploadMethod === 'excel' ? excelData : manualEntries,
    Status: formdata.Status || 'Submitted'
  };

  // If editing, add the _id
  if (formdata?._id) {
    submitData._id = formdata._id;
  }

  console.log('Form Submit Data:', submitData);
  console.log('Entries Count:', submitData.Entries.length);
  console.log('First Entry:', submitData.Entries[0]);
  
  // Call appropriate handler - pass data directly
  if (formdata?._id) {
    handleupdate(submitData);  // Changed: pass submitData directly
  } else {
    handlesave(submitData);    // Changed: pass submitData directly
  }
};

  const handleClose = () => {
    setVisible(false);
    setFormdata({});
    setExcelFile(null);
    setExcelData([]);
    setManualEntries([{
      Customer_Name: '',
      City: '',
      State: '',
      Sum_Of_Total_Outstanding: '',
      Max_of_DPD: '',
      Contact_No: '',
      Remarks: '',
      Status: 'Pending'
    }]);
    setUploadMethod('excel');
  };

  if (!visible) return null;

  const isEditMode = !!formdata?._id;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-6xl w-full max-h-[90vh] flex flex-col">
        {/* Modal Header */}
        <div className="flex items-center justify-between p-6 border-b border-gray-200 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full flex items-center justify-center bg-gradient-to-br from-blue-500 to-cyan-500">
              <FileSpreadsheet className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="text-xl font-semibold text-slate-900">
                {isEditMode ? 'Edit DPD Collection' : 'Add DPD Collection'}
              </h3>
              <p className="text-sm text-slate-500">
                Upload Excel or enter data manually
              </p>
            </div>
          </div>
          <button onClick={handleClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X className="w-6 h-6" />
          </button>
        </div>

        {/* Modal Body - Scrollable */}
        <div className="p-6 overflow-y-auto flex-1">
          <div className="space-y-6">
            {/* Basic Info */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Date <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                  <input
                    type="date"
                    name="Date"
                    value={formdata?.Date || ''}
                    onChange={handlechange}
                    className="w-full pl-10 pr-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Sales Employee <span className="text-red-500">*</span>
                </label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                  <select
                    name="Employee_ID"
                    value={formdata?.Employee_ID || ''}
                    onChange={handleEmployeeChange}
                    disabled={loadingEmployees}
                    className="w-full pl-10 pr-10 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent appearance-none bg-white cursor-pointer disabled:bg-gray-100 disabled:cursor-not-allowed"
                    required
                  >
                    <option value="">
                      {loadingEmployees ? 'Loading employees...' : 'Select Sales Employee'}
                    </option>
                    {employees.map((emp) => (
                      <option key={emp._id} value={emp._id}>
                        {/* {emp.First_Name} ({emp.Role}) */}
                        {emp.First_Name}

                      </option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400 pointer-events-none" />
                </div>
                {formdata?.Employee_Name && (
                  <p className="text-xs text-green-600 mt-1">✓ Selected: {formdata.Employee_Name}</p>
                )}
              </div>
            </div>

            {/* Upload Method Selection */}
            <div className="bg-blue-50 border-l-4 border-blue-500 rounded-lg p-4">
              <h4 className="font-semibold text-gray-800 mb-3">Select Data Entry Method</h4>
              <div className="flex gap-4">
                <button
                  type="button"
                  onClick={() => setUploadMethod('excel')}
                  className={`flex-1 px-4 py-3 rounded-lg border-2 transition-all ${
                    uploadMethod === 'excel'
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-gray-300 bg-white text-gray-700 hover:border-blue-300'
                  }`}
                >
                  <FileSpreadsheet className="w-6 h-6 mx-auto mb-2" />
                  <div className="font-medium">Excel Upload</div>
                  <div className="text-xs mt-1">Upload bulk data via Excel</div>
                </button>
                <button
                  type="button"
                  onClick={() => setUploadMethod('manual')}
                  className={`flex-1 px-4 py-3 rounded-lg border-2 transition-all ${
                    uploadMethod === 'manual'
                      ? 'border-blue-600 bg-blue-50 text-blue-700'
                      : 'border-gray-300 bg-white text-gray-700 hover:border-blue-300'
                  }`}
                >
                  <Plus className="w-6 h-6 mx-auto mb-2" />
                  <div className="font-medium">Manual Entry</div>
                  <div className="text-xs mt-1">Enter data one by one</div>
                </button>
              </div>
            </div>

            {/* Excel Upload Section */}
            {uploadMethod === 'excel' && (
              <div className="bg-green-50 border-l-4 border-green-500 rounded-lg p-6">
                <h4 className="font-semibold text-gray-800 mb-3 flex items-center gap-2">
                  <Upload className="w-5 h-5 text-green-600" />
                  Excel File Upload
                </h4>
                
                <div className="mb-4 bg-yellow-50 border border-yellow-200 rounded-lg p-3">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
                    <div className="text-sm text-yellow-800">
                      <strong>Required Columns:</strong> Customer Name, City, State, Sum of Total Outstanding, Max of DPD, Contact No, Remarks, Status
                    </div>
                  </div>
                </div>

                <div className="border-2 border-dashed border-green-300 rounded-lg p-8 text-center bg-white">
                  {excelFile ? (
                    <div className="space-y-4">
                      <FileSpreadsheet className="w-16 h-16 text-green-600 mx-auto" />
                      <div>
                        <p className="font-medium text-gray-800">{excelFile.name}</p>
                        <p className="text-sm text-gray-600 mt-1">
                          {excelData.length} records found
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setExcelFile(null);
                          setExcelData([]);
                        }}
                        className="text-red-600 hover:text-red-700 text-sm font-medium"
                      >
                        Remove File
                      </button>
                    </div>
                  ) : (
                    <label className="cursor-pointer">
                      <Upload className="w-12 h-12 text-green-500 mx-auto mb-3" />
                      <div className="text-gray-700 font-medium mb-2">
                        Click to upload Excel file
                      </div>
                      <div className="text-sm text-gray-500">
                        XLSX, XLS files supported
                      </div>
                      <input
                        type="file"
                        accept=".xlsx,.xls"
                        onChange={handleExcelUpload}
                        className="hidden"
                      />
                    </label>
                  )}
                </div>

                {/* Preview Excel Data */}
                {excelData.length > 0 && (
                  <div className="mt-4">
                    <h5 className="font-medium text-gray-700 mb-2">Data Preview ({excelData.length} records)</h5>
                    <div className="overflow-x-auto border rounded-lg max-h-96 overflow-y-auto">
                      <table className="w-full text-sm">
                        <thead className="bg-gray-100 sticky top-0">
                          <tr>
                            <th className="px-3 py-2 text-left text-xs font-semibold">S.No</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold">Customer Name</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold">City</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold">State</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold">Outstanding</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold">DPD</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold">Contact</th>
                            <th className="px-3 py-2 text-left text-xs font-semibold">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {excelData.map((row, idx) => (
                            <tr key={idx} className="border-t hover:bg-gray-50">
                              <td className="px-3 py-2">{idx + 1}</td>
                              <td className="px-3 py-2">{row.Customer_Name}</td>
                              <td className="px-3 py-2">{row.City}</td>
                              <td className="px-3 py-2">{row.State}</td>
                              <td className="px-3 py-2">₹{Number(row.Sum_Of_Total_Outstanding).toLocaleString()}</td>
                              <td className="px-3 py-2">{row.Max_of_DPD}</td>
                              <td className="px-3 py-2">{row.Contact_No}</td>
                              <td className="px-3 py-2">
                                <span className={`px-2 py-1 rounded text-xs font-medium ${
                                  row.Status === 'Collected' ? 'bg-green-100 text-green-700' :
                                  row.Status === 'Contacted' ? 'bg-blue-100 text-blue-700' :
                                  row.Status === 'Failed' ? 'bg-red-100 text-red-700' :
                                  'bg-yellow-100 text-yellow-700'
                                }`}>
                                  {row.Status}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                )}
              </div>
            )}

            {/* Manual Entry Section */}
            {uploadMethod === 'manual' && (
              <div className="bg-purple-50 border-l-4 border-purple-500 rounded-lg p-6">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-semibold text-gray-800 flex items-center gap-2">
                    <Plus className="w-5 h-5 text-purple-600" />
                    Manual Data Entry
                  </h4>
                  <button
                    type="button"
                    onClick={addManualEntry}
                    className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg text-sm hover:bg-purple-700 transition-colors"
                  >
                    <Plus className="w-4 h-4" />
                    Add Row
                  </button>
                </div>

                <div className="space-y-4 max-h-96 overflow-y-auto">
                  {manualEntries.map((entry, index) => (
                    <div key={index} className="bg-white rounded-lg p-4 border-2 border-purple-200">
                      <div className="flex items-center justify-between mb-3">
                        <span className="font-medium text-gray-700">Entry #{index + 1}</span>
                        {manualEntries.length > 1 && (
                          <button
                            type="button"
                            onClick={() => removeManualEntry(index)}
                            className="text-red-600 hover:text-red-700 transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Customer Name *
                          </label>
                          <input
                            type="text"
                            value={entry.Customer_Name}
                            onChange={(e) => updateManualEntry(index, 'Customer_Name', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            placeholder="Enter name"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            City *
                          </label>
                          <input
                            type="text"
                            value={entry.City}
                            onChange={(e) => updateManualEntry(index, 'City', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            placeholder="Enter city"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            State *
                          </label>
                          <input
                            type="text"
                            value={entry.State}
                            onChange={(e) => updateManualEntry(index, 'State', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            placeholder="Enter state"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Outstanding Amount *
                          </label>
                          <input
                            type="number"
                            value={entry.Sum_Of_Total_Outstanding}
                            onChange={(e) => updateManualEntry(index, 'Sum_Of_Total_Outstanding', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            placeholder="₹ Amount"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Max DPD *
                          </label>
                          <input
                            type="number"
                            value={entry.Max_of_DPD}
                            onChange={(e) => updateManualEntry(index, 'Max_of_DPD', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            placeholder="Days"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Contact No *
                          </label>
                          <input
                            type="tel"
                            value={entry.Contact_No}
                            onChange={(e) => updateManualEntry(index, 'Contact_No', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                            placeholder="10 digits"
                            maxLength="10"
                          />
                        </div>

                        <div>
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Status *
                          </label>
                          <select
                            value={entry.Status}
                            onChange={(e) => updateManualEntry(index, 'Status', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent bg-white"
                          >
                            <option value="Pending">Pending</option>
                            <option value="Contacted">Contacted</option>
                            <option value="Collected">Collected</option>
                            <option value="Failed">Failed</option>
                          </select>
                        </div>

                        <div className="md:col-span-2 lg:col-span-4">
                          <label className="block text-xs font-medium text-gray-600 mb-1">
                            Remarks
                          </label>
                          <textarea
                            value={entry.Remarks}
                            onChange={(e) => updateManualEntry(index, 'Remarks', e.target.value)}
                            className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-purple-500 focus:border-transparent resize-none"
                            rows="2"
                            placeholder="Additional notes..."
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Modal Footer */}
        <div className="flex gap-3 p-6 border-t border-gray-200 bg-gradient-to-r from-gray-50 to-blue-50 flex-shrink-0">
          <button
            type="button"
            onClick={handleClose}
            disabled={loading}
            className="flex-1 px-4 py-3 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-all hover:shadow-md disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleFormSubmit}
            disabled={loading}
            className="flex-1 px-4 py-3 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-lg text-sm font-medium transition-all hover:from-blue-700 hover:to-cyan-700 hover:shadow-lg inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? (
              <>
                <svg className="animate-spin w-5 h-5" fill="none" viewBox="0 0 24 24">
                  <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                  <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                </svg>
                {isEditMode ? 'Updating...' : 'Submitting...'}
              </>
            ) : (
              <>
                <Check className="w-5 h-5" />
                {isEditMode ? 'Update Collection' : 'Submit Collection'}
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}