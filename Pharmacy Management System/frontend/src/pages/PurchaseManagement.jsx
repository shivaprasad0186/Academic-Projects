import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { 
  Plus, 
  Trash2, 
  ShoppingCart, 
  Building2, 
  FileText, 
  Calendar,
  AlertTriangle,
  History,
  CheckCircle2
} from 'lucide-react';

const PurchaseManagement = () => {
  const { user } = useAuth();
  
  // Tab views: 'history' or 'new'
  const [activeTab, setActiveTab] = useState('history');
  
  // Data lists
  const [purchases, setPurchases] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [medicines, setMedicines] = useState([]);
  const [loading, setLoading] = useState(true);

  // New Purchase Form states
  const [supplierId, setSupplierId] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [purchaseDate, setPurchaseDate] = useState(new Date().toISOString().split('T')[0]);
  const [cartItems, setCartItems] = useState([
    { medicine_id: '', quantity: 1, rate: 0.00 }
  ]);
  const [submitErr, setSubmitErr] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [purchasesRes, suppliersRes, medicinesRes] = await Promise.all([
        api.get('/purchases'),
        api.get('/suppliers'),
        api.get('/medicines?limit=100') // Fetch plenty of medicines
      ]);
      setPurchases(purchasesRes.data);
      setSuppliers(suppliersRes.data);
      setMedicines(medicinesRes.data.medicines || []);
    } catch (err) {
      console.error('Failed to load purchase data', err);
    } finally {
      setLoading(false);
    }
  };

  // Cart item management
  const handleAddRow = () => {
    setCartItems([...cartItems, { medicine_id: '', quantity: 1, rate: 0.00 }]);
  };

  const handleRemoveRow = (index) => {
    const updated = cartItems.filter((_, idx) => idx !== index);
    setCartItems(updated);
  };

  const handleRowChange = (index, field, value) => {
    const updated = [...cartItems];
    updated[index][field] = value;

    // Pre-populate rate when medicine changes
    if (field === 'medicine_id') {
      const selectedMed = medicines.find(m => m.id === value);
      if (selectedMed) {
        updated[index].rate = selectedMed.purchase_price;
      }
    }
    setCartItems(updated);
  };

  // Auto calculate total amount
  const calculateTotal = () => {
    return cartItems.reduce((acc, item) => {
      const qty = parseInt(item.quantity) || 0;
      const rate = parseFloat(item.rate) || 0;
      return acc + (qty * rate);
    }, 0);
  };

  const handleFormSubmit = async (e) => {
    e.preventDefault();
    setSubmitErr('');
    setSubmitSuccess('');
    
    // Validations
    if (!supplierId) {
      setSubmitErr('Please select a supplier.');
      return;
    }
    if (!invoiceNumber.trim()) {
      setSubmitErr('Please enter an invoice number.');
      return;
    }
    
    // Check if any items are unselected or invalid
    const invalidItem = cartItems.some(item => !item.medicine_id || item.quantity <= 0 || item.rate < 0);
    if (invalidItem) {
      setSubmitErr('Please select a medicine and enter valid quantities & rates for all lines.');
      return;
    }

    try {
      setSubmitting(true);
      const payload = {
        supplier_id: supplierId,
        invoice_number: invoiceNumber,
        purchase_date: purchaseDate,
        total_amount: calculateTotal(),
        items: cartItems.map(item => ({
          medicine_id: item.medicine_id,
          quantity: parseInt(item.quantity),
          rate: parseFloat(item.rate)
        }))
      };

      await api.post('/purchases', payload);
      setSubmitSuccess('Purchase order logged and stock updated successfully.');
      
      // Reset form
      setSupplierId('');
      setInvoiceNumber('');
      setCartItems([{ medicine_id: '', quantity: 1, rate: 0.00 }]);
      
      // Refresh details
      fetchData();
      
      // Switch view after a delay
      setTimeout(() => {
        setActiveTab('history');
        setSubmitSuccess('');
      }, 1500);

    } catch (err) {
      setSubmitErr(err.response?.data?.message || 'Failed to submit purchase order.');
    } finally {
      setSubmitting(false);
    }
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-2xl font-black text-slate-800 dark:text-white">Purchase Stock</h1>
        <p className="text-sm text-slate-500 dark:text-slate-400">Record restock orders from suppliers and automatically adjust inventory.</p>
      </div>

      {/* Navigation Tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800">
        <button
          onClick={() => setActiveTab('history')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-bold text-sm transition-colors ${
            activeTab === 'history'
              ? 'border-teal-600 text-teal-600 dark:border-teal-400 dark:text-teal-400'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <History className="w-4 h-4" />
          <span>Restock History</span>
        </button>

        <button
          onClick={() => setActiveTab('new')}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-bold text-sm transition-colors ${
            activeTab === 'new'
              ? 'border-teal-600 text-teal-600 dark:border-teal-400 dark:text-teal-400'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <ShoppingCart className="w-4 h-4" />
          <span>Record New Purchase</span>
        </button>
      </div>

      {/* Tab: History */}
      {activeTab === 'history' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl overflow-hidden shadow-sm p-6 space-y-4">
          <h3 className="font-extrabold text-base text-slate-800 dark:text-white">Past Restock Receipts</h3>
          {loading ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : purchases.length === 0 ? (
            <div className="text-center py-12 text-slate-400">
              <ShoppingCart className="w-10 h-10 mx-auto stroke-[1.5] mb-2" />
              <p className="text-sm">No purchase logs available.</p>
            </div>
          ) : (
            <div className="space-y-6">
              {purchases.map((pur) => (
                <div key={pur.id} className="border border-slate-150 dark:border-slate-800 rounded-2xl overflow-hidden">
                  {/* Summary Header */}
                  <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center bg-slate-50 dark:bg-slate-900 px-5 py-3.5 text-xs gap-2">
                    <div>
                      <span className="font-bold text-slate-400 uppercase tracking-wide">Supplier:</span>{' '}
                      <span className="font-bold text-slate-850 dark:text-slate-205">{pur.supplier_name}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-400 uppercase tracking-wide">Invoice Number:</span>{' '}
                      <span className="font-mono font-bold text-slate-700 dark:text-slate-350">{pur.invoice_number}</span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-400 uppercase tracking-wide">Date:</span>{' '}
                      <span className="font-semibold text-slate-600 dark:text-slate-350">
                        {new Date(pur.purchase_date).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                      </span>
                    </div>
                    <div>
                      <span className="font-bold text-slate-400 uppercase tracking-wide">Total Invoice:</span>{' '}
                      <span className="font-extrabold text-teal-650 dark:text-teal-400">{formatCurrency(pur.total_amount)}</span>
                    </div>
                  </div>

                  {/* Item Details */}
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-white dark:bg-slate-850 border-b border-slate-100 dark:border-slate-700 text-slate-400 font-bold uppercase tracking-wider">
                        <th className="py-2.5 px-5">Medicine Item</th>
                        <th className="py-2.5 px-5 text-center">Batch</th>
                        <th className="py-2.5 px-5 text-center">Quantity</th>
                        <th className="py-2.5 px-5 text-right">Unit cost</th>
                        <th className="py-2.5 px-5 text-right">Subtotal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-650 dark:text-slate-300">
                      {pur.items.map((item, index) => (
                        <tr key={index} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/10">
                          <td className="py-2.5 px-5 font-semibold">{item.medicine_name}</td>
                          <td className="py-2.5 px-5 text-center font-mono text-slate-400">{item.batch_no}</td>
                          <td className="py-2.5 px-5 text-center font-bold">{item.quantity}</td>
                          <td className="py-2.5 px-5 text-right">{formatCurrency(item.rate)}</td>
                          <td className="py-2.5 px-5 text-right font-semibold">
                            {formatCurrency(item.quantity * item.rate)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab: New Purchase */}
      {activeTab === 'new' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6">
          <h3 className="font-extrabold text-base text-slate-850 dark:text-white flex items-center gap-2">
            <ShoppingCart className="w-5 h-5 text-teal-600" />
            <span>Generate Supplier Bill Inward</span>
          </h3>

          {submitErr && (
            <div className="p-4 bg-rose-50 dark:bg-rose-950/20 text-rose-800 dark:text-rose-450 border border-rose-250/20 rounded-2xl text-sm flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />
              <span>{submitErr}</span>
            </div>
          )}
          {submitSuccess && (
            <div className="p-4 bg-emerald-50 dark:bg-emerald-950/20 text-emerald-800 dark:text-emerald-450 border border-emerald-250/20 rounded-2xl text-sm flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 flex-shrink-0" />
              <span>{submitSuccess}</span>
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="space-y-6">
            {/* Metadata (Supplier, Invoice, Date) */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {/* Supplier */}
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <Building2 className="w-3.5 h-3.5 text-slate-400" />
                  <span>Select Supplier</span>
                </label>
                <select
                  required
                  value={supplierId}
                  onChange={(e) => setSupplierId(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white"
                >
                  <option value="">-- Choose Supplier --</option>
                  {suppliers.map(s => (
                    <option key={s.id} value={s.id}>{s.company_name}</option>
                  ))}
                </select>
              </div>

              {/* Invoice Number */}
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5 text-slate-400" />
                  <span>Invoice Number</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="e.g. INWARD-991"
                  value={invoiceNumber}
                  onChange={(e) => setInvoiceNumber(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white font-mono"
                />
              </div>

              {/* Purchase Date */}
              <div className="space-y-1">
                <label className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1">
                  <Calendar className="w-3.5 h-3.5 text-slate-400" />
                  <span>Purchase Date</span>
                </label>
                <input
                  type="date"
                  required
                  value={purchaseDate}
                  onChange={(e) => setPurchaseDate(e.target.value)}
                  className="w-full px-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-500 dark:text-white"
                />
              </div>
            </div>

            {/* Invoiced Items Table Constructor */}
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400">Medicine Invoiced Lines</h4>
                <button
                  type="button"
                  onClick={handleAddRow}
                  className="flex items-center gap-1 text-xs font-bold text-teal-650 dark:text-teal-400 hover:underline"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Add Line</span>
                </button>
              </div>

              <div className="border border-slate-200 dark:border-slate-800 rounded-2xl overflow-hidden">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-900 border-b border-slate-200 dark:border-slate-750 text-slate-500 font-bold uppercase tracking-wide">
                      <th className="py-3 px-4">Select Medicine Item</th>
                      <th className="py-3 px-4 text-center w-24">Restock Qty</th>
                      <th className="py-3 px-4 text-right w-32">Unit Purchase Cost (₹)</th>
                      <th className="py-3 px-4 text-right w-32">Subtotal</th>
                      <th className="py-3 px-4 text-center w-16">Remove</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-150 dark:divide-slate-800">
                    {cartItems.map((item, index) => (
                      <tr key={index} className="hover:bg-slate-50/20">
                        {/* Medicine selector */}
                        <td className="py-3 px-4">
                          <select
                            required
                            value={item.medicine_id}
                            onChange={(e) => handleRowChange(index, 'medicine_id', e.target.value)}
                            className="w-full px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 dark:text-white"
                          >
                            <option value="">-- Choose Medicine --</option>
                            {medicines.map(m => (
                              <option key={m.id} value={m.id}>{m.name} (Batch: {m.batch_no})</option>
                            ))}
                          </select>
                        </td>

                        {/* Quantity */}
                        <td className="py-3 px-4 text-center">
                          <input
                            type="number"
                            required
                            min="1"
                            value={item.quantity}
                            onChange={(e) => handleRowChange(index, 'quantity', parseInt(e.target.value) || 0)}
                            className="w-full px-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-center focus:outline-none focus:ring-1 focus:ring-teal-500 dark:text-white font-bold"
                          />
                        </td>

                        {/* Rate */}
                        <td className="py-3 px-4">
                          <input
                            type="number"
                            required
                            step="0.01"
                            min="0"
                            value={item.rate}
                            onChange={(e) => handleRowChange(index, 'rate', parseFloat(e.target.value) || 0)}
                            className="w-full px-2 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-xs text-right focus:outline-none focus:ring-1 focus:ring-teal-500 dark:text-white font-medium"
                          />
                        </td>

                        {/* Subtotal */}
                        <td className="py-3 px-4 text-right font-bold text-slate-800 dark:text-slate-250">
                          {formatCurrency((item.quantity || 0) * (item.rate || 0))}
                        </td>

                        {/* Delete button */}
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            disabled={cartItems.length === 1}
                            onClick={() => handleRemoveRow(index)}
                            className="p-1 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/20 disabled:opacity-30 disabled:pointer-events-none transition-colors"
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

            {/* Total invoice & checkout submit */}
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center border-t border-slate-100 dark:border-slate-800 pt-5 gap-4">
              <div className="space-y-1">
                <span className="text-xs text-slate-400 font-bold uppercase tracking-wider">Grand Total Amount</span>
                <div className="text-2xl font-black text-teal-650 dark:text-teal-400">
                  {formatCurrency(calculateTotal())}
                </div>
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full sm:w-auto px-8 py-3 bg-teal-600 hover:bg-teal-500 text-white rounded-xl font-bold shadow-md shadow-teal-500/10 transition-colors disabled:opacity-50"
              >
                {submitting ? 'Recording Inward...' : 'Check-in Stock Inward'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};

export default PurchaseManagement;
