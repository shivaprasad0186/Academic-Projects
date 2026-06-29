import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { 
  CalendarOff, 
  AlertOctagon, 
  AlertTriangle, 
  CalendarCheck,
  ShieldCheck,
  Trash2
} from 'lucide-react';

const ExpiryManagement = () => {
  const [expiryData, setExpiryData] = useState({ expired: [], within30: [], within60: [], within90: [] });
  const [loading, setLoading] = useState(true);
  const [activeFilter, setActiveFilter] = useState('all');

  useEffect(() => {
    fetchExpiryDetails();
  }, []);

  const fetchExpiryDetails = async () => {
    try {
      setLoading(true);
      const res = await api.get('/medicines/expiry');
      setExpiryData(res.data);
    } catch (err) {
      console.error('Failed to load expiry details', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  const { expired, within30, within60, within90 } = expiryData;

  // Filter selection helper
  const getFilteredItems = () => {
    if (activeFilter === 'expired') return expired;
    if (activeFilter === '30') return within30;
    if (activeFilter === '60') return within60;
    if (activeFilter === '90') return within90;
    return [...expired, ...within30, ...within60, ...within90];
  };

  const currentList = getFilteredItems();

  const getAlertStyle = (status) => {
    switch(status) {
      case 'expired':
        return 'bg-rose-50 dark:bg-rose-950/20 text-rose-800 dark:text-rose-450 border-rose-200/30';
      case 'expiring_30':
        return 'bg-orange-50 dark:bg-orange-950/20 text-orange-850 dark:text-orange-400 border-orange-200/30';
      case 'expiring_60':
        return 'bg-amber-50 dark:bg-amber-950/20 text-amber-850 dark:text-amber-400 border-amber-200/30';
      case 'expiring_90':
        return 'bg-yellow-50/50 dark:bg-yellow-950/10 text-yellow-800 dark:text-yellow-400 border-yellow-250/20';
      default:
        return 'bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200';
    }
  };

  const getAlertBadge = (status) => {
    switch(status) {
      case 'expired':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-rose-600 text-white">Expired</span>;
      case 'expiring_30':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-orange-500 text-white">Expiring &lt; 30 Days</span>;
      case 'expiring_60':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-amber-500 text-white">Expiring &lt; 60 Days</span>;
      case 'expiring_90':
        return <span className="px-2 py-0.5 rounded text-[11px] font-bold bg-yellow-500 text-slate-900">Expiring &lt; 90 Days</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-black text-slate-800 dark:text-white">Medicine Expiry Management</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Identify and flag expired batches before they reach billing counters.</p>
      </div>

      {/* Grid: Expiry summary cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Expired */}
        <button
          onClick={() => setActiveFilter('expired')}
          className={`text-left p-5 border rounded-3xl transition-all shadow-sm ${
            activeFilter === 'expired'
              ? 'ring-2 ring-rose-500 bg-rose-50/20 dark:bg-rose-950/10 border-rose-300 dark:border-rose-800'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50/50'
          }`}
        >
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">Expired</span>
            <AlertOctagon className="w-5 h-5 text-rose-550" />
          </div>
          <h3 className="text-2xl font-black text-slate-800 dark:text-white">{expired.length}</h3>
          <p className="text-[11px] text-slate-400 mt-1">Requires immediate disposal</p>
        </button>

        {/* 30 Days */}
        <button
          onClick={() => setActiveFilter('30')}
          className={`text-left p-5 border rounded-3xl transition-all shadow-sm ${
            activeFilter === '30'
              ? 'ring-2 ring-orange-500 bg-orange-50/20 dark:bg-orange-950/10 border-orange-300 dark:border-orange-850'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50/50'
          }`}
        >
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">&lt; 30 Days</span>
            <AlertTriangle className="w-5 h-5 text-orange-550" />
          </div>
          <h3 className="text-2xl font-black text-slate-800 dark:text-white">{within30.length}</h3>
          <p className="text-[11px] text-slate-400 mt-1">Fast expiry watch list</p>
        </button>

        {/* 60 Days */}
        <button
          onClick={() => setActiveFilter('60')}
          className={`text-left p-5 border rounded-3xl transition-all shadow-sm ${
            activeFilter === '60'
              ? 'ring-2 ring-amber-500 bg-amber-50/20 dark:bg-amber-950/10 border-amber-300 dark:border-amber-850'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50/50'
          }`}
        >
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">&lt; 60 Days</span>
            <AlertTriangle className="w-5 h-5 text-amber-550" />
          </div>
          <h3 className="text-2xl font-black text-slate-800 dark:text-white">{within60.length}</h3>
          <p className="text-[11px] text-slate-400 mt-1">Moderate expiry warning</p>
        </button>

        {/* 90 Days */}
        <button
          onClick={() => setActiveFilter('90')}
          className={`text-left p-5 border rounded-3xl transition-all shadow-sm ${
            activeFilter === '90'
              ? 'ring-2 ring-yellow-500 bg-yellow-50/10 dark:bg-yellow-950/5 border-yellow-350'
              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 hover:bg-slate-50/50'
          }`}
        >
          <div className="flex justify-between items-center mb-3">
            <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">&lt; 90 Days</span>
            <CalendarOff className="w-5 h-5 text-yellow-550" />
          </div>
          <h3 className="text-2xl font-black text-slate-800 dark:text-white">{within90.length}</h3>
          <p className="text-[11px] text-slate-400 mt-1">Monitor stock clearance</p>
        </button>
      </div>

      {/* Detail Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm space-y-4 p-6">
        <div className="flex justify-between items-center">
          <div>
            <h3 className="font-extrabold text-slate-800 dark:text-white">Monitored Expiry Alert Batches</h3>
            <p className="text-xs text-slate-450">Displaying medicines requiring attention.</p>
          </div>
          {activeFilter !== 'all' && (
            <button
              onClick={() => setActiveFilter('all')}
              className="text-xs font-bold text-teal-650 dark:text-teal-400 hover:underline"
            >
              Show All Monitored ({expired.length + within30.length + within60.length + within90.length})
            </button>
          )}
        </div>

        {currentList.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <ShieldCheck className="w-12 h-12 text-emerald-500 stroke-[1.5] mb-2" />
            <p className="text-sm font-semibold">No critical expiry concerns in this category</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  <th className="py-3 px-4">Medicine Details</th>
                  <th className="py-3 px-4">Batch Number</th>
                  <th className="py-3 px-4 text-center">Current Stock</th>
                  <th className="py-3 px-4">Expiry Date</th>
                  <th className="py-3 px-4">Remaining Days</th>
                  <th className="py-3 px-4 text-right">Warning Level</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {currentList.map((med) => {
                  const expiry = new Date(med.expiry_date);
                  const today = new Date();
                  const diffTime = expiry - today;
                  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
                  
                  return (
                    <tr key={med.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-800 dark:text-slate-200">{med.name}</div>
                        <span className="text-xs text-slate-450 dark:text-slate-400 font-medium italic">{med.generic_name}</span>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-500 dark:text-slate-400">{med.batch_no}</td>
                      <td className="py-3.5 px-4 text-center font-bold text-slate-700 dark:text-slate-350">{med.quantity}</td>
                      <td className="py-3.5 px-4 font-semibold text-slate-600 dark:text-slate-300">
                        {new Date(med.expiry_date).toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}
                      </td>
                      <td className="py-3.5 px-4 font-semibold">
                        {diffDays <= 0 ? (
                          <span className="text-rose-600">Expired ({Math.abs(diffDays)} days ago)</span>
                        ) : (
                          <span className="text-slate-600 dark:text-slate-350">{diffDays} days left</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        {getAlertBadge(med.status)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default ExpiryManagement;
