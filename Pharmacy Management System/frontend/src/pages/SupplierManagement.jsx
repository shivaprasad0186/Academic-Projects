import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import Modal from '../components/Modal';
import { 
  Plus, 
  Search, 
  Edit3, 
  Trash2, 
  History, 
  Mail, 
  Phone, 
  Building2, 
  MapPin,
  ClipboardList,
  X
} from 'lucide-react';

const SupplierManagement = () => {
  const { isAdmin } = useAuth();
  
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');

  // Form Modal states
  const [showFormModal, setShowFormModal] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState(null);
  const [formData, setFormData] = useState({
    company_name: '',
    contact_person: '',
    mobile: '',
    email: '',
    address: '',
    gst_number: ''
  });
  const [formErr, setFormErr] = useState('');

  // Purchase History Drawer/Modal states
  const [showHistoryModal, setShowHistoryModal] = useState(false);
  const [historySupplier, setHistorySupplier] = useState(null);
  const [purchaseHistory, setPurchaseHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);

  useEffect(() => {
    fetchSuppliers();
  }, []);

  const fetchSuppliers = async () => {
    try {
      setLoading(true);
      const res = await api.get('/suppliers');
      setSuppliers(res.data);
    } catch (err) {
      console.error('Failed to fetch suppliers', err);
    } finally {
      setLoading(false);
    }
  };

  const handleOpenAddModal = () => {
    setEditingSupplier(null);
    setFormData({
      company_name: '',
      contact_person: '',
      mobile: '',
      email: '',
      address: '',
      gst_number: ''
    });
    setFormErr('');
    setShowFormModal(true);
  };

  const handleOpenEditModal = (sup) => {
    setEditingSupplier(sup);
    setFormData({
      company_name: sup.company_name,
      contact_person: sup.contact_person || '',
      mobile: sup.mobile,
      email: sup.email || '',
      address: sup.address || '',
      gst_number: sup.gst_number || ''
    });
    setFormErr('');
    setShowFormModal(true);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setFormErr('');

    try {
      if (editingSupplier) {
        await api.put(`/suppliers/${editingSupplier.id}`, formData);
      } else {
        await api.post('/suppliers', formData);
      }
      setShowFormModal(false);
      fetchSuppliers();
    } catch (err) {
      setFormErr(err.response?.data?.message || 'Failed to save supplier details.');
    }
  };

  const handleDeleteSupplier = async (id, name) => {
    if (window.confirm(`Are you sure you want to delete supplier "${name}"?`)) {
      try {
        await api.delete(`/suppliers/${id}`);
        fetchSuppliers();
      } catch (err) {
        alert(err.response?.data?.message || 'Failed to delete supplier');
      }
    }
  };

  // Open Supplier Purchase History Drawer
  const handleOpenHistory = async (sup) => {
    setHistorySupplier(sup);
    setPurchaseHistory([]);
    setShowHistoryModal(true);
    setHistoryLoading(true);

    try {
      const res = await api.get(`/suppliers/${sup.id}/history`);
      setPurchaseHistory(res.data);
    } catch (err) {
      console.error('Failed to load supplier purchase history', err);
    } finally {
      setHistoryLoading(false);
    }
  };

  // Filter list by search keyword
  const filteredSuppliers = suppliers.filter((sup) => {
    const keyword = search.toLowerCase();
    return (
      sup.company_name.toLowerCase().includes(keyword) ||
      (sup.contact_person && sup.contact_person.toLowerCase().includes(keyword)) ||
      sup.mobile.includes(keyword) ||
      (sup.gst_number && sup.gst_number.toLowerCase().includes(keyword))
    );
  });

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 dark:text-white">Supplier Management</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Manage vendor listings, contact sheets, and tracking purchase order invoices.</p>
        </div>
        {isAdmin && (
          <button
            onClick={handleOpenAddModal}
            className="flex items-center gap-2 px-4 py-2.5 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-sm font-bold shadow-md shadow-teal-500/10 transition-colors"
          >
            <Plus className="w-4 h-4" />
            <span>Add Supplier</span>
          </button>
        )}
      </div>

      {/* Filter Bar */}
      <div className="flex bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl p-5 shadow-sm">
        <div className="relative max-w-md w-full">
          <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
            <Search className="w-4 h-4" />
          </span>
          <input
            type="text"
            placeholder="Search suppliers by name, contact, mobile, GST..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-slate-800 dark:text-white"
          />
        </div>
      </div>

      {/* Grid List */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filteredSuppliers.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl py-20 text-center text-slate-400">
          <Building2 className="w-10 h-10 mx-auto stroke-[1.5] mb-2" />
          <p className="text-sm font-semibold">No suppliers found</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredSuppliers.map((sup) => (
            <div key={sup.id} className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl p-6 shadow-sm hover:shadow-md transition-all duration-200 space-y-4 flex flex-col justify-between">
              {/* Header Info */}
              <div className="space-y-2">
                <div className="flex justify-between items-start gap-2">
                  <h3 className="font-extrabold text-base text-slate-800 dark:text-white line-clamp-1">
                    {sup.company_name}
                  </h3>
                  {sup.gst_number && (
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-teal-50 dark:bg-teal-950 text-teal-700 border border-teal-200/10">
                      GSTIN: {sup.gst_number}
                    </span>
                  )}
                </div>
                {sup.contact_person && (
                  <p className="text-xs text-slate-450 dark:text-slate-400 font-semibold uppercase tracking-wider">
                    Contact: {sup.contact_person}
                  </p>
                )}
              </div>

              {/* Contact Details */}
              <div className="space-y-2 text-sm text-slate-600 dark:text-slate-350 border-t border-slate-50 dark:border-slate-800/60 pt-3 flex-1">
                <div className="flex items-center gap-2">
                  <Phone className="w-4 h-4 text-slate-400 flex-shrink-0" />
                  <span>{sup.mobile}</span>
                </div>
                {sup.email && (
                  <div className="flex items-center gap-2">
                    <Mail className="w-4 h-4 text-slate-400 flex-shrink-0" />
                    <span className="truncate">{sup.email}</span>
                  </div>
                )}
                {sup.address && (
                  <div className="flex items-start gap-2">
                    <MapPin className="w-4 h-4 text-slate-400 flex-shrink-0 mt-0.5" />
                    <span className="line-clamp-2 text-xs">{sup.address}</span>
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div className="flex gap-2 border-t border-slate-50 dark:border-slate-800/60 pt-3">
                <button
                  onClick={() => handleOpenHistory(sup)}
                  className="flex-1 flex items-center justify-center gap-2 py-2 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800/50 dark:hover:bg-slate-800 border border-slate-205 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-750 dark:text-slate-300 transition-colors"
                >
                  <History className="w-3.5 h-3.5" />
                  <span>Supply History</span>
                </button>
                {isAdmin && (
                  <>
                    <button
                      onClick={() => handleOpenEditModal(sup)}
                      className="p-2 border border-slate-205 dark:border-slate-700 text-slate-500 hover:text-slate-800 dark:hover:text-white rounded-xl transition-colors"
                      title="Edit Vendor"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      onClick={() => handleDeleteSupplier(sup.id, sup.company_name)}
                      className="p-2 border border-rose-205 text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 rounded-xl transition-colors"
                      title="Delete Vendor"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Add/Edit Form Modal */}
      <Modal 
        isOpen={showFormModal} 
        onClose={() => setShowFormModal(false)}
        title={editingSupplier ? `Edit Supplier - ${editingSupplier.company_name}` : 'Register New Medicine Supplier'}
      >
        {formErr && (
          <div className="p-4 mb-4 bg-rose-50 dark:bg-rose-950/20 text-rose-850 dark:text-rose-450 border border-rose-250/20 rounded-2xl text-xs flex items-center gap-2">
            <span>{formErr}</span>
          </div>
        )}

        <form onSubmit={handleFormSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-550">Company Name</label>
              <input
                type="text"
                required
                value={formData.company_name}
                onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                placeholder="e.g. Apex Health Dist"
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-550">Contact Person</label>
              <input
                type="text"
                value={formData.contact_person}
                onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                placeholder="e.g. Rohit Khanna"
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-550">Mobile Number</label>
              <input
                type="tel"
                required
                value={formData.mobile}
                onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                placeholder="10-digit number"
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white"
              />
            </div>

            <div className="space-y-1">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-550">Email Address</label>
              <input
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                placeholder="sales@company.com"
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white"
              />
            </div>

            <div className="space-y-1 md:col-span-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-550">GST Number</label>
              <input
                type="text"
                value={formData.gst_number}
                onChange={(e) => setFormData({ ...formData, gst_number: e.target.value })}
                placeholder="15-digit GSTIN (e.g. 27AAAAA1111A1Z1)"
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white font-mono"
              />
            </div>

            <div className="space-y-1 md:col-span-2">
              <label className="text-xs font-bold uppercase tracking-wider text-slate-550">Office Address</label>
              <textarea
                rows="2"
                value={formData.address}
                onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                placeholder="Complete street address..."
                className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white"
              />
            </div>
          </div>

          <div className="flex gap-3 justify-end pt-4 border-t border-slate-100 dark:border-slate-700">
            <button
              type="button"
              onClick={() => setShowFormModal(false)}
              className="px-5 py-2 text-sm font-semibold border border-slate-200 text-slate-605 rounded-xl hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-6 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-sm font-bold shadow-md"
            >
              Save Supplier
            </button>
          </div>
        </form>
      </Modal>

      {/* Supplier Purchase History Slide-over/Modal */}
      <Modal
        isOpen={showHistoryModal}
        onClose={() => setShowHistoryModal(false)}
        title={historySupplier ? `Supply Invoice History - ${historySupplier.company_name}` : ''}
      >
        {historyLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
          </div>
        ) : purchaseHistory.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-slate-400">
            <ClipboardList className="w-10 h-10 mb-2 stroke-[1.5]" />
            <p className="text-sm font-semibold">No restock invoices from this supplier yet.</p>
          </div>
        ) : (
          <div className="space-y-6">
            {purchaseHistory.map((invoice) => (
              <div key={invoice.purchase_id} className="border border-slate-200 dark:border-slate-700 rounded-2xl overflow-hidden shadow-sm">
                {/* Invoice summary bar */}
                <div className="flex flex-col sm:flex-row justify-between bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-700 px-4 py-3 text-xs">
                  <div>
                    <span className="font-bold text-slate-500">Invoice: </span>
                    <span className="font-mono font-bold text-slate-800 dark:text-slate-200">{invoice.invoice_number}</span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-500">Date: </span>
                    <span className="font-semibold text-slate-700 dark:text-slate-350">
                      {new Date(invoice.purchase_date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                  <div>
                    <span className="font-bold text-slate-500">Amount Paid: </span>
                    <span className="font-extrabold text-teal-650 dark:text-teal-400">{formatCurrency(invoice.total_amount)}</span>
                  </div>
                </div>

                {/* Invoice Items details */}
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-white dark:bg-slate-800 text-slate-400 font-bold uppercase tracking-wider border-b border-slate-100 dark:border-slate-700">
                      <th className="py-2.5 px-4">Medicine Item</th>
                      <th className="py-2.5 px-4 text-center">Batch No</th>
                      <th className="py-2.5 px-4 text-center">Qty Supplied</th>
                      <th className="py-2.5 px-4 text-right">Unit Rate</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-700 text-slate-650 dark:text-slate-300">
                    {invoice.items.map((item, index) => (
                      <tr key={index} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/10">
                        <td className="py-2 px-4 font-bold">{item.medicine_name}</td>
                        <td className="py-2 px-4 text-center font-mono text-slate-500">{item.batch_no}</td>
                        <td className="py-2 px-4 text-center font-semibold">{item.quantity}</td>
                        <td className="py-2 px-4 text-right font-medium">{formatCurrency(item.rate)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ))}
          </div>
        )}
      </Modal>
    </div>
  );
};

export default SupplierManagement;
