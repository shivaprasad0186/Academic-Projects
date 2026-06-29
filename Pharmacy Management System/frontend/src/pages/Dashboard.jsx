import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { Link } from 'react-router-dom';
import {
  Pill,
  AlertTriangle,
  CalendarOff,
  Coins,
  TrendingUp,
  Users,
  AlertCircle,
  ShieldCheck,
  ChevronRight,
  TrendingDown
} from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

const Dashboard = () => {
  const { user } = useAuth();
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [expirySummary, setExpirySummary] = useState({ expired: [], within30: [], within60: [], within90: [] });
  const [lowStockList, setLowStockList] = useState([]);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      // Fetch stats
      const statsRes = await api.get('/reports/dashboard');
      setStats(statsRes.data);

      // Fetch expiry statuses
      const expiryRes = await api.get('/medicines/expiry');
      setExpirySummary(expiryRes.data);

      // Fetch low stock items
      const lowStockRes = await api.get('/medicines/low-stock');
      setLowStockList(lowStockRes.data);
    } catch (error) {
      console.error('Failed to fetch dashboard data', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !stats) {
    return (
      <div className="flex items-center justify-center min-h-[60vh]">
        <div className="flex flex-col items-center gap-2">
          <div className="w-10 h-10 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-semibold text-slate-500">Loading Dashboard Metrics...</p>
        </div>
      </div>
    );
  }

  // Destructure cards for easy display
  const { cards, salesTrend, topSelling, stockStatus, categoryDistribution } = stats;

  // Pie chart config
  const stockData = [
    { name: 'Good Stock', value: stockStatus.goodStock, color: '#0d9488' }, // Teal 600
    { name: 'Low Stock', value: stockStatus.lowStock, color: '#f59e0b' },   // Amber 500
    { name: 'Out of Stock', value: stockStatus.outOfStock, color: '#ef4444' } // Red 500
  ].filter(item => item.value > 0);

  // Format currency
  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 0 }).format(val);
  };

  const statCardsData = [
    {
      title: "Today's Sales",
      value: formatCurrency(cards.todaySales),
      icon: TrendingUp,
      color: "from-emerald-500 to-teal-500",
      description: "Sales collected today"
    },
    {
      title: "Monthly Revenue",
      value: formatCurrency(cards.monthlyRevenue),
      icon: Coins,
      color: "from-teal-600 to-cyan-500",
      description: "Current billing month"
    },
    {
      title: "Total Medicines",
      value: cards.totalMedicines,
      icon: Pill,
      color: "from-blue-500 to-indigo-500",
      description: `${cards.availableStock} total units in stock`
    },
    {
      title: "Expired Products",
      value: cards.expiredMedicines,
      icon: CalendarOff,
      color: "from-rose-500 to-red-500",
      description: "Immediate removal required",
      alert: cards.expiredMedicines > 0,
      link: "/expiry"
    },
    {
      title: "Expiring Soon",
      value: cards.nearExpiryMedicines,
      icon: AlertTriangle,
      color: "from-amber-500 to-orange-500",
      description: "Expiring within 90 days",
      alert: cards.nearExpiryMedicines > 0,
      link: "/expiry"
    },
    {
      title: "Total Suppliers",
      value: cards.totalSuppliers,
      icon: Users,
      color: "from-purple-500 to-violet-500",
      description: "Registered distribution partners"
    }
  ];

  return (
    <div className="space-y-6">
      {/* Welcome banner */}
      <div className="bg-gradient-to-r from-teal-800 to-cyan-700 dark:from-slate-900 dark:to-slate-800 rounded-3xl p-6 text-white shadow-xl shadow-teal-900/10 relative overflow-hidden">
        <div className="absolute right-0 top-0 w-64 h-64 bg-white/5 rounded-full blur-2xl -mr-16 -mt-16" />
        <div className="relative z-10 space-y-1">
          <h2 className="text-2xl font-black">Welcome back, {user?.name}!</h2>
          <p className="text-teal-100/80 text-sm">
            Here's the summary of pharmacy inventory status, sales metrics, and expiry alerts for today.
          </p>
        </div>
      </div>

      {/* Stats Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {statCardsData.map((card, idx) => {
          const Icon = card.icon;
          const cardContent = (
            <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800/80 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all duration-200 flex items-center justify-between">
              <div className="space-y-2">
                <span className="text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                  {card.title}
                </span>
                <h3 className="text-2xl font-black text-slate-800 dark:text-white">
                  {card.value}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-1">
                  {card.alert && <AlertCircle className="w-3.5 h-3.5 text-rose-500 inline" />}
                  <span>{card.description}</span>
                </p>
              </div>
              <div className={`flex items-center justify-center w-12 h-12 rounded-2xl bg-gradient-to-tr ${card.color} text-white shadow-lg shadow-teal-500/5`}>
                <Icon className="w-5 h-5" />
              </div>
            </div>
          );

          if (card.link) {
            return (
              <Link key={idx} to={card.link} className="block transition-transform hover:scale-[1.01]">
                {cardContent}
              </Link>
            );
          }
          return <div key={idx}>{cardContent}</div>;
        })}
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Sales trend */}
        <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-850 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-extrabold text-slate-800 dark:text-white">Monthly Sales Trend</h3>
              <p className="text-xs text-slate-400">Total invoice revenue generated over past 6 months</p>
            </div>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesTrend} margin={{ top: 10, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorRevenue" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#14b8a6" stopOpacity={0.2}/>
                    <stop offset="95%" stopColor="#14b8a6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" className="dark:hidden" />
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#334155" className="hidden dark:block" />
                <XAxis dataKey="month" stroke="#94a3b8" fontSize={11} tickLine={false} />
                <YAxis stroke="#94a3b8" fontSize={11} tickLine={false} />
                <Tooltip formatter={(value) => formatCurrency(value)} />
                <Area type="monotone" dataKey="revenue" stroke="#14b8a6" strokeWidth={3} fillOpacity={1} fill="url(#colorRevenue)" name="Revenue" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Stock Status Pie Chart */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-850 rounded-3xl p-6 shadow-sm flex flex-col justify-between space-y-4">
          <div>
            <h3 className="font-extrabold text-slate-800 dark:text-white">Stock Status Overview</h3>
            <p className="text-xs text-slate-400">Proportion of safe, low, and out-of-stock items</p>
          </div>

          <div className="h-56 relative flex items-center justify-center">
            {stockData.length === 0 ? (
              <div className="text-center text-slate-400 dark:text-slate-500 text-xs">No stock data available</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={stockData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={3}
                    dataKey="value"
                  >
                    {stockData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value) => `${value} medicines`} />
                </PieChart>
              </ResponsiveContainer>
            )}
          </div>

          <div className="flex justify-around items-center text-xs font-semibold pt-2 border-t border-slate-50 dark:border-slate-800">
            {stockData.map((item, idx) => (
              <div key={idx} className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full" style={{ backgroundColor: item.color }} />
                <span className="text-slate-650 dark:text-slate-350">{item.name} ({item.value})</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Grid: Top Sellers, Low Stock alert lists */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Top selling medicines */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-850 rounded-3xl p-6 shadow-sm space-y-4">
          <div>
            <h3 className="font-extrabold text-slate-800 dark:text-white">Top Selling Medicines</h3>
            <p className="text-xs text-slate-400">Highest sales volume products</p>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {topSelling.length === 0 ? (
              <p className="text-sm text-slate-400 py-6 text-center">No sales records found</p>
            ) : (
              topSelling.map((med, idx) => (
                <div key={idx} className="flex items-center justify-between py-3">
                  <div className="flex items-center gap-3">
                    <div className="flex items-center justify-center w-8 h-8 rounded-lg bg-teal-50 dark:bg-teal-950/40 text-teal-600 dark:text-teal-400 font-bold text-xs">
                      #{idx + 1}
                    </div>
                    <div>
                      <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200">{med.medicine_name}</h4>
                      <p className="text-xs text-slate-400">Sold: {med.quantity_sold} units</p>
                    </div>
                  </div>
                  <span className="text-sm font-extrabold text-slate-800 dark:text-white">
                    {formatCurrency(med.total_sales)}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Low Stock Alerts and Expiries summary */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-850 rounded-3xl p-6 shadow-sm space-y-4">
          <div className="flex justify-between items-center">
            <div>
              <h3 className="font-extrabold text-slate-800 dark:text-white">Inventory Critical Alerts</h3>
              <p className="text-xs text-slate-400">Stock shortages requiring urgent restock</p>
            </div>
            <Link to="/inventory" className="text-xs font-bold text-teal-600 dark:text-teal-400 flex items-center hover:underline">
              <span>View All</span>
              <ChevronRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          <div className="max-h-60 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800 pr-1">
            {lowStockList.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-12 text-slate-400 dark:text-slate-500">
                <ShieldCheck className="w-10 h-10 text-emerald-500 stroke-[1.5] mb-2" />
                <p className="text-xs">All inventory items are above safety margins</p>
              </div>
            ) : (
              lowStockList.map((med) => (
                <div key={med.id} className="flex items-center justify-between py-3">
                  <div>
                    <h4 className="text-sm font-bold text-slate-850 dark:text-slate-200">{med.name}</h4>
                    <p className="text-[11px] text-slate-400">
                      Batch: {med.batch_no} | Category: {med.category}
                    </p>
                  </div>
                  <div className="text-right">
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold ${
                      med.quantity === 0
                        ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-450 border border-rose-200/20'
                        : 'bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-450 border border-amber-200/20'
                    }`}>
                      {med.quantity === 0 ? 'Out of Stock' : `${med.quantity} Units Left`}
                    </span>
                    <p className="text-[10px] text-slate-400 mt-0.5">Reorder at: {med.reorder_level}</p>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
