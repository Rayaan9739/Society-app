const express = require('express');

module.exports = (supabase) => {
  const router = express.Router();

  // GET all products
  router.get('/', async (req, res) => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      
      // Format the data to ensure consistent field names
      const formattedData = (data || []).map(product => ({
        ...product,
        upi_sales: product.upi_sales || 0,
        cash_sales: product.cash_sales || 0
      }));
      
      res.json(formattedData);
    } catch (error) {
      console.error('Error fetching products:', error);
      res.status(500).json({ message: error.message });
    }
  });

  // GET single product
  router.get('/:id', async (req, res) => {
    try {
      const { data, error } = await supabase
        .from('products')
        .select('*')
        .eq('id', parseInt(req.params.id))
        .single();

      if (error) throw error;
      if (!data) return res.status(404).json({ message: 'Product not found' });
      
      // Format the data
      const formattedProduct = {
        ...data,
        upi_sales: data.upi_sales || 0,
        cash_sales: data.cash_sales || 0
      };
      
      res.json(formattedProduct);
    } catch (error) {
      console.error('Error fetching product:', error);
      res.status(500).json({ message: error.message });
    }
  });

  // CREATE new product
  router.post('/', async (req, res) => {
    try {
      const { name, category, price, quantity, img } = req.body;
      
      const { data, error } = await supabase
        .from('products')
        .insert([
          {
            name,
            category,
            price: parseFloat(price),
            quantity: parseInt(quantity),
            initial_stock: parseInt(quantity),
            upi_sales: 0,  // Explicitly set to 0
            cash_sales: 0, // Explicitly set to 0
            img: img || '/image/default-product.png'
          }
        ])
        .select()
        .single();

      if (error) throw error;
      
      // Format the response
      const formattedProduct = {
        ...data,
        upi_sales: data.upi_sales || 0,
        cash_sales: data.cash_sales || 0
      };
      
      res.status(201).json(formattedProduct);
    } catch (error) {
      console.error('Error creating product:', error);
      res.status(400).json({ message: error.message });
    }
  });

  // UPDATE product - FIXED: Proper handling of upi_sales and cash_sales
  router.put('/:id', async (req, res) => {
    try {
      const { name, category, price, quantity, upi_sales, cash_sales, img } = req.body;
      
      console.log('📝 Updating product with data:', { upi_sales, cash_sales });
      
      const updateData = {
        name,
        category,
        price: parseFloat(price),
        quantity: parseInt(quantity),
        upi_sales: parseFloat(upi_sales || 0),
        cash_sales: parseFloat(cash_sales || 0),
        img: img || '/image/default-product.png',
        updated_at: new Date().toISOString()
      };

      // Remove undefined fields
      Object.keys(updateData).forEach(key => {
        if (updateData[key] === undefined) {
          delete updateData[key];
        }
      });

      console.log('💾 Sending to Supabase:', updateData);

      const { data, error } = await supabase
        .from('products')
        .update(updateData)
        .eq('id', parseInt(req.params.id))
        .select()
        .single();

      if (error) throw error;
      if (!data) return res.status(404).json({ message: 'Product not found' });
      
      console.log('✅ Supabase response:', data);
      
      // Format the response
      const formattedProduct = {
        ...data,
        upi_sales: data.upi_sales || 0,
        cash_sales: data.cash_sales || 0
      };
      
      res.json(formattedProduct);
    } catch (error) {
      console.error('Error updating product:', error);
      res.status(400).json({ message: error.message });
    }
  });

  // DELETE product
  router.delete('/:id', async (req, res) => {
    try {
      const { error } = await supabase
        .from('products')
        .delete()
        .eq('id', parseInt(req.params.id));

      if (error) throw error;
      res.json({ message: 'Product deleted successfully' });
    } catch (error) {
      console.error('Error deleting product:', error);
      res.status(500).json({ message: error.message });
    }
  });

  return router;
};