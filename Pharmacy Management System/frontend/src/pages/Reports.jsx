import React, { useState, useEffect } from 'react';
import api from '../services/api';
import { useAuth } from '../contexts/AuthContext';
import { 
  BarChart3, 
  Download, 
  Printer, 
  Calendar, 
  TrendingUp, 
  Coins, 
  Pill,
  FileText,
  AlertTriangle
} from 'lucide-react';

const Reports = () => {
  const { isAdmin, isStaff, isPharmacist } = useAuth();
  
  // Tab selector: 'sales' | 'profit' | 'inventory'
  const [activeTab, setActiveTab] = useState(isStaff ? 'inventory' : 'sales');
  
  // Date filter states
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  
  // Report data states
  const [reportData, setReportData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchReport();
  }, [activeTab, startDate, endDate]);

  const fetchReport = async () => {
    try {
      setLoading(true);
      setReportData(null);
      let res;
      
      if (activeTab === 'sales') {
        res = await api.get('/reports/sales', { params: { startDate, endDate } });
      } else if (activeTab === 'profit') {
        res = await api.get('/reports/profit', { params: { startDate, endDate } });
      } else if (activeTab === 'inventory') {
        res = await api.get('/reports/inventory');
      }

      setReportData(res.data);
    } catch (err) {
      console.error('Failed to load report', err);
    } finally {
      setLoading(false);
    }
  };

  // CSV Exporter Utility
  const handleExportCSV = () => {
    if (!reportData) return;
    
    let csvContent = "";
    let fileName = `Report_${activeTab}_${new Date().toISOString().split('T')[0]}.csv`;

    if (activeTab === 'sales') {
      const headers = ["Invoice Number", "Customer Name", "Customer Phone", "Sale Date", "CGST (₹)", "SGST (₹)", "Discount (₹)", "Net Total Amount (₹)"];
      csvContent += headers.join(",") + "\n";
      
      reportData.sales.forEach(s => {
        const row = [
          s.invoice_number,
          `"${s.customer_name}"`,
          `"${s.customer_phone || ''}"`,
          s.sale_date,
          s.cgst,
          s.sgst,
          s.discount,
          s.total_amount
        ];
        csvContent += row.join(",") + "\n";
      });
    } else if (activeTab === 'profit') {
      const headers = ["Invoice", "Sale Date", "Medicine Item", "Quantity Sold", "Retail Price (₹)", "Cost Price (₹)", "Total Retail (₹)", "Total Cost (₹)", "Net Profit (₹)"];
      csvContent += headers.join(",") + "\n";
      
      reportData.items.forEach(item => {
        const row = [
          item.invoice_number,
          item.sale_date,
          `"${item.medicine_name}"`,
          item.quantity,
          item.retail_price,
          item.cost_price,
          item.total_retail,
          item.total_cost,
          item.profit
        ];
        csvContent += row.join(",") + "\n";
      });
    } else if (activeTab === 'inventory') {
      const headers = ["Medicine Item", "Generic Name", "Category", "Batch", "Stock Qty", "Cost Price (₹)", "Retail Price (₹)", "Total Cost Value (₹)", "Total Retail Value (₹)", "Potential Profit (₹)"];
      csvContent += headers.join(",") + "\n";
      
      reportData.inventory.forEach(med => {
        const row = [
          `"${med.name}"`,
          `"${med.generic_name}"`,
          `"${med.category}"`,
          med.batch_no,
          med.quantity,
          med.purchase_price,
          med.selling_price,
          med.cost_value,
          med.retail_value,
          med.potential_profit
        ];
        csvContent += row.join(",") + "\n";
      });
    }

    // Trigger Download
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement("a");
    const url = URL.createObjectURL(blob);
    link.setAttribute("href", url);
    link.setAttribute("download", fileName);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handlePrint = () => {
    window.print();
  };

  const formatCurrency = (val) => {
    return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' }).format(val);
  };

  return (
    <div className="space-y-6">
      {/* Print Styling */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          body * {
            visibility: hidden;
          }
          #print-report-area, #print-report-area * {
            visibility: visible;
          }
          #print-report-area {
            position: absolute;
            left: 0;
            top: 0;
            width: 100%;
          }
        }
      `}} />

      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h1 className="text-2xl font-black text-slate-800 dark:text-white">Reports & Business Analytics</h1>
          <p className="text-sm text-slate-500 dark:text-slate-400">Generate tax summaries, calculate profit margins, and inspect inventory valuations.</p>
        </div>

        {/* Action controls */}
        <div className="flex gap-2">
          <button
            onClick={handlePrint}
            disabled={loading || !reportData}
            className="flex items-center gap-1.5 px-4 py-2 border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-350 rounded-xl text-xs font-bold hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors disabled:opacity-50"
          >
            <Printer className="w-4 h-4" />
            <span>Print Report</span>
          </button>
          <button
            onClick={handleExportCSV}
            disabled={loading || !reportData}
            className="flex items-center gap-1.5 px-4 py-2 bg-teal-600 hover:bg-teal-500 text-white rounded-xl text-xs font-bold shadow-md shadow-teal-500/10 transition-colors disabled:opacity-50"
          >
            <Download className="w-4 h-4" />
            <span>Export CSV</span>
          </button>
        </div>
      </div>

      {/* Navigation tabs */}
      <div className="flex border-b border-slate-200 dark:border-slate-800">
        {(isAdmin || isPharmacist) && (
          <button
            onClick={() => { setActiveTab('sales'); }}
            className={`flex items-center gap-2 px-5 py-3 border-b-2 font-bold text-sm transition-colors ${
              activeTab === 'sales'
                ? 'border-teal-600 text-teal-600 dark:border-teal-400 dark:text-teal-450'
                : 'border-transparent text-slate-500 hover:text-slate-850'
            }`}
          >
            <Coins className="w-4 h-4" />
            <span>GST Sales Summary</span>
          </button>
        )}

        {isAdmin && (
          <button
            onClick={() => { setActiveTab('profit'); }}
            className={`flex items-center gap-2 px-5 py-3 border-b-2 font-bold text-sm transition-colors ${
              activeTab === 'profit'
                ? 'border-teal-600 text-teal-600 dark:border-teal-400 dark:text-teal-450'
                : 'border-transparent text-slate-500 hover:text-slate-850'
            }`}
          >
            <TrendingUp className="w-4 h-4" />
            <span>Profit Margins</span>
          </button>
        )}

        <button
          onClick={() => { setActiveTab('inventory'); }}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-bold text-sm transition-colors ${
            activeTab === 'inventory'
              ? 'border-teal-600 text-teal-600 dark:border-teal-400 dark:text-teal-405'
              : 'border-transparent text-slate-500 hover:text-slate-800'
          }`}
        >
          <Pill className="w-4 h-4" />
          <span>Inventory Valuation</span>
        </button>
      </div>

      {/* Date filters (Except for inventory valuation which is real-time) */}
      {activeTab !== 'inventory' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4 bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-850 rounded-3xl p-5 shadow-sm items-end">
          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>Start Date</span>
            </label>
            <input
              type="date"
              value={startDate}
              onChange={(e) => setStartDate(e.target.value)}
              className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-205 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 dark:text-white"
            />
          </div>

          <div className="space-y-1">
            <label className="text-xs font-bold text-slate-500 flex items-center gap-1">
              <Calendar className="w-3.5 h-3.5" />
              <span>End Date</span>
            </label>
            <input
              type="date"
              value={endDate}
              onChange={(e) => setEndDate(e.target.value)}
              className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-800 border border-slate-205 dark:border-slate-700 rounded-xl text-xs focus:outline-none focus:ring-1 focus:ring-teal-500 dark:text-white"
            />
          </div>

          <button
            onClick={() => { setStartDate(''); setEndDate(''); }}
            className="px-4 py-2 border rounded-xl text-xs font-semibold text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
          >
            Clear Date Range
          </button>
        </div>
      )}

      {/* Report Sheet Printable Canvas */}
      <div 
        id="print-report-area"
        className="bg-white dark:bg-slate-900 border border-slate-200/50 dark:border-slate-800 rounded-3xl p-6 shadow-sm space-y-6"
      >
        {/* Dynamic loading indicator */}
        {loading && (
          <div className="flex flex-col items-center justify-center py-20 gap-2">
            <div className="w-8 h-8 border-4 border-teal-500 border-t-transparent rounded-full animate-spin" />
            <p className="text-xs text-slate-400 font-bold">Compiling statement records...</p>
          </div>
        )}

        {/* Data sheet */}
        {!loading && reportData && (
          <>
            {/* Header info for printed version */}
            <div className="hidden print:flex justify-between items-center border-b pb-4 mb-4">
              <div>
                <h2 className="text-base font-extrabold uppercase text-teal-800">Smart Pharmacy Management System</h2>
                <p className="text-[10px] text-slate-400">Statement: {activeTab.toUpperCase()} Report</p>
              </div>
              <div className="text-right text-[10px] text-slate-400">
                <p>Printed: {new Date().toLocaleString()}</p>
                {startDate && <p>Period: {startDate} to {endDate || 'Today'}</p>}
              </div>
            </div>

            {/* TAB: GST Sales summary */}
            {activeTab === 'sales' && (
              <div className="space-y-6">
                {/* Summary boxes */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-slate-50 dark:bg-slate-950/20 p-4 border rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Total Sales Revenue</span>
                    <h3 className="text-lg font-black text-slate-800 dark:text-white mt-1">
                      {formatCurrency(reportData.summary.totalSales)}
                    </h3>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950/20 p-4 border rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">CGST Collected</span>
                    <h3 className="text-lg font-black text-slate-800 dark:text-white mt-1">
                      {formatCurrency(reportData.summary.totalCgst)}
                    </h3>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950/20 p-4 border rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">SGST Collected</span>
                    <h3 className="text-lg font-black text-slate-800 dark:text-white mt-1">
                      {formatCurrency(reportData.summary.totalSgst)}
                    </h3>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950/20 p-4 border rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Discounts Allowed</span>
                    <h3 className="text-lg font-black text-rose-600 dark:text-rose-455 mt-1">
                      {formatCurrency(reportData.summary.totalDiscount)}
                    </h3>
                  </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-205 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider">
                        <th className="py-3 px-4">Invoice Number</th>
                        <th className="py-3 px-4">Customer</th>
                        <th className="py-3 px-4">Sale Date</th>
                        <th className="py-3 px-4 text-right">CGST (₹)</th>
                        <th className="py-3 px-4 text-right">SGST (₹)</th>
                        <th className="py-3 px-4 text-right">Discount (₹)</th>
                        <th className="py-3 px-4 text-right">Total Net</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                      {reportData && reportData.sales && reportData.sales.map((s, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/40">
                          <td className="py-2.5 px-4 font-mono font-bold">{s.invoice_number}</td>
                          <td className="py-2.5 px-4 font-semibold">{s.customer_name}</td>
                          <td className="py-2.5 px-4 text-slate-500">{new Date(s.sale_date).toLocaleString()}</td>
                          <td className="py-2.5 px-4 text-right">{parseFloat(s.cgst).toFixed(2)}</td>
                          <td className="py-2.5 px-4 text-right">{parseFloat(s.sgst).toFixed(2)}</td>
                          <td className="py-2.5 px-4 text-right text-rose-500">
                            {s.discount > 0 ? `-${parseFloat(s.discount).toFixed(2)}` : '0.00'}
                          </td>
                          <td className="py-2.5 px-4 text-right font-bold text-slate-850 dark:text-white">
                            {formatCurrency(s.total_amount)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB: Profit margins */}
            {activeTab === 'profit' && isAdmin && (
              <div className="space-y-6">
                {/* Summary boxes */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-slate-50 dark:bg-slate-950/20 p-4 border rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Total Sales Revenue</span>
                    <h3 className="text-lg font-black text-slate-800 dark:text-white mt-1">
                      {formatCurrency(reportData.summary.totalRevenue)}
                    </h3>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950/20 p-4 border rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Inventory Cost Price</span>
                    <h3 className="text-lg font-black text-slate-800 dark:text-white mt-1">
                      {formatCurrency(reportData.summary.totalCost)}
                    </h3>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950/20 p-4 border rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Net Profit Margin</span>
                    <h3 className="text-lg font-black text-emerald-600 dark:text-emerald-450 mt-1">
                      {formatCurrency(reportData.summary.totalProfit)}
                    </h3>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950/20 p-4 border rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Profit Percentage (%)</span>
                    <h3 className="text-lg font-black text-teal-650 dark:text-teal-400 mt-1">
                      {reportData.summary.profitPercentage.toFixed(1)}%
                    </h3>
                  </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-205 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider">
                        <th className="py-3 px-4">Invoice</th>
                        <th className="py-3 px-4">Sale Date</th>
                        <th className="py-3 px-4">Medicine Item</th>
                        <th className="py-3 px-4 text-center">Qty Sold</th>
                        <th className="py-3 px-4 text-right">Retail Price</th>
                        <th className="py-3 px-4 text-right">Cost Price</th>
                        <th className="py-3 px-4 text-right">Total Cost</th>
                        <th className="py-3 px-4 text-right">Net Profit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-350">
                      {reportData && reportData.items && reportData.items.map((item, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/40">
                          <td className="py-2.5 px-4 font-mono font-semibold">{item.invoice_number}</td>
                          <td className="py-2.5 px-4 text-slate-500">{new Date(item.sale_date).toLocaleDateString()}</td>
                          <td className="py-2.5 px-4 font-bold text-slate-850 dark:text-slate-200">{item.medicine_name}</td>
                          <td className="py-2.5 px-4 text-center font-bold">{item.quantity}</td>
                          <td className="py-2.5 px-4 text-right">{parseFloat(item.retail_price).toFixed(2)}</td>
                          <td className="py-2.5 px-4 text-right text-slate-500">{parseFloat(item.cost_price).toFixed(2)}</td>
                          <td className="py-2.5 px-4 text-right">{parseFloat(item.total_cost).toFixed(2)}</td>
                          <td className="py-2.5 px-4 text-right font-bold text-emerald-600 dark:text-emerald-450">
                            {formatCurrency(item.profit)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* TAB: Inventory valuation */}
            {activeTab === 'inventory' && (
              <div className="space-y-6">
                {/* Summary boxes */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="bg-slate-50 dark:bg-slate-950/20 p-4 border rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Unique Medicines</span>
                    <h3 className="text-lg font-black text-slate-800 dark:text-white mt-1">
                      {reportData.summary.totalItems}
                    </h3>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950/20 p-4 border rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Total Units in Stock</span>
                    <h3 className="text-lg font-black text-slate-800 dark:text-white mt-1">
                      {reportData.summary.totalStock}
                    </h3>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950/20 p-4 border rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Valuation at Cost</span>
                    <h3 className="text-lg font-black text-slate-850 dark:text-white mt-1">
                      {formatCurrency(reportData.summary.totalCostValue)}
                    </h3>
                  </div>
                  <div className="bg-slate-50 dark:bg-slate-950/20 p-4 border rounded-2xl">
                    <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Valuation at Retail</span>
                    <h3 className="text-lg font-black text-teal-650 dark:text-teal-400 mt-1">
                      {formatCurrency(reportData.summary.totalRetailValue)}
                    </h3>
                  </div>
                </div>

                {/* Table */}
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="border-b border-slate-205 dark:border-slate-800 text-slate-400 font-bold uppercase tracking-wider">
                        <th className="py-3 px-4">Medicine Item</th>
                        <th className="py-3 px-4">Batch</th>
                        <th className="py-3 px-4 text-center">Stock Qty</th>
                        <th className="py-3 px-4 text-right">Cost Price (₹)</th>
                        <th className="py-3 px-4 text-right">Selling Price (₹)</th>
                        <th className="py-3 px-4 text-right">Cost Value</th>
                        <th className="py-3 px-4 text-right">Retail Value</th>
                        <th className="py-3 px-4 text-right">Potential Profit</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-slate-700 dark:text-slate-300">
                      {reportData && reportData.inventory && reportData.inventory.map((med, idx) => (
                        <tr key={idx} className="hover:bg-slate-50/40">
                          <td className="py-2.5 px-4 font-bold text-slate-800 dark:text-slate-200">
                            <div>{med.name}</div>
                            <span className="text-[10px] text-slate-400 italic">{med.generic_name}</span>
                          </td>
                          <td className="py-2.5 px-4 font-mono text-slate-500">{med.batch_no}</td>
                          <td className="py-2.5 px-4 text-center">
                            <span className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              med.quantity === 0
                                ? 'bg-rose-50 text-rose-600'
                                : med.quantity <= med.reorder_level
                                ? 'bg-amber-50 text-amber-600'
                                : 'bg-slate-50 text-slate-600 dark:bg-slate-850 dark:text-slate-350'
                            }`}>
                              {med.quantity}
                            </span>
                          </td>
                          <td className="py-2.5 px-4 text-right">{parseFloat(med.purchase_price).toFixed(2)}</td>
                          <td className="py-2.5 px-4 text-right font-semibold">{parseFloat(med.selling_price).toFixed(2)}</td>
                          <td className="py-2.5 px-4 text-right">{formatCurrency(med.cost_value)}</td>
                          <td className="py-2.5 px-4 text-right">{formatCurrency(med.retail_value)}</td>
                          <td className="py-2.5 px-4 text-right font-bold text-emerald-600 dark:text-emerald-450">
                            {formatCurrency(med.potential_profit)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default Reports;
