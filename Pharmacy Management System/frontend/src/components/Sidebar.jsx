import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import {
  LayoutDashboard,
  Pill,
  CalendarOff,
  Users,
  ShoppingCart,
  Receipt,
  BarChart3,
  History,
  LogOut,
  ShieldAlert,
  Settings
} from 'lucide-react';

const Sidebar = ({ isOpen, toggleSidebar }) => {
  const { user, logout, hasRole } = useAuth();
  const location = useLocation();

  const menuItems = [
    {
      name: 'Dashboard',
      path: '/dashboard',
      icon: LayoutDashboard,
      roles: ['admin', 'pharmacist', 'staff']
    },
    {
      name: 'Medicine Inventory',
      path: '/inventory',
      icon: Pill,
      roles: ['admin', 'pharmacist', 'staff']
    },
    {
      name: 'Expiry Management',
      path: '/expiry',
      icon: CalendarOff,
      roles: ['admin', 'pharmacist', 'staff']
    },
    {
      name: 'Supplier Management',
      path: '/suppliers',
      icon: Users,
      roles: ['admin', 'pharmacist', 'staff']
    },
    {
      name: 'Purchase Stock',
      path: '/purchases',
      icon: ShoppingCart,
      roles: ['admin', 'pharmacist', 'staff']
    },
    {
      name: 'Sales & Billing',
      path: '/sales',
      icon: Receipt,
      roles: ['admin', 'pharmacist']
    },
    {
      name: 'Reports & Analytics',
      path: '/reports',
      icon: BarChart3,
      roles: ['admin', 'pharmacist', 'staff']
    },
    {
      name: 'Audit Logs',
      path: '/audit-logs',
      icon: History,
      roles: ['admin']
    }
  ];

  const activeClass = "bg-teal-600 text-white shadow-lg shadow-teal-600/30";
  const inactiveClass = "text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white";

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && (
        <div 
          onClick={toggleSidebar}
          className="fixed inset-0 z-40 bg-slate-950/40 backdrop-blur-sm lg:hidden"
        />
      )}

      {/* Sidebar Container */}
      <aside 
        className={`fixed inset-y-0 left-0 z-50 flex flex-col w-64 bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 transition-transform duration-300 transform lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Logo Section */}
        <div className="flex items-center gap-3 px-6 py-5 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-gradient-to-tr from-teal-500 to-cyan-400 text-white shadow-md shadow-teal-500/20">
            <Pill className="w-5 h-5 animate-pulse-subtle" />
          </div>
          <div>
            <h1 className="text-base font-extrabold bg-gradient-to-r from-teal-600 to-cyan-500 bg-clip-text text-transparent dark:from-teal-400 dark:to-cyan-400">
              Pharmacy System
            </h1>
            <span className="text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
              Management v1.0
            </span>
          </div>
        </div>

        {/* User Card */}
        <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/20">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-9 h-9 rounded-full bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-400 font-bold text-sm">
              {user?.name ? user.name.charAt(0) : 'U'}
            </div>
            <div className="overflow-hidden">
              <p className="text-sm font-semibold truncate text-slate-800 dark:text-slate-200">{user?.name}</p>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-xs font-medium bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-400 border border-teal-200/30 capitalize">
                <ShieldAlert className="w-3 h-3" />
                {user?.role}
              </span>
            </div>
          </div>
        </div>

        {/* Nav Links */}
        <nav className="flex-1 px-4 py-4 space-y-1 overflow-y-auto">
          {menuItems.map((item) => {
            if (!hasRole(item.roles)) return null;
            const isActive = location.pathname.startsWith(item.path);
            const Icon = item.icon;

            return (
              <Link
                key={item.name}
                to={item.path}
                onClick={() => {
                  if (window.innerWidth < 1024) toggleSidebar();
                }}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200 ${
                  isActive ? activeClass : inactiveClass
                }`}
              >
                <Icon className={`w-5 h-5 transition-transform duration-200 group-hover:scale-110`} />
                <span>{item.name}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer / Logout */}
        <div className="p-4 border-t border-slate-200 dark:border-slate-800">
          <button
            onClick={() => {
              logout();
              window.location.href = '/login';
            }}
            className="flex items-center gap-3 w-full px-4 py-3 rounded-xl text-sm font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/20 hover:text-rose-700 transition-colors"
          >
            <LogOut className="w-5 h-5" />
            <span>Logout</span>
          </button>
        </div>
      </aside>
    </>
  );
};

export default Sidebar;
