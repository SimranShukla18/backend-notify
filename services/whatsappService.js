const axios = require('axios');
const logger = require('../utils/logger');

class WhatsAppService {
  constructor() {
    // Validate environment variables
    this.token = process.env.WHATSAPP_TOKEN;
    this.phoneNumberId = process.env.PHONE_NUMBER_ID;
    this.apiBaseUrl = process.env.WHATSAPP_API_URL;

    // Check if all required variables are set
    if (!this.token) {
      logger.error('WHATSAPP_TOKEN is not set in environment variables');
    }
    if (!this.phoneNumberId) {
      logger.error('PHONE_NUMBER_ID is not set in environment variables');
    }
    if (!this.apiBaseUrl) {
      logger.error('WHATSAPP_API_URL is not set in environment variables');
    }

    // Construct API URL
    this.apiUrl = `${this.apiBaseUrl}/${this.phoneNumberId}/messages`;
    
    // Log configuration (without token)
    logger.info(`WhatsApp Service initialized:`);
    logger.info(`API URL: ${this.apiUrl}`);
    logger.info(`Phone Number ID: ${this.phoneNumberId}`);
    logger.info(`Token present: ${!!this.token}`);
  }

  /**
   * Format phone number to international format
   * @param {string} phoneNumber - Phone number to format
   * @returns {string} - Formatted phone number
   */
  formatPhoneNumber(phoneNumber) {
    // Remove all non-digit characters
    let cleaned = phoneNumber.replace(/\D/g, '');
    
    // If number starts with 0, assume it's Indian and add 91
    if (cleaned.startsWith('0')) {
      cleaned = '91' + cleaned.substring(1);
    }
    
    // If number doesn't start with country code, add 91 (India)
    if (!cleaned.startsWith('91') && cleaned.length === 10) {
      cleaned = '91' + cleaned;
    }
    
    return cleaned;
  }

  /**
   * Generate WhatsApp message text
   * @param {Object} orderData - Order details
   * @returns {string} - Formatted message
   */
  generateMessage(orderData) {
    const deliveryDate = new Date(orderData.preferredDeliveryDate).toLocaleDateString('en-IN', {
      day: '2-digit',
      month: 'long',
      year: 'numeric'
    });

    return `Hello ${orderData.customerName},

Your order has been received successfully! ✨

*Order ID:* ${orderData.orderId}
*Jewellery Type:* ${orderData.jewelleryType}
*Metal Type:* ${orderData.metalType}
*Preferred Delivery Date:* ${deliveryDate}

*Order Details:*
${orderData.orderDetails}

We will contact you soon to confirm the final design and pricing.

Thank you for choosing us! 💎`;
  }

  /**
   * Send WhatsApp message
   * @param {string} phoneNumber - Recipient phone number
   * @param {string} message - Message text
   * @returns {Promise<Object>} - API response
   */
  async sendMessage(phoneNumber, message) {
    try {
      // Validate configuration
      if (!this.token || !this.phoneNumberId || !this.apiBaseUrl) {
        throw new Error('WhatsApp configuration is incomplete. Check environment variables.');
      }

      const formattedNumber = this.formatPhoneNumber(phoneNumber);
      
      const payload = {
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: formattedNumber,
        type: 'text',
        text: {
          preview_url: false,
          body: message
        }
      };

      logger.info(`Sending WhatsApp message to ${formattedNumber}`);
      logger.info(`Using API URL: ${this.apiUrl}`);
      
      const response = await axios.post(this.apiUrl, payload, {
        headers: {
          'Authorization': `Bearer ${this.token}`,
          'Content-Type': 'application/json',
        },
      });

      logger.success(`WhatsApp message sent successfully. Message ID: ${response.data.messages[0].id}`);
      
      return {
        success: true,
        messageId: response.data.messages[0].id,
        data: response.data
      };
    } catch (error) {
      const errorMessage = error.response?.data?.error?.message || error.message;
      const errorDetails = error.response?.data || error.message;
      
      logger.error(`Failed to send WhatsApp message: ${errorMessage}`);
      logger.error(`Error details: ${JSON.stringify(errorDetails, null, 2)}`);
      
      return {
        success: false,
        error: errorMessage,
        details: errorDetails
      };
    }
  }

  /**
   * Send order confirmation via WhatsApp
   * @param {Object} orderData - Order details
   * @returns {Promise<Object>} - Send result
   */
  async sendOrderConfirmation(orderData) {
    const message = this.generateMessage(orderData);
    return await this.sendMessage(orderData.whatsappNumber, message);
  }
}

module.exports = new WhatsAppService();