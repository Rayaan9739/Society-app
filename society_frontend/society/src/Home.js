import React, { useState, useRef, useEffect } from "react";
import { useNavigate } from "react-router-dom";

function Home({
  totals,
  setTotals,
  products,
  setProducts,
  onProductUpdate,
  onProductDelete,
  backendConnected,
}) {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [activeMenu, setActiveMenu] = useState(null);
  const [paymentDropdown, setPaymentDropdown] = useState(null);
  const dropdownRef = useRef(null);
  const searchInputRef = useRef(null);
  const paymentRef = useRef(null);
  const paymentDropdownRefs = useRef({});

  // Add safety check for undefined products
  const safeProducts = products || [];

  // Debug products state
  useEffect(() => {
    console.log("🔍 Home: Current products state:", safeProducts);
  }, [safeProducts]);

  // Click outside handler
  useEffect(() => {
    const handleClickOutside = (event) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target) &&
        searchInputRef.current &&
        !searchInputRef.current.contains(event.target)
      ) {
        setShowDropdown(false);
      }

      if (activeMenu !== null && !event.target.closest(".product-menu")) {
        setActiveMenu(null);
      }

      // FIXED: Check if click is outside any payment dropdown
      if (paymentDropdown !== null) {
        const clickedDropdown = paymentDropdownRefs.current[paymentDropdown];
        if (clickedDropdown && !clickedDropdown.contains(event.target)) {
          setPaymentDropdown(null);
        }
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, [activeMenu, paymentDropdown]);

  // FIXED: handleAdd function - Preserve both payment method sales
  const handleAdd = async (id) => {
    const product = safeProducts.find((p) => p.id === id);

    if (!product) return;

    if (product.quantity === 0) {
      alert("This product is out of stock!");
      return;
    }

    const currentPaymentMethod = product.paymentMethod;
    if (!currentPaymentMethod) {
      alert("Please select a payment method first!");
      return;
    }

    try {
      const newQuantity = product.quantity - 1;
      const salesField =
        currentPaymentMethod === "UPI" ? "upi_sales" : "cash_sales";
      const currentSales = product[salesField] || 0;
      const newSales = currentSales + product.price;

      console.log(`💰 ADD Transaction Details:
        Product: ${product.name}
        Price: ₹${product.price}
        Payment Method: ${currentPaymentMethod}
        Sales Field: ${salesField}
        Current Sales: ₹${currentSales}
        New Sales: ₹${newSales}
        Quantity: ${product.quantity} → ${newQuantity}
      `);

      // Update product in Supabase - FIXED: Send both upi_sales and cash_sales
      if (backendConnected && onProductUpdate) {
        const updateData = {
          quantity: newQuantity,
          upi_sales:
            currentPaymentMethod === "UPI" ? newSales : product.upi_sales || 0,
          cash_sales:
            currentPaymentMethod === "CASH"
              ? newSales
              : product.cash_sales || 0,
          name: product.name,
          category: product.category,
          price: product.price,
          img: product.img,
        };

        console.log("💾 Sending to backend:", updateData);
        await onProductUpdate(id, updateData);
      }

      // Update local state
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id === id) {
            return {
              ...p,
              quantity: newQuantity,
              upi_sales:
                currentPaymentMethod === "UPI" ? newSales : p.upi_sales || 0,
              cash_sales:
                currentPaymentMethod === "CASH" ? newSales : p.cash_sales || 0,
            };
          }
          return p;
        })
      );

      // Update totals for graph - REAL-TIME UPDATE
      setTotals((prevTotals) => {
        const updatedTotals = {
          ...prevTotals,
          [currentPaymentMethod]:
            (prevTotals[currentPaymentMethod] || 0) + product.price,
        };
        console.log("📊 Graph updated:", updatedTotals);
        return updatedTotals;
      });
    } catch (error) {
      console.error("❌ Failed to update stock:", error);
      alert("Failed to update stock. Please try again.");
    }
  };

  // FIXED: Reduce Button Functionality - Preserve both payment method sales
  const handleReduce = async (id) => {
    const product = safeProducts.find((p) => p.id === id);
    if (!product) return;

    const currentPaymentMethod = product.paymentMethod;
    if (!currentPaymentMethod) {
      alert("Please select a payment method first!");
      return;
    }

    const salesField =
      currentPaymentMethod === "UPI" ? "upi_sales" : "cash_sales";
    const currentSales = product[salesField] || 0;

    if (currentSales < product.price) {
      alert("Not enough sales to reduce for this payment method!");
      return;
    }

    try {
      const newQuantity = product.quantity + 1;
      const newSales = Math.max(0, currentSales - product.price);

      console.log(
        `💰 Reducing sale: ${product.price} from ${salesField}, new total: ${newSales}`
      );

      // Update product quantity in Supabase - FIXED: Send both upi_sales and cash_sales
      if (backendConnected && onProductUpdate) {
        await onProductUpdate(id, {
          quantity: newQuantity,
          upi_sales:
            currentPaymentMethod === "UPI" ? newSales : product.upi_sales || 0,
          cash_sales:
            currentPaymentMethod === "CASH"
              ? newSales
              : product.cash_sales || 0,
          name: product.name,
          category: product.category,
          price: product.price,
          img: product.img,
        });
      }

      // Update local state - INCREASE quantity by 1, DECREASE sales
      setProducts((prev) =>
        prev.map((p) => {
          if (p.id === id) {
            return {
              ...p,
              quantity: newQuantity,
              upi_sales:
                currentPaymentMethod === "UPI" ? newSales : p.upi_sales || 0,
              cash_sales:
                currentPaymentMethod === "CASH" ? newSales : p.cash_sales || 0,
            };
          }
          return p;
        })
      );

      // Update totals for graph - REDUCE the amount
      setTotals((prevTotals) => {
        const updatedTotals = {
          ...prevTotals,
          [currentPaymentMethod]: Math.max(
            0,
            (prevTotals[currentPaymentMethod] || 0) - product.price
          ),
        };
        console.log(
          "💰 Graph Reduced -",
          currentPaymentMethod,
          ":",
          updatedTotals[currentPaymentMethod]
        );
        return updatedTotals;
      });
    } catch (error) {
      console.error("❌ Failed to reduce sale:", error);
      alert("Failed to reduce sale. Please try again.");
    }
  };

  // FIXED: Payment Method Change - Now updates immediately and closes dropdown
  const handlePaymentChange = (id, newMethod) => {
    const product = safeProducts.find((p) => p.id === id);
    if (!product) return;

    console.log(
      `🔄 Changing payment method for ${product.name} from ${product.paymentMethod} to ${newMethod}`
    );

    // Update local state
    setProducts((prev) =>
      prev.map((p) => {
        if (p.id === id) {
          return { ...p, paymentMethod: newMethod };
        }
        return p;
      })
    );

    // Close the dropdown immediately
    setPaymentDropdown(null);
  };

  // Toggle payment dropdown
  const togglePaymentDropdown = (productId, e) => {
    e.stopPropagation();
    setPaymentDropdown(paymentDropdown === productId ? null : productId);
  };

  // Calculate total sales for each product
  const calculateProductTotal = (product) => {
    const upiSales = product.upi_sales || 0;
    const cashSales = product.cash_sales || 0;
    return upiSales + cashSales;
  };

  // Calculate total quantity sold
  const calculateQuantitySold = (product) => {
    const initialStock =
      product.initial_stock || product.initialStock || product.quantity;
    const currentQuantity = product.quantity || 0;
    return Math.max(0, initialStock - currentQuantity);
  };

  // FIXED: Search functionality
  const filteredProducts = safeProducts.filter((product) => {
    if (!searchTerm.trim()) return true; // Show all if no search term

    const searchLower = searchTerm.toLowerCase();
    return (
      product.name.toLowerCase().includes(searchLower) ||
      (product.category && product.category.toLowerCase().includes(searchLower))
    );
  });

  // Get available products for dropdown
  const availableProducts = safeProducts.map((product) => ({
    id: product.id,
    name: product.name,
    category: product.category,
    quantity: product.quantity,
  }));

  const handleProductSelect = (productName) => {
    setSearchTerm(productName);
    setShowDropdown(false);
  };

  const handleSearchFocus = () => {
    if (searchTerm.trim()) {
      setShowDropdown(true);
    }
  };

  // FIXED: Search change handler
  const handleSearchChange = (e) => {
    const value = e.target.value;
    setSearchTerm(value);
    setShowDropdown(value.trim().length > 0);
  };

  // Menu functions
  const toggleMenu = (productId, e) => {
    e.stopPropagation();
    setActiveMenu(activeMenu === productId ? null : productId);
  };

  // FIXED: Product Deletion - Now permanently removes from Supabase and application
  const handleRemoveProduct = async (productId) => {
    if (
      window.confirm(
        "Are you sure you want to permanently remove this product? This action cannot be undone."
      )
    ) {
      try {
        await onProductDelete(productId);
        setActiveMenu(null);
      } catch (error) {
        console.error("❌ Failed to remove product:", error);
        alert(`❌ Failed to remove product: ${error.message}`);
      }
    }
  };

  // FIXED: handleUpdateProduct function - Complete sync
  const handleUpdateProduct = async (productId) => {
    console.log("🔄 Home: handleUpdateProduct called for:", productId);

    const product = safeProducts.find((p) => p.id == productId);
    if (!product) {
      console.error("❌ Product not found with ID:", productId);
      return;
    }

    const newName = prompt("Enter new product name:", product.name);
    if (!newName) return;

    const newCategory = prompt("Enter new category:", product.category);
    if (!newCategory) return;

    const newPrice = prompt("Enter new price:", product.price);
    if (!newPrice) return;

    const newQuantity = prompt("Enter new stock quantity:", product.quantity);
    if (!newQuantity) return;

    const newGst = prompt("Enter GST (%):", product.gst || 18);
    if (!newGst) return;

    if (!isNaN(newPrice) && !isNaN(newQuantity) && !isNaN(newGst)) {
      // FIXED: Get current payment method properly
      const currentPaymentMethod = product.paymentMethod || "UPI";

      const updatedData = {
        name: newName,
        category: newCategory,
        price: parseFloat(newPrice),
        quantity: parseInt(newQuantity),
        initial_stock: parseInt(newQuantity),
        gst: parseFloat(newGst),
        paymentMethod: currentPaymentMethod,
        img: product.img,
      };

      console.log("📝 Home: Update data prepared:", updatedData);

      try {
        if (backendConnected && onProductUpdate) {
          console.log("🚀 Home: Calling onProductUpdate...");
          await onProductUpdate(productId, updatedData);
          alert("✅ Product updated successfully in database!");
        } else {
          // Update locally for demo mode
          setProducts((prev) =>
            prev.map((p) => (p.id == productId ? { ...p, ...updatedData } : p))
          );
          alert("Product updated (demo mode)");
        }
      } catch (error) {
        console.error("❌ Home: Failed to update product:", error);
        alert(`❌ Failed to update product: ${error.message}`);
      }
    } else {
      alert("Please enter valid values.");
    }
    setActiveMenu(null);
  };

  return (
    <section className="text-gray-600 body-font">
      <div className="container px-0 py-0 mx-auto bg-black bg-opacity-20 backdrop-blur-md rounded-lg shadow-xl p-6 border border-white border-opacity-20">
        {/* Transparent Search Panel - ABOVE PRODUCTS */}
        <div className="mb-8 bg-black bg-opacity-30 backdrop-blur-md rounded-lg p-6 shadow-lg border border-white border-opacity-20 relative z-50">
          <h2 className="text-2xl font-bold text-white mb-4">
            Search Products
          </h2>

          <div className="relative" ref={dropdownRef}>
            {/* Search Input */}
            <div className="relative">
              <input
                ref={searchInputRef}
                type="text"
                placeholder="Search products by name or category..."
                value={searchTerm}
                onChange={handleSearchChange}
                onFocus={handleSearchFocus}
                className="w-full px-4 py-3 bg-white bg-opacity-20 border border-white border-opacity-30 rounded-lg focus:outline-none focus:border-blue-400 text-white placeholder-white placeholder-opacity-70"
              />
              <svg
                className="absolute right-3 top-3 w-5 h-5 text-white opacity-70"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"
                />
              </svg>
            </div>

            {/* Dropdown Menu */}
            {showDropdown && availableProducts.length > 0 && (
              <div className="absolute z-50 w-full mt-1 bg-black bg-opacity-90 backdrop-blur-md border border-white border-opacity-20 rounded-lg shadow-lg max-h-60 overflow-y-auto">
                {availableProducts.map((product) => (
                  <button
                    key={product.id}
                    onClick={() => handleProductSelect(product.name)}
                    className="w-full text-left px-4 py-3 hover:bg-white hover:bg-opacity-10 text-white border-b border-white border-opacity-10 last:border-b-0 transition-colors duration-200"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-medium">{product.name}</span>
                      <span
                        className={`text-xs px-2 py-1 rounded ${
                          product.quantity === 0
                            ? "bg-red-500"
                            : product.quantity <= 5
                            ? "bg-yellow-500"
                            : "bg-green-500"
                        }`}
                      >
                        {product.quantity} in stock
                      </span>
                    </div>
                    <span className="text-sm text-white text-opacity-70">
                      {product.category}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Search Results Summary */}
          <div className="mt-4 flex justify-between items-center">
            <span className="text-sm text-white text-opacity-80">
              Showing {filteredProducts.length} of {safeProducts.length}{" "}
              products
            </span>
            {searchTerm && (
              <button
                onClick={() => {
                  setSearchTerm("");
                  setShowDropdown(false);
                }}
                className="px-3 py-1 bg-white bg-opacity-20 text-white rounded hover:bg-opacity-30 text-sm border border-white border-opacity-30 transition-colors duration-200"
              >
                Clear Search
              </button>
            )}
          </div>
        </div>

        {/* Products Grid */}
        <div className="flex flex-wrap -m-4">
          {filteredProducts.length === 0 ? (
            <div className="w-full text-center py-8">
              <div className="bg-black bg-opacity-30 backdrop-blur-md rounded-lg p-8 border border-white border-opacity-20">
                <svg
                  className="w-16 h-16 text-white opacity-50 mx-auto mb-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                <h3 className="text-xl font-semibold text-white mb-2">
                  No products found
                </h3>
                <p className="text-white opacity-70">
                  Try adjusting your search terms or add new products
                </p>
              </div>
            </div>
          ) : (
            filteredProducts.map((p) => {
              const productTotal = calculateProductTotal(p);
              const quantitySold = calculateQuantitySold(p);
              const hasPaymentMethod = !!p.paymentMethod;
              const displayPaymentMethod = p.paymentMethod || "Select Method";

              return (
                <div
                  key={p.id}
                  className="lg:w-1/5 md:w-1/2 sm:w-1/2 p-3 w-full product-menu"
                >
                  {/* Product Card */}
                  <div
                    className={`bg-gray-200 border-2 border-black rounded-lg p-3 shadow-lg ${
                      p.quantity === 0 ? "opacity-70" : ""
                    }`}
                  >
                    {/* Three dots menu */}
                    <div className="relative">
                      <div className="flex justify-between items-start mb-2">
                        <div className="flex-1">
                          <h3 className="text-gray-700 text-xs tracking-widest title-font mb-1">
                            {p.category}
                          </h3>
                          <h2 className="text-gray-900 title-font text-lg font-medium">
                            {p.name}
                          </h2>
                        </div>
                        <button
                          onClick={(e) => toggleMenu(p.id, e)}
                          className="text-gray-600 hover:text-gray-900 p-1 rounded-full hover:bg-gray-300 transition-colors"
                        >
                          <svg
                            className="w-5 h-5"
                            fill="currentColor"
                            viewBox="0 0 20 20"
                          >
                            <path d="M10 6a2 2 0 110-4 2 2 0 010 4zM10 12a2 2 0 110-4 2 2 0 010 4zM10 18a2 2 0 110-4 2 2 0 010 4z" />
                          </svg>
                        </button>
                      </div>

                      {/* Dropdown menu */}
                      {activeMenu === p.id && (
                        <div className="absolute right-0 top-8 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-32">
                          <button
                            onClick={() => handleUpdateProduct(p.id)}
                            className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 flex items-center gap-2"
                          >
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z"
                              />
                            </svg>
                            Update
                          </button>
                          <button
                            onClick={() => handleRemoveProduct(p.id)}
                            className="w-full text-left px-4 py-2 text-sm text-red-600 hover:bg-red-50 flex items-center gap-2"
                          >
                            <svg
                              className="w-4 h-4"
                              fill="none"
                              stroke="currentColor"
                              viewBox="0 0 24 24"
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                strokeWidth={2}
                                d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16"
                              />
                            </svg>
                            Remove
                          </button>
                        </div>
                      )}
                    </div>

                    {/* Product Image */}
                    <div className="block relative h-32 rounded overflow-hidden">
                      <img
                        alt={p.name}
                        className="object-cover object-center w-full h-full block"
                        src={p.img}
                      />
                    </div>

                    {/* Product Details */}
                    <div className="mt-2">
                      <h3 className="text-gray-700 text-xs tracking-widest title-font mb-1 truncate">
                        {p.category}
                      </h3>
                      <h2 className="text-gray-900 title-font text-sm font-medium truncate">
                        {p.name}
                      </h2>

                      {/* Product Price */}
                      <p className="mt-1 text-gray-800 font-semibold text-xs">
                        Price: ₹{p.price}
                      </p>

                      {/* GST Display */}
                      <p className="mt-1 text-purple-600 font-semibold text-xs">
                        GST: {p.gst || 18}%
                      </p>

                      {/* Sales Total */}
                      <p className="mt-1 text-blue-600 font-semibold text-xs">
                        Sales: ₹{productTotal.toFixed(2)}
                      </p>

                      {/* Stock Information */}
                      <div className="mt-2">
                        <div className="flex items-center text-xs text-blue-600 font-medium">
                          <span>Stocks: </span>
                          <span
                            className={`ml-1 font-bold ${
                              p.quantity === 0
                                ? "text-red-600"
                                : p.quantity <= 5
                                ? "text-yellow-600"
                                : "text-green-600"
                            }`}
                          >
                            {p.quantity}
                          </span>
                        </div>
                        <div className="text-xs text-gray-600">
                          Sold: {quantitySold}
                        </div>
                      </div>

                      {/* Stock Status Message */}
                      {p.quantity === 0 && (
                        <div className="mt-2 bg-red-100 border-2 border-red-500 text-red-800 px-3 py-2 rounded text-sm font-medium">
                          ⚠️ Out of Stock
                        </div>
                      )}

                      {/* Payment Method - FIXED */}
                      <div
                        className="mt-2 relative"
                        ref={(el) => (paymentDropdownRefs.current[p.id] = el)}
                      >
                        <button
                          onClick={(e) => togglePaymentDropdown(p.id, e)}
                          className={`border-2 rounded px-2 py-1 font-medium transition-colors text-xs ${
                            hasPaymentMethod
                              ? "border-gray-400 bg-white text-gray-800 hover:bg-gray-100"
                              : "border-red-400 bg-red-50 text-red-800 hover:bg-red-100"
                          }`}
                        >
                          {displayPaymentMethod}
                        </button>

                        {/* Payment Method Dropdown */}
                        {paymentDropdown === p.id && (
                          <div className="absolute left-0 top-10 bg-white border border-gray-200 rounded-lg shadow-lg z-10 min-w-40">
                            <button
                              onClick={() => handlePaymentChange(p.id, "UPI")}
                              className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100 border-b border-gray-100"
                            >
                              UPI
                            </button>
                            <button
                              onClick={() => handlePaymentChange(p.id, "CASH")}
                              className="w-full text-left px-4 py-2 text-sm text-gray-700 hover:bg-gray-100"
                            >
                              CASH
                            </button>
                          </div>
                        )}
                      </div>

                      {/* Add/Reduce Buttons */}
                      <div className="mt-2 flex space-x-1">
                        <button
                          onClick={() => handleAdd(p.id)}
                          disabled={p.quantity === 0 || !hasPaymentMethod}
                          className={`flex-1 px-2 py-1 text-white rounded font-medium text-xs ${
                            p.quantity === 0 || !hasPaymentMethod
                              ? "bg-gray-500 cursor-not-allowed border-2 border-gray-700"
                              : "bg-green-600 hover:bg-green-700 border-2 border-green-800"
                          }`}
                        >
                          {p.quantity === 0
                            ? "OOS"
                            : !hasPaymentMethod
                            ? "Select"
                            : "Add"}
                        </button>

                        <button
                          onClick={() => handleReduce(p.id)}
                          disabled={quantitySold <= 0 || !hasPaymentMethod}
                          className={`flex-1 px-2 py-1 text-white rounded font-medium text-xs ${
                            quantitySold <= 0 || !hasPaymentMethod
                              ? "bg-gray-500 cursor-not-allowed border-2 border-gray-700"
                              : "bg-red-600 hover:bg-red-700 border-2 border-red-800"
                          }`}
                        >
                          {quantitySold <= 0
                            ? "No Sales"
                            : !hasPaymentMethod
                            ? "Select Payment"
                            : "Reduce"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}

export default Home;
