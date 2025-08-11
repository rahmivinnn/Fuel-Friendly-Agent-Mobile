import nodemailer from 'nodemailer';
import { notificationService } from './notificationService';

interface EmailTemplate {
  subject: string;
  html: string;
  text: string;
}

interface EmailData {
  to: string;
  subject: string;
  html?: string;
  text?: string;
  template?: string;
  data?: any;
}

class EmailService {
  private transporter: nodemailer.Transporter;
  private templates: Map<string, EmailTemplate> = new Map();

  constructor() {
    this.setupTransporter();
    this.loadEmailTemplates();
  }

  private async setupTransporter() {
    // Production SMTP configuration
    if (process.env.SMTP_HOST && process.env.SMTP_USER) {
      this.transporter = nodemailer.createTransporter({
        host: process.env.SMTP_HOST,
        port: parseInt(process.env.SMTP_PORT || '587'),
        secure: process.env.SMTP_PORT === '465',
        auth: {
          user: process.env.SMTP_USER,
          pass: process.env.SMTP_PASSWORD,
        },
      });
    } else {
      // Development: Create test account
      const testAccount = await nodemailer.createTestAccount();
      this.transporter = nodemailer.createTransporter({
        host: 'smtp.ethereal.email',
        port: 587,
        secure: false,
        auth: {
          user: testAccount.user,
          pass: testAccount.pass,
        },
      });
      console.log('Email service using test account:', testAccount.user);
    }

    // Verify connection
    try {
      await this.transporter.verify();
      console.log('Email service connected successfully');
    } catch (error) {
      console.error('Email service connection failed:', error);
    }
  }

  private loadEmailTemplates() {
    // Order confirmation template
    this.templates.set('order-confirmation', {
      subject: 'Order Confirmation - FuelFriend #{orderId}',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #22C55E;">Order Confirmed!</h2>
          <p>Hi {{customerName}},</p>
          <p>Your fuel delivery order has been confirmed and is being processed.</p>
          
          <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Order Details</h3>
            <p><strong>Order ID:</strong> {{orderId}}</p>
            <p><strong>Fuel Type:</strong> {{fuelType}}</p>
            <p><strong>Quantity:</strong> {{quantity}} liters</p>
            <p><strong>Total Amount:</strong> {{totalAmount}}</p>
            <p><strong>Delivery Address:</strong> {{deliveryAddress}}</p>
            <p><strong>Scheduled Time:</strong> {{scheduledTime}}</p>
          </div>
          
          <p>We'll send you another email once an agent is assigned to your order.</p>
          <p>Thank you for choosing FuelFriend!</p>
          
          <hr style="margin: 30px 0;">
          <p style="color: #666; font-size: 12px;">
            If you have any questions, contact us at support@fuelfriend.com
          </p>
        </div>
      `,
      text: 'Your fuel delivery order {{orderId}} has been confirmed. Details: {{fuelType}} {{quantity}}L to {{deliveryAddress}} at {{scheduledTime}}.'
    });

    // Agent assigned template
    this.templates.set('agent-assigned', {
      subject: 'Agent Assigned - FuelFriend #{orderId}',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #22C55E;">Agent Assigned!</h2>
          <p>Hi {{customerName}},</p>
          <p>Great news! An agent has been assigned to your fuel delivery order.</p>
          
          <div style="background: #f9f9f9; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Agent Details</h3>
            <p><strong>Agent Name:</strong> {{agentName}}</p>
            <p><strong>Phone:</strong> {{agentPhone}}</p>
            <p><strong>Rating:</strong> {{agentRating}} ⭐</p>
            <p><strong>Vehicle:</strong> {{vehicleInfo}}</p>
          </div>
          
          <div style="background: #e3f2fd; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Order Status</h3>
            <p><strong>Order ID:</strong> {{orderId}}</p>
            <p><strong>Status:</strong> Agent preparing for delivery</p>
            <p><strong>Estimated Delivery:</strong> {{estimatedDeliveryTime}}</p>
          </div>
          
          <p>Your agent will contact you when they're on their way!</p>
          
          <hr style="margin: 30px 0;">
          <p style="color: #666; font-size: 12px;">
            Track your order in real-time at fuelfriend.com/track/{{orderId}}
          </p>
        </div>
      `,
      text: 'Agent {{agentName}} has been assigned to your order {{orderId}}. They will contact you soon!'
    });

    // Delivery completed template
    this.templates.set('delivery-completed', {
      subject: 'Delivery Completed - FuelFriend #{orderId}',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #22C55E;">Delivery Completed! 🎉</h2>
          <p>Hi {{customerName}},</p>
          <p>Your fuel delivery has been completed successfully!</p>
          
          <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">Delivery Summary</h3>
            <p><strong>Order ID:</strong> {{orderId}}</p>
            <p><strong>Agent:</strong> {{agentName}}</p>
            <p><strong>Delivered:</strong> {{quantity}} liters of {{fuelType}}</p>
            <p><strong>Completed At:</strong> {{completedAt}}</p>
            <p><strong>Total Paid:</strong> {{totalAmount}}</p>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="{{ratingUrl}}" style="background: #22C55E; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
              Rate Your Experience
            </a>
          </div>
          
          <p>Thank you for choosing FuelFriend! We hope to serve you again soon.</p>
          
          <hr style="margin: 30px 0;">
          <p style="color: #666; font-size: 12px;">
            Need a receipt? Download it from your account dashboard.
          </p>
        </div>
      `,
      text: 'Your fuel delivery order {{orderId}} has been completed. Agent: {{agentName}}. Please rate your experience!'
    });

    // Password reset template
    this.templates.set('password-reset', {
      subject: 'Reset Your FuelFriend Password',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #22C55E;">Reset Your Password</h2>
          <p>Hi {{userEmail}},</p>
          <p>You requested to reset your password for your FuelFriend account.</p>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="{{resetUrl}}" style="background: #22C55E; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
              Reset Password
            </a>
          </div>
          
          <p style="color: #666;">This link will expire in 1 hour for security reasons.</p>
          <p style="color: #666;">If you didn't request this reset, please ignore this email.</p>
          
          <hr style="margin: 30px 0;">
          <p style="color: #666; font-size: 12px;">
            If the button doesn't work, copy and paste this link: {{resetUrl}}
          </p>
        </div>
      `,
      text: 'Reset your password: {{resetUrl}}'
    });

    // Welcome email template
    this.templates.set('welcome', {
      subject: 'Welcome to FuelFriend!',
      html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #22C55E;">Welcome to FuelFriend! 🚛⛽</h2>
          <p>Hi {{userEmail}},</p>
          <p>Welcome to FuelFriend, your reliable fuel delivery service!</p>
          
          <div style="background: #f0f9ff; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="margin-top: 0;">What's Next?</h3>
            <ul>
              <li>Complete your profile setup</li>
              <li>Add your default delivery address</li>
              <li>Set up your payment method</li>
              <li>Place your first fuel order</li>
            </ul>
          </div>
          
          <div style="text-align: center; margin: 30px 0;">
            <a href="{{dashboardUrl}}" style="background: #22C55E; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; display: inline-block;">
              Go to Dashboard
            </a>
          </div>
          
          <p>If you have any questions, our support team is here to help!</p>
          
          <hr style="margin: 30px 0;">
          <p style="color: #666; font-size: 12px;">
            Need help? Contact us at support@fuelfriend.com or call +1-800-FUEL-NOW
          </p>
        </div>
      `,
      text: 'Welcome to FuelFriend! Complete your profile setup to get started.'
    });
  }

  // Send email using template
  async sendEmail(emailData: EmailData): Promise<boolean> {
    try {
      let { html, text, subject } = emailData;

      // Use template if specified
      if (emailData.template) {
        const template = this.templates.get(emailData.template);
        if (template) {
          subject = this.replaceVariables(template.subject, emailData.data);
          html = this.replaceVariables(template.html, emailData.data);
          text = this.replaceVariables(template.text, emailData.data);
        }
      }

      const mailOptions = {
        from: process.env.SMTP_FROM || 'FuelFriend <noreply@fuelfriend.com>',
        to: emailData.to,
        subject: subject || emailData.subject,
        html: html || emailData.html,
        text: text || emailData.text,
      };

      const result = await this.transporter.sendMail(mailOptions);
      
      if (process.env.NODE_ENV === 'development') {
        console.log('Email sent successfully:', nodemailer.getTestMessageUrl(result));
      }
      
      return true;
    } catch (error) {
      console.error('Email sending failed:', error);
      return false;
    }
  }

  // Replace template variables
  private replaceVariables(template: string, data: any = {}): string {
    let result = template;
    
    for (const [key, value] of Object.entries(data)) {
      const regex = new RegExp(`{{${key}}}`, 'g');
      result = result.replace(regex, String(value));
    }
    
    return result;
  }

  // Send order confirmation email
  async sendOrderConfirmation(orderData: any): Promise<boolean> {
    return await this.sendEmail({
      to: orderData.customerEmail,
      template: 'order-confirmation',
      data: {
        customerName: orderData.customerName,
        orderId: orderData.id.substring(0, 8),
        fuelType: orderData.fuelType.toUpperCase(),
        quantity: orderData.quantity,
        totalAmount: orderData.totalAmount,
        deliveryAddress: orderData.deliveryAddress,
        scheduledTime: orderData.scheduledTime,
      }
    });
  }

  // Send agent assigned email
  async sendAgentAssigned(orderData: any, agentData: any): Promise<boolean> {
    return await this.sendEmail({
      to: orderData.customerEmail,
      template: 'agent-assigned',
      data: {
        customerName: orderData.customerName,
        orderId: orderData.id.substring(0, 8),
        agentName: agentData.fullName,
        agentPhone: agentData.phoneNumber,
        agentRating: agentData.rating,
        vehicleInfo: `${agentData.vehicleInfo.make} ${agentData.vehicleInfo.model}`,
        estimatedDeliveryTime: orderData.estimatedDeliveryTime,
      }
    });
  }

  // Send delivery completed email
  async sendDeliveryCompleted(orderData: any, agentData: any): Promise<boolean> {
    return await this.sendEmail({
      to: orderData.customerEmail,
      template: 'delivery-completed',
      data: {
        customerName: orderData.customerName,
        orderId: orderData.id.substring(0, 8),
        agentName: agentData.fullName,
        quantity: orderData.quantity,
        fuelType: orderData.fuelType.toUpperCase(),
        completedAt: new Date().toLocaleString(),
        totalAmount: orderData.totalAmount,
        ratingUrl: `https://fuelfriend.com/rate/${orderData.id}`,
      }
    });
  }

  // Send password reset email
  async sendPasswordReset(userEmail: string, resetToken: string): Promise<boolean> {
    const resetUrl = `https://fuelfriend.com/reset-password?token=${resetToken}`;
    
    return await this.sendEmail({
      to: userEmail,
      template: 'password-reset',
      data: {
        userEmail,
        resetUrl,
      }
    });
  }

  // Send welcome email
  async sendWelcomeEmail(userEmail: string): Promise<boolean> {
    return await this.sendEmail({
      to: userEmail,
      template: 'welcome',
      data: {
        userEmail,
        dashboardUrl: 'https://fuelfriend.com/dashboard',
      }
    });
  }

  // Send bulk emails
  async sendBulkEmail(recipients: string[], emailData: Omit<EmailData, 'to'>): Promise<number> {
    let successCount = 0;
    
    for (const recipient of recipients) {
      const success = await this.sendEmail({
        ...emailData,
        to: recipient,
      });
      
      if (success) successCount++;
      
      // Small delay to avoid rate limiting
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    return successCount;
  }

  // Send marketing emails
  async sendMarketingEmail(recipients: string[], subject: string, content: string): Promise<boolean> {
    try {
      const mailOptions = {
        from: process.env.SMTP_FROM || 'FuelFriend Marketing <marketing@fuelfriend.com>',
        bcc: recipients, // Use BCC for privacy
        subject,
        html: content,
        headers: {
          'List-Unsubscribe': '<https://fuelfriend.com/unsubscribe>',
        }
      };

      await this.transporter.sendMail(mailOptions);
      return true;
    } catch (error) {
      console.error('Marketing email failed:', error);
      return false;
    }
  }

  // Add new template
  addTemplate(name: string, template: EmailTemplate): void {
    this.templates.set(name, template);
  }

  // Get template
  getTemplate(name: string): EmailTemplate | undefined {
    return this.templates.get(name);
  }

  // List all templates
  listTemplates(): string[] {
    return Array.from(this.templates.keys());
  }
}

// Setup event listeners for automatic emails
const emailService = new EmailService();

// Listen to notification events and send emails
notificationService.on('order:created', async (data) => {
  await emailService.sendOrderConfirmation(data);
});

notificationService.on('agent:assigned', async (data) => {
  await emailService.sendAgentAssigned(data.order, data.agent);
});

notificationService.on('order:completed', async (data) => {
  await emailService.sendDeliveryCompleted(data.order, data.agent);
});

export { emailService };