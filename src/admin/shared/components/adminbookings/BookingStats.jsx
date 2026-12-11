import React from 'react';

export default function BookingStats({ stats }) {
  const statCards = [
    {
      label: 'Total',
      value: stats.total,
      description: 'All bookings',
      color: 'slate',
      bgColor: 'bg-white'
    },
    {
      label: 'Confirmed',
      value: stats.confirmed,
      description: 'Active bookings',
      color: 'emerald',
      bgColor: 'bg-white'
    },
    // {
    //   label: 'Pending',
    //   value: stats.pending,
    //   description: 'Awaiting action',
    //   color: 'amber',
    //   bgColor: 'bg-white'
    // },
    {
      label: 'Cancelled',
      value: stats.cancelled,
      description: 'Closed bookings',
      color: 'red',
      bgColor: 'bg-white'
    },
    {
      label: 'Draft',
      value: stats.draft,
      description: 'Uncompleted Bookings',
      color: 'blue',
      bgColor: 'bg-white'
    },
    {
      label: 'Revenue',
      value: `₹${stats.revenue.toLocaleString()}`,
      description: 'Total earnings',
      color: 'emerald',
      bgColor: 'bg-slate-900',
      isRevenue: true
    }
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
      {statCards.map((stat, index) => (
        <div
          key={index}
          className={`${stat.bgColor} rounded-lg shadow-sm border ${
            stat.isRevenue ? 'border-slate-900' : 'border-gray-200'
          } p-5 ${stat.isRevenue ? 'text-white' : ''}`}
        >
          <div className="flex items-center justify-between mb-2">
            <span
              className={`text-xs font-semibold uppercase tracking-wide ${
                stat.isRevenue
                  ? 'opacity-80'
                  : `text-${stat.color}-600`
              }`}
            >
              {stat.label}
            </span>
            <div
              className={`w-2 h-2 rounded-full ${
                stat.isRevenue
                  ? 'bg-emerald-400'
                  : `bg-${stat.color}-500`
              }`}
            ></div>
          </div>
          <p className={`text-3xl font-bold ${stat.isRevenue ? '' : 'text-slate-900'}`}>
            {stat.value}
          </p>
          <p className={`text-xs mt-1 ${stat.isRevenue ? 'opacity-70' : 'text-slate-500'}`}>
            {stat.description}
          </p>
        </div>
      ))}
    </div>
  );
}