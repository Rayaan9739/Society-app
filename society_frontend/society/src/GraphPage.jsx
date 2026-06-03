import React, { useState, useMemo } from "react";
import { Doughnut, Line, Bar } from "react-chartjs-2";
import {
  Chart as ChartJS,
  ArcElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler,
} from "chart.js";

ChartJS.register(
  ArcElement,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

function GraphPage({ totals, products, onClearData, graphHistory, onSaveGraph }) {
  const [selectedProduct, setSelectedProduct] = useState("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [graphType, setGraphType] = useState("sales");
  const [showAllProducts, setShowAllProducts] = useState(false);
  const [isRefreshed, setIsRefreshed] = useState(false);
  const [chartType, setChartType] = useState("doughnut"); // doughnut | line | bar
  const [activeTab, setActiveTab] = useState("live"); // live | historical | saved
  
  const safeTotals = totals || { UPI: 0, CASH: 0 };
  const safeProducts = products || [];
  const safeGraphHistory = graphHistory || [];

  // Function to find saved graph data for a specific date
  const findSavedGraphData = (targetDate, selectedProduct, graphType) => {
    const dateString = new Date(targetDate).toLocaleDateString();
    
    // Look for saved graphs that match the date, product, and type
    const matchingGraph = safeGraphHistory.find(record => {
      const recordDate = new Date(record.timestamp).toLocaleDateString();
      const recordData = record.data || record.graph_data || {};
      
      // Check if date matches
      const dateMatches = recordDate === dateString;
      
      // Check if product filter matches (if the saved graph has this info)
      const productMatches = recordData.selectedProduct === selectedProduct || selectedProduct === "all";
      
      // Check if graph type matches (if the saved graph has this info) 
      const typeMatches = recordData.graphType === graphType || !recordData.graphType;
      
      return dateMatches && productMatches && typeMatches;
    });
    
    if (matchingGraph) {
      console.log('📊 Found saved graph data for date:', dateString, matchingGraph);
      
      // Extract data from saved record
      const savedData = matchingGraph.data || matchingGraph.graph_data || {};
      
      // Return the saved data or construct from totals
      return {
        UPI: savedData.UPI || matchingGraph.totals?.UPI || 0,
        CASH: savedData.CASH || matchingGraph.totals?.CASH || 0,
        total: (savedData.UPI || matchingGraph.totals?.UPI || 0) + (savedData.CASH || matchingGraph.totals?.CASH || 0),
        stock: savedData.stock || 0,
        sold: savedData.sold || 0,
        isSavedData: true // Mark as saved data
      };
    }
    
    return null;
  };

  // Function to aggregate data across a date range
  const aggregateDataForDateRange = (fromDate, toDate, selectedProduct, graphType) => {
    const startDate = new Date(fromDate);
    const endDate = new Date(toDate);
    
    let aggregatedData = {
      UPI: 0,
      CASH: 0,
      total: 0,
      stock: 0,
      sold: 0,
      savedDatesCount: 0,
      totalDaysInRange: 0,
      isSavedData: false,
      isPartialSavedData: false
    };
    
    // Calculate total days in range
    const timeDiff = endDate.getTime() - startDate.getTime();
    const totalDays = Math.ceil(timeDiff / (1000 * 3600 * 24)) + 1;
    aggregatedData.totalDaysInRange = totalDays;
    
    // Loop through each date in the range
    for (let d = new Date(startDate); d <= endDate; d.setDate(d.getDate() + 1)) {
      const currentDateString = d.toISOString().split('T')[0];
      
      // Check if we have saved data for this date
      const savedData = findSavedGraphData(currentDateString, selectedProduct, graphType);
      
      if (savedData) {
        // Add saved data to aggregation
        aggregatedData.UPI += savedData.UPI || 0;
        aggregatedData.CASH += savedData.CASH || 0;
        aggregatedData.stock += savedData.stock || 0;
        aggregatedData.sold += savedData.sold || 0;
        aggregatedData.savedDatesCount++;
        aggregatedData.isSavedData = true;
      } else {
        // Generate historical data for missing dates
        const historicalData = generateHistoricalData(currentDateString, selectedProduct, graphType);
        aggregatedData.UPI += historicalData.UPI || 0;
        aggregatedData.CASH += historicalData.CASH || 0;
        aggregatedData.stock += historicalData.stock || 0;
        aggregatedData.sold += historicalData.sold || 0;
      }
    }
    
    // Calculate total and determine if it's partial saved data
    aggregatedData.total = aggregatedData.UPI + aggregatedData.CASH;
    aggregatedData.isPartialSavedData = aggregatedData.savedDatesCount > 0 && aggregatedData.savedDatesCount < totalDays;
    
    console.log(`📊 Aggregated data for range ${fromDate} to ${toDate}:`, aggregatedData);
    
    return aggregatedData;
  };

  // Function to generate simulated historical data for any date
  const generateHistoricalData = (targetDate, selectedProduct, graphType) => {
    const date = new Date(targetDate);
    const dayOfYear = Math.floor((date - new Date(date.getFullYear(), 0, 0)) / 86400000);
    
    // Generate consistent pseudo-random data based on the date
    const seed = dayOfYear + date.getFullYear();
    const random = (seed * 9301 + 49297) % 233280 / 233280;
    
    let data = { UPI: 0, CASH: 0, total: 0, stock: 0, sold: 0 };
    
    if (selectedProduct === "all") {
      if (graphType === "sales") {
        // Generate historical sales data for all products
        data.UPI = Math.floor(random * 5000) + 1000; // Random UPI sales between 1000-6000
        data.CASH = Math.floor((random * 0.7) * 3000) + 500; // Random CASH sales between 500-2500
        data.total = data.UPI + data.CASH;
      } else {
        // Generate historical stock data for all products
        data.stock = Math.floor(random * 200) + 50; // Random stock between 50-250
        data.sold = Math.floor((random * 0.8) * 100) + 20; // Random sold between 20-100
        data.total = data.stock + data.sold;
      }
    } else {
      // Generate historical data for specific product
      const productIndex = safeProducts.findIndex(p => p.id == selectedProduct);
      const productSeed = seed + (productIndex + 1) * 1000;
      const productRandom = (productSeed * 9301 + 49297) % 233280 / 233280;
      
      if (graphType === "sales") {
        data.UPI = Math.floor(productRandom * 1000) + 100;
        data.CASH = Math.floor((productRandom * 0.6) * 500) + 50;
        data.total = data.UPI + data.CASH;
      } else {
        data.stock = Math.floor(productRandom * 50) + 10;
        data.sold = Math.floor((productRandom * 0.7) * 30) + 5;
        data.total = data.stock + data.sold;
      }
    }
    
    return data;
  };

  // Check if the selected date range includes today
  const isDateRangeIncludingToday = useMemo(() => {
    const today = new Date().toISOString().split('T')[0]; // Today in YYYY-MM-DD format
    
    // If no dates are selected, we're showing today's data
    if (!dateFrom && !dateTo) {
      return true;
    }
    
    // Check if today falls within the selected range
    const todayDate = new Date(today);
    const fromDate = dateFrom ? new Date(dateFrom) : new Date('1900-01-01');
    const toDate = dateTo ? new Date(dateTo) : new Date('2100-12-31');
    
    return todayDate >= fromDate && todayDate <= toDate;
  }, [dateFrom, dateTo]);

  // Calculate filtered data based on product, date, and graph type selections
  const filteredData = useMemo(() => {
    // If refreshed, return zero values to show empty graph
    if (isRefreshed) {
      return { UPI: 0, CASH: 0, total: 0, stock: 0, sold: 0, isSavedData: false };
    }
    
    let data = { UPI: 0, CASH: 0, total: 0, stock: 0, sold: 0, isSavedData: false };

    // Check if specific dates are selected
    if (dateFrom || dateTo) {
      // Handle date range vs single date
      if (dateFrom && dateTo && dateFrom !== dateTo) {
        // Date range selected - aggregate data across all dates in range
        const aggregatedData = aggregateDataForDateRange(dateFrom, dateTo, selectedProduct, graphType);
        return aggregatedData;
      } else {
        // Single date selected
        const targetDate = dateFrom || dateTo || new Date().toISOString().split('T')[0];
        
        // First check if we have saved data for this specific date
        const savedData = findSavedGraphData(targetDate, selectedProduct, graphType);
        if (savedData) {
          return savedData;
        }
      }
      
      if (isDateRangeIncludingToday) {
        // Date range includes today, show current data
        if (selectedProduct === "all") {
          if (graphType === "sales") {
            data.UPI = safeTotals.UPI || 0;
            data.CASH = safeTotals.CASH || 0;
            
            // Fallback: if safeTotals is empty, calculate from individual products
            if (data.UPI === 0 && data.CASH === 0 && safeProducts.length > 0) {
              data.UPI = safeProducts.reduce((sum, p) => sum + (p.upi_sales || 0), 0);
              data.CASH = safeProducts.reduce((sum, p) => sum + (p.cash_sales || 0), 0);
            }
            
            data.total = data.UPI + data.CASH;
          } else if (graphType === "stock") {
            data.stock = safeProducts.reduce((sum, product) => sum + (product.quantity || 0), 0);
            data.sold = safeProducts.reduce((sum, product) => {
              const sold = Math.max(0, (product.initial_stock || product.initialStock || product.quantity) - product.quantity);
              return sum + sold;
            }, 0);
            data.total = data.stock + data.sold;
          }
        } else {
          const product = safeProducts.find(p => p.id == selectedProduct);
          if (product) {
            if (graphType === "sales") {
              data.UPI = product.upi_sales || 0;
              data.CASH = product.cash_sales || 0;
              data.total = data.UPI + data.CASH;
            } else if (graphType === "stock") {
              data.stock = product.quantity || 0;
              data.sold = Math.max(0, (product.initial_stock || product.initialStock || product.quantity) - product.quantity);
              data.total = data.stock + data.sold;
            }
          }
        }
      } else {
        // Date range doesn't include today - generate historical data
        const targetDate = dateFrom || dateTo || new Date().toISOString().split('T')[0];
        data = generateHistoricalData(targetDate, selectedProduct, graphType);
      }
    } else {
      // No dates selected, show current day data
      if (selectedProduct === "all") {
        if (graphType === "sales") {
          data.UPI = safeTotals.UPI || 0;
          data.CASH = safeTotals.CASH || 0;
          
          if (data.UPI === 0 && data.CASH === 0 && safeProducts.length > 0) {
            data.UPI = safeProducts.reduce((sum, p) => sum + (p.upi_sales || 0), 0);
            data.CASH = safeProducts.reduce((sum, p) => sum + (p.cash_sales || 0), 0);
          }
          
          data.total = data.UPI + data.CASH;
        } else if (graphType === "stock") {
          data.stock = safeProducts.reduce((sum, product) => sum + (product.quantity || 0), 0);
          data.sold = safeProducts.reduce((sum, product) => {
            const sold = Math.max(0, (product.initial_stock || product.initialStock || product.quantity) - product.quantity);
            return sum + sold;
          }, 0);
          data.total = data.stock + data.sold;
        }
      } else {
        const product = safeProducts.find(p => p.id == selectedProduct);
        if (product) {
          if (graphType === "sales") {
            data.UPI = product.upi_sales || 0;
            data.CASH = product.cash_sales || 0;
            data.total = data.UPI + data.CASH;
          } else if (graphType === "stock") {
            data.stock = product.quantity || 0;
            data.sold = Math.max(0, (product.initial_stock || product.initialStock || product.quantity) - product.quantity);
            data.total = data.stock + data.sold;
          }
        }
      }
    }

    return data;
  }, [selectedProduct, safeProducts, safeTotals, graphType, isDateRangeIncludingToday, dateFrom, dateTo, generateHistoricalData, isRefreshed, safeGraphHistory, findSavedGraphData]);

  // Calculate statistics
  const totalRevenue = filteredData.total;
  const totalOrders = safeProducts.reduce((sum, p) => {
    const sold = (p.initial_stock || p.quantity) - p.quantity;
    return sum + Math.max(0, sold);
  }, 0);

  // Build a time series for line/bar charts
  const buildTimeSeries = (from, to) => {
    const labels = [];
    const upi = [];
    const cash = [];
    const stock = [];
    const sold = [];

    const start = from ? new Date(from) : new Date(new Date().setDate(new Date().getDate() - 6));
    const end = to ? new Date(to) : new Date();

    for (let d = new Date(start); d <= end; d.setDate(d.getDate() + 1)) {
      const iso = d.toISOString().split('T')[0];
      labels.push(d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));

      let v;
      if (activeTab === 'saved') {
        v = findSavedGraphData(iso, selectedProduct, graphType) || { UPI: 0, CASH: 0, stock: 0, sold: 0 };
      } else if (activeTab === 'historical') {
        v = generateHistoricalData(iso, selectedProduct, graphType);
      } else {
        // live
        const todayIso = new Date().toISOString().split('T')[0];
        if (iso === todayIso) {
          if (selectedProduct === 'all') {
            v = graphType === 'sales'
              ? { UPI: safeTotals.UPI || 0, CASH: safeTotals.CASH || 0 }
              : {
                  stock: safeProducts.reduce((s, p) => s + (p.quantity || 0), 0),
                  sold: safeProducts.reduce((s, p) => s + Math.max(0, (p.initial_stock || p.initialStock || p.quantity) - p.quantity), 0)
                };
          } else {
            const p = safeProducts.find(pp => pp.id == selectedProduct);
            v = p
              ? (graphType === 'sales'
                  ? { UPI: p.upi_sales || 0, CASH: p.cash_sales || 0 }
                  : { stock: p.quantity || 0, sold: Math.max(0, (p.initial_stock || p.initialStock || p.quantity) - p.quantity) })
              : { UPI: 0, CASH: 0, stock: 0, sold: 0 };
          }
        } else {
          v = generateHistoricalData(iso, selectedProduct, graphType);
        }
      }

      upi.push(v.UPI || 0);
      cash.push(v.CASH || 0);
      stock.push(v.stock || 0);
      sold.push(v.sold || 0);
    }

    return { labels, upi, cash, stock, sold };
  };

  // Create chart data based on selected chart type
  const chartData = useMemo(() => {
    if (chartType === 'doughnut') {
      return {
        labels: graphType === "sales" ? ["UPI", "CASH"] : ["Current Stock", "Sold"],
        datasets: [
          {
            data: graphType === "sales" 
              ? [filteredData.UPI, filteredData.CASH] 
              : [filteredData.stock, filteredData.sold || 0],
            backgroundColor: graphType === "sales" 
              ? ["rgba(59, 130, 246, 0.8)", "rgba(16, 185, 129, 0.8)"]
              : ["rgba(139, 92, 246, 0.8)", "rgba(34, 197, 94, 0.8)"],
            borderColor: graphType === "sales"
              ? ["rgb(37, 99, 235)", "rgb(5, 150, 105)"]
              : ["rgb(124, 58, 237)", "rgb(22, 163, 74)"],
            borderWidth: 2,
          },
        ],
      };
    }

    const series = buildTimeSeries(dateFrom, dateTo);
    if (chartType === 'line') {
      return {
        labels: series.labels,
        datasets: graphType === 'sales'
          ? [
              {
                label: 'UPI',
                data: series.upi,
                borderColor: 'rgb(59, 130, 246)',
                backgroundColor: 'rgba(59, 130, 246, 0.15)',
                tension: 0.4,
                fill: true,
                borderWidth: 2,
                pointRadius: 2,
              },
              {
                label: 'CASH',
                data: series.cash,
                borderColor: 'rgb(16, 185, 129)',
                backgroundColor: 'rgba(16, 185, 129, 0.15)',
                tension: 0.4,
                fill: true,
                borderWidth: 2,
                pointRadius: 2,
              },
            ]
          : [
              {
                label: 'Stock',
                data: series.stock,
                borderColor: 'rgb(139, 92, 246)',
                backgroundColor: 'rgba(139, 92, 246, 0.15)',
                tension: 0.4,
                fill: true,
                borderWidth: 2,
                pointRadius: 2,
              },
              {
                label: 'Sold',
                data: series.sold,
                borderColor: 'rgb(34, 197, 94)',
                backgroundColor: 'rgba(34, 197, 94, 0.15)',
                tension: 0.4,
                fill: true,
                borderWidth: 2,
                pointRadius: 2,
              },
            ],
      };
    }

    // bar
    return {
      labels: series.labels,
      datasets: graphType === 'sales'
        ? [
            {
              label: 'UPI',
              data: series.upi,
              backgroundColor: 'rgba(59, 130, 246, 0.8)',
              borderColor: 'rgb(37, 99, 235)',
              borderWidth: 1,
            },
            {
              label: 'CASH',
              data: series.cash,
              backgroundColor: 'rgba(16, 185, 129, 0.8)',
              borderColor: 'rgb(5, 150, 105)',
              borderWidth: 1,
            },
          ]
        : [
            {
              label: 'Stock',
              data: series.stock,
              backgroundColor: 'rgba(139, 92, 246, 0.8)',
              borderColor: 'rgb(124, 58, 237)',
              borderWidth: 1,
            },
            {
              label: 'Sold',
              data: series.sold,
              backgroundColor: 'rgba(34, 197, 94, 0.8)',
              borderColor: 'rgb(22, 163, 74)',
              borderWidth: 1,
            },
          ],
    };
  }, [chartType, graphType, filteredData, dateFrom, dateTo, activeTab, selectedProduct, products, totals]);

  const chartOptions = useMemo(() => {
    const base = {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          position: "bottom",
          labels: {
            padding: 20,
            font: { size: 12, weight: "500" },
          },
        },
        tooltip: {
          backgroundColor: "rgba(0, 0, 0, 0.8)",
          padding: 12,
          cornerRadius: 8,
          titleFont: { size: 14, weight: "bold" },
          bodyFont: { size: 13 },
        },
      },
    };

    if (chartType === 'doughnut') {
      return {
        ...base,
        cutout: "60%",
        plugins: {
          ...base.plugins,
          tooltip: {
            ...base.plugins.tooltip,
            callbacks: {
              label: function (context) {
                const label = context.label || '';
                const value = context.parsed || 0;
                return graphType === 'sales' ? `${label}: ₹${value}` : `${label}: ${value} items`;
              },
            },
          },
        },
      };
    }

    return {
      ...base,
      scales: {
        x: { ticks: { maxRotation: 0, autoSkip: true } },
        y: {
          beginAtZero: true,
          ticks: {
            callback: (v) => (graphType === 'sales' ? `₹${v}` : `${v}`),
          },
        },
      },
      animation: { duration: 800 },
    };
  }, [chartType, graphType]);

  const handleProductChange = (e) => {
    setSelectedProduct(e.target.value);
  };

  const handleGraphTypeChange = (e) => {
    setGraphType(e.target.value);
  };

  const handleRefresh = () => {
    console.log('Refresh button clicked!');
    setIsRefreshed(true);
    setSelectedProduct("all");
    setDateFrom("");
    setDateTo("");
    setGraphType("sales");
    setChartType("doughnut");
    setActiveTab("live");
    console.log('Graph refreshed - filters reset');
  };
  
  // Handle saving current graph
  const handleSaveGraph = () => {
    if (!onSaveGraph) {
      console.warn('onSaveGraph handler not provided');
      alert('❌ Save functionality not available');
      return;
    }
    
    // Determine the effective date for saving
    let saveDate;
    if (dateFrom && dateTo) {
      saveDate = dateFrom; // Use the "from" date when range is selected
    } else if (dateFrom) {
      saveDate = dateFrom;
    } else if (dateTo) {
      saveDate = dateTo;
    } else {
      saveDate = new Date().toISOString().split('T')[0]; // Today
    }
    
    // Create comprehensive graph data to save
    const graphDataToSave = {
      UPI: filteredData.UPI,
      CASH: filteredData.CASH,
      total: filteredData.total,
      stock: filteredData.stock,
      sold: filteredData.sold,
      selectedProduct: selectedProduct,
      graphType: graphType,
      saveDate: saveDate,
      productName: selectedProductName,
      filterInfo: {
        dateFrom: dateFrom,
        dateTo: dateTo,
        hasActiveFilters: hasActiveFilters
      }
    };
    
    console.log('💾 Saving graph data:', graphDataToSave);
    
    // Call the save function passed from App.js
    try {
      onSaveGraph(graphDataToSave);
    } catch (error) {
      console.error('❌ Failed to save graph:', error);
      alert('❌ Failed to save graph: ' + error.message);
    }
  };

  const selectedProductName = selectedProduct === "all" 
    ? "All Products" 
    : safeProducts.find(p => p.id == selectedProduct)?.name || "Unknown";


  // Check if filters are active
  const hasActiveFilters = selectedProduct !== "all" || dateFrom || dateTo || graphType !== "sales";

  // Get filter status text
  const getFilterStatusText = () => {
    const parts = [];
    if (selectedProduct !== "all") {
      parts.push(`Product: ${selectedProductName}`);
    }
    if (dateFrom || dateTo) {
      const dateText = `Date: ${dateFrom || 'Start'} to ${dateTo || 'End'}`;
      if (isDateRangeIncludingToday) {
        parts.push(`${dateText} (current data)`);
      } else {
        parts.push(`${dateText} (historical data)`);
      }
    }
    if (graphType !== "sales") {
      parts.push(`Type: ${graphType.charAt(0).toUpperCase() + graphType.slice(1)}`);
    }
    return parts.length > 0 ? parts.join(' | ') : '';
  };

  // Get top products by sales
  const topProducts = useMemo(() => {
    const productsWithSales = safeProducts.map(product => ({
      ...product,
      totalSales: (product.upi_sales || 0) + (product.cash_sales || 0),
      soldQuantity: Math.max(0, (product.initial_stock || product.initialStock || product.quantity) - product.quantity)
    })).sort((a, b) => b.totalSales - a.totalSales);
    
    return productsWithSales;
  }, [safeProducts]);

  const toggleShowAllProducts = () => {
    setShowAllProducts(!showAllProducts);
  };

  const displayedProducts = showAllProducts ? topProducts : topProducts.slice(0, 5);

  // Calculate previous period data for percentage changes (mock data for now)
  const previousRevenue = totalRevenue * 0.9; // Mock: 90% of current
  const revenueChange = totalRevenue > 0 ? ((totalRevenue - previousRevenue) / previousRevenue) * 100 : 0;

  const previousUPI = filteredData.UPI * 0.85; // Mock: 85% of current
  const upiChange = filteredData.UPI > 0 ? ((filteredData.UPI - previousUPI) / previousUPI) * 100 : 0;

  const previousCASH = filteredData.CASH * 0.95; // Mock: 95% of current
  const cashChange = filteredData.CASH > 0 ? ((filteredData.CASH - previousCASH) / previousCASH) * 100 : 0;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 p-6">
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Analytic Overview</h1>
            <p className="text-gray-600 mt-1">Real-time sales analytics and insights</p>
            {hasActiveFilters && (
              <p className="text-blue-600 text-sm mt-1 font-medium">
                📊 Filtered View: {getFilterStatusText()}
              </p>
            )}
            {(dateFrom || dateTo) && !isDateRangeIncludingToday && !filteredData.isSavedData && (
              <div className="mt-2 p-3 bg-blue-50 border border-blue-200 rounded-lg">
                <p className="text-blue-800 text-xs">
                  📅 <strong>Historical Data:</strong> You're viewing simulated historical data for the selected date range. 
                  This data is generated for demonstration purposes.
                </p>
              </div>
            )}
            {filteredData.isSavedData && (
              <div className="mt-2 p-3 bg-green-50 border border-green-200 rounded-lg">
                <p className="text-green-800 text-xs">
                  💾 <strong>Saved Data:</strong> You're viewing actual saved graph data
                  {dateFrom && dateTo && dateFrom !== dateTo ? (
                    <span> aggregated from {dateFrom} to {dateTo} 
                      ({filteredData.savedDatesCount || 0} of {filteredData.totalDaysInRange || 0} days have saved data)</span>
                  ) : (
                    <span> from {new Date(dateFrom || dateTo || new Date()).toLocaleDateString()}</span>
                  )}.
                </p>
              </div>
            )}
            {filteredData.isPartialSavedData && (
              <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <p className="text-yellow-800 text-xs">
                  ⚠️ <strong>Mixed Data:</strong> This range contains both saved data ({filteredData.savedDatesCount} days) and generated historical data ({(filteredData.totalDaysInRange || 0) - (filteredData.savedDatesCount || 0)} days).
                </p>
              </div>
            )}
          </div>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex justify-between items-start mb-3">
              <div>
                <p className="text-gray-600 text-sm font-medium">
                  {graphType === "sales" ? "Revenue" : "Total Stock"}
                </p>
                <h3 className="text-2xl font-bold text-gray-900 mt-1">
                  {graphType === "sales" ? `₹${totalRevenue.toFixed(0)}` : `${filteredData.stock || filteredData.total} items`}
                </h3>
              </div>
              <div className="w-12 h-12 bg-blue-50 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={graphType === "sales" ? "M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" : "M20 7l-8-4-8 4m16 0l-8 4-8-4m16 0v10l-8 4-8-4V7"} />
                </svg>
              </div>
            </div>
            {graphType === "sales" && revenueChange !== 0 && (
              <div className="flex items-center gap-2 text-sm">
                <span className={`font-medium flex items-center ${revenueChange > 0 ? 'text-green-600' : 'text-red-600'}`}>
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d={revenueChange > 0 ? "M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z" : "M8 13a1 1 0 100 2h5a1 1 0 001-1V9a1 1 0 10-2 0v2.586L8.707 8.293a1 1 0 00-1.414 0L4 11.586l-4.293-4.293A1 1 0 10-1.414 8.707l5 5a1 1 0 001.414 0L8 10.414 11.586 14H8z"} clipRule="evenodd" />
                  </svg>
                  {Math.abs(revenueChange).toFixed(1)}%
                </span>
                <span className="text-gray-500">{revenueChange > 0 ? '+' : '-'}₹{Math.abs(totalRevenue - previousRevenue).toFixed(0)}</span>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex justify-between items-start mb-3">
              <div>
                <p className="text-gray-600 text-sm font-medium">UPI Sales</p>
                <h3 className="text-2xl font-bold text-gray-900 mt-1">₹{filteredData.UPI.toFixed(0)}</h3>
              </div>
              <div className="w-12 h-12 bg-green-50 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z" />
                </svg>
              </div>
            </div>
            {graphType === "sales" && upiChange !== 0 && (
              <div className="flex items-center gap-2 text-sm">
                <span className={`font-medium flex items-center ${upiChange > 0 ? 'text-green-600' : 'text-red-600'}`}>
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d={upiChange > 0 ? "M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z" : "M8 13a1 1 0 100 2h5a1 1 0 001-1V9a1 1 0 10-2 0v2.586L8.707 8.293a1 1 0 00-1.414 0L4 11.586l-4.293-4.293A1 1 0 10-1.414 8.707l5 5a1 1 0 001.414 0L8 10.414 11.586 14H8z"} clipRule="evenodd" />
                  </svg>
                  {Math.abs(upiChange).toFixed(1)}%
                </span>
                <span className="text-gray-500">{upiChange > 0 ? '+' : '-'}₹{Math.abs(filteredData.UPI - previousUPI).toFixed(0)}</span>
              </div>
            )}
          </div>

          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex justify-between items-start mb-3">
              <div>
                <p className="text-gray-600 text-sm font-medium">Cash Sales</p>
                <h3 className="text-2xl font-bold text-gray-900 mt-1">₹{filteredData.CASH.toFixed(0)}</h3>
              </div>
              <div className="w-12 h-12 bg-red-50 rounded-xl flex items-center justify-center">
                <svg className="w-6 h-6 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2m2 4h10a2 2 0 002-2v-6a2 2 0 00-2-2H9a2 2 0 00-2 2v6a2 2 0 002 2zm7-5a2 2 0 11-4 0 2 2 0 014 0z" />
                </svg>
              </div>
            </div>
            {graphType === "sales" && cashChange !== 0 && (
              <div className="flex items-center gap-2 text-sm">
                <span className={`font-medium flex items-center ${cashChange > 0 ? 'text-green-600' : 'text-red-600'}`}>
                  <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d={cashChange > 0 ? "M12 7a1 1 0 110-2h5a1 1 0 011 1v5a1 1 0 11-2 0V8.414l-4.293 4.293a1 1 0 01-1.414 0L8 10.414l-4.293 4.293a1 1 0 01-1.414-1.414l5-5a1 1 0 011.414 0L11 10.586 14.586 7H12z" : "M8 13a1 1 0 100 2h5a1 1 0 001-1V9a1 1 0 10-2 0v2.586L8.707 8.293a1 1 0 00-1.414 0L4 11.586l-4.293-4.293A1 1 0 10-1.414 8.707l5 5a1 1 0 001.414 0L8 10.414 11.586 14H8z"} clipRule="evenodd" />
                  </svg>
                  {Math.abs(cashChange).toFixed(1)}%
                </span>
                <span className="text-gray-500">{cashChange > 0 ? '+' : '-'}₹{Math.abs(filteredData.CASH - previousCASH).toFixed(0)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Main Content Area */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Statistics Chart */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 shadow-sm border border-gray-100 relative">
            {/* Action Buttons - Top Right Corner */}
            <div className="absolute top-4 right-4 flex gap-2 z-10">
              {/* Save Button */}
              <button
                onClick={handleSaveGraph}
                disabled={filteredData.total === 0 && filteredData.UPI === 0 && filteredData.CASH === 0}
                className={`p-2 rounded-lg transition-all duration-200 shadow-sm hover:shadow-md ${
                  filteredData.total === 0 && filteredData.UPI === 0 && filteredData.CASH === 0
                    ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                    : 'bg-green-500 hover:bg-green-600 text-white'
                }`}
                title={filteredData.isSavedData ? "Update Saved Graph" : "Save Current Graph"}
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3-3m0 0l-3 3m3-3v12" />
                </svg>
              </button>
              
              {/* Refresh Button */}
              <button
                onClick={handleRefresh}
                className="bg-red-500 hover:bg-red-600 text-white p-2 rounded-lg transition-all duration-200 shadow-sm hover:shadow-md"
                title="Reset Filters and View"
              >
                <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
                </svg>
              </button>
            </div>
            
            <div className="flex flex-col justify-between items-start mb-6 gap-4">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Statistics</h3>
                <p className="text-gray-600 text-sm mt-1">Viewing: {selectedProductName}</p>
                {(dateFrom || dateTo) && (
                  <p className="text-blue-600 text-xs mt-1">
                    📅 Date Range: {dateFrom || 'Start'} to {dateTo || 'End'}
                  </p>
                )}
              </div>

              {/* Data Tabs */}
              <div className="flex bg-gray-100 rounded-lg overflow-hidden">
                <button onClick={() => setActiveTab('live')} className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab==='live' ? 'bg-blue-600 text-white' : 'text-gray-700 hover:text-gray-900'}`}>Live Data</button>
                <button onClick={() => setActiveTab('historical')} className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab==='historical' ? 'bg-blue-600 text-white' : 'text-gray-700 hover:text-gray-900'}`}>Historical</button>
                <button onClick={() => setActiveTab('saved')} className={`px-4 py-2 text-sm font-medium transition-colors ${activeTab==='saved' ? 'bg-blue-600 text-white' : 'text-gray-700 hover:text-gray-900'}`}>Saved Data</button>
              </div>

              {/* First Row: Data Type and Chart Type */}
              <div className="flex flex-wrap gap-3 w-full">
                {/* Data Type (Sales/Stock) */}
                <select
                  value={graphType}
                  onChange={handleGraphTypeChange}
                  className="flex-1 md:flex-none px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="sales">Sales</option>
                  <option value="stock">Stock</option>
                </select>

                {/* Chart Type */}
                <select
                  value={chartType}
                  onChange={(e) => setChartType(e.target.value)}
                  className="flex-1 md:flex-none px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  title="Chart Type"
                >
                  <option value="doughnut">Doughnut</option>
                  <option value="line">Line</option>
                  <option value="bar">Bar</option>
                </select>

                {/* Product Filter */}
                <select
                  value={selectedProduct}
                  onChange={handleProductChange}
                  className="flex-1 md:flex-none px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">All Products</option>
                  {safeProducts.map((product) => (
                    <option key={product.id} value={product.id}>
                      {product.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Second Row: Date Range */}
              <div className="flex flex-wrap gap-3 w-full items-center">
                <span className="text-sm font-medium text-gray-600">Date Range:</span>
                {/* Date From */}
                <input
                  type="date"
                  value={dateFrom}
                  onChange={(e) => setDateFrom(e.target.value)}
                  className="flex-1 md:flex-none px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  title="From Date"
                />
                <span className="text-sm text-gray-600">to</span>
                {/* Date To */}
                <input
                  type="date"
                  value={dateTo}
                  onChange={(e) => setDateTo(e.target.value)}
                  className="flex-1 md:flex-none px-4 py-2 border border-gray-300 rounded-lg text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  title="To Date"
                />
              </div>
            </div>

            <div className="h-80 flex items-center justify-center mt-4">
              {(() => {
                const hasData = chartType === 'doughnut'
                  ? (filteredData.total > 0 || (graphType === 'sales' && (filteredData.UPI > 0 || filteredData.CASH > 0)) || (graphType === 'stock' && (filteredData.stock > 0 || filteredData.sold > 0)))
                  : (chartData?.labels?.length > 0);

                if (!hasData) {
                  return (
                    <div className="text-center text-gray-500">
                      <svg className="w-16 h-16 mx-auto mb-4 text-gray-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
                      </svg>
                      <p className="text-lg font-medium">No data to display</p>
                      <p className="text-sm mt-1">No {graphType} data available for the selected criteria.</p>
                    </div>
                  );
                }

                if (chartType === 'doughnut') return <Doughnut data={chartData} options={chartOptions} />;
                if (chartType === 'line') return <Line data={chartData} options={chartOptions} />;
                return <Bar data={chartData} options={chartOptions} />;
              })()}
            </div>
          </div>

          {/* Top Products */}
          <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-xl font-bold text-gray-900">Top Products</h3>
              <button 
                onClick={toggleShowAllProducts}
                className="text-blue-600 hover:text-blue-700 text-sm font-medium"
              >
                {showAllProducts ? "Show Less" : "View All"}
              </button>
            </div>
            <div className="space-y-4">
              {displayedProducts.length === 0 ? (
                <div className="text-center text-gray-500 py-8">
                  <p>No products available</p>
                </div>
              ) : (
                displayedProducts.map((product, index) => (
                  <div key={product.id} className="flex items-center gap-4">
                    <div className="flex-shrink-0">
                      <span className="inline-flex items-center justify-center w-8 h-8 bg-gray-100 rounded-full text-sm font-medium text-gray-600">
                        #{index + 1}
                      </span>
                    </div>
                    <img
                      src={product.img}
                      alt={product.name}
                      className="w-12 h-12 rounded-lg object-cover border border-gray-200"
                      onError={(e) => {
                        e.target.style.display = 'none';
                        e.target.nextElementSibling.style.display = 'flex';
                      }}
                    />
                    <div className="w-12 h-12 rounded-lg bg-gray-200 border border-gray-200 flex items-center justify-center text-gray-400 text-xs" style={{display: 'none'}}>
                      No img
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-semibold text-gray-900 truncate">{product.name}</h4>
                      <p className="text-xs text-gray-500">{product.soldQuantity} Sales</p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-bold text-gray-900">₹{product.totalSales.toFixed(0)}</p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default GraphPage;