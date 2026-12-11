import React, { useState } from 'react';
import { RefreshCw, Download, X, Check, UserPlus } from 'lucide-react';

export default function DealerHeader({ 
  title, 
  description, 
  onRefresh, 
  onExport, 
  newform,
  onAddEmployee,
  loading ,
  add_title
}) {
  const [showExportConfirm, setShowExportConfirm] = useState(false);

  const handleExportClick = () => {
    setShowExportConfirm(true);
  };

  const handleConfirmExport = () => {
    onExport();
    setShowExportConfirm(false);
  };

  const handleCancelExport = () => {
    setShowExportConfirm(false);
  };

  return (
    <>
      {/* HEADER */}
      <div className="bg-white border-b border-gray-200 relative">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">{title}</h1>
              <p className="text-sm text-slate-500 mt-1">{description}</p>
            </div>

            <div className="flex gap-3">
              <button
                onClick={onRefresh}
                disabled={loading}
                className="group inline-flex items-center px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-all disabled:opacity-50 cursor-pointer hover:shadow-md"
              >
                <RefreshCw
                  className={`w-4 h-4 mr-2 ${
                    loading ? 'animate-spin' : 'group-hover:rotate-180 transition-transform duration-500'
                  }`}
                />
                Refresh
              </button>

              <button
                onClick={handleExportClick}
                className="inline-flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-all cursor-pointer hover:shadow-lg"
              >
                <Download className="w-4 h-4 mr-2" />
                Export
              </button>

              <button
                onClick={newform}
                className="inline-flex items-center px-4 py-2 bg-blue-600 text-white rounded-lg text-sm font-medium hover:bg-blue-700 transition-all cursor-pointer hover:shadow-lg"
              >
                <UserPlus className="w-4 h-4 mr-2" />
                Add {add_title}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* EXPORT CONFIRM MODAL */}
      {showExportConfirm && (
        <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 animate-fadeIn">
          <div className="bg-white rounded-xl shadow-2xl p-6 max-w-md w-full mx-4 animate-scaleIn">
            <div className="flex items-start justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-slate-100 rounded-full flex items-center justify-center">
                  <Download className="w-5 h-5 text-slate-900" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-slate-900">Confirm Export</h3>
                  <p className="text-sm text-slate-500 mt-1">
                    Are you sure you want to export this data?
                  </p>
                </div>
              </div>

              <button
                onClick={handleCancelExport}
                className="text-gray-400 hover:text-gray-600 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={handleCancelExport}
                className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 transition-all hover:shadow-md"
              >
                Cancel
              </button>

              <button
                onClick={handleConfirmExport}
                className="flex-1 px-4 py-2.5 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-all hover:shadow-lg inline-flex items-center justify-center gap-2"
              >
                <Check className="w-4 h-4" />
                Confirm Export
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}