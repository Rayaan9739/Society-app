const mongoose = require('mongoose');

const totalSchema = new mongoose.Schema({
  UPI: {
    type: Number,
    default: 0
  },
  CASH: {
    type: Number,
    default: 0
  }
}, {
  timestamps: true
});

module.exports = mongoose.model('Total', totalSchema);