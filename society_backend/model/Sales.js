const mongoose = require('mongoose');

const salesSchema = new mongoose.Schema({
  productId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Product',
    required: true
  },
  productName: {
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
  quantitySold: {
    type: Number,
    required: true,
    min: 0
  },
  paymentMethod: {
    type: String,
    enum: ['UPI', 'CASH'],
    required: true
  },
  totalAmount: {
    type: Number,
    required: true,
    min: 0
  },
  saleDate: {
    type: Date,
    default: Date.now
  },
  transactionType: {
    type: String,
    enum: ['ADD', 'REDUCE'],
    required: true
  }
}, {
  timestamps: true
});

// Index for better query performance
salesSchema.index({ saleDate: -1 });
salesSchema.index({ productId: 1 });
salesSchema.index({ paymentMethod: 1 });

module.exports = mongoose.model('Sale', salesSchema);