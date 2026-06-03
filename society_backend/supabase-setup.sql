-- ============================================
-- SUPABASE DATABASE SETUP FOR SOCIETY MANAGEMENT SYSTEM
-- ============================================
-- Run this script in your Supabase SQL Editor
-- Dashboard -> SQL Editor -> New query -> Paste and Run
-- ============================================

-- 1. CREATE PRODUCTS TABLE
-- Stores all product information including inventory and sales
CREATE TABLE IF NOT EXISTS products (
  id BIGSERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  category TEXT NOT NULL,
  price DECIMAL(10,2) NOT NULL DEFAULT 0,
  quantity INTEGER NOT NULL DEFAULT 0,
  initial_stock INTEGER NOT NULL DEFAULT 0,
  upi_sales DECIMAL(10,2) NOT NULL DEFAULT 0,
  cash_sales DECIMAL(10,2) NOT NULL DEFAULT 0,
  img TEXT DEFAULT '/image/default-product.png',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_products_created_at ON products(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_products_category ON products(category);

-- 2. CREATE TOTALS TABLE
-- Stores overall UPI and Cash totals for the shop
CREATE TABLE IF NOT EXISTS totals (
  id BIGSERIAL PRIMARY KEY,
  upi DECIMAL(10,2) NOT NULL DEFAULT 0,
  cash DECIMAL(10,2) NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insert initial totals row (needed for the app to work)
INSERT INTO totals (upi, cash) 
VALUES (0, 0)
ON CONFLICT DO NOTHING;

-- 3. CREATE GRAPH_HISTORY TABLE
-- Stores historical graph data for analytics
CREATE TABLE IF NOT EXISTS graph_history (
  id BIGSERIAL PRIMARY KEY,
  timestamp TIMESTAMPTZ NOT NULL,
  totals JSONB NOT NULL,
  graph_data JSONB,
  display_date TEXT NOT NULL,
  display_time TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Add indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_graph_history_created_at ON graph_history(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_graph_history_timestamp ON graph_history(timestamp DESC);

-- ============================================
-- OPTIONAL: INSERT SAMPLE DATA FOR TESTING
-- ============================================

-- Sample Products
INSERT INTO products (name, category, price, quantity, initial_stock, img) VALUES
('Atta (1 kg)', 'Grocery', 45.00, 50, 50, '/image/atta.png'),
('Rice (1 kg)', 'Grocery', 60.00, 40, 40, '/image/rice.png'),
('Sugar (1 kg)', 'Grocery', 42.00, 30, 30, '/image/sugar.png'),
('Milk (1 L)', 'Dairy', 56.00, 25, 25, '/image/milk.png'),
('Bread', 'Bakery', 35.00, 20, 20, '/image/bread.png'),
('Eggs (12 pcs)', 'Dairy', 72.00, 15, 15, '/image/eggs.png'),
('Tea (250g)', 'Grocery', 120.00, 20, 20, '/image/tea.png'),
('Coffee (200g)', 'Grocery', 180.00, 15, 15, '/image/coffee.png'),
('Biscuits', 'Snacks', 25.00, 35, 35, '/image/biscuits.png'),
('Soap', 'Personal Care', 28.00, 40, 40, '/image/soap.png')
ON CONFLICT DO NOTHING;

-- ============================================
-- VERIFICATION QUERIES
-- ============================================
-- Run these queries after setup to verify everything is working:

-- Check products table
-- SELECT * FROM products LIMIT 5;

-- Check totals table
-- SELECT * FROM totals;

-- Check graph_history table
-- SELECT * FROM graph_history LIMIT 5;

-- Count records in each table
-- SELECT 
--   (SELECT COUNT(*) FROM products) as products_count,
--   (SELECT COUNT(*) FROM totals) as totals_count,
--   (SELECT COUNT(*) FROM graph_history) as graph_history_count;

-- ============================================
-- CLEANUP (OPTIONAL - USE WITH CAUTION!)
-- ============================================
-- Uncomment and run these only if you want to start fresh:

-- DROP TABLE IF EXISTS products CASCADE;
-- DROP TABLE IF EXISTS totals CASCADE;
-- DROP TABLE IF EXISTS graph_history CASCADE;