import React, { useState, useEffect } from 'react';
import {Eye,Edit2,Trash2,Phone,MapPin,Calendar,IndianRupee,X,Building2,User,FileText,Clock,Percent,Users,CreditCard} from 'lucide-react';

// Mock API endpoint for demo
const apiendpoint = () => 'https://example.com/api';

const formatDate = (dateString) => {
  if (!dateString) return 'N/A';
  const date = new Date(dateString);
  return date.toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
};

const formatAmount = (amount) => {
  if (amount === null || amount === undefined || amount === 0) return '₹0';
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0,
  }).format(amount);
};

export default function RouteMapsTable({ borrowers = sampleBorrowers, loading = false, onEdit, onDelete,currentPage = 1,itemsPerPage = 10,first = 0}) {
  const [selectedBorrower, setSelectedBorrower] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Calculate the starting index based on current page or first value
  const getSerialNumber = (index) => {
    // Use first if provided (from API pagination), otherwise calculate from currentPage
    const startIndex = first !== undefined ? first : (currentPage - 1) * itemsPerPage;
    return startIndex + index + 1;
  };

  const openModal = (borrower) => {
    setSelectedBorrower(borrower);
    setIsModalOpen(true);
    // Prevent body scroll when modal is open
    document.body.style.overflow = 'hidden';
  };

  const closeModal = () => {
    setIsModalOpen(false);
    setSelectedBorrower(null);
    // Restore body scroll
    document.body.style.overflow = 'unset';
  };

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      document.body.style.overflow = 'unset';
    };
  }, []);

  if (!borrowers || borrowers.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-12 text-center">
        <div className="max-w-sm mx-auto">
          <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Eye className="w-8 h-8 text-gray-400" />
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mb-2">No RouteMaps Found</h3>
          <p className="text-slate-500 text-sm">Try adjusting your filters.</p>
        </div>
      </div>
    );
  }

  return (
    <>
      {/* ==================== DESKTOP TABLE ==================== */}
      <div className="hidden lg:block bg-white rounded-lg shadow-sm border border-gray-200 overflow-hidden relative mb-6">
        {loading && (
          <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center z-10">
            <div className="animate-spin rounded-full h-10 w-10 border-b-2 border-slate-900"></div>
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">S.No</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Lead ID</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Business Name</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Sales Man</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Mobile</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Location</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Approved Limit</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Active Line</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Status</th>
                <th className="px-6 py-4 text-left text-xs font-semibold text-slate-600 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {borrowers.map((borrower, index) => (
                <tr key={borrower._id} className="hover:bg-gray-50 transition">
                  <td className="px-6 py-4 text-sm text-slate-700">{getSerialNumber(index)}</td>
                  <td className="px-6 py-4">
                    <span className="text-sm font-medium text-blue-600">{borrower.Lead_ID}</span>
                  </td>
                  <td className="px-6 py-4">
                    <p className="text-sm font-semibold text-slate-900 truncate max-w-xs" title={borrower.Business_Name}>
                      {borrower.Business_Name}
                    </p>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Users className="w-4 h-4 text-indigo-600" />
                      <span className="text-sm font-medium text-indigo-700">
                        {borrower.Sales_Man || '—'}
                      </span>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-slate-900">{borrower.Primary_Mobile}</td>
                  <td className="px-6 py-4 text-sm text-slate-600">
                    {borrower.Current_Address_Locality}, {borrower.Current_Address_State}
                  </td>
                  <td className="px-6 py-4 text-sm font-bold text-slate-900">
                    {formatAmount(borrower.Approved_Line_Amount)}
                  </td>
                  <td className="px-6 py-4 text-sm font-bold text-emerald-600">
                    {formatAmount(borrower.Active_Line_Amount)}
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-3 py-1 rounded-full text-xs font-semibold ${
                      borrower.Status === 'Active'
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-red-100 text-red-800'
                    }`}>
                      {borrower.Status}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <button
                        onClick={() => openModal(borrower)}
                        className="text-blue-600 hover:text-blue-800 transition"
                        title="View Details"
                      >
                        <Eye className="w-5 h-5" />
                      </button>
                      {/* {onEdit && (
                        <button onClick={() => onEdit(borrower)} className="text-amber-600 hover:text-amber-800">
                          <Edit2 className="w-5 h-5" />
                        </button>
                      )} */}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* ==================== MOBILE CARD VIEW ==================== */}
      <div className="lg:hidden space-y-4 mb-6">
        {borrowers.map((borrower, index) => (
          <div key={borrower._id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
            <div className="p-4 bg-gradient-to-r from-indigo-50 to-blue-50">
              <div className="flex justify-between items-start mb-3">
                <div>
                  <p className="text-xs text-slate-500 mb-1">#{getSerialNumber(index)}</p>
                  <p className="font-bold text-slate-900">{borrower.Business_Name}</p>
                  <p className="text-xs text-blue-600 mt-1">Lead: {borrower.Lead_ID}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold ${
                  borrower.Status === 'Active' ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'
                }`}>
                  {borrower.Status}
                </span>
              </div>
              <div className="flex items-center gap-2 text-sm">
                <Users className="w-4 h-4 text-indigo-600" />
                <span className="font-medium text-indigo-700">
                  Sales: {borrower.Sales_Man || 'Not Assigned'}
                </span>
              </div>
            </div>

            <div className="p-4 space-y-3 text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <p className="text-xs text-slate-500">Mobile</p>
                  <p className="font-medium">{borrower.Primary_Mobile}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Location</p>
                  <p className="font-medium truncate">{borrower.Current_Address_Locality}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <IndianRupee className="w-4 h-4" /> Limit
                  </p>
                  <p className="font-bold">{formatAmount(borrower.Approved_Line_Amount)}</p>
                </div>
                <div>
                  <p className="text-xs text-slate-500 flex items-center gap-1">
                    <IndianRupee className="w-4 h-4" /> Active
                  </p>
                  <p className="font-bold text-emerald-600">{formatAmount(borrower.Active_Line_Amount)}</p>
                </div>
              </div>

              <div className="flex gap-2 pt-3">
                <button
                  onClick={() => openModal(borrower)}
                  className="flex-1 py-3 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition flex items-center justify-center gap-2"
                >
                  <Eye className="w-5 h-5" />
                  View Full Details
                </button>
                {onEdit && (
                  <button
                    onClick={() => onEdit(borrower)}
                    className="px-4 py-3 bg-amber-100 text-amber-700 rounded-lg font-medium hover:bg-amber-200 transition"
                  >
                    <Edit2 className="w-5 h-5" />
                  </button>
                )}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* ==================== DETAILED MODAL (PORTAL STYLE) ==================== */}
      {isModalOpen && selectedBorrower && (
        <div 
          className="fixed top-0 left-0 right-0 bottom-0 z-[9999] bg-black/70"
          style={{
            backdropFilter: 'blur(10px)',
            WebkitBackdropFilter: 'blur(10px)',
            position: 'fixed',
            width: '100vw',
            height: '100vh',
            margin: 0,
            padding: 0
          }}
          onClick={closeModal}
        >
          <div className="w-full h-full overflow-y-auto flex items-center justify-center p-4">
            <div className="min-h-screen w-full flex items-center justify-center py-8">
              <div 
                className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full relative"
                onClick={(e) => e.stopPropagation()}
              >
                {/* Header */}
                <div className="sticky top-0 bg-white border-b px-6 py-4 flex justify-between items-center rounded-t-2xl z-10">
                  <h2 className="text-2xl font-bold text-slate-900">Borrower Details</h2>
                  <button 
                    onClick={closeModal} 
                    className="text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg p-2 transition"
                  >
                    <X className="w-6 h-6" />
                  </button>
                </div>

                {/* Scrollable Content */}
                <div className="p-6 space-y-6 max-h-[calc(100vh-160px)] overflow-y-auto">
                  {/* Top Banner */}
                  <div className="bg-gradient-to-r from-indigo-50 to-blue-50 rounded-xl p-6">
                    <h3 className="text-xl font-bold text-blue-900">{selectedBorrower.Business_Name}</h3>
                    <p className="text-sm text-blue-700 mt-1">
                      Lead ID: <span className="font-mono font-bold">{selectedBorrower.Lead_ID}</span>
                    </p>
                  </div>

                  {/* Sales Man Highlight */}
                  <div className="bg-indigo-50 border-2 border-indigo-300 rounded-xl p-5 flex items-center gap-4">
                    <div className="bg-indigo-100 p-3 rounded-full">
                      <Users className="w-8 h-8 text-indigo-700" />
                    </div>
                    <div>
                      <p className="text-sm font-medium text-indigo-700">Sales Executive</p>
                      <p className="text-2xl font-bold text-indigo-900">
                        {selectedBorrower.Sales_Man || 'Not Assigned'}
                      </p>
                    </div>
                  </div>

                  {/* Financial Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-5">
                      <p className="text-sm text-emerald-700 flex items-center gap-2">
                        <IndianRupee className="w-5 h-5" /> Approved Limit
                      </p>
                      <p className="text-2xl font-bold text-emerald-900 mt-2">
                        {formatAmount(selectedBorrower.Approved_Line_Amount)}
                      </p>
                    </div>
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-5">
                      <p className="text-sm text-amber-700 flex items-center gap-2">
                        <IndianRupee className="w-5 h-5" /> Active Line
                      </p>
                      <p className="text-2xl font-bold text-amber-900 mt-2">
                        {formatAmount(selectedBorrower.Active_Line_Amount)}
                      </p>
                    </div>
                    <div className="bg-purple-50 border border-purple-200 rounded-xl p-5">
                      <p className="text-sm text-purple-700 flex items-center gap-2">
                        <Percent className="w-5 h-5" /> Interest Rate
                      </p>
                      <p className="text-2xl font-bold text-purple-900 mt-2">
                        {selectedBorrower.ROI_Value}% p.a.
                      </p>
                    </div>
                  </div>

                  {/* Details Grid */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="space-y-5">
                      <div className="flex gap-4">
                        <Building2 className="w-6 h-6 text-slate-500 mt-1" />
                        <div>
                          <p className="text-sm text-slate-500">Business PAN</p>
                          <p className="font-semibold">{selectedBorrower.Business_PAN || 'N/A'}</p>
                        </div>
                      </div>
                      <div className="flex gap-4">
                        <Phone className="w-6 h-6 text-slate-500 mt-1" />
                        <div>
                          <p className="text-sm text-slate-500">Mobile</p>
                          <p className="font-semibold">{selectedBorrower.Primary_Mobile}</p>
                        </div>
                      </div>
                      <div className="flex gap-4">
                        <MapPin className="w-6 h-6 text-slate-500 mt-1" />
                        <div>
                          <p className="text-sm text-slate-500">Address</p>
                          <p className="font-medium">{selectedBorrower.Current_Address_Line}</p>
                          <p className="text-sm text-slate-600">
                            {selectedBorrower.Current_Address_Locality}, {selectedBorrower.Current_Address_State} - {selectedBorrower.Current_Address_Pincode}
                          </p>
                        </div>
                      </div>
                      <div className="flex gap-4">
                        <User className="w-6 h-6 text-slate-500 mt-1" />
                        <div>
                          <p className="text-sm text-slate-500">Relationship Manager</p>
                          <p className="font-semibold">{selectedBorrower.RM_Name || 'Not Assigned'}</p>
                        </div>
                      </div>
                    </div>

                    <div className="space-y-5">
                      <div className="flex gap-4">
                        <Calendar className="w-6 h-6 text-slate-500 mt-1" />
                        <div>
                          <p className="text-sm text-slate-500">Activation Date</p>
                          <p className="font-semibold">{formatDate(selectedBorrower.Line_Activation_Date)}</p>
                        </div>
                      </div>
                      <div className="flex gap-4">
                        <Clock className="w-6 h-6 text-slate-500 mt-1" />
                        <div>
                          <p className="text-sm text-slate-500">Expiry Date</p>
                          <p className="font-semibold text-red-600">{formatDate(selectedBorrower.Line_Expiry_Date)}</p>
                        </div>
                      </div>
                      <div className="flex gap-4">
                        <FileText className="w-6 h-6 text-slate-500 mt-1" />
                        <div>
                          <p className="text-sm text-slate-500">Program</p>
                          <p className="font-semibold">{selectedBorrower.Program_Name}</p>
                        </div>
                      </div>
                      <div className="flex gap-4">
                        <Clock className="w-6 h-6 text-slate-500 mt-1" />
                        <div>
                          <p className="text-sm text-slate-500">DPD (Days Past Due)</p>
                          <p className={`font-bold ${selectedBorrower.DPD > 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                            {selectedBorrower.DPD} days
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Additional Info */}
                  <div className="bg-gray-50 rounded-xl p-5 border">
                    <h4 className="font-semibold text-slate-800 mb-4 flex items-center gap-2">
                      <FileText className="w-5 h-5" /> Additional Information
                    </h4>
                    <div className="grid grid-cols-2 md:grid-cols-3 gap-4 text-sm">
                      <div>
                        <p className="text-slate-500">Account Ref ID</p>
                        <p className="font-mono text-xs bg-gray-200 px-2 py-1 rounded">{selectedBorrower.Account_Ref_ID}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Lender Ref ID</p>
                        <p className="font-mono text-xs bg-gray-200 px-2 py-1 rounded">{selectedBorrower.Lender_Ref_ID}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Business Type</p>
                        <p className="font-medium">{selectedBorrower.Business_Type}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Program ID</p>
                        <p className="font-mono text-xs bg-gray-200 px-2 py-1 rounded">{selectedBorrower.Program_ID}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Business GSTin</p>
                        <p className="font-medium">{selectedBorrower.Business_GSTin || 'N/A'}</p>
                      </div>
                      <div>
                        <p className="text-slate-500">Tenure</p>
                        <p className="font-medium">{selectedBorrower.Tenure_Value} days</p>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}