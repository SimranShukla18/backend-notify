const Order = require('../backend/models/orderModel');
const whatsappService = require('../services/whatsappService');
const logger = require('../utils/logger');

// @desc    Create new order
// @route   POST /api/orders
// @access  Public
const createOrder = async (req, res) => {
  try {
    const { customerName, whatsappNumber, jewelleryType, metalType, preferredDeliveryDate, orderDetails } = req.body;

    // Validate required fields
    if (!customerName || !whatsappNumber || !jewelleryType || !metalType || !preferredDeliveryDate || !orderDetails) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields',
        missingFields: {
          customerName: !customerName,
          whatsappNumber: !whatsappNumber,
          jewelleryType: !jewelleryType,
          metalType: !metalType,
          preferredDeliveryDate: !preferredDeliveryDate,
          orderDetails: !orderDetails
        }
      });
    }

    // Validate delivery date is in the future
    const deliveryDate = new Date(preferredDeliveryDate);
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    
    if (deliveryDate < today) {
      return res.status(400).json({
        success: false,
        message: 'Preferred delivery date must be in the future'
      });
    }

    // Create order
    const order = await Order.create({
      customerName: customerName.trim(),
      whatsappNumber: whatsappNumber.trim(),
      jewelleryType,
      metalType,
      preferredDeliveryDate: deliveryDate,
      orderDetails: orderDetails.trim(),
    });

    logger.info(`Order created successfully: ${order.orderId} for ${customerName}`);

    // Send WhatsApp confirmation
    const whatsappResult = await whatsappService.sendOrderConfirmation(order);

    if (whatsappResult.success) {
      // Update order with WhatsApp message details
      order.whatsappMessageSent = true;
      order.whatsappMessageId = whatsappResult.messageId;
      order.whatsappDeliveryStatus = 'sent';
      await order.save();

      logger.success(`WhatsApp confirmation sent for order ${order.orderId}`);
    } else {
      logger.error(`Failed to send WhatsApp for order ${order.orderId}: ${whatsappResult.error}`);
    }

    res.status(201).json({
      success: true,
      message: 'Order placed successfully',
      data: {
        orderId: order.orderId,
        customerName: order.customerName,
        jewelleryType: order.jewelleryType,
        metalType: order.metalType,
        preferredDeliveryDate: order.preferredDeliveryDate,
        status: order.status,
        whatsappMessageSent: order.whatsappMessageSent,
      },
      whatsappStatus: whatsappResult.success ? 'sent' : 'failed'
    });

  } catch (error) {
    logger.error(`Error creating order: ${error.message}`);
    
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation error',
        errors
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error while creating order',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get all orders
// @route   GET /api/orders
// @access  Public
const getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: orders.length,
      data: orders
    });
  } catch (error) {
    logger.error(`Error fetching orders: ${error.message}`);
    res.status(500).json({
      success: false,
      message: ' error while fetching orders'
    });
  }
};

// @desc    Get single order by ID
// @route   GET /api/orders/:orderId
// @access  Public
const getOrderById = async (req, res) => {
  try {
    const order = await Order.findOne({ orderId: req.params.orderId });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    res.status(200).json({
      success: true,
      data: order
    });
  } catch (error) {
    logger.error(`Error fetching order: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching order'
    });
  }
};

// @desc    Update order status
// @route   PATCH /api/orders/:orderId
// @access  Public
const updateOrderStatus = async (req, res) => {
  try {
    const { status } = req.body;

    const order = await Order.findOne({ orderId: req.params.orderId });

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    order.status = status;
    await order.save();

    logger.info(`Order ${order.orderId} status updated to ${status}`);

    res.status(200).json({
      success: true,
      message: 'Order status updated',
      data: order
    });
  } catch (error) {
    logger.error(`Error updating order: ${error.message}`);
    res.status(500).json({
      success: false,
      message: 'Server error while updating order'
    });
  }
};

// @desc    WhatsApp webhook verification
// @route   GET /api/webhook
// @access  Public
const verifyWebhook = (req, res) => {
  const mode = req.query['hub.mode'];
  const token = req.query['hub.verify_token'];
  const challenge = req.query['hub.challenge'];

  if (mode && token) {
    if (mode === 'subscribe' && token === process.env.VERIFY_TOKEN) {
      logger.info('Webhook verified successfully');
      res.status(200).send(challenge);
    } else {
      logger.error('Webhook verification failed');
      res.sendStatus(403);
    }
  } else {
    res.sendStatus(400);
  }
};

// @desc    WhatsApp webhook for status updates
// @route   POST /api/webhook
// @access  Public
const handleWebhook = async (req, res) => {
  try {
    const body = req.body;

    if (body.object === 'whatsapp_business_account') {
      body.entry?.forEach(entry => {
        entry.changes?.forEach(change => {
          if (change.value.statuses) {
            change.value.statuses.forEach(async status => {
              const messageId = status.id;
              const deliveryStatus = status.status; // sent, delivered, read, failed

              logger.info(`WhatsApp status update: ${messageId} - ${deliveryStatus}`);

              // Update order with delivery status
              await Order.findOneAndUpdate(
                { whatsappMessageId: messageId },
                { whatsappDeliveryStatus: deliveryStatus }
              );
            });
          }
        });
      });

      res.sendStatus(200);
    } else {
      res.sendStatus(404);
    }
  } catch (error) {
    logger.error(`Webhook error: ${error.message}`);
    res.sendStatus(500);
  }
};

module.exports = {
  createOrder,
  getAllOrders,
  getOrderById,
  updateOrderStatus,
  verifyWebhook,
  handleWebhook
};
