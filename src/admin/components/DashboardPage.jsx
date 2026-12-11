import React, { useState, useEffect, useCallback } from 'react';

import { Calendar, TrendingUp, Users, DollarSign } from 'lucide-react';
import { getBookingStats } from '../shared/services/apiadminbookings/apiadminbookings';
import BookingStats from '../shared/components/adminbookings/BookingStats';

export default function DashboardPage() {
  const [stats, setStats] = useState({total: 0,confirmed: 0,pending: 0,cancelled: 0,draft: 0,revenue: 0});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
let isMounted = true;
  const fetchStats = useCallback(async () => {
  setLoading(true);
  try {
    const data = await getBookingStats();
    if (data.stats) {
      setStats(data.stats);
    }
    setError(null);
  } catch (err) {
    setError(err.message || 'Failed to fetch statistics');
    console.error('Error fetching stats:', err);
  } finally {
    setLoading(false);
  }
}, []); // Empty dependency array since it has no dependencies

useEffect(() => {
  if (isMounted) {
    fetchStats();
  }
  return () => { isMounted = false; };
}, [fetchStats]);

  if (error) {
    return (
      <div className="flex items-center justify-center min-h-screen bg-gray-50">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md border-l-4 border-red-500">
          <h3 className="text-red-600 font-bold text-lg mb-2">Error Loading Dashboard</h3>
          <p className="text-gray-600">{error}</p>
          <button
            onClick={fetchStats}
            className="mt-4 px-4 py-2 bg-slate-900 text-white rounded-lg hover:bg-slate-800 transition-colors cursor-pointer"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
              <p className="text-sm text-slate-500 mt-1">Overview of your booking statistics</p>
            </div>
            <button
              onClick={fetchStats}
              disabled={loading}
              className="inline-flex items-center px-4 py-2 bg-slate-900 text-white rounded-lg text-sm font-medium hover:bg-slate-800 transition-colors disabled:opacity-50 cursor-pointer"
            >
              <TrendingUp className="w-4 h-4 mr-2" />
              Refresh Data
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Main Stats */}
        {/* <BookingStats stats={stats} loading={loading} /> */}

        {/* Additional Dashboard Content */}
        {/* <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Quick Stats</h3>
            <div className="space-y-4">
              <div className="flex items-center justify-between p-3 bg-emerald-50 rounded-lg">
                <div className="flex items-center">
                  <div className="w-10 h-10 bg-emerald-500 rounded-lg flex items-center justify-center mr-3">
                    <Calendar className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">Confirmed Bookings</p>
                    <p className="text-xs text-slate-500">Active appointments</p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-emerald-600">{stats.confirmed}</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-amber-50 rounded-lg">
                <div className="flex items-center">
                  <div className="w-10 h-10 bg-amber-500 rounded-lg flex items-center justify-center mr-3">
                    <Users className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">Draft Bookings</p>
                    <p className="text-xs text-slate-500">Awaiting confirmation</p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-amber-600">{stats.draft}</span>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-50 rounded-lg">
                <div className="flex items-center">
                  <div className="w-10 h-10 bg-slate-900 rounded-lg flex items-center justify-center mr-3">
                    <DollarSign className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-sm font-medium text-slate-900">Total Revenue</p>
                    <p className="text-xs text-slate-500">From completed bookings</p>
                  </div>
                </div>
                <span className="text-2xl font-bold text-slate-900">₹{stats.revenue.toLocaleString()}</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
            <h3 className="text-lg font-bold text-slate-900 mb-4">Status Overview</h3>
            <div className="space-y-3">
              {[
                { label: 'Confirmed', value: stats.confirmed, total: stats.total, color: 'emerald' },
                { label: 'Pending', value: stats.pending, total: stats.total, color: 'amber' },
                { label: 'Draft', value: stats.draft, total: stats.total, color: 'blue' },
                { label: 'Cancelled', value: stats.cancelled, total: stats.total, color: 'red' }
              ].map((item) => {
                const percentage = stats.total > 0 ? ((item.value / stats.total) * 100).toFixed(1) : 0;
                return (
                  <div key={item.label}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-slate-700">{item.label}</span>
                      <span className="text-sm font-semibold text-slate-900">{item.value} ({percentage}%)</span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`bg-${item.color}-500 h-2 rounded-full transition-all duration-300`}
                        style={{ width: `${percentage}%` }}
                      ></div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div> */}

        
      </div>
    </div>
  );
}