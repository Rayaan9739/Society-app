# Professional Dashboard Guide

## Overview

The Professional Dashboard is a comprehensive analytics component built with React, Chart.js, and Tailwind CSS. It provides advanced data visualization and filtering capabilities for sales and stock management.

## Features

### 1. **Data Type Selection**
- **Sales Mode**: View UPI sales, Cash sales, and Total sales data
- **Stock Mode**: View inventory levels for individual products

### 2. **Graph Type Options**
- **Line Chart**: Perfect for time-series trends and comparisons
- **Bar Chart**: Great for comparing values across different periods
- **Doughnut Chart**: Ideal for showing proportional data and distributions

### 3. **Date Filtering**

#### Single Date Selection
- Select a specific date to view data for that day only
- Automatically clears any date range filters
- Displays all relevant metrics for that single date

#### Date Range Selection
- Use "From Date" and "To Date" pickers for period analysis
- Automatically cleared when a single date is selected
- Perfect for weekly, monthly, or custom period analysis

### 4. **Product Selector**
- Available only in Stock mode
- Allows viewing individual product inventory trends
- Automatically shows all products when using Doughnut chart

### 5. **Dynamic Data Cards**

**Sales View Cards:**
- Total UPI Sales
- Total Cash Sales
- Total Sales Revenue

**Stock View Cards:**
- Number of Records
- Average Stock Value
- Peak Stock Value

### 6. **Tab Navigation**
- **Live Data**: Current real-time data
- **Historical Data**: Archive of past data
- **Saved Data**: User-saved data snapshots

### 7. **Reset Filters Button**
- Clears all active filters
- Returns to default view showing all data
- One-click filter reset

## Chart Customization

### Line & Bar Charts
- **Multiple Series**: Shows up to 3 datasets simultaneously
- **Smooth Animations**: 800ms transition effects
- **Interactive Tooltips**: Hover over data points for details
- **Formatted Y-Axis**: Currency formatting with dollar signs
- **Date Labels**: Human-readable date format on X-axis

### Doughnut Charts
- **Percentage Display**: Shows percentage breakdown
- **Color-Coded Segments**: Distinct colors for each category
- **Legend**: Clear category identification

## Data Structure

### Mock Data Format
```javascript
{
  date: "2024-01-01",                    // ISO format date
  displayDate: "Jan 1",                  // User-friendly format
  timestamp: 1704067200000,              // Milliseconds for calculations
  sales: {
    upi: 2500,                           // UPI sales amount
    cash: 1500,                          // Cash sales amount
    total: 4000                          // Total sales
  },
  stock: {
    'Product A': 250,
    'Product B': 180,
    'Product C': 320,
    'Product D': 150,
    'Product E': 200
  }
}
```

## Component Architecture

### Main Components

1. **ProfessionalDashboard** (Main Container)
   - Orchestrates all sub-components
   - Manages global state and filters

2. **FilterPanel**
   - Data type selector
   - Graph type selector
   - Product selector
   - Date pickers
   - Reset button

3. **DataCards**
   - Displays key metrics
   - Dynamic color-coded cards
   - Real-time calculations

4. **TabSelector**
   - Navigation between data views
   - Toggle between different data sources

5. **ChartDisplay**
   - Renders appropriate chart type
   - Handles data transformation
   - Manages chart animations

## Usage

### Accessing the Dashboard
Navigate to `/dashboard` route in your application.

### Basic Workflow
1. **Select Data Type**: Choose between Sales or Stock
2. **Choose Chart Type**: Select visualization style
3. **Apply Filters**: Use date pickers for specific periods
4. **Analyze Data**: View metrics and trends
5. **Reset if Needed**: Clear filters and start over

### Advanced Analysis

#### Sales Analysis
1. View overall sales trends (Line chart)
2. Compare UPI vs Cash sales
3. Use date ranges to identify peak sales periods
4. Switch to Doughnut chart to see sales distribution

#### Stock Management
1. Select a product from the dropdown
2. View inventory trends over time
3. Identify stock patterns
4. Compare multiple products using date filtering

## Performance Considerations

- **memoization**: Uses React.useMemo for optimized calculations
- **Animations**: 800ms smooth transitions for visual feedback
- **Responsive Design**: Adapts to all screen sizes
- **Mock Data**: 60 days of sample data for demonstration

## Customization

### Modifying Mock Data
Edit the `generateMockData()` function to:
- Adjust data range
- Add more products
- Change value ranges
- Add seasonal variations

### Changing Colors
Update color codes in:
- **Chart Datasets**: `borderColor`, `backgroundColor`
- **Cards**: `cardColors` array
- **Tailwind Classes**: `from-*` and `to-*` gradient classes

### Adding New Metrics
Modify the `DataCards` component to:
- Add more statistics
- Calculate new KPIs
- Include additional cards

## Browser Compatibility

- Chrome (Latest)
- Firefox (Latest)
- Safari (Latest)
- Edge (Latest)

## Dependencies

- React 19.1.1+
- Chart.js 4.5.0+
- react-chartjs-2 5.3.0+
- Tailwind CSS 3.4.17+

## Future Enhancements

- Export data to CSV/PDF
- Custom date range templates (This Week, This Month, etc.)
- Comparison mode (compare two periods)
- Real-time data integration
- Advanced filtering options
- Drill-down capabilities
- Dashboard customization/personalization

## Troubleshooting

### No Data Displayed
- Check date range selection
- Ensure data type is correctly selected
- Verify product selection (for Stock mode)

### Charts Not Updating
- Clear browser cache
- Verify filter state
- Check console for errors

### Performance Issues
- Reduce data range
- Optimize chart refresh rate
- Disable animations if needed

## Support

For issues or questions, contact the development team or check the component's inline documentation.
