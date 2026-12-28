const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  note: { type: mongoose.Schema.Types.ObjectId, ref: 'Note', required: true },
  buyerName: { type: String, default: '' },
  buyerEmail: { type: String, required: true },
  amount: { type: Number, required: true }, // in INR
  currency: { type: String, default: 'INR' },
  razorpayOrderId: { type: String, required: true, index: true },
  razorpayPaymentId: { type: String, default: '' },
  razorpaySignature: { type: String, default: '' },
  status: {
    type: String,
    enum: ['created', 'paid', 'failed'],
    default: 'created'
  },
  emailSent: { type: Boolean, default: false },
  emailSentAt: { type: Date },
  paidAt: { type: Date }
}, { timestamps: true });

module.exports = mongoose.model('Order', orderSchema);
