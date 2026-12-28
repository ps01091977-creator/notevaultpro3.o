const express = require('express');
const {
  getPaymentConfig,
  createOrder,
  verifyPayment,
  resendNoteEmail,
  getMyOrders,
  getAllOrders
} = require('../controllers/paymentController');
const { protect, admin } = require('../middleware/auth');

const router = express.Router();

router.get('/config', getPaymentConfig);
router.post('/create-order', protect, createOrder);
router.post('/verify', protect, verifyPayment);
router.post('/resend-email/:orderId', protect, resendNoteEmail);
router.get('/my-orders', protect, getMyOrders);
router.get('/admin/orders', protect, admin, getAllOrders);

module.exports = router;
