import axiosInstance from './axiosConfig';

// Generic axios request function
const apiRequest = async (method, endpoint, data = null, config = {}) => {
  try {
    console.log(`🚀 API ${method.toUpperCase()}: ${endpoint}`, data);
    
    const response = await axiosInstance({
      method,
      url: endpoint,
      data,
      ...config
    });
    
    console.log(`✅ API ${method.toUpperCase()} Success: ${endpoint}`, response.data);
    return response.data;
  } catch (error) {
    const errorMessage = error.response?.data?.message || error.message || 'Unknown error occurred';
    console.error(`❌ API ${method} Request Failed for ${endpoint}:`, errorMessage);
    throw new Error(errorMessage);
  }
};

// Products API
export const productsAPI = {
  getAll: () => apiRequest('get', '/products'),
  getById: (id) => apiRequest('get', `/products/${id}`),
  create: (productData) => {
    console.log('📦 Creating product:', productData);
    return apiRequest('post', '/products', productData);
  },
  update: (id, productData) => {
    console.log('✏️ Updating product ID:', id, 'Data:', productData);
    return apiRequest('put', `/products/${id}`, productData);
  },
  delete: (id) => {
    console.log('🗑️ Deleting product ID:', id);
    return apiRequest('delete', `/products/${id}`);
  },
};

// Totals API - FIXED: Correct endpoint path
export const totalsAPI = {
  get: () => apiRequest('get', '/total'),
  update: (totalsData) => apiRequest('put', '/total', totalsData),
  reset: () => apiRequest('post', '/total/reset'),
};

// Sales API
export const salesAPI = {
  getAll: (filters = {}) => {
    const params = new URLSearchParams();
    if (filters.startDate) params.append('startDate', filters.startDate);
    if (filters.endDate) params.append('endDate', filters.endDate);
    if (filters.paymentMethod) params.append('paymentMethod', filters.paymentMethod);
    
    const queryString = params.toString();
    return apiRequest('get', `/sales${queryString ? `?${queryString}` : ''}`);
  },
  getReport: () => apiRequest('get', '/sales/report'),
  getStats: () => apiRequest('get', '/sales/stats'),
  createTransaction: (transactionData) => apiRequest('post', '/sales/transaction', transactionData),
};

// Graph History API
export const graphHistoryAPI = {
  getAll: () => apiRequest('get', '/graph-history'),
  create: (historyData) => {
    console.log('📊 Creating graph history record:', historyData);
    return apiRequest('post', '/graph-history', historyData);
  },
  clear: () => {
    console.log('🗑️ Clearing all graph history');
    return apiRequest('delete', '/graph-history');
  },
};

// Health check
export const healthCheck = () => apiRequest('get', '/health');
