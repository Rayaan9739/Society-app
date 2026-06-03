const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: {
    type: String,
    required: true,
    trim: true
  },
  category: {
    type: String,
    required: true,
    trim: true
  },
  price: {
    type: Number,
    required: true,
    min: 0
  },
  gst: {
    type: Number,
    required: true,
    min: 0,
    max: 100,
    default: 18
  },
  quantity: {
    type: Number,
    required: true,
    min: 0
  },
  initialStock: {
    type: Number,
    required: true,
    min: 0
  },
  paymentMethod: {
    type: String,
    enum: ['UPI', 'CASH'],
    default: 'UPI'
  },
  img: {
    type: String,
    default: '/image/default-product.png'
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Product', productSchema);