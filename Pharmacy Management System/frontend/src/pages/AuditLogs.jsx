import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { History, ShieldAlert, Search, ShieldCheck } from 'lucide-react';

const AuditLogs = () => {
  const { isAdmin } = useAuth();
  
  const [logs, setLogs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [actionFilter, setActionFilter] = useState('');

  useEffect(() => {
    if (isAdmin) {
      fetchAuditLogs();
    }
  }, [isAdmin]);

  const fetchAuditLogs = async () => {
    try {
      setLoading(true);
      const res = await api.get('/audit-logs');
      setLogs(res.data);
    } catch (err) {
      console.error('Failed to load audit logs', err);
    } finally {
      setLoading(false);
    }
  };

  // Extract unique actions for filtering options
  const getUniqueActions = () => {
    const actions = logs.map(l => l.action);
    return [...new Set(actions)].sort();
  };

  // Filter logs by search query and action
  const filteredLogs = logs.filter(l => {
    const keyword = search.toLowerCase();
    const matchesSearch = 
      (l.user_name && l.user_name.toLowerCase().includes(keyword)) ||
      (l.user_email && l.user_email.toLowerCase().includes(keyword)) ||
      (l.description && l.description.toLowerCase().includes(keyword));
      
    const matchesAction = actionFilter ? l.action === actionFilter : true;
    return matchesSearch && matchesAction;
  });

  if (!isAdmin) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] text-rose-500 gap-2">
        <ShieldAlert className="w-12 h-12" />
        <h3 className="text-lg font-bold">Access Restricted</h3>
        <p className="text-sm text-slate-500">Only system administrators are authorized to inspect audit logs.</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-black text-slate-800 dark:text-white">System Audit Logs</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Security event tracing and records of operations performed by users.</p>
      </div>

      {/* Filter panel */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl p-5 shadow-sm">
        {/* Search */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search logs by user or description..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-205 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 dark:text-white"
          />
        </div>

        {/* Action Filter */}
        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-205 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 dark:text-white"
        >
          <option value="">All Action Types</option>
          {getUniqueActions().map(act => (
            <option key={act} value={act}>{act}</option>
          ))}
        </select>

        <button
          onClick={() => { setSearch(''); setActionFilter(''); }}
          className="px-4 py-2 border rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
        >
          Reset Filters
        </button>
      </div>

      {/* Logs Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm p-6">
        {loading ? (
          <div className="flex justify-center py-20">
            <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="text-center py-20 text-slate-400">
            <ShieldCheck className="w-12 h-12 mx-auto stroke-[1.5] mb-2 text-slate-300" />
            <p className="text-sm font-semibold">No audit event logs found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-450 font-bold uppercase tracking-wider">
                  <th className="py-3 px-4">Event Date</th>
                  <th className="py-3 px-4">Operator Details</th>
                  <th className="py-3 px-4">Action Event</th>
                  <th className="py-3 px-4">Audit Description</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-350">
                {filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20">
                    <td className="py-3 px-4 text-slate-500 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      {log.user_name ? (
                        <div>
                          <div className="font-bold text-slate-800 dark:text-slate-200">{log.user_name}</div>
                          <span className="text-[10px] text-slate-400 truncate">{log.user_email} ({log.user_role})</span>
                        </div>
                      ) : (
                        <span className="text-slate-400 italic">System Auto-triggered</span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <span className={`inline-flex px-2 py-0.5 rounded text-[10px] font-bold ${
                        log.action.includes('DELET') || log.action.includes('ALERT')
                          ? 'bg-rose-50 text-rose-600 border border-rose-100'
                          : log.action.includes('LOGIN')
                          ? 'bg-blue-50 text-blue-600 border border-blue-100'
                          : 'bg-teal-50 text-teal-600 border border-teal-100'
                      }`}>
                        {log.action}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800 dark:text-slate-300 leading-relaxed">
                      {log.description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AuditLogs;
