import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, User, Mail, Phone, Calendar, MapPin, DollarSign, Clock, TrendingUp, TrendingDown, CheckCircle, AlertCircle, XCircle, Target, Award, Wallet, PiggyBank } from 'lucide-react';
import { BarChart, Bar, PieChart, Pie, Cell, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import toast from 'react-hot-toast';
import { getEmployeeDpdDetails } from '../shared/services/apidpdcollection/apidpdcollection';

const formatCurrency = (amount) => {
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    maximumFractionDigits: 0
  }).format(amount);
};

const formatDate = (date) => {
  if (!date) return 'N/A';
  const dateObj = new Date(date);
  return dateObj.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric'
  });
};

const StatCard = ({ icon: Icon, label, value, subValue, color, bgColor }) => (
  <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
    <div className="flex items-center justify-between mb-3">
      <span className="text-sm font-medium text-slate-600">{label}</span>
      <div className={`w-10 h-10 rounded-lg ${bgColor} flex items-center justify-center`}>
        <Icon className={`w-5 h-5 ${color}`} />
      </div>
    </div>
    <div className="space-y-1">
      <p className={`text-3xl font-bold ${color}`}>{value}</p>
      {subValue && <p className="text-xs text-slate-500">{subValue}</p>}
    </div>
  </div>
);

export default function EmployeeDetailPage({ onBack }) {
  const { employeeId } = useParams();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const [loading, setLoading] = useState(true);
  const [employeeData, setEmployeeData] = useState(null);
  const [collections, setCollections] = useState([]);
  const [stats, setStats] = useState({});
  const [showCelebration, setShowCelebration] = useState(false);
  const [celebrationData, setCelebrationData] = useState(null);

  // Selected date from URL or default to today
  const [selectedDate, setSelectedDate] = useState(
    searchParams.get('date') || new Date().toISOString().split('T')[0]
  );

  useEffect(() => {
    if (employeeId) {
      fetchEmployeeData();
    }
  }, [employeeId, selectedDate]); // Re-fetch when date changes

  const fetchEmployeeData = async () => {
    setLoading(true);
    try {
      const response = await getEmployeeDpdDetails(employeeId, { selectedDate });
      
      if (response.success) {
        setEmployeeData(response.employee);
        setCollections(response.collections);
        setStats(response.statistics);
      } else {
        toast.error('Failed to load employee data');
      }
    } catch (error) {
      console.error('Error fetching employee data:', error);
      toast.error('Failed to load employee data');
    } finally {
      setLoading(false);
    }
  };

  const handleDateChange = (date) => {
    setSelectedDate(date);
    // Update URL without full navigation
    navigate(`/dashboard/dpd-collection/employee/${employeeId}?date=${date}`, { replace: true });
  };

  const flattenedEntries = collections.flatMap((collection) => 
    (collection.Entries || []).map((entry) => ({
      ...entry,
      collectionDate: collection.Date,
      uploadMethod: collection.Upload_Method
    }))
  ).sort((a, b) => {
    if (a.Status === 'Collected' && b.Status !== 'Collected') return -1;
    if (a.Status !== 'Collected' && b.Status === 'Collected') return 1;
    return new Date(b.collectionDate) - new Date(a.collectionDate);
  });

  // Chart data
  const statusData = [
    { name: 'Collected', value: stats.collectedCount || 0, color: '#10b981' },
    { name: 'Pending', value: stats.pendingCount || 0, color: '#f59e0b' },
    { name: 'Contacted', value: stats.contactedCount || 0, color: '#3b82f6' },
    { name: 'Failed', value: stats.failedCount || 0, color: '#ef4444' }
  ].filter(item => item.value > 0);

  const dpdRangeData = stats.dpdRanges ? [
    { range: '0-15 days', count: stats.dpdRanges['0-15'], color: '#10b981' },
    { range: '16-30 days', count: stats.dpdRanges['16-30'], color: '#f59e0b' },
    { range: '31-60 days', count: stats.dpdRanges['31-60'], color: '#f97316' },
    { range: '60+ days', count: stats.dpdRanges['60+'], color: '#ef4444' }
  ] : [];

  const CustomTooltip = ({ active, payload }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white px-4 py-2 rounded-lg shadow-lg border border-gray-200">
          <p className="font-semibold text-slate-900">{payload[0].name}</p>
          <p className="text-sm text-slate-600">{payload[0].value} customers</p>
        </div>
      );
    }
    return null;
  };

  const CustomLineTooltip = ({ active, payload, label }) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-white px-4 py-3 rounded-lg shadow-lg border border-gray-200">
          <p className="font-semibold text-slate-900 mb-2">{formatDate(label)}</p>
          {payload.map((entry, index) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {entry.name}: {formatCurrency(entry.value)}
            </p>
          ))}
        </div>
      );
    }
    return null;
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-4 border-blue-600 border-t-transparent mx-auto mb-4"></div>
          <p className="text-slate-600 font-medium">Loading employee details...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50 p-6">
      {/* Celebration Popup */}
      {showCelebration && celebrationData && (
        <div className="fixed inset-0 z-50 flex items-center justify-center pointer-events-none">
          <div className="celebration-popup bg-gradient-to-r from-green-500 to-emerald-600 text-white rounded-2xl shadow-2xl p-8 max-w-md mx-4 pointer-events-auto transform">
            <div className="text-center space-y-4">
              <div className="relative">
                <CheckCircle className="w-20 h-20 mx-auto celebration-icon" />
                <div className="absolute inset-0 flex items-center justify-center">
                  <div className="w-24 h-24 bg-green-400 rounded-full animate-ping opacity-20"></div>
                </div>
              </div>
              <div className="space-y-2">
                <h3 className="text-2xl font-bold">Collection Success! 🎉</h3>
                <p className="text-green-100 text-lg font-semibold">{celebrationData.Customer_Name}</p>
                <p className="text-3xl font-bold">{formatCurrency(celebrationData.Collecting_Money || 0)}</p>
                <p className="text-sm text-green-100">collected successfully</p>
              </div>
              <button
                onClick={() => setShowCelebration(false)}
                className="mt-4 px-6 py-2 bg-white text-green-600 rounded-lg font-semibold hover:bg-green-50 transition-colors"
              >
                Awesome!
              </button>
            </div>
          </div>
        </div>
      )}

      <style>{`
        @keyframes bounce-in {
          0% { transform: scale(0) translateY(-100px); opacity: 0; }
          50% { transform: scale(1.1); }
          100% { transform: scale(1) translateY(0); opacity: 1; }
        }
        @keyframes scale-in {
          0% { transform: scale(0) rotate(-180deg); }
          50% { transform: scale(1.2) rotate(10deg); }
          100% { transform: scale(1) rotate(0deg); }
        }
        .celebration-popup { animation: bounce-in 0.6s cubic-bezier(0.68, -0.55, 0.265, 1.55); }
        .celebration-icon { animation: scale-in 0.8s ease-out; }
        @keyframes row-highlight {
          0%, 100% { background-color: rgba(16, 185, 129, 0.1); }
          50% { background-color: rgba(16, 185, 129, 0.2); }
        }
      `}</style>

      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header with Back Button and Date Picker */}
        <div className="flex items-center justify-between">
          <button
            onClick={() => onBack ? onBack() : navigate('/dashboard/dpd-collection')}
            className="flex items-center gap-2 text-slate-600 hover:text-slate-900 transition-colors group"
          >
            <ArrowLeft className="w-5 h-5 group-hover:-translate-x-1 transition-transform" />
            <span className="font-medium">Back to Collections</span>
          </button>

          {/* Date Filter */}
          <div className="flex items-center gap-3 bg-white rounded-xl shadow-sm border border-gray-200 px-4 py-2">
            <Calendar className="w-5 h-5 text-blue-600" />
            <div className="flex items-center gap-2">
              <label className="text-sm font-medium text-slate-700">View Date:</label>
              <input
                type="date"
                value={selectedDate}
                onChange={(e) => handleDateChange(e.target.value)}
                className="text-sm font-semibold text-slate-900 border-0 focus:outline-none focus:ring-2 focus:ring-blue-500 rounded-lg px-2 py-1 cursor-pointer"
              />
            </div>
          </div>
        </div>

        {/* Employee Info Card */}
        <div className="bg-gradient-to-r from-blue-600 to-cyan-600 rounded-2xl shadow-xl p-8 text-white">
          <div className="flex items-start justify-between">
            <div className="flex items-center gap-6">
              <div className="w-20 h-20 rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center border-2 border-white/30">
                <span className="text-3xl font-bold text-white">
                  {employeeData?.name?.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2) || 'NA'}
                </span>
              </div>
              <div>
                <h1 className="text-3xl font-bold mb-2">{employeeData?.name || 'Employee Name'}</h1>
                <div className="flex items-center gap-6 text-blue-100">
                  {employeeData?.email && (
                    <div className="flex items-center gap-2">
                      <Mail className="w-4 h-4" />
                      <span className="text-sm">{employeeData.email}</span>
                    </div>
                  )}
                  {employeeData?.phone && (
                    <div className="flex items-center gap-2">
                      <Phone className="w-4 h-4" />
                      <span className="text-sm">{employeeData.phone}</span>
                    </div>
                  )}
                </div>
              </div>
            </div>
            <div className="bg-white/20 backdrop-blur-sm rounded-xl px-6 py-4 border border-white/30">
              <div className="text-center">
                <Award className="w-8 h-8 mx-auto mb-2" />
                <p className="text-sm font-medium text-blue-100">Performance</p>
                <p className="text-2xl font-bold">{stats.performancePercentage || 0}%</p>
              </div>
            </div>
          </div>

          {/* Showing selected date */}
          <div className="mt-6 pt-6 border-t border-white/20">
            <div className="flex items-center gap-2 text-blue-100">
              <Calendar className="w-4 h-4" />
              <span className="text-sm font-medium">
                Showing data for: <span className="font-bold text-white">{formatDate(selectedDate)}</span>
              </span>
            </div>
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          <StatCard icon={Target} label="Total Customers" value={stats.totalDPDCount || 0} color="text-blue-700" bgColor="bg-blue-50" />
          <StatCard
            icon={CheckCircle}
            label="Collection Rate"
            value={`${stats.collectionRate || 0}%`}
            subValue={`${stats.collectedCount || 0} of ${stats.totalDPDCount || 0} collected`}
            color="text-green-700"
            bgColor="bg-green-50"
          />
          <StatCard icon={TrendingUp} label="Total Outstanding" value={formatCurrency(stats.totalOutstanding || 0)} color="text-red-700" bgColor="bg-red-50" />
          <StatCard icon={TrendingDown} label="Total Collected" value={formatCurrency(stats.totalCollected || 0)} subValue="Actually received" color="text-emerald-700" bgColor="bg-emerald-50" />
          <StatCard icon={Wallet} label="Total Committed" value={formatCurrency(stats.totalCommitted || 0)} subValue="Promised but pending" color="text-amber-700" bgColor="bg-amber-50" />
          <StatCard
            icon={PiggyBank}
            label="Commitment Rate"
            value={`${stats.commitmentRate || 0}%`}
            subValue={`${formatCurrency(stats.totalPipeline || 0)} in pipeline`}
            color="text-purple-700"
            bgColor="bg-purple-50"
          />
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Status Distribution */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-xl font-bold text-slate-900">Status Distribution</h2>
              <div className="px-3 py-1 bg-blue-50 rounded-lg">
                <span className="text-sm font-semibold text-blue-700">{stats.totalDPDCount || 0} Total</span>
              </div>
            </div>
            {statusData.length > 0 ? (
              <ResponsiveContainer width="100%" height={320}>
                <PieChart>
                  <Pie
                    data={statusData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name}: ${(percent * 100).toFixed(0)}%`}
                    outerRadius={100}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {statusData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip content={<CustomTooltip />} />
                </PieChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-80 flex items-center justify-center text-slate-400">
                <p>No data available for {formatDate(selectedDate)}</p>
              </div>
            )}
          </div>

          {/* DPD Range Distribution */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-6">DPD Range Distribution</h2>
            {dpdRangeData.length > 0 ? (
              <ResponsiveContainer width="100%" height={320}>
                <BarChart data={dpdRangeData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis dataKey="range" tick={{ fontSize: 12 }} />
                  <YAxis />
                  <Tooltip content={<CustomTooltip />} />
                  <Bar dataKey="count" radius={[8, 8, 0, 0]}>
                    {dpdRangeData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-80 flex items-center justify-center text-slate-400">
                <p>No data available for {formatDate(selectedDate)}</p>
              </div>
            )}
          </div>

          {/* Daily Collections Trend */}
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 lg:col-span-2">
            <h2 className="text-xl font-bold text-slate-900 mb-6">Daily Collections Trend</h2>
            {stats.dailyData && stats.dailyData.length > 0 ? (
              <ResponsiveContainer width="100%" height={320}>
                <LineChart data={stats.dailyData || []}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12 }}
                    tickFormatter={(date) => new Date(date).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                  />
                  <YAxis tickFormatter={(value) => `₹${(value/1000).toFixed(0)}k`} />
                  <Tooltip content={<CustomLineTooltip />} />
                  <Legend />
                  <Line type="monotone" dataKey="collected" stroke="#10b981" name="Collected" strokeWidth={3} dot={{ fill: '#10b981', r: 4 }} activeDot={{ r: 6 }} />
                  <Line type="monotone" dataKey="committed" stroke="#f59e0b" name="Committed" strokeWidth={3} dot={{ fill: '#f59e0b', r: 4 }} activeDot={{ r: 6 }} />
                  <Line type="monotone" dataKey="outstanding" stroke="#ef4444" name="Outstanding" strokeWidth={3} dot={{ fill: '#ef4444', r: 4 }} activeDot={{ r: 6 }} />
                </LineChart>
              </ResponsiveContainer>
            ) : (
              <div className="h-80 flex items-center justify-center text-slate-400">
                <p>No trend data available</p>
              </div>
            )}
          </div>
        </div>

        {/* Detailed Customer Table */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="bg-gradient-to-r from-slate-50 to-blue-50 px-6 py-5 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-xl font-bold text-slate-900">Customer Details</h2>
                <p className="text-sm text-slate-600 mt-1">
                  Data for {formatDate(selectedDate)} (Collected entries shown first)
                </p>
              </div>
              <div className="px-4 py-2 bg-white rounded-lg border border-gray-200">
                <span className="text-sm font-semibold text-slate-900">{flattenedEntries.length} Customers</span>
              </div>
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-slate-50 border-b border-gray-200">
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">#</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Customer</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Location</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Contact</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Outstanding</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Collecting</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Balance</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">DPD</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Status</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Remarks</th>
                  <th className="px-6 py-4 text-left text-xs font-bold text-slate-700 uppercase tracking-wider">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {flattenedEntries.map((entry, index) => {
                  const outstanding = parseFloat(entry.Sum_Of_Total_Outstanding) || 0;
                  const collecting = parseFloat(entry.Collecting_Money) || 0;
                  const balance = outstanding - collecting;
                  
                  return (
                    <tr
                      key={index}
                      className={`transition-colors ${
                        entry.Status === 'Collected'
                          ? 'bg-green-50/40 hover:bg-green-50/60 border-l-4 border-green-500'
                          : 'hover:bg-blue-50/50'
                      }`}
                    >
                      <td className="px-6 py-4 text-sm font-semibold text-slate-900">{index + 1}</td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          {entry.Status === 'Collected' && <CheckCircle className="w-4 h-4 text-green-600 flex-shrink-0" />}
                          <p className="text-sm font-semibold text-slate-900">{entry.Customer_Name}</p>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-start gap-2">
                          <MapPin className="w-4 h-4 text-slate-400 mt-0.5 flex-shrink-0" />
                          <div>
                            <p className="text-sm font-medium text-slate-900">{entry.City}</p>
                            <p className="text-xs text-slate-500">{entry.State}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Phone className="w-4 h-4 text-slate-400" />
                          <span className="text-sm text-slate-900">{entry.Contact_No}</span>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-bold text-red-700">
                          {formatCurrency(outstanding)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`text-sm font-bold ${entry.Status === 'Collected' ? 'text-emerald-700' : 'text-amber-700'}`}>
                          {formatCurrency(collecting)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        {balance === 0 ? (
                          <div className="flex items-center gap-1.5">
                            <CheckCircle className="w-4 h-4 text-green-600" />
                            <span className="text-sm font-semibold text-green-700">Cleared</span>
                          </div>
                        ) : balance > 0 ? (
                          <div>
                            <span className="text-sm font-bold text-orange-700">
                              {formatCurrency(balance)}
                            </span>
                            <p className="text-xs text-orange-600 mt-0.5">Remaining</p>
                          </div>
                        ) : (
                          <div>
                            <span className="text-sm font-bold text-blue-700">
                              {formatCurrency(Math.abs(balance))}
                            </span>
                            <p className="text-xs text-blue-600 mt-0.5">Extra Paid</p>
                          </div>
                        )}
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold ${
                          entry.Max_of_DPD > 30 ? 'bg-red-100 text-red-700' :
                          entry.Max_of_DPD > 15 ? 'bg-orange-100 text-orange-700' :
                          'bg-green-100 text-green-700'
                        }`}>
                          <Clock className="w-3.5 h-3.5" />
                          {entry.Max_of_DPD} days
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className={`inline-flex items-center px-3 py-1.5 rounded-lg text-xs font-bold ${
                          entry.Status === 'Collected' ? 'bg-green-100 text-green-700' :
                          entry.Status === 'Contacted' ? 'bg-blue-100 text-blue-700' :
                          entry.Status === 'Failed' ? 'bg-red-100 text-red-700' :
                          'bg-yellow-100 text-yellow-700'
                        }`}>
                          {entry.Status}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <p className="text-sm text-slate-700 max-w-xs">
                          {entry.Remarks || <span className="text-slate-400 italic">No remarks</span>}
                        </p>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-slate-400" />
                          <span className="text-sm text-slate-900">{formatDate(entry.collectionDate)}</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}