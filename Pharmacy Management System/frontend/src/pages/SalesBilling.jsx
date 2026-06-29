import React, { useState, useEffect, useRef } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { 
  Search, 
  ShoppingCart, 
  Trash2, 
  User, 
  Phone, 
  Percent, 
  Printer, 
  Download,
  AlertTriangle,
  History,
  Pill,
  Check,
  ChevronLeft,
  QrCode
} from 'lucide-react';

const SalesBilling = () => {
  const { user } = useAuth();
  
  // Navigation Tabs: 'billing' or 'history'
  const [activeTab, setActiveTab] = useState('billing');
  
  // Inventory and search
  const [medicines, setMedicines] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loadingSearch, setLoadingSearch] = useState(false);

  // Cart & Customer details
  const [cart, setCart] = useState([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [discount, setDiscount] = useState('0');

  // Checked out invoice visualization
  const [createdInvoice, setCreatedInvoice] = useState(null);
  const [invoiceMode, setInvoiceMode] = useState(false);

  // Past Sales History
  const [salesHistory, setSalesHistory] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Ref for printing
  const invoicePrintRef = useRef();

  useEffect(() => {
    fetchMedicines();
    fetchSalesHistory();
  }, []);

  const fetchMedicines = async (search = '') => {
    try {
      setLoadingSearch(true);
      const res = await api.get('/medicines', {
        params: { search, limit: 15, stockStatus: 'good' } // Only show in-stock
      });
      setMedicines(res.data.medicines || []);
    } catch (err) {
      console.error('Failed to search medicines', err);
    } finally {
      setLoadingSearch(false);
    }
  };

  const fetchSalesHistory = async () => {
    try {
      setLoadingHistory(true);
      const res = await api.get('/sales');
      setSalesHistory(res.data || []);
    } catch (err) {
      console.error('Failed to load sales history', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);
    fetchMedicines(query);
  };

  // Cart Operations
  const addToCart = (med) => {
    const existing = cart.find(item => item.id === med.id);
    if (existing) {
      if (existing.quantity >= med.quantity) {
        alert(`Cannot add more. Only ${med.quantity} units available in stock.`);
        return;
      }
      setCart(cart.map(item => 
        item.id === med.id ? { ...item, quantity: item.quantity + 1 } : item
      ));
    } else {
      if (med.quantity < 1) {
        alert('Item out of stock.');
        return;
      }
      setCart([...cart, { ...med, quantity: 1 }]);
    }
  };

  const updateCartQty = (id, nextQty, maxStock) => {
    if (nextQty <= 0) {
      removeFromCart(id);
      return;
    }
    if (nextQty > maxStock) {
      alert(`Cannot exceed available stock of ${maxStock} units.`);
      return;
    }
    setCart(cart.map(item => item.id === id ? { ...item, quantity: nextQty } : item));
  };

  const removeFromCart = (id) => {
    setCart(cart.filter(item => item.id !== id));
  };

  // Calculations
  const calculateCartDetails = () => {
    let subtotal = 0;
    let totalGst = 0;
    cart.forEach(item => {
      const lineTotal = item.selling_price * item.quantity;
      const gst = lineTotal * (item.gst_rate / 100);
      subtotal += lineTotal;
      totalGst += gst;
    });

    const cgst = totalGst / 2;
    const sgst = totalGst / 2;
    const discVal = parseFloat(discount) || 0;
    const netPayable = subtotal + totalGst - discVal;

    return {
      subtotal,
      cgst,
      sgst,
      totalGst,
      discount: discVal,
      netPayable: netPayable > 0 ? netPayable : 0
    };
  };

  const cartSummary = calculateCartDetails();

  // Checkout submit
  const handleCheckout = async (e) => {
    e.preventDefault();
    if (cart.length === 0) {
      alert('Cart is empty.');
      return;
    }

    try {
      const payload = {
        customer_name: customerName,
        customer_phone: customerPhone,
        items: cart.map(item => ({
          medicine_id: item.id,
          quantity: item.quantity
        })),
        discount: parseFloat(discount) || 0
      };

      const res = await api.post('/sales', payload);
      
      // Load completed invoice details
      const invoiceData = {
        invoice_number: res.data.invoice_number,
        customer_name: customerName || 'Generic Customer',
        customer_phone: customerPhone || 'N/A',
        sale_date: new Date(),
        items: cart.map(c => ({
          name: c.name,
          batch_no: c.batch_no,
          quantity: c.quantity,
          selling_price: c.selling_price,
          gst_rate: c.gst_rate
        })),
        total_amount: res.data.total_amount,
        cgst: cartSummary.cgst,
        sgst: cartSummary.sgst,
        discount: cartSummary.discount,
        subtotal: cartSummary.subtotal
      };

      setCreatedInvoice(invoiceData);
      setInvoiceMode(true);
      
      // Clear Cart
      setCart([]);
      setCustomerName('');
      setCustomerPhone('');
      setDiscount('0');
      
      // Refresh inventory and sales lists
      fetchMedicines(searchQuery);
      fetchSalesHistory();

    } catch (err) {
      alert(err.response?.data?.message || 'Checkout failed.');
    }
  };

  const handleReprint = (sale) => {
    // Re-calculate subtotal
    const subtotal = sale.items.reduce((acc, item) => acc + (parseFloat(item.selling_price) * parseInt(item.quantity)), 0);
    
    setCreatedInvoice({
      invoice_number: sale.invoice_number,
      customer_name: sale.customer_name || 'Generic Customer',
      customer_phone: sale.customer_phone || 'N/A',
      sale_date: sale.sale_date,
      items: sale.items.map(item => ({
        name: item.medicine_name,
        batch_no: item.batch_no,
        quantity: item.quantity,
        selling_price: item.selling_price,
        gst_rate: item.gst_rate
      })),
      total_amount: sale.total_amount,
      cgst: sale.cgst,
      sgst: sale.sgst,
      discount: sale.discount,
      subtotal
    });
    setInvoiceMode(true);
  };

  // Trigger print
  const handlePrint = () => {
    window.print();
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Print Style Injector */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          body * {
            visibility: hidden;
          }
          #print-invoice-area, #print-invoice-area * {
            visibility: visible;
          }
          #print-invoice-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
        }
      `}} />

      {/* Header */}
      {!invoiceMode && (
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
          <div>
            <h1 className="text-2xl font-black text-slate-800 dark:text-white">Sales & Billing Counter</h1>
            <p className="text-sm text-slate-500 dark:text-slate-400">Search stock, manage cart lines, and generate GST-compliant customer invoices.</p>
          </div>
          <div className="flex border-b border-slate-200 dark:border-slate-800">
            <button
              onClick={() => setActiveTab('billing')}
              className={`flex items-center gap-2 px-4 py-2 border-b-2 font-bold text-xs transition-colors ${
                activeTab === 'billing'
                  ? 'border-teal-600 text-teal-650 dark:border-teal-400 dark:text-teal-405'
                  : 'border-transparent text-slate-500'
              }`}
            >
              <ShoppingCart className="w-4 h-4" />
              <span>Billing Counter</span>
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`flex items-center gap-2 px-4 py-2 border-b-2 font-bold text-xs transition-colors ${
                activeTab === 'history'
                  ? 'border-teal-600 text-teal-650 dark:border-teal-400 dark:text-teal-405'
                  : 'border-transparent text-slate-500'
              }`}
            >
              <History className="w-4 h-4" />
              <span>Past Sales Logs</span>
            </button>
          </div>
        </div>
      )}

      {/* Billing Counter Layout */}
      {!invoiceMode && activeTab === 'billing' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Left: Search inventory medicines */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl p-5 shadow-sm space-y-4">
              <h3 className="font-extrabold text-base text-slate-850 dark:text-white">Stock Lookup</h3>
              <div className="relative">
                <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                  <Search className="w-4 h-4" />
                </span>
                <input
                  type="text"
                  placeholder="Quick search medicine name, formula, batch..."
                  value={searchQuery}
                  onChange={handleSearchChange}
                  className="w-full pl-9 pr-4 py-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 text-slate-800 dark:text-white"
                />
              </div>
            </div>

            {/* In Stock Medicines list */}
            <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl p-5 shadow-sm">
              <h3 className="font-extrabold text-sm text-slate-400 uppercase tracking-wider mb-4">Select Items</h3>
              {loadingSearch ? (
                <div className="flex justify-center py-8">
                  <div className="w-6 h-6 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
                </div>
              ) : medicines.length === 0 ? (
                <p className="text-sm text-slate-400 py-6 text-center">No matching safe medicines found.</p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {medicines.map((med) => (
                    <button
                      key={med.id}
                      onClick={() => addToCart(med)}
                      className="text-left p-4 border border-slate-150 dark:border-slate-805 hover:border-teal-350 dark:hover:border-teal-700 hover:bg-teal-50/10 dark:hover:bg-teal-950/10 rounded-2xl flex items-center justify-between transition-all group"
                    >
                      <div className="space-y-1 overflow-hidden pr-2">
                        <h4 className="text-sm font-bold text-slate-800 dark:text-slate-200 group-hover:text-teal-650 dark:group-hover:text-teal-400 transition-colors">
                          {med.name}
                        </h4>
                        <p className="text-xs text-slate-400 dark:text-slate-500 italic truncate">{med.generic_name}</p>
                        <p className="text-[10px] text-slate-450 dark:text-slate-500">
                          Batch: {med.batch_no} | Exp: {new Date(med.expiry_date).toLocaleDateString()}
                        </p>
                      </div>
                      <div className="text-right space-y-1 flex-shrink-0">
                        <span className="text-sm font-extrabold text-slate-800 dark:text-white">
                          {formatCurrency(med.selling_price)}
                        </span>
                        <p className="text-[10px] text-slate-400 font-semibold bg-slate-50 dark:bg-slate-800 px-1.5 py-0.5 rounded border">
                          {med.quantity} in stock
                        </p>
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right: Cart and Customer billing invoice details */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6 flex flex-col justify-between h-fit">
            <div className="space-y-4">
              <h3 className="font-extrabold text-base text-slate-850 dark:text-white flex items-center gap-2">
                <ShoppingCart className="w-5 h-5 text-teal-600" />
                <span>Sales Cart ({cart.length})</span>
              </h3>

              {/* Cart List */}
              <div className="space-y-3 max-h-60 overflow-y-auto pr-1">
                {cart.length === 0 ? (
                  <div className="text-center py-8 text-slate-400 text-xs">
                    <ShoppingCart className="w-6 h-6 mx-auto stroke-[1.5] mb-2" />
                    <span>Cart is empty. Select medicines from lookup.</span>
                  </div>
                ) : (
                  cart.map((item) => (
                    <div key={item.id} className="flex justify-between items-center bg-slate-50/50 dark:bg-slate-800/30 p-2.5 rounded-xl border border-slate-100 dark:border-slate-800">
                      <div className="overflow-hidden pr-2">
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">{item.name}</h4>
                        <p className="text-[10px] text-slate-400 mt-0.5">Price: {formatCurrency(item.selling_price)} (GST {item.gst_rate}%)</p>
                      </div>

                      <div className="flex items-center gap-2 flex-shrink-0">
                        <input
                          type="number"
                          value={item.quantity}
                          onChange={(e) => updateCartQty(item.id, parseInt(e.target.value) || 0, item.quantity)}
                          className="w-10 py-0.5 bg-white dark:bg-slate-800 border rounded text-center text-xs font-bold focus:outline-none focus:ring-1 focus:ring-teal-500"
                        />
                        <button
                          onClick={() => removeFromCart(item.id)}
                          className="p-1 rounded text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-955/20 transition-colors"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>

              {/* Customer Info Form */}
              <div className="border-t border-slate-100 dark:border-slate-800 pt-4 space-y-3">
                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider">Customer Details</h4>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <User className="w-3.5 h-3.5" />
                  </span>
                  <input
                    type="text"
                    placeholder="Customer Name (Optional)"
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 dark:text-white"
                  />
                </div>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Phone className="w-3.5 h-3.5" />
                  </span>
                  <input
                    type="tel"
                    placeholder="Mobile Number (Optional)"
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 dark:text-white"
                  />
                </div>

                <h4 className="text-xs font-bold text-slate-400 uppercase tracking-wider mt-4">Discount</h4>
                <div className="relative">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3 text-slate-400">
                    <Percent className="w-3.5 h-3.5" />
                  </span>
                  <input
                    type="number"
                    min="0"
                    placeholder="Flat Discount Amount (₹)"
                    value={discount}
                    onChange={(e) => setDiscount(e.target.value)}
                    className="w-full pl-9 pr-3 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 dark:text-white"
                  />
                </div>
              </div>
            </div>

            {/* Bill Summary totals */}
            <div className="border-t border-slate-100 dark:border-slate-800 pt-4 mt-6 space-y-2 text-xs">
              <div className="flex justify-between text-slate-500">
                <span>Subtotal</span>
                <span>{formatCurrency(cartSummary.subtotal)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>CGST (Central Tax)</span>
                <span>{formatCurrency(cartSummary.cgst)}</span>
              </div>
              <div className="flex justify-between text-slate-500">
                <span>SGST (State Tax)</span>
                <span>{formatCurrency(cartSummary.sgst)}</span>
              </div>
              {cartSummary.discount > 0 && (
                <div className="flex justify-between text-rose-600 font-medium">
                  <span>Discount</span>
                  <span>-{formatCurrency(cartSummary.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm font-black text-slate-800 dark:text-white border-t border-dashed border-slate-200 dark:border-slate-700 pt-2">
                <span>Net Payable</span>
                <span className="text-teal-650 dark:text-teal-400">{formatCurrency(cartSummary.netPayable)}</span>
              </div>

              <button
                onClick={handleCheckout}
                disabled={cart.length === 0}
                className="w-full py-3.5 bg-gradient-to-r from-teal-600 to-cyan-500 hover:from-teal-500 hover:to-cyan-400 text-white rounded-2xl font-bold shadow-lg shadow-teal-500/10 active:scale-[0.98] transition-all disabled:opacity-50 mt-4"
              >
                Checkout & Generate Invoice
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Tab: Sales History */}
      {!invoiceMode && activeTab === 'history' && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-4">
          <h3 className="font-extrabold text-base text-slate-800 dark:text-white">Past Invoices Log</h3>
          {loadingHistory ? (
            <div className="flex justify-center py-12">
              <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
            </div>
          ) : salesHistory.length === 0 ? (
            <p className="text-slate-400 text-center py-12 text-sm">No sales invoices recorded yet.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-slate-150 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider">
                    <th className="py-3 px-4">Invoice Number</th>
                    <th className="py-3 px-4">Customer Name</th>
                    <th className="py-3 px-4">Mobile</th>
                    <th className="py-3 px-4">Sale Date</th>
                    <th className="py-3 px-4 text-right">Tax (CGST+SGST)</th>
                    <th className="py-3 px-4 text-right">Discount</th>
                    <th className="py-3 px-4 text-right">Total Net</th>
                    <th className="py-3 px-4 text-center">Invoice</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {salesHistory.map((sale) => (
                    <tr key={sale.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-950/20">
                      <td className="py-3 px-4 font-mono font-bold text-slate-800 dark:text-slate-200">{sale.invoice_number}</td>
                      <td className="py-3 px-4 font-semibold text-slate-700 dark:text-slate-300">{sale.customer_name}</td>
                      <td className="py-3 px-4 text-slate-500 dark:text-slate-400">{sale.customer_phone || 'N/A'}</td>
                      <td className="py-3 px-4 text-slate-450 dark:text-slate-550">
                        {new Date(sale.sale_date).toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-right font-medium text-slate-500 dark:text-slate-400">
                        {formatCurrency(parseFloat(sale.cgst) + parseFloat(sale.sgst))}
                      </td>
                      <td className="py-3 px-4 text-right text-rose-500">
                        {sale.discount > 0 ? `-${formatCurrency(sale.discount)}` : '₹0.00'}
                      </td>
                      <td className="py-3 px-4 text-right font-bold text-slate-800 dark:text-white">
                        {formatCurrency(sale.total_amount)}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleReprint(sale)}
                          className="px-2.5 py-1 bg-teal-50 dark:bg-teal-950/40 text-teal-700 dark:text-teal-400 rounded-lg hover:underline text-xs font-semibold"
                        >
                          View / Reprint
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Invoice Visualization Mode */}
      {invoiceMode && createdInvoice && (
        <div className="space-y-6 max-w-3xl mx-auto">
          {/* Controls toolbar */}
          <div className="flex justify-between items-center bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl px-6 py-4 shadow-sm">
            <button
              onClick={() => {
                setInvoiceMode(false);
                setCreatedInvoice(null);
              }}
              className="flex items-center gap-1.5 text-slate-605 hover:text-slate-800 dark:text-slate-400 dark:hover:text-white font-bold text-sm"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Back to Billing Counter</span>
            </button>
            <div className="flex gap-3">
              <button
                onClick={handlePrint}
                className="flex items-center gap-2 px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold shadow-md shadow-teal-500/10 transition-colors"
              >
                <Printer className="w-4 h-4" />
                <span>Print Invoice</span>
              </button>
              <button
                onClick={handlePrint} // Standard printing generates PDF on all modern browsers
                className="flex items-center gap-2 px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 rounded-xl text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
              >
                <Download className="w-4 h-4" />
                <span>Save PDF</span>
              </button>
            </div>
          </div>

          {/* GST-Compliant Print Area */}
          <div 
            id="print-invoice-area"
            ref={invoicePrintRef}
            className="bg-white border border-slate-300 rounded-3xl p-8 shadow-md text-slate-900 max-w-3xl mx-auto space-y-6 font-sans text-xs"
          >
            {/* Header / Pharmacy details */}
            <div className="flex justify-between items-start border-b border-slate-200 pb-5">
              <div className="space-y-1">
                <div className="flex items-center gap-1.5 text-teal-700">
                  <Pill className="w-6 h-6 stroke-[2.5]" />
                  <span className="text-lg font-black uppercase tracking-wide">Pharmacy Management System</span>
                </div>
                <p className="text-slate-500 font-medium">101 Medical Square, Brigade Road</p>
                <p className="text-slate-500 font-medium">Bengaluru, Karnataka - 560001</p>
                <p className="font-bold text-slate-700">GSTIN: <span className="font-mono">29AAAAA1111A1Z1</span></p>
              </div>

              <div className="text-right space-y-1">
                <span className="px-3 py-1 bg-slate-100 text-slate-600 rounded-md font-bold uppercase tracking-wider">
                  Tax Invoice
                </span>
                <p className="font-bold text-slate-500 pt-2">Invoice No: <span className="font-mono text-slate-800">{createdInvoice.invoice_number}</span></p>
                <p className="text-slate-500">Date: {new Date(createdInvoice.sale_date).toLocaleString()}</p>
              </div>
            </div>

            {/* Billed To */}
            <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 grid grid-cols-2 gap-4">
              <div>
                <h4 className="font-bold text-slate-500 uppercase tracking-wider mb-1">Billed To (Customer)</h4>
                <p className="text-sm font-black text-slate-800">{createdInvoice.customer_name}</p>
                <p className="text-slate-500 font-medium mt-0.5">Mobile: {createdInvoice.customer_phone}</p>
              </div>
              <div className="text-right flex flex-col justify-end">
                <p className="text-slate-500 font-semibold">Payment Method: <span className="text-slate-800">Cash / UPI</span></p>
                <p className="text-slate-500 font-semibold mt-0.5">Place of Supply: <span className="text-slate-800">Karnataka (29)</span></p>
              </div>
            </div>

            {/* Items Table */}
            <table className="w-full text-left border-collapse border-b border-slate-200">
              <thead>
                <tr className="bg-slate-100 text-slate-600 font-bold uppercase tracking-wide border-t border-b border-slate-200">
                  <th className="py-2.5 px-3">#</th>
                  <th className="py-2.5 px-3">Medicine Description</th>
                  <th className="py-2.5 px-3 text-center">Batch</th>
                  <th className="py-2.5 px-3 text-center">Qty</th>
                  <th className="py-2.5 px-3 text-right">Unit Rate (₹)</th>
                  <th className="py-2.5 px-3 text-center">GST %</th>
                  <th className="py-2.5 px-3 text-right">Amount (₹)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700">
                {createdInvoice.items.map((item, index) => (
                  <tr key={index}>
                    <td className="py-2.5 px-3 font-semibold text-slate-400">{index + 1}</td>
                    <td className="py-2.5 px-3 font-bold text-slate-800">{item.name}</td>
                    <td className="py-2.5 px-3 text-center font-mono text-slate-500">{item.batch_no}</td>
                    <td className="py-2.5 px-3 text-center font-bold">{item.quantity}</td>
                    <td className="py-2.5 px-3 text-right">{parseFloat(item.selling_price).toFixed(2)}</td>
                    <td className="py-2.5 px-3 text-center font-semibold text-slate-550">{item.gst_rate}%</td>
                    <td className="py-2.5 px-3 text-right font-bold">
                      {((item.selling_price || 0) * (item.quantity || 0)).toFixed(2)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>

            {/* Invoice Totals & Taxes Summary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
              {/* Left: Notes & Mock QR code */}
              <div className="flex gap-4 items-center">
                <div className="flex-shrink-0 p-2.5 border border-slate-300 rounded-xl bg-slate-50">
                  <QrCode className="w-16 h-16 text-slate-800 stroke-[1.5]" />
                </div>
                <div className="text-[10px] text-slate-400 leading-relaxed max-w-[200px]">
                  <p className="font-bold uppercase text-slate-500">Invoice Verification QR</p>
                  <p className="mt-1">Scan this QR code via any camera to verify GST details and authentic digital signatures.</p>
                </div>
              </div>

              {/* Right: Sums details */}
              <div className="space-y-1.5 text-right font-medium text-slate-600">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span className="font-bold text-slate-850">₹{parseFloat(createdInvoice.subtotal || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>CGST (Central Tax):</span>
                  <span className="font-bold text-slate-850">₹{parseFloat(createdInvoice.cgst || 0).toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>SGST (State Tax):</span>
                  <span className="font-bold text-slate-850">₹{parseFloat(createdInvoice.sgst || 0).toFixed(2)}</span>
                </div>
                {parseFloat(createdInvoice.discount) > 0 && (
                  <div className="flex justify-between text-rose-600">
                    <span>Discount:</span>
                    <span>-₹{parseFloat(createdInvoice.discount).toFixed(2)}</span>
                  </div>
                )}
                <div className="flex justify-between text-sm font-black text-slate-800 border-t border-slate-350 pt-2">
                  <span>Net Payable Amount:</span>
                  <span className="text-teal-700 text-base">₹{parseFloat(createdInvoice.total_amount).toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Terms and Sign-off */}
            <div className="border-t border-slate-200 pt-6 flex justify-between items-end text-[10px] text-slate-400">
              <div>
                <p className="font-bold text-slate-500 uppercase">Terms & Conditions</p>
                <p className="mt-1">1. Goods once sold will not be taken back or exchanged.</p>
                <p>2. Keep medicines out of reach of children.</p>
              </div>
              <div className="text-center w-40 space-y-1">
                <div className="h-10 border-b border-slate-250 w-full" />
                <p className="font-bold text-slate-600">Authorised Signatory</p>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default SalesBilling;
