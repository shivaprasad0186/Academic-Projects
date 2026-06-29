import React, { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import api from '../services/api';
import { 
  User, 
  ShieldCheck, 
  Mail, 
  Calendar, 
  UserPlus, 
  Trash2, 
  Edit3,
  KeyRound,
  Users as UsersIcon,
  Check,
  AlertTriangle
} from 'lucide-react';

const Profile = () => {
  const { user, isAdmin } = useAuth();
  const [activeTab, setActiveTab] = useState('profile');
  
  // User Profile States
  const [profileData, setProfileData] = useState(null);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [profileMsg, setProfileMsg] = useState('');
  const [profileErr, setProfileErr] = useState('');

  // User Management States (Admin Only)
  const [users, setUsers] = useState([]);
  const [showUserModal, setShowUserModal] = useState(false);
  const [editingUser, setEditingUser] = useState(null);
  const [userForm, setUserForm] = useState({
    name: '',
    email: '',
    password: '',
    role: 'staff'
  });
  const [userMsg, setUserMsg] = useState('');
  const [userErr, setUserErr] = useState('');

  // Load profile on mount
  useEffect(() => {
    fetchProfile();
    if (isAdmin) {
      fetchUsers();
    }
  }, [isAdmin]);

  const fetchProfile = async () => {
    try {
      const res = await api.get('/auth/me');
      setProfileData(res.data);
    } catch (err) {
      console.error('Failed to fetch profile', err);
    }
  };

  const fetchUsers = async () => {
    try {
      const res = await api.get('/auth/users');
      setUsers(res.data);
    } catch (err) {
      console.error('Failed to fetch users list', err);
    }
  };

  // Change Password
  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setProfileMsg('');
    setProfileErr('');

    if (newPassword !== confirmPassword) {
      setProfileErr('Passwords do not match.');
      return;
    }

    try {
      await api.put(`/auth/users/${user.id}`, {
        name: profileData.name,
        email: profileData.email,
        role: profileData.role,
        password: newPassword
      });
      setProfileMsg('Password updated successfully.');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setProfileErr(err.response?.data?.message || 'Failed to update password.');
    }
  };

  // Create or Update User (Admin Only)
  const handleUserSubmit = async (e) => {
    e.preventDefault();
    setUserMsg('');
    setUserErr('');

    try {
      if (editingUser) {
        // Update user
        await api.put(`/auth/users/${editingUser.id}`, {
          name: userForm.name,
          email: userForm.email,
          role: userForm.role,
          password: userForm.password || undefined // Only update if filled
        });
        setUserMsg('User updated successfully.');
      } else {
        // Create user
        await api.post('/auth/users', userForm);
        setUserMsg('User account created successfully.');
      }

      // Refresh list & reset modal
      fetchUsers();
      setShowUserModal(false);
      setEditingUser(null);
      setUserForm({ name: '', email: '', password: '', role: 'staff' });
    } catch (err) {
      setUserErr(err.response?.data?.message || 'Operation failed.');
    }
  };

  // Delete User Account
  const handleDeleteUser = async (userId) => {
    if (window.confirm('Are you sure you want to permanently delete this user?')) {
      try {
        await api.delete(`/auth/users/${userId}`);
        setUserMsg('User deleted successfully.');
        fetchUsers();
      } catch (err) {
        setUserErr(err.response?.data?.message || 'Failed to delete user.');
      }
    }
  };

  const openEditModal = (targetUser) => {
    setEditingUser(targetUser);
    setUserForm({
      name: targetUser.name,
      email: targetUser.email,
      password: '', // Leave blank
      role: targetUser.role
    });
    setShowUserModal(true);
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-black text-slate-800 dark:text-white">Profile Settings</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Manage account information, passwords, and security controls.</p>
      </div>

      {/* Tabs Menu */}
      <div className="flex border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab('profile')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-bold text-sm transition-colors ${
            activeTab === 'profile'
              ? 'border-teal-600 text-teal-600 dark:border-teal-400 dark:text-teal-400'
              : 'border-transparent text-slate-500 hover:text-slate-850 dark:hover:text-white'
          }`}
        >
          <User className="w-4 h-4" />
          <span>My Profile</span>
        </button>

        {isAdmin && (
          <button
            onClick={() => setActiveTab('users')}
            className={`flex items-center gap-2 px-5 py-3 border-b-2 font-bold text-sm transition-colors ${
              activeTab === 'users'
                ? 'border-teal-600 text-teal-600 dark:border-teal-400 dark:text-teal-400'
                : 'border-transparent text-slate-500 hover:text-slate-850 dark:hover:text-white'
            }`}
          >
            <UsersIcon className="w-4 h-4" />
            <span>User Accounts</span>
          </button>
        )}
      </div>

      {/* Tab 1: Profile details */}
      {activeTab === 'profile' && profileData && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Card left: Info */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
            <div className="flex flex-col items-center text-center">
              <div className="flex items-center justify-center w-20 h-20 rounded-full bg-teal-100 dark:bg-teal-900/50 text-teal-700 dark:text-teal-400 font-extrabold text-3xl mb-4 border-4 border-teal-50 dark:border-teal-950">
                {profileData.name.charAt(0)}
              </div>
              <h3 className="font-extrabold text-lg text-slate-800 dark:text-white">{profileData.name}</h3>
              <span className="px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-400 border border-teal-200/30 capitalize mt-1.5">
                {profileData.role}
              </span>
            </div>

            <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
              <div className="flex items-center gap-3 text-sm">
                <Mail className="w-4 h-4 text-slate-400" />
                <span className="text-slate-600 dark:text-slate-300 truncate">{profileData.email}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <ShieldCheck className="w-4 h-4 text-slate-400" />
                <span className="text-slate-600 dark:text-slate-300 capitalize">Role Level: {profileData.role}</span>
              </div>
              <div className="flex items-center gap-3 text-sm">
                <Calendar className="w-4 h-4 text-slate-400" />
                <span className="text-slate-600 dark:text-slate-300">
                  Registered: {new Date(profileData.created_at).toLocaleDateString()}
                </span>
              </div>
            </div>
          </div>

          {/* Card right: Password edit */}
          <div className="lg:col-span-2 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl p-6 shadow-sm">
            <h3 className="font-extrabold text-base text-slate-800 dark:text-white mb-6 flex items-center gap-2">
              <KeyRound className="w-5 h-5 text-teal-600 dark:text-teal-400" />
              <span>Change Security Password</span>
            </h3>

            {profileMsg && (
              <div className="p-4 mb-4 text-sm bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-400 rounded-2xl border border-emerald-250/30 flex items-center gap-2">
                <Check className="w-4 h-4" />
                <span>{profileMsg}</span>
              </div>
            )}
            {profileErr && (
              <div className="p-4 mb-4 text-sm bg-rose-50 dark:bg-rose-950/20 text-rose-800 dark:text-rose-400 rounded-2xl border border-rose-250/30 flex items-center gap-2">
                <AlertTriangle className="w-4 h-4" />
                <span>{profileErr}</span>
              </div>
            )}

            <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  New Password
                </label>
                <input
                  type="password"
                  required
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 text-slate-800 dark:text-white focus:outline-none transition-all"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400">
                  Confirm Password
                </label>
                <input
                  type="password"
                  required
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Retype password"
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 text-slate-800 dark:text-white focus:outline-none transition-all"
                />
              </div>

              <button
                type="submit"
                className="px-5 py-2.5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-sm font-bold shadow-md shadow-teal-500/10 transition-all active:scale-95"
              >
                Update Password
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Tab 2: User management (Admin Only) */}
      {activeTab === 'users' && isAdmin && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
            <div>
              <h3 className="font-extrabold text-base text-slate-800 dark:text-white">Active System Accounts</h3>
              <p className="text-xs text-slate-400 dark:text-slate-500">Create new pharmacist or staff credentials and override roles.</p>
            </div>
            <button
              onClick={() => {
                setEditingUser(null);
                setUserForm({ name: '', email: '', password: '', role: 'staff' });
                setShowUserModal(true);
              }}
              className="flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-sm font-bold shadow-md shadow-teal-500/10 transition-all"
            >
              <UserPlus className="w-4 h-4" />
              <span>Create User Account</span>
            </button>
          </div>

          {userMsg && (
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-400 rounded-2xl border border-emerald-250/30 text-sm flex items-center gap-2">
              <Check className="w-4 h-4" />
              <span>{userMsg}</span>
            </div>
          )}
          {userErr && (
            <div className="p-4 bg-rose-50 dark:bg-rose-950/20 text-rose-800 dark:text-rose-400 rounded-2xl border border-rose-250/30 text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              <span>{userErr}</span>
            </div>
          )}

          {/* Users Table */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  <th className="py-3 px-4">Name</th>
                  <th className="py-3 px-4">Email</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Created Date</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {users.map((u) => (
                  <tr key={u.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20">
                    <td className="py-3.5 px-4 font-semibold text-slate-805 dark:text-slate-200">{u.name}</td>
                    <td className="py-3.5 px-4 text-slate-500 dark:text-slate-400">{u.email}</td>
                    <td className="py-3.5 px-4">
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-semibold ${
                        u.role === 'admin'
                          ? 'bg-purple-50 dark:bg-purple-950/30 text-purple-750 dark:text-purple-400 border border-purple-200/20'
                          : u.role === 'pharmacist'
                          ? 'bg-blue-50 dark:bg-blue-950/30 text-blue-750 dark:text-blue-400 border border-blue-200/20'
                          : 'bg-slate-50 dark:bg-slate-950 text-slate-600 dark:text-slate-400 border border-slate-200/30'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-slate-400">
                      {new Date(u.created_at).toLocaleDateString()}
                    </td>
                    <td className="py-3.5 px-4 text-right space-x-2">
                      <button
                        onClick={() => openEditModal(u)}
                        className="p-1 rounded bg-slate-55 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
                        title="Edit Account"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => handleDeleteUser(u.id)}
                        disabled={u.id === user.id}
                        className="p-1 rounded bg-rose-50 dark:bg-rose-950/30 text-rose-500 hover:text-rose-700 transition-colors disabled:opacity-30"
                        title="Delete Account"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* User Form Modal (Admin Only) */}
      {showUserModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/40 backdrop-blur-sm">
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-850 rounded-3xl p-6 shadow-2xl max-w-md w-full relative">
            <h3 className="font-extrabold text-lg text-slate-800 dark:text-white mb-4">
              {editingUser ? 'Edit User Credentials' : 'Create System User Account'}
            </h3>

            <form onSubmit={handleUserSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Name</label>
                <input
                  type="text"
                  required
                  value={userForm.name}
                  onChange={(e) => setUserForm({ ...userForm, name: e.target.value })}
                  placeholder="e.g. Rahul Gupta"
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 focus:outline-none dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Email Address</label>
                <input
                  type="email"
                  required
                  value={userForm.email}
                  onChange={(e) => setUserForm({ ...userForm, email: e.target.value })}
                  placeholder="rahul@pharmacy.com"
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 focus:outline-none dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Password {editingUser && '(Leave blank to keep current)'}
                </label>
                <input
                  type="password"
                  required={!editingUser}
                  value={userForm.password}
                  onChange={(e) => setUserForm({ ...userForm, password: e.target.value })}
                  placeholder="••••••••"
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 focus:outline-none dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500">System Role</label>
                <select
                  value={userForm.role}
                  onChange={(e) => setUserForm({ ...userForm, role: e.target.value })}
                  className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 focus:outline-none dark:text-white"
                >
                  <option value="staff">Staff (Limited Access)</option>
                  <option value="pharmacist">Pharmacist (Sales & Stock)</option>
                  <option value="admin">Admin (Full Access)</option>
                </select>
              </div>

              <div className="flex gap-3 justify-end pt-4">
                <button
                  type="button"
                  onClick={() => setShowUserModal(false)}
                  className="px-4 py-2 text-sm font-semibold border border-slate-205 text-slate-600 rounded-xl hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-sm font-bold shadow-md shadow-teal-500/10"
                >
                  Save Account
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Profile;
