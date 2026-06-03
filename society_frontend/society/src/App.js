import React, { useState, useEffect } from "react";
import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Header from "./Header";
import Home from "./Home";
import GraphPage from "./GraphPage";
import Stocks from "./Stocks";
import Footer from "./Footer";
import Sales from "./Sales";
import ProfessionalDashboard from "./ProfessionalDashboard";
import { productsAPI, totalsAPI, graphHistoryAPI, healthCheck } from "./services/api";
import axiosInstance from "./services/axiosConfig";

function App() {
  const [totals, setTotals] = useState(() => {
    // Load totals from localStorage or default to zero
    const savedTotals = localStorage.getItem('society_totals');
    return savedTotals ? JSON.parse(savedTotals) : { UPI: 0, CASH: 0 };
  });
  const [products, setProducts] = useState([]);
  const [graphHistory, setGraphHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [backendConnected, setBackendConnected] = useState(false);
  const [backendStatus, setBackendStatus] = useState("checking");

  // Save totals to localStorage whenever they change
  useEffect(() => {
    localStorage.setItem('society_totals', JSON.stringify(totals));
  }, [totals]);

  // Load initial data from backend
  useEffect(() => {
    loadInitialData();
  }, []);

  // Debug products state
  useEffect(() => {
    console.log("🔍 App: Current products state:", products);
  }, [products]);

  // Debug graph history state
  useEffect(() => {
    console.log("📊 App: Current graph history state:", graphHistory.length, "records");
    const localStorageHistory = localStorage.getItem('society_graph_history');
    if (localStorageHistory) {
      const parsed = JSON.parse(localStorageHistory);
      console.log("💾 App: localStorage graph history:", parsed.length, "records");
    } else {
      console.log("💾 App: No graph history in localStorage");
    }
  }, [graphHistory]);

  // Ensure all products have paymentMethod set
  useEffect(() => {
    if (products.length > 0) {
      const updatedProducts = products.map(product => ({
        ...product,
        paymentMethod: product.paymentMethod || 'UPI'
      }));
      
      // Only update if there are actual changes
      if (JSON.stringify(updatedProducts) !== JSON.stringify(products)) {
        setProducts(updatedProducts);
      }
    }
  }, [products]);

  const loadInitialData = async () => {
    try {
      setLoading(true);
      setBackendStatus("checking");

      const healthResponse = await Promise.race([
        healthCheck(),
        new Promise((_, reject) =>
          setTimeout(() => reject(new Error("Timeout")), 5000)
        ),
      ]);

      setBackendConnected(true);
      setBackendStatus("connected");
      console.log("✅ Backend connected:", healthResponse);

      const [productsData, totalsData, graphHistoryData] = await Promise.all([
        productsAPI.getAll(),
        totalsAPI.get(),
        loadGraphHistory(),
      ]);

      // Convert lowercase database totals to uppercase for frontend
      const formattedTotals = {
        UPI: totalsData.upi || totalsData.UPI || 0,
        CASH: totalsData.cash || totalsData.CASH || 0,
      };

      setProducts(productsData);
      setTotals(formattedTotals);
      setGraphHistory(graphHistoryData);
    } catch (error) {
      console.error("❌ Backend connection failed:", error.message);
      setBackendConnected(false);
      setBackendStatus("disconnected");

      // Fallback to demo data
      const savedProducts = localStorage.getItem('society_products');
      const savedGraphHistory = localStorage.getItem('society_graph_history');
      
      if (savedProducts) {
        setProducts(JSON.parse(savedProducts));
      } else {
        setProducts([
          {
            id: "demo-1",
            name: "CAR",
            category: "Automobile",
            price: 16.0,
            quantity: 10,
            initialStock: 10,
            upi_sales: 0,
            cash_sales: 0,
            paymentMethod: "UPI",
            img: "/image/Car.png",
          },
          {
            id: "demo-2",
            name: "PEN",
            category: "Stationery",
            price: 10.0,
            quantity: 3,
            initialStock: 3,
            upi_sales: 0,
            cash_sales: 0,
            paymentMethod: "UPI",
            img: "/image/logo192.png",
          },
        ]);
      }

      if (savedGraphHistory) {
        setGraphHistory(JSON.parse(savedGraphHistory));
      }
    } finally {
      setLoading(false);
    }
  };

  // Load graph history from Supabase
  const loadGraphHistory = async () => {
    try {
      console.log('📊 Loading graph history from database...');
      const data = await graphHistoryAPI.getAll();
      console.log('✅ Graph history loaded from database:', data?.length || 0, 'records');
      
      // Format the data for frontend use
      const formattedHistory = (data || []).map(record => ({
        id: record.id,
        timestamp: record.created_at || record.timestamp,
        totals: record.totals || { UPI: 0, CASH: 0 },
        data: record.graph_data || record.data,
        date: record.display_date || record.date || new Date(record.created_at || record.timestamp).toLocaleDateString(),
        time: record.display_time || record.time || new Date(record.created_at || record.timestamp).toLocaleTimeString()
      }));
      
      return formattedHistory;
    } catch (error) {
      console.error('❌ Failed to load graph history from database:', error);
      
      // Fallback to localStorage
      const savedHistory = localStorage.getItem('society_graph_history');
      if (savedHistory) {
        console.log('🔄 Using localStorage fallback for graph history');
        return JSON.parse(savedHistory);
      }
      
      return [];
    }
  };

  // Save graph history to Supabase
  const saveGraphHistory = async (historyData) => {
    try {
      // Format data for backend API
      const formattedData = {
        totals: historyData.totals,
        graph_data: historyData.data, // Match backend field name
        display_date: historyData.date,
        display_time: historyData.time,
        timestamp: historyData.timestamp
      };
      
      console.log('💾 Saving graph history to database:', formattedData);
      const result = await graphHistoryAPI.create(formattedData);
      console.log('✅ Graph history saved to database:', result);
      return result;
    } catch (error) {
      console.error('❌ Failed to save graph history:', error);
      throw error;
    }
  };

  // Save products to localStorage whenever they change
  useEffect(() => {
    if (products.length > 0) {
      localStorage.setItem('society_products', JSON.stringify(products));
    }
  }, [products]);

  // Save graph history to localStorage whenever it changes
  useEffect(() => {
    localStorage.setItem('society_graph_history', JSON.stringify(graphHistory));
  }, [graphHistory]);

  // Function to add new product
  const handleAddProduct = async (newProduct) => {
    try {
      const productToSend = {
        name: newProduct.name,
        category: newProduct.category,
        price: parseFloat(newProduct.price),
        quantity: parseInt(newProduct.quantity),
        gst: parseFloat(newProduct.gst || 18),
        img: newProduct.img || "/image/default-product.png",
      };

      if (backendConnected) {
        const createdProduct = await productsAPI.create(productToSend);
        setProducts((prev) => [...prev, { ...createdProduct, paymentMethod: 'UPI' }]);
      } else {
        // Demo mode - add locally
        const demoProduct = {
          ...newProduct,
          id: `demo-${Date.now()}`,
          upi_sales: 0,
          cash_sales: 0,
          paymentMethod: 'UPI'
        };
        setProducts((prev) => [...prev, demoProduct]);
      }
      
      alert("✅ Product added successfully!");
    } catch (error) {
      console.error("Failed to add product:", error);
      alert(`❌ Failed to add product: ${error.message}`);
    }
  };

  // Function to update product
  const handleProductUpdate = async (productId, updatedData) => {
    try {
      console.log("🔄 App: Updating product ID:", productId, "Data:", updatedData);

      if (!backendConnected) {
        // Update locally for demo mode
        setProducts((prev) =>
          prev.map((p) => {
            const currentId = p.id || p._id;
            return currentId == productId ? { ...p, ...updatedData } : p;
          })
        );
        return updatedData;
      }

      const numericId = parseInt(productId);
      if (isNaN(numericId)) {
        throw new Error(`Invalid product ID: ${productId}`);
      }

      console.log("💾 App: Sending to backend - ID:", numericId, "Data:", updatedData);

      const supabaseData = {
        name: updatedData.name,
        category: updatedData.category,
        price: updatedData.price,
        quantity: updatedData.quantity,
        gst: updatedData.gst,
        upi_sales: updatedData.upi_sales || 0,
        cash_sales: updatedData.cash_sales || 0,
        img: updatedData.img
      };

      Object.keys(supabaseData).forEach(key => {
        if (supabaseData[key] === undefined) {
          delete supabaseData[key];
        }
      });

      const updatedProduct = await productsAPI.update(numericId, supabaseData);

      console.log("✅ App: Backend response:", updatedProduct);

      setProducts((prev) =>
        prev.map((p) => {
          const currentId = p.id || p._id;
          if (currentId == productId) {
            return { 
              ...p, 
              ...updatedData,
              id: updatedProduct.id || p.id
            };
          }
          return p;
        })
      );

      return updatedProduct;
    } catch (error) {
      console.error("❌ App: Failed to update product:", error);
      throw error;
    }
  };

  // Function to handle product deletion
  const handleProductDelete = async (productId) => {
    try {
      console.log("🗑️ App: Deleting product ID:", productId);

      if (!backendConnected) {
        setProducts((prev) =>
          prev.filter((p) => {
            const currentId = p.id || p._id;
            return currentId != productId;
          })
        );
        alert("Product deleted (demo mode)");
        return;
      }

      if (typeof productId === 'string' && productId.startsWith('demo-')) {
        console.log("🗑️ Demo product detected, removing locally only");
        setProducts((prev) =>
          prev.filter((p) => p.id != productId)
        );
        alert("Demo product removed from local state");
        return;
      }

      const numericId = parseInt(productId);
      if (isNaN(numericId)) {
        throw new Error(`Invalid product ID for deletion: ${productId}`);
      }

      console.log("💾 Attempting to delete from database with ID:", numericId);

      // Add timeout handling for the delete request
      const deletePromise = productsAPI.delete(numericId);
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Backend timeout - server may be sleeping')), 15000)
      );

      await Promise.race([deletePromise, timeoutPromise]);
      
      // If we reach here, deletion was successful
      setProducts((prev) =>
        prev.filter((p) => {
          const currentId = p.id || p._id;
          return currentId != productId;
        })
      );

      console.log("✅ App: Product permanently deleted from database and local state");
      alert("✅ Product permanently deleted from database!");
      
    } catch (error) {
      console.error("❌ App: Failed to delete product:", error);
      
      // Provide more specific error messages
      if (error.message.includes('timeout') || error.message.includes('Backend timeout')) {
        alert(`⚠️ Backend server is slow or sleeping. The product deletion request may still be processing. Please check if the product was deleted and refresh the page.`);
      } else if (error.message.includes('Internal server error')) {
        alert(`❌ Database error occurred. The product may not exist in the database or there's a server issue.`);
      } else {
        alert(`❌ Failed to delete product: ${error.message}`);
      }
      
      throw error;
    }
  };

  // Function to update totals
  const handleUpdateTotals = async (newTotals) => {
    try {
      console.log("🔄 Updating totals:", newTotals);
      
      setTotals(newTotals);

      if (!backendConnected) {
        return;
      }

      const totalsToSend = {
        upi: newTotals.UPI || 0,
        cash: newTotals.CASH || 0
      };

      console.log('💾 Saving totals to backend:', totalsToSend);
      
      totalsAPI.update(totalsToSend).then(updatedTotals => {
        console.log('✅ Totals saved to backend:', updatedTotals);
      }).catch(error => {
        console.error('❌ Failed to save totals to backend:', error);
      });
      
    } catch (error) {
      console.error('Failed to update totals:', error);
    }
  };

  // Function to save graph to history
  const handleSaveGraph = async (graphData) => {
    const newGraphRecord = {
      timestamp: new Date().toISOString(),
      totals: { ...totals },
      data: graphData,
      date: new Date().toLocaleDateString(),
      time: new Date().toLocaleTimeString(),
    };

    try {
      if (backendConnected) {
        await saveGraphHistory(newGraphRecord);
        console.log('✅ Graph saved to database');
      }

      setGraphHistory((prev) => [newGraphRecord, ...prev]);
      alert("✅ Graph saved to history!");
    } catch (error) {
      console.error('❌ Failed to save graph:', error);
      alert("⚠️ Graph saved locally but failed to save to database");
      setGraphHistory((prev) => [newGraphRecord, ...prev]);
    }
  };

  // Function to clear graph history
  const handleClearHistory = async () => {
    if (window.confirm("Are you sure you want to clear all graph history?")) {
      try {
        if (backendConnected) {
          await graphHistoryAPI.clear();
          console.log('✅ Graph history cleared from database');
        }
        
        setGraphHistory([]);
        alert("Graph history cleared!");
      } catch (error) {
        console.error('❌ Failed to clear graph history from database:', error);
        setGraphHistory([]);
        alert("⚠️ Graph history cleared locally but failed to clear from database");
      }
    }
  };

  // Function to clear all data including sales data
  const handleClearData = async () => {
    if (window.confirm("Are you sure you want to clear ALL data including sales? This will reset everything except your products.")) {
      try {
        setTotals({ UPI: 0, CASH: 0 });
        
        const resetProducts = products.map(product => ({
          ...product,
          upi_sales: 0,
          cash_sales: 0,
          quantity: product.initial_stock || product.initialStock || product.quantity
        }));
        
        setProducts(resetProducts);
        setGraphHistory([]);
        
        if (backendConnected) {
          await totalsAPI.update({ upi: 0, cash: 0 });
          await graphHistoryAPI.clear();
          
          const updatePromises = resetProducts.map(async (product) => {
            if (typeof product.id === 'number') {
              try {
                await productsAPI.update(product.id, {
                  upi_sales: 0,
                  cash_sales: 0,
                  quantity: product.initial_stock || product.initialStock || product.quantity
                });
              } catch (error) {
                console.error(`Failed to reset product ${product.id}:`, error);
              }
            }
          });
          
          await Promise.all(updatePromises);
        }
        
        alert("✅ All data cleared successfully! Sales data has been reset.");
      } catch (error) {
        console.error("Error clearing data:", error);
        alert("❌ Failed to clear data. Please try again.");
      }
    }
  };

  // Retry backend connection
  const retryConnection = () => {
    setBackendStatus("checking");
    loadInitialData();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-900">
        <div className="text-center">
          <div className="text-white text-xl mb-4">
            Loading SOCIETY Management System...
          </div>
          <div className="text-amber-400 animate-pulse">
            {backendStatus === "checking"
              ? "🔍 Checking backend connection..."
              : backendStatus === "connected"
              ? "✅ Backend connected"
              : "❌ Backend disconnected"}
          </div>
        </div>
      </div>
    );
  }

  return (
    <Router>
      <div className="min-h-screen flex flex-col relative z-10">
        {/* Connection Status Banner */}
        {!backendConnected && (
          <div className="bg-yellow-500 text-black text-center py-3 px-4 flex items-center justify-between">
            <div className="flex items-center">
              <span className="text-lg mr-2">⚠️</span>
              <span>Backend disconnected - Running in demo mode</span>
            </div>
            <button
              onClick={retryConnection}
              className="bg-black text-white px-3 py-1 rounded text-sm hover:bg-gray-800 transition-colors"
            >
              Retry Connection
            </button>
          </div>
        )}

        {backendConnected && (
          <div className="bg-green-500 text-white text-center py-2 px-4">
            ✅ Backend connected - All features enabled
          </div>
        )}

        <Header totals={totals} backendConnected={backendConnected} />

        <main className="flex-grow bg-white bg-opacity-90 backdrop-blur-sm">
          <Routes>
            <Route
              path="/"
              element={
                <GraphPage
                  totals={totals}
                  products={products}
                  onClearData={handleClearData}
                  graphHistory={graphHistory}
                  onSaveGraph={handleSaveGraph}
                />
              }
            />
            <Route
              path="/home"
              element={
                <Home
                  totals={totals}
                  setTotals={handleUpdateTotals}
                  products={products}
                  setProducts={setProducts}
                  onProductUpdate={handleProductUpdate}
                  onProductDelete={handleProductDelete}
                  backendConnected={backendConnected}
                />
              }
            />
            <Route path="/stocks" element={<Stocks products={products} onAddProduct={handleAddProduct} />} />
            <Route
              path="/sales"
              element={<Sales products={products} totals={totals} />}
            />
            <Route path="/dashboard" element={<ProfessionalDashboard />} />
          </Routes>
        </main>

        <Footer
          onClearData={handleClearData}
          backendConnected={backendConnected}
        />
      </div>
    </Router>
  );
}

export default App;