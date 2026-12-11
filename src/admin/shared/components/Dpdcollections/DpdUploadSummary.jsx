import React from 'react';
import { CheckCircle2, RefreshCw, Users, TrendingUp, TrendingDown, FileText } from 'lucide-react';

export default function DpdUploadSummary({ summary, onClose }) {
  if (!summary) return null;

  return (
    <div className="fixed inset-0 bg-black/40 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
        {/* Success Header */}
        <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-8 text-white">
          <div className="flex items-center justify-center mb-4">
            <div className="w-20 h-20 bg-white/20 rounded-full flex items-center justify-center backdrop-blur-sm">
              <CheckCircle2 className="w-12 h-12" />
            </div>
          </div>
          <h2 className="text-3xl font-bold text-center mb-2">Upload Successful!</h2>
          <p className="text-center text-green-50 text-lg">
            DPD Collection has been processed and saved
          </p>
        </div>

        {/* Summary Stats */}
        <div className="p-8">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-4 border-2 border-blue-200">
              <div className="flex items-center justify-between mb-2">
                <FileText className="w-6 h-6 text-blue-600" />
              </div>
              <div className="text-3xl font-bold text-blue-900">{summary.totalEntries}</div>
              <div className="text-sm text-blue-700 font-medium">Total Entries</div>
            </div>

            <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-4 border-2 border-green-200">
              <div className="flex items-center justify-between mb-2">
                <Users className="w-6 h-6 text-green-600" />
              </div>
              <div className="text-3xl font-bold text-green-900">{summary.newCustomers}</div>
              <div className="text-sm text-green-700 font-medium">New Customers</div>
            </div>

            <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-4 border-2 border-orange-200">
              <div className="flex items-center justify-between mb-2">
                <RefreshCw className="w-6 h-6 text-orange-600" />
              </div>
              <div className="text-3xl font-bold text-orange-900">{summary.updatedCustomers}</div>
              <div className="text-sm text-orange-700 font-medium">Updated</div>
            </div>

            <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-4 border-2 border-purple-200">
              <div className="flex items-center justify-between mb-2">
                <Users className="w-6 h-6 text-purple-600" />
              </div>
              <div className="text-3xl font-bold text-purple-900">{summary.continuingCustomers}</div>
              <div className="text-sm text-purple-700 font-medium">Continuing</div>
            </div>
          </div>

          {/* Detailed Breakdown */}
          <div className="space-y-6">
            {/* New Customers */}
            {summary.details?.new && summary.details.new.length > 0 && (
              <div className="border-2 border-green-200 rounded-xl p-5 bg-green-50">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
                    <Users className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-green-900 text-lg">New Customers Added</h3>
                    <p className="text-sm text-green-700">First time in the system</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {summary.details.new.map((customer, idx) => (
                    <div key={idx} className="bg-white rounded-lg p-3 flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-slate-900">{customer.name}</div>
                        <div className="text-sm text-slate-600">{customer.contact}</div>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-semibold text-red-600">
                          ₹{Number(customer.outstanding).toLocaleString('en-IN')}
                        </div>
                        <div className="text-xs text-slate-500">{customer.dpd} days DPD</div>
                      </div>
                    </div>
                  ))}
                  {summary.newCustomers > summary.details.new.length && (
                    <div className="text-sm text-green-700 text-center py-2">
                      + {summary.newCustomers - summary.details.new.length} more new customers
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Updated Customers */}
            {summary.details?.updated && summary.details.updated.length > 0 && (
              <div className="border-2 border-orange-200 rounded-xl p-5 bg-orange-50">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center">
                    <RefreshCw className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-orange-900 text-lg">Customers Updated</h3>
                    <p className="text-sm text-orange-700">Data refreshed with latest info</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {summary.details.updated.map((customer, idx) => {
                    const outstandingChange = Number(customer.newOutstanding) - Number(customer.oldOutstanding);
                    const dpdChange = Number(customer.newDPD) - Number(customer.oldDPD);
                    
                    return (
                      <div key={idx} className="bg-white rounded-lg p-3">
                        <div className="flex items-center justify-between mb-2">
                          <div>
                            <div className="font-semibold text-slate-900">{customer.name}</div>
                            <div className="text-sm text-slate-600">{customer.contact}</div>
                          </div>
                        </div>
                        <div className="grid grid-cols-2 gap-3 text-sm">
                          <div className="bg-red-50 rounded p-2">
                            <div className="text-xs text-red-600 font-medium mb-1">Outstanding</div>
                            <div className="flex items-center justify-between">
                              <span className="text-slate-600">₹{Number(customer.oldOutstanding).toLocaleString('en-IN')}</span>
                              <span className="mx-1">→</span>
                              <span className="font-semibold text-red-700">₹{Number(customer.newOutstanding).toLocaleString('en-IN')}</span>
                            </div>
                            {outstandingChange !== 0 && (
                              <div className={`text-xs mt-1 flex items-center gap-1 ${outstandingChange > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                {outstandingChange > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                                {Math.abs(outstandingChange).toLocaleString('en-IN')}
                              </div>
                            )}
                          </div>
                          <div className="bg-yellow-50 rounded p-2">
                            <div className="text-xs text-yellow-600 font-medium mb-1">DPD Days</div>
                            <div className="flex items-center justify-between">
                              <span className="text-slate-600">{customer.oldDPD}</span>
                              <span className="mx-1">→</span>
                              <span className="font-semibold text-yellow-700">{customer.newDPD}</span>
                            </div>
                            {dpdChange !== 0 && (
                              <div className={`text-xs mt-1 ${dpdChange > 0 ? 'text-red-600' : 'text-green-600'}`}>
                                {dpdChange > 0 ? '+' : ''}{dpdChange} days
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    );
                  })}
                  {summary.updatedCustomers > summary.details.updated.length && (
                    <div className="text-sm text-orange-700 text-center py-2">
                      + {summary.updatedCustomers - summary.details.updated.length} more updated customers
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* Continuing Customers */}
            {summary.details?.continuing && summary.details.continuing.length > 0 && (
              <div className="border-2 border-purple-200 rounded-xl p-5 bg-purple-50">
                <div className="flex items-center gap-3 mb-4">
                  <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center">
                    <Users className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h3 className="font-bold text-purple-900 text-lg">Continuing Customers</h3>
                    <p className="text-sm text-purple-700">Previous allocations still pending</p>
                  </div>
                </div>
                <div className="space-y-2">
                  {summary.details.continuing.map((customer, idx) => (
                    <div key={idx} className="bg-white rounded-lg p-3 flex items-center justify-between">
                      <div>
                        <div className="font-semibold text-slate-900">{customer.name}</div>
                        <div className="text-sm text-slate-600">{customer.contact}</div>
                      </div>
                      <div className="text-xs bg-purple-100 text-purple-700 px-2 py-1 rounded">
                        Continuing
                      </div>
                    </div>
                  ))}
                  {summary.continuingCustomers > summary.details.continuing.length && (
                    <div className="text-sm text-purple-700 text-center py-2">
                      + {summary.continuingCustomers - summary.details.continuing.length} more continuing
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Info Box */}
          <div className="mt-6 bg-blue-50 border-2 border-blue-200 rounded-xl p-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
                <FileText className="w-4 h-4 text-white" />
              </div>
              <div className="text-sm text-blue-900">
                <p className="font-semibold mb-1">How it works:</p>
                <ul className="space-y-1 text-blue-800">
                  <li>• <strong>New customers</strong> from your upload are added to the system</li>
                  <li>• <strong>Existing customers</strong> are updated with the latest data (outstanding, DPD, etc.)</li>
                  <li>• <strong>Previous customers</strong> not in today's upload continue from last allocation</li>
                </ul>
              </div>
            </div>
          </div>

          {/* Close Button */}
          <button
            onClick={onClose}
            className="w-full mt-6 px-6 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl font-semibold text-lg hover:from-blue-700 hover:to-cyan-700 transition-all shadow-lg hover:shadow-xl"
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
}