import React, { useState } from 'react';
import { Search, Save, X, Edit2, Trash2, User, Calendar, FileSpreadsheet, ChevronDown, ChevronUp, DollarSign, Clock, MapPin, Phone, Wallet, Check } from 'lucide-react';
import { getuserdetails } from '../../../../shared/services/Token/token';
import toast from 'react-hot-toast';

const formatDate = (date) => {
  if (!date) return 'N/A';
  const dateObj = new Date(date);
  return dateObj.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
};

export default function DpdcollectionsTable({ dailyupdates, loading, onEdit, onDelete, onUpdateEntry, title, sub_title }) {
  const [expandedRow, setExpandedRow] = useState(null);
  const [editingEntry, setEditingEntry] = useState(null);
  const [editValues, setEditValues] = useState({});
  
  const userDetails = getuserdetails();
  const userRole = userDetails?.Role;
  const isSalesman = userRole === 'Sales_Man';

  const toggleRow = (id) => {
    setExpandedRow(expandedRow === id ? null : id);
  };

  const startEdit = (collectionId, entryIndex, entry) => {
    setEditingEntry(`${collectionId}-${entryIndex}`);
    setEditValues({
      Collecting_Money: entry.Collecting_Money || 0,
      Remarks: entry.Remarks || '',
      Status: entry.Status || 'Pending'
    });
  };

  const cancelEdit = () => {
    setEditingEntry(null);
    setEditValues({});
  };

  const saveEdit = async (collectionId, entryIndex) => {
    try {
      // Validate
      if (editValues.Collecting_Money < 0) {
        toast.error('Collecting money cannot be negative');
        return;
      }

      // Find the collection and entry
      const collection = dailyupdates.find(c => c._id === collectionId);
      if (!collection) return;

      const entry = collection.Entries[entryIndex];
      if (editValues.Collecting_Money > entry.Sum_Of_Total_Outstanding) {
        toast.error('Collected amount cannot exceed outstanding amount');
        return;
      }

      // Update the entry
      const updatedEntries = [...collection.Entries];
      updatedEntries[entryIndex] = {
        ...updatedEntries[entryIndex],
        Collecting_Money: parseFloat(editValues.Collecting_Money) || 0,
        Remarks: editValues.Remarks,
        Status: editValues.Status
      };

      // Call the update function passed from parent
      await onUpdateEntry(collectionId, updatedEntries);
      
      setEditingEntry(null);
      setEditValues({});
      toast.success('Entry updated successfully');
    } catch (error) {
      console.error('Error saving entry:', error);
      toast.error('Failed to update entry');
    }
  };

  const calculateTotals = (entries) => {
    if (!entries || entries.length === 0) {
      return { totalOutstanding: 0, totalCollected: 0, avgDPD: 0, count: 0 };
    }
    const totalOutstanding = entries.reduce((sum, entry) => sum + (entry.Sum_Of_Total_Outstanding || 0), 0);
    const totalCollected = entries.reduce((sum, entry) => sum + (entry.Collecting_Money || 0), 0);
    const avgDPD = entries.reduce((sum, entry) => sum + (entry.Max_of_DPD || 0), 0) / entries.length;
    return { totalOutstanding, totalCollected, avgDPD: Math.round(avgDPD), count: entries.length };
  };

  const flattenedEntries = isSalesman 
    ? dailyupdates.flatMap((collection) => 
        (collection.Entries || []).map((entry, entryIndex) => ({
          ...entry,
          collectionDate: collection.Date,
          collectionId: collection._id,
          uploadMethod: collection.Upload_Method,
          entryIndex: entryIndex
        }))
      )
    : [];

  if (!dailyupdates || dailyupdates.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
        <div className="max-w-sm mx-auto">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Search className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No {title} found</h3>
          <p className="text-slate-500 text-sm">Try adjusting your search or add new {sub_title}</p>
        </div>
      </div>
    );
  }

  // SALESPERSON VIEW - Customer-wise display with INLINE EDITING
  if (isSalesman) {
    return (
      <>
        {/* Desktop Table View - Customer-wise with Inline Editing */}
        <div className="hidden lg:block bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden relative mb-6">
          {loading && (
            <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-gradient-to-r from-purple-50 to-pink-50 border-b border-gray-200">
                  <th className="px-4 py-4 text-left w-12">
                    <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">S.No</span>
                  </th>
                  <th className="px-4 py-4 text-left">
                    <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Customer Name</span>
                  </th>
                  <th className="px-4 py-4 text-left">
                    <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Location</span>
                  </th>
                  <th className="px-4 py-4 text-left">
                    <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Contact</span>
                  </th>
                  <th className="px-4 py-4 text-left">
                    <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Outstanding</span>
                  </th>
                  <th className="px-4 py-4 text-left">
                    <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Collected (₹)</span>
                  </th>
                  <th className="px-4 py-4 text-left">
                    <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">DPD</span>
                  </th>
                  <th className="px-4 py-4 text-left">
                    <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Status</span>
                  </th>
                  <th className="px-4 py-4 text-left">
                    <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Date</span>
                  </th>
                  <th className="px-4 py-4 text-left">
                    <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Remarks</span>
                  </th>
                  <th className="px-4 py-4 text-left">
                    <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {flattenedEntries.map((entry, index) => {
                  const editKey = `${entry.collectionId}-${entry.entryIndex}`;
                  const isEditing = editingEntry === editKey;
                  
                  return (
                    <tr key={index} className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-4">
                        <span className="text-sm font-semibold text-slate-900">{index + 1}</span>
                      </td>
                      <td className="px-4 py-4">
                        <p className="text-sm font-semibold text-slate-900">{entry.Customer_Name}</p>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-start gap-1.5">
                          <MapPin className="w-4 h-4 text-slate-500 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-sm text-slate-900">{entry.City}</p>
                            <p className="text-xs text-slate-500">{entry.State}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5">
                          <Phone className="w-4 h-4 text-slate-500" />
                          <span className="text-sm text-slate-900">{entry.Contact_No}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5">
                          <DollarSign className="w-4 h-4 text-green-600" />
                          <span className="text-sm font-semibold text-slate-900">
                            {formatCurrency(entry.Sum_Of_Total_Outstanding)}
                          </span>
                        </div>
                      </td>
                      
                      {/* EDITABLE Collecting Money */}
                      <td className="px-4 py-4">
                        {isEditing ? (
                          <input
                            type="number"
                            value={editValues.Collecting_Money}
                            onChange={(e) => setEditValues({...editValues, Collecting_Money: e.target.value})}
                            className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm font-semibold"
                            min="0"
                            step="0.01"
                            placeholder="Enter amount"
                          />
                        ) : (
                          <div className="flex items-center gap-1.5">
                            <Wallet className="w-4 h-4 text-blue-600" />
                            <span className="text-sm font-semibold text-blue-700">
                              {formatCurrency(entry.Collecting_Money || 0)}
                            </span>
                          </div>
                        )}
                      </td>
                      
                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-bold ${
                          entry.Max_of_DPD > 30 ? 'bg-red-100 text-red-700 border border-red-200' : 
                          entry.Max_of_DPD > 15 ? 'bg-orange-100 text-orange-700 border border-orange-200' : 
                          'bg-green-100 text-green-700 border border-green-200'
                        }`}>
                          <Clock className="w-4 h-4" />
                          {entry.Max_of_DPD} days
                        </span>
                      </td>
                      
                      {/* EDITABLE Status */}
                      <td className="px-4 py-4">
                        {isEditing ? (
                          <select
                            value={editValues.Status}
                            onChange={(e) => setEditValues({...editValues, Status: e.target.value})}
                            className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm font-semibold"
                          >
                            <option value="Collected">Collected</option>
                            <option value="Contacted">Contacted</option>
                            <option value="Failed">Failed</option>
                            <option value="Pending">Pending</option>
                          </select>
                        ) : (
                          <span className={`inline-flex px-3 py-1.5 rounded-lg text-xs font-semibold ${
                            entry.Status === 'Collected' ? 'bg-green-50 text-green-700 border border-green-200' :
                            entry.Status === 'Contacted' ? 'bg-blue-50 text-blue-700 border border-blue-200' :
                            entry.Status === 'Failed' ? 'bg-red-50 text-red-700 border border-red-200' :
                            'bg-yellow-50 text-yellow-700 border border-yellow-200'
                          }`}>
                            {entry.Status}
                          </span>
                        )}
                      </td>
                      
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5">
                          <Calendar className="w-4 h-4 text-slate-500" />
                          <span className="text-sm text-slate-900">{formatDate(entry.collectionDate)}</span>
                        </div>
                      </td>
                      
                      {/* EDITABLE Remarks */}
                      <td className="px-4 py-4">
                        {isEditing ? (
                          <textarea
                            value={editValues.Remarks}
                            onChange={(e) => setEditValues({...editValues, Remarks: e.target.value})}
                            className="w-full px-3 py-2 border border-blue-300 rounded-lg focus:ring-2 focus:ring-blue-500 text-sm resize-none"
                            rows="2"
                            placeholder="Enter remarks..."
                          />
                        ) : (
                          <p className="text-sm text-slate-600 max-w-xs truncate" title={entry.Remarks}>
                            {entry.Remarks || '-'}
                          </p>
                        )}
                      </td>
                      
                      {/* Action Buttons */}
                      <td className="px-4 py-4">
                        {isEditing ? (
                          <div className="flex items-center gap-2">
                            <button
                              onClick={() => saveEdit(entry.collectionId, entry.entryIndex)}
                              className="inline-flex items-center justify-center p-2 text-white bg-green-600 hover:bg-green-700 rounded-lg transition-colors"
                              title="Save Changes"
                            >
                              <Check className="w-4 h-4" />
                            </button>
                            <button
                              onClick={cancelEdit}
                              className="inline-flex items-center justify-center p-2 text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
                              title="Cancel"
                            >
                              <X className="w-4 h-4" />
                            </button>
                          </div>
                        ) : (
                          <button
                            onClick={() => startEdit(entry.collectionId, entry.entryIndex, entry)}
                            className="inline-flex items-center justify-center p-2 text-slate-600 hover:text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                            title="Edit Entry"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </>
    );
  }

  // ADMIN VIEW - Employee-wise with INLINE EDITABLE entries
  return (
    <>
      <div className="hidden lg:block bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden relative mb-6">
        {loading && (
          <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-slate-900"></div>
          </div>
        )}
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gradient-to-r from-blue-50 to-cyan-50 border-b border-gray-200">
                <th className="px-4 py-4 text-left w-12">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">S.No</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Employee</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Date</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Method</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Customers</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Outstanding</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Collected</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Avg DPD</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Status</span>
                </th>
                <th className="px-4 py-4 text-left">
                  <span className="text-xs font-semibold text-slate-600 uppercase tracking-wider">Actions</span>
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {dailyupdates.map((collection, index) => {
                const totals = calculateTotals(collection.Entries);
                const isExpanded = expandedRow === collection._id;
                
                return (
                  <React.Fragment key={collection._id}>
                    <tr className="hover:bg-gray-50 transition-colors">
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-slate-900">{index + 1}</span>
                          {collection.Entries && collection.Entries.length > 0 && (
                            <button
                              onClick={() => toggleRow(collection._id)}
                              className="text-slate-600 hover:text-slate-900 transition-colors"
                            >
                              {isExpanded ? (
                                <ChevronUp className="w-4 h-4" />
                              ) : (
                                <ChevronDown className="w-4 h-4" />
                              )}
                            </button>
                          )}
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-gradient-to-br from-blue-500 to-cyan-500 flex items-center justify-center">
                            <User className="w-4 h-4 text-white" />
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-slate-900">
                              {collection.Employee_Name || collection.Employee_ID?.First_Name || 'N/A'}
                            </p>
                            <p className="text-xs text-slate-500">ID: {collection.Employee_ID?._id?.slice(-6) || 'N/A'}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-slate-500" />
                          <span className="text-sm text-slate-900">{formatDate(collection.Date)}</span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold ${
                          collection.Upload_Method === 'excel'
                            ? 'bg-green-50 text-green-700 border border-green-200'
                            : 'bg-purple-50 text-purple-700 border border-purple-200'
                        }`}>
                          <FileSpreadsheet className="w-3.5 h-3.5" />
                          {collection.Upload_Method === 'excel' ? 'Excel' : 'Manual'}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 rounded-full bg-blue-100 flex items-center justify-center">
                            <span className="text-sm font-bold text-blue-700">{totals.count}</span>
                          </div>
                          <span className="text-sm text-slate-600">customers</span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5">
                          <DollarSign className="w-4 h-4 text-green-600" />
                          <span className="text-sm font-semibold text-slate-900">
                            {formatCurrency(totals.totalOutstanding)}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5">
                          <Wallet className="w-4 h-4 text-blue-600" />
                          <span className="text-sm font-semibold text-blue-700">
                            {formatCurrency(totals.totalCollected)}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-1.5">
                          <Clock className="w-4 h-4 text-orange-600" />
                          <span className={`text-sm font-semibold ${
                            totals.avgDPD > 30 ? 'text-red-600' : 
                            totals.avgDPD > 15 ? 'text-orange-600' : 
                            'text-green-600'
                          }`}>
                            {totals.avgDPD} days
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-semibold ${
                          collection.Status === 'Submitted'
                            ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                            : collection.Status === 'Approved'
                            ? 'bg-blue-50 text-blue-700 border border-blue-200'
                            : collection.Status === 'Pending'
                            ? 'bg-amber-50 text-amber-700 border border-amber-200'
                            : 'bg-red-50 text-red-700 border border-red-200'
                        }`}>
                          {collection.Status}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => onEdit(collection)}
                            className="inline-flex items-center text-slate-600 hover:text-blue-600 transition-colors p-1.5 hover:bg-blue-50 rounded-lg"
                            title="Edit Collection"
                          >
                            <Edit2 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => onDelete(collection._id)}
                            className="inline-flex items-center text-slate-600 hover:text-red-600 transition-colors p-1.5 hover:bg-red-50 rounded-lg"
                            title="Delete Collection"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>

                    {/* INLINE EDITABLE Expanded Entries */}
                    {isExpanded && collection.Entries && collection.Entries.length > 0 && (
                      <tr>
                        <td colSpan="10" className="px-4 py-4 bg-gray-50">
                          <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                              <thead>
                                <tr className="border-b border-gray-300">
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">#</th>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Customer</th>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">City</th>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Outstanding</th>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Collected (₹)</th>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">DPD</th>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Status</th>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Remarks</th>
                                  <th className="px-3 py-2 text-left text-xs font-semibold text-slate-700">Actions</th>
                                </tr>
                              </thead>
                              <tbody>
                                {collection.Entries.map((entry, idx) => {
                                  const editKey = `${collection._id}-${idx}`;
                                  const isEditing = editingEntry === editKey;
                                  
                                  return (
                                    <tr key={idx} className="border-b border-gray-200 hover:bg-white">
                                      <td className="px-3 py-2 text-slate-600">{idx + 1}</td>
                                      <td className="px-3 py-2 font-medium text-slate-900">{entry.Customer_Name}</td>
                                      <td className="px-3 py-2 text-slate-600">{entry.City}</td>
                                      <td className="px-3 py-2 font-semibold text-slate-900">
                                        {formatCurrency(entry.Sum_Of_Total_Outstanding)}
                                      </td>
                                      
                                      {/* EDITABLE Collecting Money */}
                                      <td className="px-3 py-2">
                                        {isEditing ? (
                                          <input
                                            type="number"
                                            value={editValues.Collecting_Money}
                                            onChange={(e) => setEditValues({...editValues, Collecting_Money: e.target.value})}
                                            className="w-full px-2 py-1 border border-blue-300 rounded focus:ring-2 focus:ring-blue-500 text-sm"
                                            min="0"
                                            step="0.01"
                                          />
                                        ) : (
                                          <span className="font-semibold text-blue-700">
                                            {formatCurrency(entry.Collecting_Money || 0)}
                                          </span>
                                        )}
                                      </td>
                                      
                                      <td className="px-3 py-2">
                                        <span className={`font-semibold ${
                                          entry.Max_of_DPD > 30 ? 'text-red-600' : 
                                          entry.Max_of_DPD > 15 ? 'text-orange-600' : 
                                          'text-green-600'
                                        }`}>
                                          {entry.Max_of_DPD}
                                        </span>
                                      </td>
                                      
                                      {/* EDITABLE Status */}
                                      <td className="px-3 py-2">
                                        {isEditing ? (
                                          <select
                                            value={editValues.Status}
                                            onChange={(e) => setEditValues({...editValues, Status: e.target.value})}
                                            className="w-full px-2 py-1 border border-blue-300 rounded focus:ring-2 focus:ring-blue-500 text-sm"
                                          >
                                            <option value="Collected">Collected</option>
                                            <option value="Contacted">Contacted</option>
                                            <option value="Failed">Failed</option>
                                            <option value="Pending">Pending</option>
                                          </select>
                                        ) : (
                                          <span className={`inline-flex px-2 py-1 rounded text-xs font-medium ${
                                            entry.Status === 'Collected' ? 'bg-green-100 text-green-700' :
                                            entry.Status === 'Contacted' ? 'bg-blue-100 text-blue-700' :
                                            entry.Status === 'Failed' ? 'bg-red-100 text-red-700' :
                                            'bg-yellow-100 text-yellow-700'
                                          }`}>
                                            {entry.Status}
                                          </span>
                                        )}
                                      </td>
                                      
                                      {/* EDITABLE Remarks */}
                                      <td className="px-3 py-2">
                                        {isEditing ? (
                                          <textarea
                                            value={editValues.Remarks}
                                            onChange={(e) => setEditValues({...editValues, Remarks: e.target.value})}
                                            className="w-full px-2 py-1 border border-blue-300 rounded focus:ring-2 focus:ring-blue-500 text-sm resize-none"
                                            rows="2"
                                            placeholder="Enter remarks..."
                                          />
                                        ) : (
                                          <div className="text-slate-600 text-xs max-w-xs">
                                            <div className="line-clamp-2" title={entry.Remarks}>
                                              {entry.Remarks || '-'}
                                            </div>
                                          </div>
                                        )}
                                      </td>
                                      
                                      {/* Action Buttons */}
                                      <td className="px-3 py-2">
                                        {isEditing ? (
                                          <div className="flex items-center gap-1">
                                            <button
                                              onClick={() => saveEdit(collection._id, idx)}
                                              className="p-1.5 text-green-600 hover:bg-green-50 rounded transition-colors"
                                              title="Save"
                                            >
                                              <Check className="w-4 h-4" />
                                            </button>
                                            <button
                                              onClick={cancelEdit}
                                              className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-colors"
                                              title="Cancel"
                                            >
                                              <X className="w-4 h-4" />
                                            </button>
                                          </div>
                                        ) : (
                                          <button
                                            onClick={() => startEdit(collection._id, idx, entry)}
                                            className="p-1.5 text-blue-600 hover:bg-blue-50 rounded transition-colors"
                                            title="Edit Entry"
                                          >
                                            <Edit2 className="w-4 h-4" />
                                          </button>
                                        )}
                                      </td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                        </td>
                      </tr>
                    )}
                  </React.Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}