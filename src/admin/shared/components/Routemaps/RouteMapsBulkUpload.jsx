import React, { useState, useRef } from 'react';
import toast from 'react-hot-toast';
import { bulkUploadBorrowers } from '../../services/apiborrowers/apiborrowers';


export default function RouteMapsBulkUpload({ onUploadComplete }) {
  const [uploading, setUploading] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const fileInputRef = useRef(null);

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      // Validate file type
      const validTypes = [
        'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        'application/vnd.ms-excel'
      ];
      
      if (!validTypes.includes(file.type)) {
        toast.error('Please upload a valid Excel file (.xlsx or .xls)');
        return;
      }

      // Validate file size (max 10MB)
      if (file.size > 10 * 1024 * 1024) {
        toast.error('File size must be less than 10MB');
        return;
      }

      setSelectedFile(file);
    }
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      toast.error('Please select a file first');
      return;
    }

    setUploading(true);
    try {
      const result = await bulkUploadBorrowers(selectedFile);
      
      if (result.success) {
        toast.success(`Successfully uploaded ${result.insertedCount} borrowers!`);
        setSelectedFile(null);
        if (fileInputRef.current) {
          fileInputRef.current.value = '';
        }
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

  const handleCancel = () => {
    setSelectedFile(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const downloadTemplate = () => {
    // Create a sample Excel template
    const headers = [
      'Lead ID', 'Program ID', 'Program Name', 'Routed Program Name', 'RM Name',
      'Business Name', 'Primary Mobile', 'Business PAN', 'Business GSTin',
      'Business Type', 'CIN Number', 'Business Sector', 'Industry Type',
      'Name', 'Father\'s Name', 'Aadhaar', 'PAN', 'DOB', 'Gender',
      'Employment Status', 'Designation', 'Primary Email', 'Secondary Mobile',
      'Disbursement Bank IFSC', 'Disbursement Bank Account No.',
      'Current Address Line', 'Current Address Pincode', 'Current Address State',
      'Approved Line Amount', 'Operative Line Amount', 'Line Expiry Date'
    ];

    const csvContent = headers.join(',') + '\n';
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'borrowers_upload_template.csv';
    a.click();
    window.URL.revokeObjectURL(url);
    toast.success('Template downloaded');
  };

  return (
    <div className="bg-white rounded-lg shadow p-6 mb-6">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Bulk Upload Borrowers</h3>
          <p className="text-sm text-gray-600 mt-1">Upload an Excel file to add multiple borrowers at once</p>
        </div>
        <button
          onClick={downloadTemplate}
          className="px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200 transition-colors text-sm font-medium"
        >
          📥 Download Template
        </button>
      </div>

      <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center">
        <input
          ref={fileInputRef}
          type="file"
          accept=".xlsx,.xls"
          onChange={handleFileSelect}
          className="hidden"
          id="bulk-upload-input"
        />
        
        {!selectedFile ? (
          <div>
            <svg className="mx-auto h-12 w-12 text-gray-400" stroke="currentColor" fill="none" viewBox="0 0 48 48">
              <path d="M28 8H12a4 4 0 00-4 4v20m32-12v8m0 0v8a4 4 0 01-4 4H12a4 4 0 01-4-4v-4m32-4l-3.172-3.172a4 4 0 00-5.656 0L28 28M8 32l9.172-9.172a4 4 0 015.656 0L28 28m0 0l4 4m4-24h8m-4-4v8m-12 4h.02" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
            <div className="mt-4">
              <label htmlFor="bulk-upload-input" className="cursor-pointer">
                <span className="px-4 py-2 bg-blue-600 text-white rounded-md hover:bg-blue-700 transition-colors inline-block">
                  Select Excel File
                </span>
              </label>
            </div>
            <p className="mt-2 text-xs text-gray-500">Supported formats: .xlsx, .xls (Max 10MB)</p>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-center mb-4">
              <svg className="h-8 w-8 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <p className="text-sm font-medium text-gray-900">{selectedFile.name}</p>
            <p className="text-xs text-gray-500 mt-1">
              {(selectedFile.size / 1024).toFixed(2)} KB
            </p>
            
            <div className="mt-4 flex gap-3 justify-center">
              <button
                onClick={handleUpload}
                disabled={uploading}
                className="px-6 py-2 bg-green-600 text-white rounded-md hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors font-medium"
              >
                {uploading ? (
                  <span className="flex items-center">
                    <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Uploading...
                  </span>
                ) : (
                  '✓ Upload'
                )}
              </button>
              <button
                onClick={handleCancel}
                disabled={uploading}
                className="px-6 py-2 bg-gray-200 text-gray-700 rounded-md hover:bg-gray-300 disabled:bg-gray-100 transition-colors font-medium"
              >
                Cancel
              </button>
            </div>
          </div>
        )}
      </div>

      <div className="mt-4 text-xs text-gray-600">
        <p className="font-medium mb-1">📋 Upload Instructions:</p>
        <ul className="list-disc list-inside space-y-1 ml-2">
          <li>Download the template and fill in your borrower data</li>
          <li>Ensure all required fields are filled</li>
          <li>Date fields should be in DD-MM-YYYY format</li>
          <li>Keep numeric fields without currency symbols</li>
        </ul>
      </div>
    </div>
  );
}