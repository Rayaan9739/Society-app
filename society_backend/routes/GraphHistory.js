const express = require('express');

module.exports = (supabase) => {
  const router = express.Router();

  // Helper function to handle Supabase errors
  const handleSupabaseError = (error, res) => {
    console.error('Supabase Error:', error);
    
    if (error.code === '42P01') {
      return res.status(404).json({ 
        message: 'Graph history table does not exist. Please create the table in Supabase.',
        code: 'TABLE_NOT_FOUND'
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

  // GET all graph history records
  router.get('/', async (req, res) => {
    try {
      console.log('📊 Fetching graph history...');
      
      const { data, error } = await supabase
        .from('graph_history')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        if (error.code === '42P01') {
          console.log('Graph history table does not exist yet');
          return res.json([]);
        }
        return handleSupabaseError(error, res);
      }

      console.log(`✅ Found ${data?.length || 0} graph history records`);
      
      // Format data for frontend
      const formattedData = (data || []).map(record => ({
        id: record.id,
        timestamp: record.timestamp,
        totals: record.totals,
        data: record.graph_data,
        date: record.display_date,
        time: record.display_time,
        created_at: record.created_at
      }));

      res.json(formattedData);
    } catch (error) {
      console.error('❌ Error fetching graph history:', error);
      res.status(500).json({ 
        message: 'Failed to fetch graph history',
        error: error.message 
      });
    }
  });

  // POST new graph history record
  router.post('/', async (req, res) => {
    try {
      console.log('💾 Saving graph history record...', req.body);
      
      const { totals, graph_data, display_date, display_time, timestamp } = req.body;
      
      // Validate required fields
      if (!totals || !display_date || !display_time) {
        return res.status(400).json({ 
          message: 'Missing required fields: totals, display_date, display_time' 
        });
      }

      const recordData = {
        timestamp: timestamp || new Date().toISOString(),
        totals: totals,
        graph_data: graph_data || null,
        display_date: display_date,
        display_time: display_time,
        created_at: new Date().toISOString()
      };

      console.log('💾 Inserting graph history record:', recordData);

      const { data, error } = await supabase
        .from('graph_history')
        .insert([recordData])
        .select()
        .single();

      if (error) {
        console.error('❌ Graph history insertion error:', error);
        return handleSupabaseError(error, res);
      }

      console.log('✅ Graph history record saved successfully');
      
      // Format response for frontend
      const formattedRecord = {
        id: data.id,
        timestamp: data.timestamp,
        totals: data.totals,
        data: data.graph_data,
        date: data.display_date,
        time: data.display_time,
        created_at: data.created_at
      };

      res.status(201).json(formattedRecord);
    } catch (error) {
      console.error('❌ Error saving graph history:', error);
      res.status(400).json({ 
        message: 'Failed to save graph history',
        error: error.message 
      });
    }
  });

  // DELETE all graph history records
  router.delete('/', async (req, res) => {
    try {
      console.log('🗑️ Clearing all graph history...');
      
      const { error } = await supabase
        .from('graph_history')
        .delete()
        .neq('id', 0); // This will delete all records

      if (error) {
        if (error.code === '42P01') {
          console.log('Graph history table does not exist');
          return res.json({ message: 'Graph history cleared (table does not exist)' });
        }
        return handleSupabaseError(error, res);
      }

      console.log('✅ Graph history cleared successfully');
      res.json({ message: 'Graph history cleared successfully' });
    } catch (error) {
      console.error('❌ Error clearing graph history:', error);
      res.status(500).json({ 
        message: 'Failed to clear graph history',
        error: error.message 
      });
    }
  });

  // Health check for graph history route
  router.get('/health', async (req, res) => {
    try {
      const { error } = await supabase
        .from('graph_history')
        .select('id')
        .limit(1);

      if (error && error.code === '42P01') {
        return res.json({
          status: 'healthy',
          message: 'Graph history route is working but table does not exist',
          table_exists: false
        });
      }

      res.json({
        status: 'healthy',
        message: 'Graph history route is working',
        table_exists: true
      });
    } catch (error) {
      res.status(500).json({
        status: 'unhealthy',
        message: 'Graph history route health check failed',
        error: error.message
      });
    }
  });

  return router;
};