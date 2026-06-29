import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import Modal from '../components/Modal';
import { 
  Plus, 
  Search, 
  Filter, 
  Edit3, 
  Trash2, 
  ArrowLeft, 
  ArrowRight,
  AlertTriangle,
  RefreshCw
} from 'lucide-react';

const MedicineInventory = () => {
  const { user, isAdmin, hasRole } = useAuth();
  
  // Data list states
  const [medicines, setMedicines] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);

  // Filters & Pagination states
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [stockStatus, setStockStatus] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [limit] = useState(10);

  // Form states
  const [showModal, setShowModal] = useState(false);
  const [editingMed, setEditingMed] = useState(null);
  const [formData, setFormData] = useState({
    name: '',
    generic_name: '',
    category: '',
    manufacturer: '',
    batch_no: '',
    purchase_price: '',
    selling_price: '',
    quantity: '',
    reorder_level: '10',
    manufacture_date: '',
    expiry_date: '',
    gst_rate: '12'
  });

  const [formErr, setFormErr] = useState('');

  const canModify = hasRole(['admin', 'pharmacist', 'staff']);
  const canDelete = isAdmin;

  useEffect(() => {
    fetchMedicines();
  }, [page, search, category, stockStatus]);

  const fetchMedicines = async () => {
    try {
      setLoading(true);
      const res = await api.get('/medicines', {
        params: {
          page,
          limit,
          search,
          category,
          stockStatus
        }
      });
      setMedicines(res.data.medicines);
      setCategories(res.data.categories || []);
      setTotalPages(res.data.pagination.totalPages);
    } catch (err) {
      console.error('Failed to load medicines', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    setEditingMed(null);
    setFormData({
      name: '',
      generic_name: '',
      category: '',
      manufacturer: '',
      batch_no: '',
      purchase_price: '',
      selling_price: '',
      quantity: '0',
      reorder_level: '10',
      manufacture_date: '',
      expiry_date: '',
      gst_rate: '12'
    });
    setFormErr('');
    setShowModal(true);
  };

  const handleOpenEditModal = (med) => {
    setEditingMed(med);
    // Format dates to YYYY-MM-DD for date inputs
    const mDate = new Date(med.manufacture_date).toISOString().split('T')[0];
    const eDate = new Date(med.expiry_date).toISOString().split('T')[0];

    setFormData({
      name: med.name,
      generic_name: med.generic_name,
      category: med.category,
      manufacturer: med.manufacturer,
      batch_no: med.batch_no,
      purchase_price: String(med.purchase_price),
      selling_price: String(med.selling_price),
      quantity: String(med.quantity),
      reorder_level: String(med.reorder_level),
      manufacture_date: mDate,
      expiry_date: eDate,
      gst_rate: String(med.gst_rate)
    });
    setFormErr('');
    setShowModal(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormErr('');

    // Date validations
    if (new Date(formData.expiry_date) <= new Date(formData.manufacture_date)) {
      setFormErr('Expiry date must be after manufacture date.');
      return;
    }

    try {
      const payload = {
        ...formData,
        purchase_price: parseFloat(formData.purchase_price),
        selling_price: parseFloat(formData.selling_price),
        quantity: parseInt(formData.quantity),
        reorder_level: parseInt(formData.reorder_level),
        gst_rate: parseFloat(formData.gst_rate)
      };

      if (editingMed) {
        await api.put(`/medicines/${editingMed.id}`, payload);
      } else {
        await api.post('/medicines', payload);
      }

      setShowModal(false);
      fetchMedicines();
    } catch (err) {
      setFormErr(err.response?.data?.message || 'Failed to save medicine details.');
    }
  };

  const handleDeleteMed = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete "${name}"?`)) {
      try {
        await api.delete(`/medicines/${id}`);
        fetchMedicines();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete medicine');
      }
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Title Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 dark:text-white">Medicine Inventory</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Track and manage chemical stocks, categories, expiry records, and pricing.</p>
        </div>
        {canModify && (
          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-sm font-bold shadow-md shadow-teal-500/10 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Medicine</span>
          </button>
        )}
      </div>

      {/* Filtering Bar */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl p-5 shadow-sm">
        {/* Search */}
        <div className="relative">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search name, generic, batch..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-slate-800 dark:text-white"
          />
        </div>

        {/* Category Filter */}
        <div className="relative">
          <select
            value={category}
            onChange={(e) => { setCategory(e.target.value); setPage(1); }}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-slate-850 dark:text-white"
          >
            <option value="">All Categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {/* Stock Status Filter */}
        <div className="relative">
          <select
            value={stockStatus}
            onChange={(e) => { setStockStatus(e.target.value); setPage(1); }}
            className="w-full px-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-slate-850 dark:text-white"
          >
            <option value="">All Stock Levels</option>
            <option value="good">Good Stock (&gt; Reorder)</option>
            <option value="low">Low Stock (&le; Reorder)</option>
            <option value="out">Out of Stock (= 0)</option>
          </select>
        </div>

        {/* Reset Filter Button */}
        <button
          onClick={() => { setSearch(''); setCategory(''); setStockStatus(''); setPage(1); }}
          className="flex items-center justify-center gap-2 px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-350 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 text-sm font-semibold transition-colors"
        >
          <RefreshCw className="w-4 h-4" />
          <span>Reset Filters</span>
        </button>
      </div>

      {/* Medicines Table */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm">
        {loading ? (
          <div className="flex flex-col items-center justify-center py-20 gap-2">
            <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-slate-400 font-semibold">Fetching inventory list...</p>
          </div>
        ) : medicines.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-slate-400">
            <AlertTriangle className="w-10 h-10 text-slate-300 stroke-[1.5] mb-2" />
            <p className="text-sm font-semibold">No medicines found matching filters</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  <th className="py-4 px-6">Medicine Details</th>
                  <th className="py-4 px-6">Category</th>
                  <th className="py-4 px-6">Batch No</th>
                  <th className="py-4 px-6 text-right">Cost Price</th>
                  <th className="py-4 px-6 text-right">Selling Price</th>
                  <th className="py-4 px-6 text-center">Stock Qty</th>
                  <th className="py-4 px-6">Expiry</th>
                  {canModify && <th className="py-4 px-6 text-center">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                {medicines.map((med) => {
                  const isLow = med.quantity <= med.reorder_level;
                  const isExpired = new Date(med.expiry_date) <= new Date();

                  return (
                    <tr key={med.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20">
                      <td className="py-4 px-6">
                        <div className="font-bold text-slate-800 dark:text-slate-200">{med.name}</div>
                        <div className="text-xs text-slate-450 dark:text-slate-400 italic font-medium">{med.generic_name}</div>
                      </td>
                      <td className="py-4 px-6">
                        <span className="inline-flex px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-650 dark:text-slate-350 text-xs font-semibold">
                          {med.category}
                        </span>
                      </td>
                      <td className="py-4 px-6 font-mono text-xs text-slate-500 dark:text-slate-400">{med.batch_no}</td>
                      <td className="py-4 px-6 text-right font-medium text-slate-500 dark:text-slate-400">{formatCurrency(med.purchase_price)}</td>
                      <td className="py-4 px-6 text-right font-bold text-slate-805 dark:text-slate-100">{formatCurrency(med.selling_price)}</td>
                      <td className="py-4 px-6 text-center">
                        <span className={`inline-flex px-2.5 py-1 rounded-full text-xs font-bold ${
                          med.quantity === 0
                            ? 'bg-rose-50 dark:bg-rose-950/30 text-rose-600 dark:text-rose-400 border border-rose-200/20'
                            : isLow
                            ? 'bg-amber-50 dark:bg-amber-950/30 text-amber-600 dark:text-amber-400 border border-amber-200/20'
                            : 'bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-450 border border-emerald-200/20'
                        }`}>
                          {med.quantity}
                        </span>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`text-xs font-bold ${isExpired ? 'text-rose-500' : 'text-slate-500 dark:text-slate-400'}`}>
                          {new Date(med.expiry_date).toLocaleDateString(undefined, { year: 'numeric', month: 'short' })}
                          {isExpired && ' (Expired)'}
                        </span>
                      </td>
                      {canModify && (
                        <td className="py-4 px-6 text-center space-x-2">
                          <button
                            onClick={() => handleOpenEditModal(med)}
                            className="p-1.5 rounded bg-slate-55 dark:bg-slate-800 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors"
                            title="Edit Medicine"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          {canDelete && (
                            <button
                              onClick={() => handleDeleteMed(med.id, med.name)}
                              className="p-1.5 rounded bg-rose-50 dark:bg-rose-950/30 text-rose-500 hover:text-rose-700 transition-colors"
                              title="Delete Medicine"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination footer */}
        {!loading && totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100 dark:border-slate-800">
            <span className="text-xs text-slate-550 dark:text-slate-400">
              Page {page} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(p - 1, 1))}
                disabled={page === 1}
                className="p-2 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
              <button
                onClick={() => setPage(p => Math.min(p + 1, totalPages))}
                disabled={page === totalPages}
                className="p-2 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 disabled:opacity-30 disabled:pointer-events-none"
              >
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modal Form */}
      <Modal 
        isOpen={showModal} 
        onClose={() => setShowModal(false)}
        title={editingMed ? `Edit Medicine - ${editingMed.name}` : 'Add New Medicine to Inventory'}
      >
        {formErr && (
          <div className="p-4 mb-4 text-sm bg-rose-50 dark:bg-rose-950/20 text-rose-800 dark:text-rose-400 rounded-2xl border border-rose-250/30 flex items-center gap-2">
            <AlertTriangle className="w-4 h-4" />
            <span>{formErr}</span>
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {/* Med Name */}
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Medicine Name</label>
              <input
                type="text"
                required
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                placeholder="e.g. Paracetamol 650mg"
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white"
              />
            </div>

            {/* Generic Name */}
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Generic Name (Formula)</label>
              <input
                type="text"
                required
                value={formData.generic_name}
                onChange={(e) => setFormData({ ...formData, generic_name: e.target.value })}
                placeholder="e.g. Acetaminophen"
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white"
              />
            </div>

            {/* Category */}
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Category</label>
              <input
                type="text"
                required
                value={formData.category}
                onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                placeholder="e.g. Analgesics, Antibiotics"
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white"
              />
            </div>

            {/* Manufacturer */}
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Manufacturer</label>
              <input
                type="text"
                value={formData.manufacturer}
                onChange={(e) => setFormData({ ...formData, manufacturer: e.target.value })}
                placeholder="e.g. Cipla Ltd, Apex Labs"
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white"
              />
            </div>

            {/* Batch Number */}
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Batch Number</label>
              <input
                type="text"
                required
                value={formData.batch_no}
                onChange={(e) => setFormData({ ...formData, batch_no: e.target.value })}
                placeholder="e.g. BAT-2026-99"
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white"
              />
            </div>

            {/* GST Rate */}
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">GST Rate (%)</label>
              <select
                value={formData.gst_rate}
                onChange={(e) => setFormData({ ...formData, gst_rate: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white"
              >
                <option value="0">0% (GST Exempt)</option>
                <option value="5">5% (Life Saving Drugs)</option>
                <option value="12">12% (Standard Formulations)</option>
                <option value="18">18% (Vitamins / Medical Devices)</option>
                <option value="28">28% (Luxury / Cosmetic)</option>
              </select>
            </div>

            {/* Purchase Price */}
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Purchase Price (₹)</label>
              <input
                type="number"
                step="0.01"
                required
                min="0"
                value={formData.purchase_price}
                onChange={(e) => setFormData({ ...formData, purchase_price: e.target.value })}
                placeholder="0.00"
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white"
              />
            </div>

            {/* Selling Price */}
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Selling Price (₹)</label>
              <input
                type="number"
                step="0.01"
                required
                min="0"
                value={formData.selling_price}
                onChange={(e) => setFormData({ ...formData, selling_price: e.target.value })}
                placeholder="0.00"
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white"
              />
            </div>

            {/* Quantity */}
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Initial Quantity</label>
              <input
                type="number"
                required
                min="0"
                value={formData.quantity}
                onChange={(e) => setFormData({ ...formData, quantity: e.target.value })}
                placeholder="0"
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white"
              />
            </div>

            {/* Reorder Level */}
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Reorder Level (Alert Limit)</label>
              <input
                type="number"
                required
                min="0"
                value={formData.reorder_level}
                onChange={(e) => setFormData({ ...formData, reorder_level: e.target.value })}
                placeholder="10"
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white"
              />
            </div>

            {/* Manufacture Date */}
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Manufacture Date</label>
              <input
                type="date"
                required
                value={formData.manufacture_date}
                onChange={(e) => setFormData({ ...formData, manufacture_date: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white"
              />
            </div>

            {/* Expiry Date */}
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-500">Expiry Date</label>
              <input
                type="date"
                required
                value={formData.expiry_date}
                onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white"
              />
            </div>
          </div>

          {/* Modal Actions */}
          <div className="flex gap-3 justify-end pt-4 border-t border-slate-100 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setShowModal(false)}
              className="px-5 py-2 text-sm font-semibold border border-slate-200 text-slate-600 dark:border-slate-700 dark:text-slate-300 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-sm font-bold shadow-md shadow-teal-500/10 transition-colors"
            >
              Save Medicine
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
};

export default MedicineInventory;
