const mongoose = require('mongoose');

const orderSchema = new mongoose.Schema(
  {
    orderId: {
      type: String,
      unique: true,
    },
    customerName: {
      type: String,
      required: [true, 'Customer name is required'],
      trim: true,
    },
    whatsappNumber: {
      type: String,
      required: [true, 'WhatsApp number is required'],
      trim: true,
      validate: {
        validator: function(v) {
          return /^\d{10,15}$/.test(v);
        },
        message: props => `${props.value} is not a valid WhatsApp number!`
      }
    },
    jewelleryType: {
      type: String,
      required: [true, 'Jewellery type is required'],
      enum: ['Necklace', 'Ring', 'Bracelet', 'Earrings', 'Anklet', 'Pendant', 'Chain', 'Other'],
    },
    metalType: {
      type: String,
      required: [true, 'Metal type is required'],
      enum: ['Gold', 'Silver', 'Platinum', 'Rose Gold', 'White Gold', 'Stainless Steel'],
    },
    preferredDeliveryDate: {
      type: Date,
      required: [true, 'Preferred delivery date is required'],
    },
    orderDetails: {
      type: String,
      required: [true, 'Order details are required'],
      maxlength: [500, 'Order details cannot exceed 500 characters'],
    },
    status: {
      type: String,
      enum: ['Pending', 'Confirmed', 'In Progress', 'Completed', 'Cancelled'],
      default: 'Pending',
    },
    whatsappMessageSent: {
      type: Boolean,
      default: false,
    },
    whatsappMessageId: {
      type: String,
    },
    whatsappDeliveryStatus: {
      type: String,
      enum: ['sent', 'delivered', 'read', 'failed'],
    },
  },
  {
    timestamps: true,
  }
);

// Generate Order ID before saving
orderSchema.pre('save', function(next) {
  if (!this.orderId) {
    const timestamp = Date.now().toString().slice(-8);
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.orderId = `JWL${timestamp}${random}`;
  }
  next();
});

module.exports = mongoose.model('Order', orderSchema);
