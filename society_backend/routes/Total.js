const express = require('express');

module.exports = (supabase) => {
  const router = express.Router();

  // GET current totals
  router.get('/', async (req, res) => {
    try {
      const { data, error } = await supabase
        .from('totals')
        .select('*')
        .single();

      if (error) {
        // If no totals exist, create default
        if (error.code === 'PGRST116') { // No rows returned
          const { data: newData, error: createError } = await supabase
            .from('totals')
            .insert([{ upi: 0, cash: 0 }])
            .select()
            .single();
            
          if (createError) throw createError;
          return res.json(newData);
        }
        throw error;
      }
      
      res.json(data);
    } catch (error) {
      console.error('Error fetching totals:', error);
      res.status(500).json({ message: error.message });
    }
  });

  // UPDATE totals
  router.put('/', async (req, res) => {
    try {
      const { upi, cash } = req.body;
      
      console.log('💰 Updating totals:', { upi, cash });
      
      // Check if totals exist
      const { data: existing } = await supabase
        .from('totals')
        .select('id')
        .single();

      let result;
      if (existing) {
        // Update existing
        const { data, error } = await supabase
          .from('totals')
          .update({ 
            upi: parseFloat(upi), 
            cash: parseFloat(cash), 
            updated_at: new Date().toISOString() 
          })
          .eq('id', existing.id)
          .select()
          .single();
          
        if (error) throw error;
        result = data;
      } else {
        // Create new
        const { data, error } = await supabase
          .from('totals')
          .insert([{ 
            upi: parseFloat(upi), 
            cash: parseFloat(cash) 
          }])
          .select()
          .single();
          
        if (error) throw error;
        result = data;
      }
      
      console.log('✅ Totals updated:', result);
      res.json(result);
    } catch (error) {
      console.error('Error updating totals:', error);
      res.status(400).json({ message: error.message });
    }
  });

  // RESET totals to zero
  router.post('/reset', async (req, res) => {
    try {
      const { data, error } = await supabase
        .from('totals')
        .update({ 
          upi: 0, 
          cash: 0, 
          updated_at: new Date().toISOString() 
        })
        .select()
        .single();

      if (error) throw error;
      res.json(data || { upi: 0, cash: 0 });
    } catch (error) {
      console.error('Error resetting totals:', error);
      res.status(500).json({ message: error.message });
    }
  });

  return router;
};