/**
 * Communication Service
 * Handles WhatsApp Business API, Email (SMTP), and SMS notifications
 */

const axios = require('axios');
const nodemailer = require('nodemailer');

class CommunicationService {
  constructor() {
    // WhatsApp Business API configuration
    this.whatsappApiKey = process.env.WHATSAPP_API_KEY;
    this.whatsappApiUrl = process.env.WHATSAPP_API_URL || 'https://api.interakt.ai/v1/public';
    this.whatsappPhoneId = process.env.WHATSAPP_PHONE_ID;
    
    // Email configuration
    this.emailTransporter = this.initEmailTransporter();
    
    // SMS configuration (mock for MVP)
    this.smsEnabled = process.env.SMS_ENABLED === 'true';
  }

  /**
   * Initialize email transporter
   */
  initEmailTransporter() {
    if (process.env.EMAIL_SERVICE === 'gmail') {
      return nodemailer.createTransport({
        service: 'gmail',
        auth: {
          user: process.env.EMAIL_USER,
          pass: process.env.EMAIL_APP_PASSWORD, // Use App Password for Gmail
        },
      });
    } else if (process.env.SMTP_HOST) {
      return nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_SECURE === 'true',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD,
        },
      });
    }
    
    // Mock transporter for development
    return {
      sendMail: async (options) => {
        console.log('[MOCK EMAIL]', options);
        return { messageId: 'mock-' + Date.now() };
      },
    };
  }

  /**
   * Send WhatsApp message
   * @param {string|Array} recipients - Phone number(s) with country code
   * @param {string} message - Message content
   * @param {object} options - Additional options (template, media, etc.)
   * @returns {Promise<object>} Send result
   */
  async sendWhatsApp(recipients, message, options = {}) {
    const phoneNumbers = Array.isArray(recipients) ? recipients : [recipients];
    const results = [];

    try {
      if (this.whatsappApiKey && this.whatsappPhoneId) {
        // Real WhatsApp Business API
        for (const phoneNumber of phoneNumbers) {
          try {
            const response = await axios.post(
              `${this.whatsappApiUrl}/message`,
              {
                to: phoneNumber,
                type: options.template ? 'template' : 'text',
                text: options.template ? undefined : { body: message },
                template: options.template,
                media: options.media,
              },
              {
                headers: {
                  'Authorization': `Bearer ${this.whatsappApiKey}`,
                  'Content-Type': 'application/json',
                },
              }
            );
            results.push({ phoneNumber, success: true, messageId: response.data.id });
          } catch (error) {
            results.push({ phoneNumber, success: false, error: error.message });
          }
        }
      } else {
        // Mock for development
        for (const phoneNumber of phoneNumbers) {
          console.log(`[MOCK WHATSAPP] To: ${phoneNumber}`);
          console.log(`Message: ${message}`);
          results.push({ phoneNumber, success: true, messageId: 'mock-' + Date.now() });
        }
      }

      return { results, total: phoneNumbers.length, successful: results.filter(r => r.success).length };
    } catch (error) {
      console.error('WhatsApp send error:', error);
      throw new Error(`Failed to send WhatsApp: ${error.message}`);
    }
  }

  /**
   * Send WhatsApp template message (for compliance)
   * @param {string|Array} recipients - Phone number(s)
   * @param {string} templateName - Template name
   * @param {object} templateParams - Template parameters
   * @returns {Promise<object>} Send result
   */
  async sendWhatsAppTemplate(recipients, templateName, templateParams = {}) {
    const phoneNumbers = Array.isArray(recipients) ? recipients : [recipients];
    
    const template = {
      name: templateName,
      language: { code: 'en' },
      components: [
        {
          type: 'body',
          parameters: Object.entries(templateParams).map(([key, value]) => ({
            type: 'text',
            text: String(value),
          })),
        },
      ],
    };

    return this.sendWhatsApp(phoneNumbers, '', { template });
  }

  /**
   * Send email
   * @param {string|Array} recipients - Email address(es)
   * @param {string} subject - Email subject
   * @param {string} html - HTML content
   * @param {string} text - Plain text content (optional)
   * @param {object} options - Additional options (attachments, etc.)
   * @returns {Promise<object>} Send result
   */
  async sendEmail(recipients, subject, html, text = null, options = {}) {
    const emails = Array.isArray(recipients) ? recipients : [recipients];
    const results = [];

    try {
      for (const email of emails) {
        try {
          const info = await this.emailTransporter.sendMail({
            from: process.env.EMAIL_FROM || 'noreply@university.edu',
            to: email,
            subject,
            text: text || html.replace(/<[^>]*>/g, ''), // Strip HTML if no text provided
            html,
            attachments: options.attachments || [],
          });
          results.push({ email, success: true, messageId: info.messageId });
        } catch (error) {
          results.push({ email, success: false, error: error.message });
        }
      }

      return { results, total: emails.length, successful: results.filter(r => r.success).length };
    } catch (error) {
      console.error('Email send error:', error);
      throw new Error(`Failed to send email: ${error.message}`);
    }
  }

  /**
   * Send bulk email with template
   * @param {Array} recipients - Array of email addresses
   * @param {string} subject - Email subject
   * @param {Function} templateFn - Function to generate HTML for each recipient
   * @returns {Promise<object>} Send result
   */
  async sendBulkEmail(recipients, subject, templateFn) {
    const results = [];
    
    for (const recipient of recipients) {
      try {
        const html = templateFn(recipient);
        const result = await this.sendEmail([recipient], subject, html);
        results.push(...result.results);
      } catch (error) {
        results.push({ email: recipient.email || recipient, success: false, error: error.message });
      }
    }

    return { results, total: recipients.length, successful: results.filter(r => r.success).length };
  }

  /**
   * Send SMS (mock for MVP)
   * @param {string|Array} recipients - Phone number(s)
   * @param {string} message - SMS message
   * @returns {Promise<object>} Send result
   */
  async sendSMS(recipients, message) {
    const phoneNumbers = Array.isArray(recipients) ? recipients : [recipients];
    
    // Mock implementation for MVP
    console.log('[MOCK SMS]', { recipients: phoneNumbers, message });
    
    return {
      results: phoneNumbers.map(phone => ({ phone, success: true, messageId: 'mock-' + Date.now() })),
      total: phoneNumbers.length,
      successful: phoneNumbers.length,
    };
  }

  /**
   * Send multi-channel notification
   * @param {object} recipient - Recipient with email, phone, etc.
   * @param {object} notification - Notification content
   * @param {Array} channels - Channels to use ['email', 'whatsapp', 'sms']
   * @returns {Promise<object>} Send results
   */
  async sendMultiChannel(recipient, notification, channels = ['email', 'whatsapp']) {
    const results = {};

    if (channels.includes('email') && recipient.email) {
      results.email = await this.sendEmail(
        recipient.email,
        notification.subject,
        notification.htmlBody,
        notification.textBody
      );
    }

    if (channels.includes('whatsapp') && recipient.phone) {
      results.whatsapp = await this.sendWhatsApp(recipient.phone, notification.whatsappBody);
    }

    if (channels.includes('sms') && recipient.phone) {
      results.sms = await this.sendSMS(recipient.phone, notification.smsBody || notification.textBody);
    }

    return results;
  }
}

module.exports = new CommunicationService();
