import React from 'react';
import { TrendingUp, TrendingDown, DollarSign, Users, CheckCircle, Clock, Target, Award } from 'lucide-react';

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
};

const StatCard = ({ icon: Icon, title, value, subtitle, color, bgColor, trend }) => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
    <div className="flex items-center justify-between mb-4">
      <div className={`w-12 h-12 rounded-lg ${bgColor} flex items-center justify-center`}>
        <Icon className={`w-6 h-6 ${color}`} />
      </div>
      {trend && (
        <span className={`text-xs font-semibold px-2 py-1 rounded ${
          trend.value > 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
        }`}>
          {trend.value > 0 ? '+' : ''}{trend.value}%
        </span>
      )}
    </div>
    <div>
      <p className="text-sm font-medium text-slate-600 mb-1">{title}</p>
      <p className={`text-2xl font-bold ${color} mb-1`}>{value}</p>
      {subtitle && <p className="text-xs text-slate-500">{subtitle}</p>}
    </div>
  </div>
);

const CollectionSummaryDashboard = ({ summary }) => {
  if (!summary) return null;

  const {
    totalEntries = 0,
    uploadedCount = 0,
    newCustomers = 0,
    updatedCustomers = 0,
    continuingCustomers = 0,
    fullyCollectedToday = 0,
    totalCollectedToday = 0,
    totalOutstandingReduced = 0
  } = summary;

  const collectionEfficiency = uploadedCount > 0 
    ? ((fullyCollectedToday / uploadedCount) * 100).toFixed(1) 
    : 0;

  return (
    <div className="space-y-6 mb-6">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2">Today's Collection Summary</h2>
            <p className="text-blue-100">
              {new Date().toLocaleDateString('en-IN', { 
                weekday: 'long', 
                year: 'numeric', 
                month: 'long', 
                day: 'numeric' 
              })}
            </p>
          </div>
          <div className="bg-white/20 backdrop-blur-sm rounded-xl px-6 py-4 border border-white/30">
            <div className="text-center">
              <Award className="w-8 h-8 mx-auto mb-2" />
              <p className="text-sm font-medium text-blue-100">Efficiency</p>
              <p className="text-3xl font-bold">{collectionEfficiency}%</p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          icon={DollarSign}
          title="Total Collected Today"
          value={formatCurrency(totalCollectedToday)}
          subtitle={`Outstanding reduced by ${formatCurrency(totalOutstandingReduced)}`}
          color="text-green-700"
          bgColor="bg-green-50"
        />
        
        <StatCard
          icon={Users}
          title="Total Customers"
          value={totalEntries}
          subtitle={`${uploadedCount} entries processed`}
          color="text-blue-700"
          bgColor="bg-blue-50"
        />
        
        <StatCard
          icon={CheckCircle}
          title="Fully Collected"
          value={fullyCollectedToday}
          subtitle={`${collectionEfficiency}% completion rate`}
          color="text-emerald-700"
          bgColor="bg-emerald-50"
        />
        
        <StatCard
          icon={Target}
          title="Updated Customers"
          value={updatedCustomers}
          subtitle="Payment received"
          color="text-purple-700"
          bgColor="bg-purple-50"
        />
      </div>

      {/* Breakdown Section */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <h3 className="text-lg font-bold text-slate-900 mb-4">Customer Breakdown</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="flex items-center gap-4 p-4 bg-green-50 rounded-lg border border-green-200">
            <div className="flex-shrink-0 w-12 h-12 bg-green-100 rounded-full flex items-center justify-center">
              <span className="text-2xl font-bold text-green-700">{newCustomers}</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">New Customers</p>
              <p className="text-xs text-slate-600">Added today</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4 p-4 bg-blue-50 rounded-lg border border-blue-200">
            <div className="flex-shrink-0 w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
              <span className="text-2xl font-bold text-blue-700">{updatedCustomers}</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Updated Customers</p>
              <p className="text-xs text-slate-600">Payment received</p>
            </div>
          </div>
          
          <div className="flex items-center gap-4 p-4 bg-orange-50 rounded-lg border border-orange-200">
            <div className="flex-shrink-0 w-12 h-12 bg-orange-100 rounded-full flex items-center justify-center">
              <span className="text-2xl font-bold text-orange-700">{continuingCustomers}</span>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">Continuing Customers</p>
              <p className="text-xs text-slate-600">No payment today</p>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Actions or Details */}
      {summary.details && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          {summary.details.fullyCollected?.length > 0 && (
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-5 border border-green-200">
              <div className="flex items-center gap-2 mb-3">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <h4 className="font-bold text-slate-900">Fully Collected Today</h4>
              </div>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {summary.details.fullyCollected.slice(0, 5).map((item, idx) => (
                  <div key={idx} className="text-sm bg-white rounded-lg p-2 shadow-sm">
                    <p className="font-semibold text-slate-900">{item.name}</p>
                    <p className="text-xs text-green-700">{formatCurrency(item.amount)} collected</p>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {summary.details.new?.length > 0 && (
            <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-5 border border-blue-200">
              <div className="flex items-center gap-2 mb-3">
                <Users className="w-5 h-5 text-blue-600" />
                <h4 className="font-bold text-slate-900">New Customers</h4>
              </div>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {summary.details.new.slice(0, 5).map((item, idx) => (
                  <div key={idx} className="text-sm bg-white rounded-lg p-2 shadow-sm">
                    <p className="font-semibold text-slate-900">{item.name}</p>
                    <p className="text-xs text-blue-700">
                      Outstanding: {formatCurrency(item.remainingOutstanding)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
          
          {summary.details.updated?.length > 0 && (
            <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-5 border border-purple-200">
              <div className="flex items-center gap-2 mb-3">
                <TrendingUp className="w-5 h-5 text-purple-600" />
                <h4 className="font-bold text-slate-900">Payment Updates</h4>
              </div>
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {summary.details.updated.slice(0, 5).map((item, idx) => (
                  <div key={idx} className="text-sm bg-white rounded-lg p-2 shadow-sm">
                    <p className="font-semibold text-slate-900">{item.name}</p>
                    <p className="text-xs text-purple-700">
                      Collected: {formatCurrency(item.todaysCollection)}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};

export default CollectionSummaryDashboard;