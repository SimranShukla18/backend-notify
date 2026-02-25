const express = require('express');
const router = express.Router();
const {
  createOrder,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  verifyWebhook,
  handleWebhook
} = require('../controllers/orderController');

// Order routes
router.post('/', createOrder);
router.get('/', getAllOrders);
router.get('/:orderId', getOrderById);
router.patch('/:orderId', updateOrderStatus);

// Webhook routes
router.get('/webhook', verifyWebhook);
router.post('/webhook', handleWebhook);

module.exports = router;
