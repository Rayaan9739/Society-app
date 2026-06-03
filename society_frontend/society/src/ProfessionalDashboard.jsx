import React, { useState, useEffect, useMemo } from "react";
import { Line, Bar, Doughnut } from "react-chartjs-2";
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend,
} from "chart.js";

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  ArcElement,
  Title,
  Tooltip,
  Legend
);

// Mock data generator
const generateMockData = () => {
  const data = [];
  const products = [
    "Product A",
    "Product B",
    "Product C",
    "Product D",
    "Product E",
  ];
  const baseDate = new Date(2024, 0, 1);

  for (let i = 0; i < 60; i++) {
    const date = new Date(baseDate);
    date.setDate(date.getDate() + i);
    const dateStr = date.toISOString().split("T")[0];

    data.push({
      date: dateStr,
      displayDate: date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      }),
      timestamp: date.getTime(),
      sales: {
        upi: Math.floor(Math.random() * 5000) + 2000,
        cash: Math.floor(Math.random() * 3000) + 1000,
        total: Math.floor(Math.random() * 8000) + 3000,
      },
      stock: {
        "Product A": Math.floor(Math.random() * 500) + 100,
        "Product B": Math.floor(Math.random() * 400) + 150,
        "Product C": Math.floor(Math.random() * 600) + 80,
        "Product D": Math.floor(Math.random() * 350) + 120,
        "Product E": Math.floor(Math.random() * 450) + 100,
      },
    });
  }

  return data;
};

// Filter Component
const FilterPanel = ({
  dataType,
  setDataType,
  graphType,
  setGraphType,
  selectedProduct,
  setSelectedProduct,
  singleDate,
  setSingleDate,
  fromDate,
  setFromDate,
  toDate,
  setToDate,
  onReset,
  minDate,
  maxDate,
  products,
}) => {
  return (
    <div className="bg-white rounded-lg shadow-lg p-6 mb-6">
      <h2 className="text-xl font-bold text-gray-800 mb-4">Filters</h2>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        {/* Data Type Selector */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Data Type
          </label>
          <select
            value={dataType}
            onChange={(e) => {
              setDataType(e.target.value);
              if (e.target.value === "sales") setSelectedProduct("");
            }}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          >
            <option value="sales">Sales</option>
            <option value="stock">Stock</option>
          </select>
        </div>

        {/* Graph Type Selector */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Graph Type
          </label>
          <select
            value={graphType}
            onChange={(e) => setGraphType(e.target.value)}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          >
            <option value="line">Line Chart</option>
            <option value="bar">Bar Chart</option>
            <option value="doughnut">Doughnut Chart</option>
          </select>
        </div>

        {/* Product Selector (Stock Only) */}
        {dataType === "stock" && (
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Product
            </label>
            <select
              value={selectedProduct}
              onChange={(e) => setSelectedProduct(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
            >
              <option value="">Select Product</option>
              {products.map((product) => (
                <option key={product} value={product}>
                  {product}
                </option>
              ))}
            </select>
          </div>
        )}

        {/* Single Date Picker */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            Single Date
          </label>
          <input
            type="date"
            value={singleDate}
            onChange={(e) => {
              setSingleDate(e.target.value);
              setFromDate("");
              setToDate("");
            }}
            min={minDate}
            max={maxDate}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
        {/* From Date */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            From Date
          </label>
          <input
            type="date"
            value={fromDate}
            onChange={(e) => {
              setFromDate(e.target.value);
              setSingleDate("");
            }}
            min={minDate}
            max={maxDate}
            disabled={!!singleDate}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition disabled:bg-gray-100 disabled:cursor-not-allowed"
          />
        </div>

        {/* To Date */}
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">
            To Date
          </label>
          <input
            type="date"
            value={toDate}
            onChange={(e) => {
              setToDate(e.target.value);
              setSingleDate("");
            }}
            min={minDate}
            max={maxDate}
            disabled={!!singleDate}
            className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition disabled:bg-gray-100 disabled:cursor-not-allowed"
          />
        </div>

        {/* Reset Button */}
        <div className="flex items-end">
          <button
            onClick={onReset}
            className="w-full px-6 py-2 bg-red-500 hover:bg-red-600 text-white font-semibold rounded-lg transition transform hover:scale-105 active:scale-95"
          >
            Reset Filters
          </button>
        </div>
      </div>
    </div>
  );
};

// Data Cards Component
const DataCards = ({ filteredData, dataType }) => {
  const stats = useMemo(() => {
    if (filteredData.length === 0) {
      return dataType === "sales"
        ? {
            label1: "Total UPI",
            value1: 0,
            label2: "Total Cash",
            value2: 0,
            label3: "Total Sales",
            value3: 0,
          }
        : {
            label1: "Avg Stock",
            value1: 0,
            label2: "Max Stock",
            value2: 0,
            label3: "Min Stock",
            value3: 0,
          };
    }

    if (dataType === "sales") {
      const totalUPI = filteredData.reduce((sum, d) => sum + d.sales.upi, 0);
      const totalCash = filteredData.reduce((sum, d) => sum + d.sales.cash, 0);
      const totalSales = filteredData.reduce(
        (sum, d) => sum + d.sales.total,
        0
      );
      return {
        label1: "Total UPI",
        value1: `$${totalUPI.toLocaleString()}`,
        label2: "Total Cash",
        value2: `$${totalCash.toLocaleString()}`,
        label3: "Total Sales",
        value3: `$${totalSales.toLocaleString()}`,
      };
    } else {
      return {
        label1: "Records",
        value1: filteredData.length,
        label2: "Avg Value",
        value2:
          filteredData.length > 0 ? Math.floor(5000 / filteredData.length) : 0,
        label3: "Peak Value",
        value3: "9000",
      };
    }
  }, [filteredData, dataType]);

  const cardColors = [
    "from-blue-500 to-blue-600",
    "from-green-500 to-green-600",
    "from-purple-500 to-purple-600",
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
      {[0, 1, 2].map((index) => (
        <div
          key={index}
          className={`bg-gradient-to-br ${cardColors[index]} rounded-lg shadow-lg p-6 text-white`}
        >
          <p className="text-sm font-medium opacity-90">
            {Object.values(stats)[index * 2]}
          </p>
          <p className="text-3xl font-bold mt-2">
            {Object.values(stats)[index * 2 + 1]}
          </p>
        </div>
      ))}
    </div>
  );
};

// Tab Selector Component
const TabSelector = ({ activeTab, setActiveTab }) => {
  const tabs = ["Live Data", "Historical Data", "Saved Data"];

  return (
    <div className="flex gap-2 mb-6">
      {tabs.map((tab) => (
        <button
          key={tab}
          onClick={() => setActiveTab(tab)}
          className={`px-6 py-2 font-semibold rounded-lg transition ${
            activeTab === tab
              ? "bg-blue-600 text-white shadow-lg"
              : "bg-gray-200 text-gray-700 hover:bg-gray-300"
          }`}
        >
          {tab}
        </button>
      ))}
    </div>
  );
};

// Chart Component
const ChartDisplay = ({
  filteredData,
  dataType,
  graphType,
  selectedProduct,
}) => {
  const chartData = useMemo(() => {
    if (filteredData.length === 0) {
      return {
        labels: [],
        datasets: [],
      };
    }

    if (dataType === "sales") {
      if (graphType === "doughnut") {
        const totalUPI = filteredData.reduce((sum, d) => sum + d.sales.upi, 0);
        const totalCash = filteredData.reduce(
          (sum, d) => sum + d.sales.cash,
          0
        );

        return {
          labels: ["UPI Sales", "Cash Sales"],
          datasets: [
            {
              data: [totalUPI, totalCash],
              backgroundColor: ["#3b82f6", "#10b981"],
              borderColor: ["#1e40af", "#047857"],
              borderWidth: 2,
            },
          ],
        };
      } else {
        return {
          labels: filteredData.map((d) => d.displayDate),
          datasets: [
            {
              label: "UPI Sales",
              data: filteredData.map((d) => d.sales.upi),
              borderColor: "#3b82f6",
              backgroundColor: "rgba(59, 130, 246, 0.1)",
              borderWidth: 2,
              fill: true,
              tension: 0.4,
            },
            {
              label: "Cash Sales",
              data: filteredData.map((d) => d.sales.cash),
              borderColor: "#10b981",
              backgroundColor: "rgba(16, 185, 129, 0.1)",
              borderWidth: 2,
              fill: true,
              tension: 0.4,
            },
            {
              label: "Total Sales",
              data: filteredData.map((d) => d.sales.total),
              borderColor: "#f59e0b",
              backgroundColor: "rgba(245, 158, 11, 0.1)",
              borderWidth: 2,
              fill: true,
              tension: 0.4,
            },
          ],
        };
      }
    } else {
      // Stock Data
      if (!selectedProduct) {
        return {
          labels: [],
          datasets: [],
        };
      }

      if (graphType === "doughnut") {
        const latestData = filteredData[filteredData.length - 1];
        const productStocks = {
          "Product A": latestData.stock["Product A"],
          "Product B": latestData.stock["Product B"],
          "Product C": latestData.stock["Product C"],
          "Product D": latestData.stock["Product D"],
          "Product E": latestData.stock["Product E"],
        };

        return {
          labels: Object.keys(productStocks),
          datasets: [
            {
              data: Object.values(productStocks),
              backgroundColor: [
                "#3b82f6",
                "#10b981",
                "#f59e0b",
                "#ef4444",
                "#8b5cf6",
              ],
              borderColor: [
                "#1e40af",
                "#047857",
                "#d97706",
                "#dc2626",
                "#6d28d9",
              ],
              borderWidth: 2,
            },
          ],
        };
      } else {
        return {
          labels: filteredData.map((d) => d.displayDate),
          datasets: [
            {
              label: `${selectedProduct} Stock`,
              data: filteredData.map((d) => d.stock[selectedProduct] || 0),
              borderColor: "#3b82f6",
              backgroundColor: "rgba(59, 130, 246, 0.1)",
              borderWidth: 2,
              fill: true,
              tension: 0.4,
            },
          ],
        };
      }
    }
  }, [filteredData, dataType, graphType, selectedProduct]);

  const chartOptions = {
    responsive: true,
    maintainAspectRatio: true,
    animation: {
      duration: 800,
    },
    plugins: {
      legend: {
        position: "top",
        labels: {
          font: {
            size: 12,
            weight: "bold",
          },
          padding: 20,
        },
      },
      tooltip: {
        backgroundColor: "rgba(0, 0, 0, 0.8)",
        titleFont: { size: 14 },
        bodyFont: { size: 12 },
        padding: 12,
        borderRadius: 8,
        callbacks: {
          label: (context) => {
            if (graphType === "doughnut") {
              const total = context.dataset.data.reduce((a, b) => a + b, 0);
              const percentage = ((context.parsed / total) * 100).toFixed(1);
              return `${context.label}: $${context.parsed} (${percentage}%)`;
            }
            return `${
              context.dataset.label
            }: $${context.parsed.toLocaleString()}`;
          },
        },
      },
    },
    scales:
      graphType !== "doughnut"
        ? {
            y: {
              beginAtZero: true,
              ticks: {
                font: {
                  size: 11,
                },
                callback: (value) => `$${value.toLocaleString()}`,
              },
            },
            x: {
              ticks: {
                font: {
                  size: 11,
                },
              },
            },
          }
        : undefined,
  };

  if (chartData.labels.length === 0) {
    return (
      <div className="bg-white rounded-lg shadow-lg p-12 flex items-center justify-center h-96">
        <div className="text-center">
          <p className="text-gray-600 text-lg mb-2">📊 No data available</p>
          <p className="text-gray-500">
            Please adjust your filters to view data
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-lg shadow-lg p-6">
      <div className="h-96">
        {graphType === "line" && (
          <Line data={chartData} options={chartOptions} />
        )}
        {graphType === "bar" && <Bar data={chartData} options={chartOptions} />}
        {graphType === "doughnut" && (
          <Doughnut data={chartData} options={chartOptions} />
        )}
      </div>
    </div>
  );
};

// Main Dashboard Component
const ProfessionalDashboard = () => {
  const [allData] = useState(generateMockData());
  const [dataType, setDataType] = useState("sales");
  const [graphType, setGraphType] = useState("line");
  const [selectedProduct, setSelectedProduct] = useState("Product A");
  const [singleDate, setSingleDate] = useState("");
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [activeTab, setActiveTab] = useState("Live Data");

  const products = [
    "Product A",
    "Product B",
    "Product C",
    "Product D",
    "Product E",
  ];
  const minDate = allData.length > 0 ? allData[0].date : "";
  const maxDate = allData.length > 0 ? allData[allData.length - 1].date : "";

  // Filter data
  const filteredData = useMemo(() => {
    if (singleDate) {
      return allData.filter((item) => item.date === singleDate);
    } else if (fromDate && toDate) {
      const from = new Date(fromDate).getTime();
      const to = new Date(toDate).getTime();
      return allData.filter(
        (item) => item.timestamp >= from && item.timestamp <= to
      );
    } else if (fromDate) {
      const from = new Date(fromDate).getTime();
      return allData.filter((item) => item.timestamp >= from);
    } else if (toDate) {
      const to = new Date(toDate).getTime();
      return allData.filter((item) => item.timestamp <= to);
    }
    return allData;
  }, [singleDate, fromDate, toDate, allData]);

  const handleReset = () => {
    setSingleDate("");
    setFromDate("");
    setToDate("");
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-800 text-white p-6 shadow-lg">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-4xl font-bold mb-2">Professional Dashboard</h1>
          <p className="text-blue-100">
            Advanced analytics with comprehensive filtering
          </p>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto p-6">
        {/* Filter Panel */}
        <FilterPanel
          dataType={dataType}
          setDataType={setDataType}
          graphType={graphType}
          setGraphType={setGraphType}
          selectedProduct={selectedProduct}
          setSelectedProduct={setSelectedProduct}
          singleDate={singleDate}
          setSingleDate={setSingleDate}
          fromDate={fromDate}
          setFromDate={setFromDate}
          toDate={toDate}
          setToDate={setToDate}
          onReset={handleReset}
          minDate={minDate}
          maxDate={maxDate}
          products={products}
        />

        {/* Data Cards */}
        <DataCards filteredData={filteredData} dataType={dataType} />

        {/* Tab Selector */}
        <TabSelector activeTab={activeTab} setActiveTab={setActiveTab} />

        {/* Chart Display */}
        <ChartDisplay
          filteredData={filteredData}
          dataType={dataType}
          graphType={graphType}
          selectedProduct={selectedProduct}
        />

        {/* Footer Info */}
        <div className="mt-6 text-center text-gray-600 text-sm">
          <p>
            💡 Total records: {filteredData.length} | Date range: {minDate} to{" "}
            {maxDate}
          </p>
        </div>
      </div>
    </div>
  );
};

export default ProfessionalDashboard;
