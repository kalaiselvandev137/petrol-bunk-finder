import React, { useEffect, useState } from "react";
import {
  Users, TrendingUp, IndianRupee, Clock, Eye, Phone, MapPin,
  Activity, Calendar, CheckCircle, X, Building2, CreditCard,
  Percent, Target, AlertCircle, TrendingDown, PieChart, BarChart3,
  Award, DollarSign, FileText, UserCheck, AlertTriangle
} from "lucide-react";
import { PieChart as RechartsPie, Pie, Cell, ResponsiveContainer, BarChart, Bar, XAxis, YAxis, Tooltip, Legend } from "recharts";
import { getsalesmanstatsandborrowers } from "../../shared/services/apisalesman/apisalesman";

export default function SalesmanDashboardPage() {
  const [stats, setStats] = useState({
    totalBorrowers: 0,
    activeBorrowers: 0,
    totalApprovedAmount: 0,
    totalActiveAmount: 0
  });
  
  const [recentBorrowers, setRecentBorrowers] = useState([]);
  const [userInfo, setUserInfo] = useState({});
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadDashboard();
  }, []);

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const data = await getsalesmanstatsandborrowers();
      setUserInfo(data?.salesman || {});
      setStats(data?.stats || {
        totalBorrowers: 0,
        activeBorrowers: 0,
        totalApprovedAmount: 0,
        totalActiveAmount: 0
      });
      setRecentBorrowers(data?.recentBorrowers || data?.borrowers || []);
    } catch (err) {
      console.error("Error loading dashboard:", err);
    } finally {
      setLoading(false);
    }
  };

  const formatCurrency = (amount) => {
    if (!amount) return "₹0";
    return new Intl.NumberFormat("en-IN", {
      style: "currency",
      currency: "INR",
      maximumFractionDigits: 0,
    }).format(amount);
  };

  // Chart Data
  const statusData = [
    { name: "Active", value: stats?.activeBorrowers || 0, color: "#059669" },
    { name: "Inactive", value: (stats?.totalBorrowers || 0) - (stats?.activeBorrowers || 0), color: "#dc2626" }
  ];

  const amountData = [{
    name: "Amount",
    Approved: stats?.totalApprovedAmount || 0,
    Active: stats?.totalActiveAmount || 0
  }];

  const utilizationRate = stats?.totalApprovedAmount
    ? ((stats?.totalActiveAmount / stats?.totalApprovedAmount) * 100).toFixed(1)
    : 0;

  const dpdData = recentBorrowers.reduce((acc, b) => {
    if (b.DPD === 0) acc.onTime++;
    else if (b.DPD > 0 && b.DPD <= 30) acc.delayed++;
    else if (b.DPD > 30) acc.critical++;
    return acc;
  }, { onTime: 0, delayed: 0, critical: 0 });

  const dpdChartData = [
    { name: "On Time", value: dpdData.onTime, color: "#059669" },
    { name: "Delayed (1-30)", value: dpdData.delayed, color: "#d97706" },
    { name: "Critical (>30)", value: dpdData.critical, color: "#dc2626" }
  ];

  const avgApprovedAmount = stats?.totalBorrowers 
    ? (stats?.totalApprovedAmount / stats?.totalBorrowers) 
    : 0;
  
  const avgActiveAmount = stats?.activeBorrowers 
    ? (stats?.totalActiveAmount / stats?.activeBorrowers) 
    : 0;

  const portfolioHealth = stats?.activeBorrowers 
    ? ((dpdData.onTime / stats?.activeBorrowers) * 100).toFixed(1)
    : 0;

  const atRiskBorrowers = dpdData.delayed + dpdData.critical;

  const businessTypeData = recentBorrowers.reduce((acc, b) => {
    const type = b.Business_Type || "Unknown";
    acc[type] = (acc[type] || 0) + 1;
    return acc;
  }, {});

  const businessTypeChartData = Object.entries(businessTypeData)
    .map(([name, value], idx) => ({
      name: name.length > 15 ? name.substring(0, 15) + "..." : name,
      value,
      color: ["#2563eb", "#059669", "#d97706", "#dc2626", "#7c3aed", "#db2777"][idx % 6]
    }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 6);

  const roiRanges = recentBorrowers.reduce((acc, b) => {
    const roi = b.ROI_Value || 0;
    if (roi <= 15) acc.low++;
    else if (roi <= 20) acc.medium++;
    else acc.high++;
    return acc;
  }, { low: 0, medium: 0, high: 0 });

  const roiChartData = [
    { name: "Low (≤15%)", value: roiRanges.low, color: "#059669" },
    { name: "Medium (16-20%)", value: roiRanges.medium, color: "#d97706" },
    { name: "High (>20%)", value: roiRanges.high, color: "#dc2626" }
  ];

  const tenureRanges = recentBorrowers.reduce((acc, b) => {
    const tenure = b.Tenure_Value || 0;
    if (tenure <= 30) acc.short++;
    else if (tenure <= 90) acc.medium++;
    else acc.long++;
    return acc;
  }, { short: 0, medium: 0, long: 0 });

  const tenureChartData = [
    { name: "Short (≤30d)", value: tenureRanges.short },
    { name: "Medium (31-90d)", value: tenureRanges.medium },
    { name: "Long (>90d)", value: tenureRanges.long }
  ];

  const amountRanges = recentBorrowers.reduce((acc, b) => {
    const amount = b.Approved_Line_Amount || 0;
    if (amount <= 100000) acc.micro++;
    else if (amount <= 500000) acc.small++;
    else if (amount <= 1000000) acc.medium++;
    else acc.large++;
    return acc;
  }, { micro: 0, small: 0, medium: 0, large: 0 });

  const amountRangeData = [
    { range: "≤1L", count: amountRanges.micro },
    { range: "1-5L", count: amountRanges.small },
    { range: "5-10L", count: amountRanges.medium },
    { range: ">10L", count: amountRanges.large }
  ];

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className="text-gray-600">Loading dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-5">

        {/* Primary Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { label: "Total Borrowers", value: stats?.totalBorrowers || 0, icon: Users, color: "text-blue-600", iconBg: "bg-blue-50" },
            { label: "Active Borrowers", value: stats?.activeBorrowers || 0, icon: TrendingUp, color: "text-emerald-600", iconBg: "bg-emerald-50" },
            { label: "Total Approved", value: formatCurrency(stats?.totalApprovedAmount), icon: IndianRupee, color: "text-purple-600", iconBg: "bg-purple-50" },
            { label: "Active Line", value: formatCurrency(stats?.totalActiveAmount), icon: Clock, color: "text-amber-600", iconBg: "bg-amber-50" },
          ].map((stat, i) => (
            <div key={i} className="bg-white rounded-lg border border-gray-200 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className={`p-2.5 rounded-lg ${stat.iconBg}`}>
                  <stat.icon className={`w-5 h-5 ${stat.color}`} />
                </div>
              </div>
              <p className="text-xs text-gray-500 font-medium mb-1 uppercase tracking-wider">{stat.label}</p>
              <p className={`text-2xl font-bold ${stat.color}`}>{stat.value}</p>
              {stat.label === "Active Line" && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-gray-500">Utilization</span>
                    <span className="text-sm font-bold text-blue-600">{utilizationRate}%</span>
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Secondary Analytics Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-2 bg-blue-50 rounded-lg">
                <Target className="w-4 h-4 text-blue-600" />
              </div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Avg Approved</p>
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(avgApprovedAmount)}</p>
            <p className="text-xs text-gray-400 mt-1">Per borrower</p>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-2 bg-emerald-50 rounded-lg">
                <DollarSign className="w-4 h-4 text-emerald-600" />
              </div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Avg Active</p>
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatCurrency(avgActiveAmount)}</p>
            <p className="text-xs text-gray-400 mt-1">Per active borrower</p>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-2 bg-green-50 rounded-lg">
                <Award className="w-4 h-4 text-green-600" />
              </div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">Portfolio Health</p>
            </div>
            <p className="text-2xl font-bold text-gray-900">{portfolioHealth}%</p>
            <p className="text-xs text-gray-400 mt-1">On-time payments</p>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-2 bg-red-50 rounded-lg">
                <AlertTriangle className="w-4 h-4 text-red-600" />
              </div>
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wider">At Risk</p>
            </div>
            <p className="text-2xl font-bold text-gray-900">{atRiskBorrowers}</p>
            <p className="text-xs text-gray-400 mt-1">Delayed borrowers</p>
          </div>
        </div>

        {/* Charts Section - Row 1 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-4 h-4 text-gray-700" />
              <h3 className="font-semibold text-gray-900 text-sm">Borrower Status</h3>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <RechartsPie>
                <Pie data={statusData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} dataKey="value">
                  {statusData.map((e, i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip />
              </RechartsPie>
            </ResponsiveContainer>
            <div className="flex justify-center gap-4 mt-4 text-xs">
              {statusData.map((e, i) => (
                <div key={i} className="flex items-center gap-1.5">
                  <div className="w-2.5 h-2.5 rounded-full" style={{backgroundColor: e.color}}></div>
                  <span className="text-gray-600">{e.name}: <span className="font-semibold text-gray-900">{e.value}</span></span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <div className="flex items-center gap-2 mb-4">
              <IndianRupee className="w-4 h-4 text-gray-700" />
              <h3 className="font-semibold text-gray-900 text-sm">Amount Overview</h3>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={amountData}>
                <XAxis dataKey="name" tick={{fontSize: 11}} />
                <YAxis tick={{fontSize: 11}} tickFormatter={(v) => `₹${(v/100000).toFixed(0)}L`} />
                <Tooltip formatter={(v) => formatCurrency(v)} contentStyle={{fontSize: 12}} />
                <Bar dataKey="Approved" fill="#7c3aed" radius={[6,6,0,0]} />
                <Bar dataKey="Active" fill="#d97706" radius={[6,6,0,0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="flex justify-center gap-4 mt-4 text-xs">
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-purple-600"></div>
                <span className="text-gray-600 font-medium">Approved</span>
              </div>
              <div className="flex items-center gap-1.5">
                <div className="w-2.5 h-2.5 rounded-full bg-amber-600"></div>
                <span className="text-gray-600 font-medium">Active</span>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <div className="flex items-center gap-2 mb-4">
              <AlertCircle className="w-4 h-4 text-gray-700" />
              <h3 className="font-semibold text-gray-900 text-sm">DPD Analysis</h3>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <RechartsPie>
                <Pie data={dpdChartData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} dataKey="value">
                  {dpdChartData.map((e,i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip />
              </RechartsPie>
            </ResponsiveContainer>
            <div className="mt-4 space-y-1.5 text-xs">
              {dpdChartData.map((e,i) => (
                <div key={i} className="flex justify-between items-center">
                  <span className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{backgroundColor: e.color}}></div>
                    <span className="text-gray-600">{e.name}</span>
                  </span>
                  <span className="font-semibold text-gray-900">{e.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Charts Section - Row 2 */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <div className="flex items-center gap-2 mb-4">
              <Building2 className="w-4 h-4 text-gray-700" />
              <h3 className="font-semibold text-gray-900 text-sm">Business Types</h3>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <RechartsPie>
                <Pie data={businessTypeChartData} cx="50%" cy="50%" innerRadius={45} outerRadius={75} dataKey="value" label={(entry) => entry.value}>
                  {businessTypeChartData.map((e,i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip />
              </RechartsPie>
            </ResponsiveContainer>
            <div className="mt-4 space-y-1.5 text-xs max-h-20 overflow-y-auto">
              {businessTypeChartData.map((e,i) => (
                <div key={i} className="flex justify-between items-center">
                  <span className="flex items-center gap-1.5">
                    <div className="w-2 h-2 rounded-full" style={{backgroundColor: e.color}}></div>
                    <span className="text-gray-600">{e.name}</span>
                  </span>
                  <span className="font-semibold text-gray-900">{e.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <div className="flex items-center gap-2 mb-4">
              <Percent className="w-4 h-4 text-gray-700" />
              <h3 className="font-semibold text-gray-900 text-sm">Interest Rate Distribution</h3>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <RechartsPie>
                <Pie data={roiChartData} cx="50%" cy="50%" innerRadius={55} outerRadius={80} dataKey="value">
                  {roiChartData.map((e,i) => <Cell key={i} fill={e.color} />)}
                </Pie>
                <Tooltip />
              </RechartsPie>
            </ResponsiveContainer>
            <div className="mt-4 space-y-1.5 text-xs">
              {roiChartData.map((e,i) => (
                <div key={i} className="flex justify-between items-center">
                  <span className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{backgroundColor: e.color}}></div>
                    <span className="text-gray-600">{e.name}</span>
                  </span>
                  <span className="font-semibold text-gray-900">{e.value}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-5">
            <div className="flex items-center gap-2 mb-4">
              <CreditCard className="w-4 h-4 text-gray-700" />
              <h3 className="font-semibold text-gray-900 text-sm">Loan Size Distribution</h3>
            </div>
            <ResponsiveContainer width="100%" height={200}>
              <BarChart data={amountRangeData}>
                <XAxis dataKey="range" tick={{fontSize: 11}} />
                <YAxis tick={{fontSize: 11}} />
                <Tooltip contentStyle={{fontSize: 12}} />
                <Bar dataKey="count" fill="#7c3aed" radius={[6,6,0,0]} />
              </BarChart>
            </ResponsiveContainer>
            <div className="mt-4 grid grid-cols-2 gap-2 text-xs">
              {amountRangeData.map((e,i) => (
                <div key={i} className="bg-gray-50 border border-gray-100 p-2 rounded text-center">
                  <p className="text-gray-500 font-medium mb-0.5">{e.range}</p>
                  <p className="text-lg font-bold text-gray-900">{e.count}</p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Tenure Analysis */}
        <div className="bg-white rounded-lg border border-gray-200 p-5">
          <div className="flex items-center gap-2 mb-4">
            <Calendar className="w-4 h-4 text-gray-700" />
            <h3 className="font-semibold text-gray-900 text-sm">Tenure Analysis</h3>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {tenureChartData.map((item, i) => (
              <div key={i} className="bg-gray-50 border border-gray-200 rounded-lg p-5 text-center">
                <p className="text-xs text-gray-500 font-medium uppercase tracking-wider mb-2">{item.name}</p>
                <p className="text-3xl font-bold text-gray-900">{item.value}</p>
                <p className="text-xs text-gray-400 mt-1">Borrowers</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}