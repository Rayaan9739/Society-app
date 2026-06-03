import React, { useRef, useState, useEffect } from "react";

function Sales({ products, totals }) {
  const tableRef = useRef(null);
  const [resetTime, setResetTime] = useState(() => {
    const savedResetTime = localStorage.getItem('salesResetTime');
    return savedResetTime ? parseInt(savedResetTime) : Date.now() + 24 * 60 * 60 * 1000;
  });
  const [salesData, setSalesData] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [timeUntilReset, setTimeUntilReset] = useState("24:00:00");

  // FIXED: Auto-update timer every second
  useEffect(() => {
    const updateTimer = () => {
      const now = Date.now();
      const timeLeft = resetTime - now;
      
      if (timeLeft <= 0) {
        setTimeUntilReset("00:00:00");
        // Reset time has passed, set new reset time 24 hours from now
        const newResetTime = now + 24 * 60 * 60 * 1000;
        setResetTime(newResetTime);
        localStorage.setItem('salesResetTime', newResetTime.toString());
        return;
      }

      const hours = Math.floor(timeLeft / (1000 * 60 * 60));
      const minutes = Math.floor((timeLeft % (1000 * 60 * 60)) / (1000 * 60));
      const seconds = Math.floor((timeLeft % (1000 * 60)) / 1000);

      setTimeUntilReset(
        `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`
      );
    };

    // Update immediately
    updateTimer();

    // Update every second
    const interval = setInterval(updateTimer, 1000);

    return () => clearInterval(interval);
  }, [resetTime]);

  // Fetch sales data from products
  useEffect(() => {
    fetchSalesData();
  }, [products]);

  const fetchSalesData = async () => {
    try {
      setLoading(true);
      setError(null);
      
      if (!products || products.length === 0) {
        console.log("No products available for sales data");
        setSalesData([]);
        return;
      }

      console.log("📊 Fetching sales data for products:", products);
      
      // FIXED: Properly separate UPI and Cash sales
      const calculatedSalesData = products.map((product, index) => {
        // Get sales amounts directly from product data
        const upiSales = product.upi_sales || 0;
        const cashSales = product.cash_sales || 0;
        
        // Calculate quantity sold from UPI and Cash transactions
        const upiQuantity = upiSales / (product.price || 1);
        const cashQuantity = cashSales / (product.price || 1);
        const totalQuantitySold = Math.round(upiQuantity + cashQuantity);

        return {
          slNo: index + 1,
          productId: product.id,
          productName: product.name || 'Unknown Product',
          gst: parseFloat(product.gst || 18),
          quantitySold: totalQuantitySold,
          upiAmount: parseFloat(upiSales.toFixed(2)),
          cashAmount: parseFloat(cashSales.toFixed(2)),
          total: parseFloat((upiSales + cashSales).toFixed(2))
        };
      });

      console.log("✅ Calculated sales data:", calculatedSalesData);
      setSalesData(calculatedSalesData);
      
    } catch (error) {
      console.error("❌ Error fetching sales data:", error);
      setError("Failed to load sales data");
      setSalesData([]);
    } finally {
      setLoading(false);
    }
  };

  // Check if we should show zero values (after reset time)
  const shouldReset = Date.now() >= resetTime;

  // FIXED: Calculate totals correctly from sales data
  const grandTotals = shouldReset ? {
    quantitySold: 0,
    upiAmount: 0,
    cashAmount: 0,
    total: 0
  } : {
    quantitySold: Math.max(0, salesData.reduce((sum, item) => sum + (item.quantitySold || 0), 0)),
    upiAmount: Math.max(0, salesData.reduce((sum, item) => sum + (item.upiAmount || 0), 0)),
    cashAmount: Math.max(0, salesData.reduce((sum, item) => sum + (item.cashAmount || 0), 0)),
    total: Math.max(0, salesData.reduce((sum, item) => sum + (item.total || 0), 0))
  };

  const downloadPDF = () => {
    const currentSalesData = shouldReset ? salesData.map(item => ({
      ...item,
      quantitySold: 0,
      upiAmount: 0,
      cashAmount: 0,
      total: 0
    })) : salesData;

    const currentGrandTotals = shouldReset ? {
      quantitySold: 0,
      upiAmount: 0,
      cashAmount: 0,
      total: 0
    } : grandTotals;

    // Create a simple HTML content for the PDF
    const htmlContent = `
      <!DOCTYPE html>
      <html>
      <head>
        <title>Sales Report</title>
        <style>
          body { font-family: Arial, sans-serif; margin: 20px; }
          .header { text-align: center; margin-bottom: 30px; }
          .title { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
          .date { font-size: 14px; color: #666; }
          table { width: 100%; border-collapse: collapse; margin: 20px 0; }
          th, td { border: 1px solid #ddd; padding: 8px; text-align: left; }
          th { background-color: #2980b9; color: white; font-weight: bold; }
          tr:nth-child(even) { background-color: #f2f2f2; }
          .total-row { background-color: #27ae60 !important; color: white; font-weight: bold; }
          .summary { margin-top: 30px; padding: 15px; background-color: #f8f9fa; border-radius: 5px; }
          .footer { margin-top: 30px; text-align: center; font-size: 12px; color: #666; }
          .reset-info { background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 10px; border-radius: 5px; margin-bottom: 20px; }
        </style>
      </head>
      <body>
        <div class="header">
          <div class="title">SALES REPORT</div>
          <div class="date">Generated on: ${new Date().toLocaleDateString()}</div>
          ${shouldReset ? '<div class="reset-info"><strong>Note:</strong> Data has been reset for the new period</div>' : ''}
        </div>
        
        <table>
          <thead>
            <tr>
              <th>SL.No</th>
              <th>Product Name</th>
              <th>Quantity Sold</th>
              <th>GST (%)</th>
              <th>UPI (₹)</th>
              <th>CASH (₹)</th>
              <th>Total (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${currentSalesData.map(item => `
              <tr>
                <td>${item.slNo}</td>
                <td>${item.productName}</td>
                <td>${item.quantitySold}</td>
                <td>${(item.gst ?? 18)}%</td>
                <td>₹${item.upiAmount.toFixed(2)}</td>
                <td>₹${item.cashAmount.toFixed(2)}</td>
                <td>₹${item.total.toFixed(2)}</td>
              </tr>
            `).join('')}
            <tr class="total-row">
              <td colspan="2">GRAND TOTAL</td>
              <td>${currentGrandTotals.quantitySold}</td>
              <td>-</td>
              <td>₹${currentGrandTotals.upiAmount.toFixed(2)}</td>
              <td>₹${currentGrandTotals.cashAmount.toFixed(2)}</td>
              <td>₹${currentGrandTotals.total.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
        
        <div class="summary">
          <h3>SUMMARY</h3>
          <p><strong>Total Products Sold:</strong> ${currentGrandTotals.quantitySold}</p>
          <p><strong>UPI Collection:</strong> ₹${currentGrandTotals.upiAmount.toFixed(2)}</p>
          <p><strong>Cash Collection:</strong> ₹${currentGrandTotals.cashAmount.toFixed(2)}</p>
          <p><strong>Overall Collection:</strong> ₹${currentGrandTotals.total.toFixed(2)}</p>
        </div>
        
        <div class="footer">
          SOCIETY Management System - Generated by Sales Module<br>
          Next reset: ${new Date(resetTime).toLocaleString()}
        </div>
      </body>
      </html>
    `;

    // Create a blob and download
    const blob = new Blob([htmlContent], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sales-report-${new Date().toISOString().split('T')[0]}.html`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const downloadPrintablePDF = () => {
    const currentSalesData = shouldReset ? salesData.map(item => ({
      ...item,
      quantitySold: 0,
      upiAmount: 0,
      cashAmount: 0,
      total: 0
    })) : salesData;

    const currentGrandTotals = shouldReset ? {
      quantitySold: 0,
      upiAmount: 0,
      cashAmount: 0,
      total: 0
    } : grandTotals;

    const printContent = `
      <div style="font-family: Arial, sans-serif; padding: 20px;">
        <div style="text-align: center; margin-bottom: 30px;">
          <h1 style="font-size: 24px; font-weight: bold; margin-bottom: 10px;">SALES REPORT</h1>
          <p style="font-size: 14px; color: #666;">Generated on: ${new Date().toLocaleDateString()}</p>
          ${shouldReset ? `<div style="background-color: #fff3cd; border: 1px solid #ffeaa7; padding: 10px; border-radius: 5px; margin-bottom: 20px;">
            <strong>Note:</strong> Data has been reset for the new period
          </div>` : ''}
        </div>
        
        <table style="width: 100%; border-collapse: collapse; margin: 20px 0;">
          <thead>
            <tr style="background-color: #2980b9; color: white;">
              <th style="border: 1px solid #ddd; padding: 8px; text-align: left;">SL.No</th>
              <th style="border: 1px solid #ddd; padding: 8px; text-align: left;">Product Name</th>
              <th style="border: 1px solid #ddd; padding: 8px; text-align: right;">Quantity Sold</th>
              <th style="border: 1px solid #ddd; padding: 8px; text-align: right;">GST (%)</th>
              <th style="border: 1px solid #ddd; padding: 8px; text-align: right;">UPI (₹)</th
              <th style="border: 1px solid #ddd; padding: 8px; text-align: right;">CASH (₹)</th>
              <th style="border: 1px solid #ddd; padding: 8px; text-align: right;">Total (₹)</th>
            </tr>
          </thead>
          <tbody>
            ${currentSalesData.map(item => `
              <tr style="border: 1px solid #ddd;">
                <td style="border: 1px solid #ddd; padding: 8px;">${item.slNo}</td>
                <td style="border: 1px solid #ddd; padding: 8px;">${item.productName}</td>
                <td style=\"border: 1px solid #ddd; padding: 8px; text-align: right;\">${item.quantitySold}</td>
                <td style=\"border: 1px solid #ddd; padding: 8px; text-align: right;\">${(item.gst ?? 18)}%</td>
                <td style=\"border: 1px solid #ddd; padding: 8px; text-align: right;\">₹${item.upiAmount.toFixed(2)}</td>
                <td style="border: 1px solid #ddd; padding: 8px; text-align: right;">₹${item.cashAmount.toFixed(2)}</td>
                <td style="border: 1px solid #ddd; padding: 8px; text-align: right;">₹${item.total.toFixed(2)}</td>
              </tr>
            `).join('')}
            <tr style="background-color: #27ae60; color: white; font-weight: bold;">
              <td style="border: 1px solid #ddd; padding: 8px;" colspan="2">GRAND TOTAL</td>
              <td style="border: 1px solid #ddd; padding: 8px; text-align: right;">${currentGrandTotals.quantitySold}</td>
              <td style="border: 1px solid #ddd; padding: 8px; text-align: right;">-</td>
              <td style="border: 1px solid #ddd; padding: 8px; text-align: right;">₹${currentGrandTotals.upiAmount.toFixed(2)}</td>
              <td style="border: 1px solid #ddd; padding: 8px; text-align: right;">₹${currentGrandTotals.cashAmount.toFixed(2)}</td>
              <td style="border: 1px solid #ddd; padding: 8px; text-align: right;">₹${currentGrandTotals.total.toFixed(2)}</td>
            </tr>
          </tbody>
        </table>
        
        <div style="margin-top: 30px; padding: 15px; background-color: #f8f9fa; border-radius: 5px;">
          <h3 style="margin-bottom: 10px;">SUMMARY</h3>
          <p><strong>Total Products Sold:</strong> ${currentGrandTotals.quantitySold}</p>
          <p><strong>UPI Collection:</strong> ₹${currentGrandTotals.upiAmount.toFixed(2)}</p>
          <p><strong>Cash Collection:</strong> ₹${currentGrandTotals.cashAmount.toFixed(2)}</p>
          <p><strong>Overall Collection:</strong> ₹${currentGrandTotals.total.toFixed(2)}</p>
        </div>
        
        <div style="margin-top: 30px; text-align: center; font-size: 12px; color: #666;">
          SOCIETY Management System - Generated by Sales Module<br>
          Next reset: ${new Date(resetTime).toLocaleString()}
        </div>
      </div>
    `;

    const printWindow = window.open('', '_blank');
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Sales Report</title>
        <style>
          @media print {
            body { margin: 0; }
            .no-print { display: none !important; }
          }
        </style>
      </head>
      <body>
        ${printContent}
        <script>
          window.onload = function() {
            window.print();
            setTimeout(() => window.close(), 500);
          };
        </script>
      </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Refresh sales data
  const handleRefresh = () => {
    fetchSalesData();
  };

  if (loading) {
    return (
      <div className="container mx-auto p-4">
        <div className="bg-black bg-opacity-20 backdrop-blur-md rounded-lg shadow-xl p-6 border border-white border-opacity-20">
          <div className="text-center py-8">
            <div className="text-white text-xl">Loading Sales Data...</div>
            <div className="text-amber-400 animate-pulse mt-2">Please wait</div>
          </div>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="container mx-auto p-4">
        <div className="bg-black bg-opacity-20 backdrop-blur-md rounded-lg shadow-xl p-6 border border-white border-opacity-20">
          <div className="text-center py-8">
            <div className="text-red-400 text-xl mb-4">Error Loading Sales Data</div>
            <div className="text-white mb-4">{error}</div>
            <button
              onClick={handleRefresh}
              className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="container mx-auto p-4">
      <div className="bg-black bg-opacity-20 backdrop-blur-md rounded-lg shadow-xl p-6 border border-white border-opacity-20">
        
        {/* Header Section */}
        <div className="flex flex-col md:flex-row justify-between items-center mb-6">
          <div>
            <h1 className="text-2xl font-bold text-white mb-2">Sales Report</h1>
            <p className="text-white text-opacity-70">
              Daily sales overview with payment method separation
            </p>
            <div className="mt-2 flex items-center gap-2 text-sm">
              {/* FIXED: Use auto-updating timeUntilReset state */}
              <span className="bg-blue-100 text-blue-800 px-2 py-1 rounded">
                Next reset in: {timeUntilReset}
              </span>
              {shouldReset && (
                <span className="bg-green-100 text-green-800 px-2 py-1 rounded">
                  Fresh Period Started
                </span>
              )}
              <button
                onClick={handleRefresh}
                className="bg-gray-600 hover:bg-gray-700 text-white px-2 py-1 rounded text-sm"
              >
                Refresh
              </button>
            </div>
          </div>
          <div className="flex gap-2 mt-4 md:mt-0">
            <button
              onClick={downloadPDF}
              className="flex items-center gap-2 bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
              </svg>
              Download HTML
            </button>
            <button
              onClick={downloadPrintablePDF}
              className="flex items-center gap-2 bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 17h2a2 2 0 002-2v-4a2 2 0 00-2-2H5a2 2 0 00-2 2v4a2 2 0 002 2h2m2 4h6a2 2 0 002-2v-4a2 2 0 00-2-2H9a2 2 0 00-2 2v4a2 2 0 002 2zm8-12V5a2 2 0 00-2-2H9a2 2 0 00-2 2v4h10z" />
              </svg>
              Print PDF
            </button>
          </div>
        </div>

        {/* Summary Cards */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-blue-900 bg-opacity-50 p-4 rounded-lg border border-blue-400">
            <h3 className="text-blue-300 text-sm font-semibold">Total Products</h3>
            <p className="text-2xl font-bold text-blue-200">{salesData.length}</p>
          </div>
          <div className="bg-green-900 bg-opacity-50 p-4 rounded-lg border border-green-400">
            <h3 className="text-green-300 text-sm font-semibold">Items Sold</h3>
            <p className="text-2xl font-bold text-green-200">{grandTotals.quantitySold}</p>
          </div>
          <div className="bg-purple-900 bg-opacity-50 p-4 rounded-lg border border-purple-400">
            <h3 className="text-purple-300 text-sm font-semibold">UPI Collection</h3>
            <p className="text-2xl font-bold text-purple-200">₹{grandTotals.upiAmount.toFixed(2)}</p>
          </div>
          <div className="bg-amber-900 bg-opacity-50 p-4 rounded-lg border border-amber-400">
            <h3 className="text-amber-300 text-sm font-semibold">Cash Collection</h3>
            <p className="text-2xl font-bold text-amber-200">₹{grandTotals.cashAmount.toFixed(2)}</p>
          </div>
        </div>

        {/* Sales Table */}
        <div ref={tableRef} className="bg-white bg-opacity-10 rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="bg-black bg-opacity-40">
                  <th className="px-4 py-3 text-left text-white font-semibold text-sm">SL.No</th>
                  <th className="px-4 py-3 text-left text-white font-semibold text-sm">Product Name</th>
                  <th className="px-4 py-3 text-right text-white font-semibold text-sm">Quantity Sold</th>
                  <th className="px-4 py-3 text-right text-white font-semibold text-sm">UPI (₹)</th>
                  <th className="px-4 py-3 text-right text-white font-semibold text-sm">CASH (₹)</th>
                  <th className="px-4 py-3 text-right text-white font-semibold text-sm">Total (₹)</th>
                </tr>
              </thead>
              <tbody>
                {salesData.map((sale) => (
                  <tr key={sale.slNo} className="border-b border-white border-opacity-10 hover:bg-white hover:bg-opacity-5 transition-colors">
                    <td className="px-4 py-3 text-white text-sm">{sale.slNo}</td>
                    <td className="px-4 py-3 text-white text-sm font-medium">{sale.productName}</td>
                    <td className="px-4 py-3 text-white text-sm text-right">{sale.quantitySold}</td>
                    <td className="px-4 py-3 text-green-400 text-sm text-right">₹{sale.upiAmount.toFixed(2)}</td>
                    <td className="px-4 py-3 text-yellow-400 text-sm text-right">₹{sale.cashAmount.toFixed(2)}</td>
                    <td className="px-4 py-3 text-white text-sm text-right font-semibold">₹{sale.total.toFixed(2)}</td>
                  </tr>
                ))}
                
                {/* Grand Total Row */}
                {salesData.length > 0 && (
                  <tr className="bg-black bg-opacity-40 font-bold">
                    <td className="px-4 py-3 text-white text-sm" colSpan="2">GRAND TOTAL</td>
                    <td className="px-4 py-3 text-white text-sm text-right">{grandTotals.quantitySold}</td>
                    <td className="px-4 py-3 text-white text-sm text-right">₹{grandTotals.upiAmount.toFixed(2)}</td>
                    <td className="px-4 py-3 text-white text-sm text-right">₹{grandTotals.cashAmount.toFixed(2)}</td>
                    <td className="px-4 py-3 text-white text-sm text-right">₹{grandTotals.total.toFixed(2)}</td>
                  </tr>
                )}
              </tbody>
            </table>
            
            {salesData.length === 0 && (
              <div className="text-center py-8">
                <div className="text-white text-opacity-70">No sales data available</div>
                <button
                  onClick={handleRefresh}
                  className="mt-2 bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg transition-colors duration-200"
                >
                  Refresh Data
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Additional Summary */}
        {salesData.length > 0 && (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-black bg-opacity-30 rounded-lg p-4 border border-white border-opacity-20">
              <h3 className="text-white font-semibold mb-2">Payment Method Distribution</h3>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-green-300 text-sm">UPI Payments</span>
                  <span className="text-white font-medium">₹{grandTotals.upiAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-yellow-300 text-sm">Cash Payments</span>
                  <span className="text-white font-medium">₹{grandTotals.cashAmount.toFixed(2)}</span>
                </div>
                <div className="border-t border-white border-opacity-20 pt-2 mt-2">
                  <div className="flex justify-between items-center">
                    <span className="text-white font-semibold">Total Revenue</span>
                    <span className="text-white font-bold">₹{grandTotals.total.toFixed(2)}</span>
                  </div>
                </div>
              </div>
            </div>
            
            <div className="bg-black bg-opacity-30 rounded-lg p-4 border border-white border-opacity-20">
              <h3 className="text-white font-semibold mb-2">Sales Performance</h3>
              <div className="space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-white text-sm">Total Products</span>
                  <span className="text-white font-medium">{salesData.length}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-white text-sm">Units Sold</span>
                  <span className="text-white font-medium">{grandTotals.quantitySold}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-white text-sm">Average per Product</span>
                  <span className="text-white font-medium">
                    ₹{salesData.length > 0 ? Math.max(0, Math.round(grandTotals.total / salesData.length)) : 0}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default Sales;