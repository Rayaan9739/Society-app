const express = require('express');

module.exports = (supabase) => {
  const router = express.Router();

  // Helper function to handle Supabase errors
  const handleSupabaseError = (error, res) => {
    console.error('Supabase Error:', error);
    
    if (error.code === '42P01') {
      return res.status(404).json({ 
        message: 'Table does not exist. Please create the table in Supabase.',
        code: 'TABLE_NOT_FOUND'
      });
    }
    
    if (error.code === '23503') {
      return res.status(400).json({ 
        message: 'Invalid product reference.',
        code: 'FOREIGN_KEY_VIOLATION'
      });
    }
    
    if (error.code === '23505') {
      return res.status(400).json({ 
        message: 'Duplicate entry.',
        code: 'DUPLICATE_ENTRY'
      });
    }
    
    return res.status(500).json({ 
      message: 'Database error occurred',
      error: error.message 
    });
  };

  // GET all sales transactions
  router.get('/', async (req, res) => {
    try {
      console.log('📊 Fetching sales transactions...');
      const { startDate, endDate, paymentMethod } = req.query;
      
      let query = supabase
        .from('sales')
        .select('*')
        .order('created_at', { ascending: false });

      // Apply filters
      if (startDate) {
        console.log('Filtering from startDate:', startDate);
        query = query.gte('created_at', startDate);
      }
      if (endDate) {
        console.log('Filtering to endDate:', endDate);
        query = query.lte('created_at', endDate);
      }
      if (paymentMethod) {
        console.log('Filtering by payment method:', paymentMethod);
        query = query.eq('payment_method', paymentMethod);
      }

      const { data, error } = await query;
      
      if (error) {
        return handleSupabaseError(error, res);
      }
      
      console.log(`✅ Found ${data?.length || 0} sales transactions`);
      res.json(data || []);
    } catch (error) {
      console.error('❌ Error fetching sales:', error);
      res.status(500).json({ 
        message: 'Failed to fetch sales transactions',
        error: error.message 
      });
    }
  });

  // GET sales report summary - FIXED VERSION
  router.get('/report', async (req, res) => {
    try {
      console.log('📈 Generating sales report...');
      
      // Get all sales data
      const { data: salesData, error: salesError } = await supabase
        .from('sales')
        .select('*');

      if (salesError) {
        if (salesError.code === '42P01') {
          console.log('Sales table does not exist yet');
          return res.json({
            salesData: [],
            grandTotals: {
              quantitySold: 0,
              upiAmount: 0,
              cashAmount: 0,
              total: 0
            },
            totalProducts: 0
          });
        }
        throw salesError;
      }

      // If no sales data, return empty report
      if (!salesData || salesData.length === 0) {
        return res.json({
          salesData: [],
          grandTotals: {
            quantitySold: 0,
            upiAmount: 0,
            cashAmount: 0,
            total: 0
          },
          totalProducts: 0
        });
      }

      // Group sales by product and calculate totals
      const productSales = salesData.reduce((acc, sale) => {
        const productId = sale.product_id;
        if (!acc[productId]) {
          acc[productId] = {
            productId: productId,
            productName: sale.product_name || 'Unknown Product',
            category: sale.category || 'Uncategorized',
            quantitySold: 0,
            upiAmount: 0,
            cashAmount: 0,
            total: 0
          };
        }
        
        acc[productId].quantitySold += sale.quantity_sold || 0;
        
        if (sale.payment_method === 'UPI') {
          acc[productId].upiAmount += sale.total_amount || 0;
        } else if (sale.payment_method === 'CASH') {
          acc[productId].cashAmount += sale.total_amount || 0;
        }
        
        acc[productId].total += sale.total_amount || 0;
        return acc;
      }, {});

      // Convert to array and format
      const salesReport = Object.values(productSales).map((item, index) => ({
        slNo: index + 1,
        ...item,
        upiAmount: Number(item.upiAmount.toFixed(2)),
        cashAmount: Number(item.cashAmount.toFixed(2)),
        total: Number(item.total.toFixed(2))
      }));

      const grandTotals = {
        quantitySold: salesReport.reduce((sum, item) => sum + item.quantitySold, 0),
        upiAmount: Number(salesReport.reduce((sum, item) => sum + item.upiAmount, 0).toFixed(2)),
        cashAmount: Number(salesReport.reduce((sum, item) => sum + item.cashAmount, 0).toFixed(2)),
        total: Number(salesReport.reduce((sum, item) => sum + item.total, 0).toFixed(2))
      };

      console.log('✅ Sales report generated successfully');
      res.json({
        salesData: salesReport,
        grandTotals,
        totalProducts: salesReport.length
      });
    } catch (error) {
      console.error('❌ Error generating sales report:', error);
      res.status(500).json({ 
        message: 'Failed to generate sales report',
        error: error.message 
      });
    }
  });

  // Record a sale transaction
  router.post('/transaction', async (req, res) => {
    try {
      console.log('💳 Recording sale transaction...', req.body);
      
      const { productId, transactionType, paymentMethod } = req.body;
      
      // Validate required fields
      if (!productId || !transactionType || !paymentMethod) {
        return res.status(400).json({ 
          message: 'Missing required fields: productId, transactionType, paymentMethod' 
        });
      }

      // Validate transactionType
      if (!['ADD', 'REDUCE'].includes(transactionType)) {
        return res.status(400).json({ 
          message: 'Invalid transactionType. Must be ADD or REDUCE' 
        });
      }

      // Validate paymentMethod
      if (!['UPI', 'CASH'].includes(paymentMethod)) {
        return res.status(400).json({ 
          message: 'Invalid paymentMethod. Must be UPI or CASH' 
        });
      }

      // Get product details
      const { data: product, error: productError } = await supabase
        .from('products')
        .select('*')
        .eq('id', parseInt(productId))
        .single();

      if (productError) {
        console.error('❌ Product query error:', productError);
        if (productError.code === 'PGRST116') {
          return res.status(404).json({ message: 'Product not found' });
        }
        return handleSupabaseError(productError, res);
      }

      if (!product) {
        return res.status(404).json({ message: 'Product not found' });
      }

      console.log('📦 Product found:', product.name);

      // Create sale record
      const saleData = {
        product_id: parseInt(productId),
        product_name: product.name || 'Unknown Product',
        category: product.category || 'Uncategorized',
        price: Number(product.price) || 0,
        quantity_sold: 1,
        payment_method: paymentMethod,
        total_amount: Number(product.price) || 0,
        transaction_type: transactionType,
        sale_date: new Date().toISOString(),
        created_at: new Date().toISOString()
      };

      console.log('💾 Inserting sale record:', saleData);

      const { data: sale, error: saleError } = await supabase
        .from('sales')
        .insert([saleData])
        .select()
        .single();

      if (saleError) {
        console.error('❌ Sale insertion error:', saleError);
        return handleSupabaseError(saleError, res);
      }

      console.log('✅ Sale transaction recorded successfully');
      res.status(201).json(sale);
    } catch (error) {
      console.error('❌ Error recording transaction:', error);
      res.status(400).json({ 
        message: 'Failed to record transaction',
        error: error.message 
      });
    }
  });

  // GET sales statistics
  router.get('/stats', async (req, res) => {
    try {
      console.log('📊 Fetching sales statistics...');
      
      // Get all sales
      const { data: allSales, error: allSalesError } = await supabase
        .from('sales')
        .select('*');

      if (allSalesError) {
        if (allSalesError.code === '42P01') {
          console.log('Sales table does not exist, returning empty stats');
          return res.json({
            todaySales: [],
            totalStats: {
              totalRevenue: 0,
              totalTransactions: 0,
              upiRevenue: 0,
              cashRevenue: 0
            },
            popularProducts: []
          });
        }
        throw allSalesError;
      }

      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const tomorrow = new Date(today);
      tomorrow.setDate(tomorrow.getDate() + 1);

      // Filter today's sales
      const todaySales = (allSales || []).filter(sale => {
        const saleDate = new Date(sale.created_at || sale.sale_date);
        return saleDate >= today && saleDate < tomorrow;
      });

      const todaySummary = todaySales.reduce((acc, sale) => {
        const method = sale.payment_method;
        if (!acc[method]) {
          acc[method] = { totalAmount: 0, count: 0 };
        }
        acc[method].totalAmount += Number(sale.total_amount) || 0;
        acc[method].count += 1;
        return acc;
      }, {});

      // Calculate total stats
      const totalStats = (allSales || []).reduce((acc, sale) => {
        const amount = Number(sale.total_amount) || 0;
        acc.totalRevenue += amount;
        acc.totalTransactions += 1;
        if (sale.payment_method === 'UPI') {
          acc.upiRevenue += amount;
        } else if (sale.payment_method === 'CASH') {
          acc.cashRevenue += amount;
        }
        return acc;
      }, {
        totalRevenue: 0,
        totalTransactions: 0,
        upiRevenue: 0,
        cashRevenue: 0
      });

      // Format numbers
      totalStats.totalRevenue = Number(totalStats.totalRevenue.toFixed(2));
      totalStats.upiRevenue = Number(totalStats.upiRevenue.toFixed(2));
      totalStats.cashRevenue = Number(totalStats.cashRevenue.toFixed(2));

      // Popular products
      const productSummary = (allSales || []).reduce((acc, sale) => {
        const productId = sale.product_id;
        if (!acc[productId]) {
          acc[productId] = {
            productName: sale.product_name || 'Unknown Product',
            totalSold: 0,
            totalRevenue: 0
          };
        }
        acc[productId].totalSold += Number(sale.quantity_sold) || 0;
        acc[productId].totalRevenue += Number(sale.total_amount) || 0;
        return acc;
      }, {});

      const popularProductsList = Object.values(productSummary)
        .sort((a, b) => b.totalSold - a.totalSold)
        .slice(0, 5)
        .map(product => ({
          ...product,
          totalRevenue: Number(product.totalRevenue.toFixed(2))
        }));

      console.log('✅ Sales statistics fetched successfully');
      res.json({
        todaySales: Object.entries(todaySummary).map(([method, data]) => ({
          _id: method,
          totalAmount: Number(data.totalAmount.toFixed(2)),
          count: data.count
        })),
        totalStats,
        popularProducts: popularProductsList
      });
    } catch (error) {
      console.error('❌ Error fetching sales stats:', error);
      res.status(500).json({ 
        message: 'Failed to fetch sales statistics',
        error: error.message 
      });
    }
  });

  // Health check for sales route
  router.get('/health', async (req, res) => {
    try {
      const { error } = await supabase
        .from('sales')
        .select('id')
        .limit(1);

      if (error && error.code === '42P01') {
        return res.json({
          status: 'healthy',
          message: 'Sales route is working but sales table does not exist',
          tables: {
            sales: false,
            products: true
          }
        });
      }

      res.json({
        status: 'healthy',
        message: 'Sales route is working',
        tables: {
          sales: true,
          products: true
        }
      });
    } catch (error) {
      res.status(500).json({
        status: 'unhealthy',
        message: 'Sales route health check failed',
        error: error.message
      });
    }
  });

  return router;
};