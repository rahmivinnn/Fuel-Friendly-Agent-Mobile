import sgMail from '@sendgrid/mail';

// Make SendGrid optional for development
if (process.env.SENDGRID_API_KEY) {
  sgMail.setApiKey(process.env.SENDGRID_API_KEY);
} else {
  console.log('⚠️  SENDGRID_API_KEY not set - email functionality will be disabled');
}

interface EmailParams {
  to: string;
  subject: string;
  html: string;
  from?: string;
}

export class EmailService {
  private static defaultFrom = 'test@example.com'; // Use verified sender - change this to your verified SendGrid sender

  static async sendEmail(params: EmailParams): Promise<boolean> {
    // If SendGrid is not configured, just log the email for development
    if (!process.env.SENDGRID_API_KEY) {
      console.log(`📧 [DEV] Email would be sent to ${params.to}:`);
      console.log(`📧 Subject: ${params.subject}`);
      console.log(`📧 Content: ${params.html.substring(0, 200)}...`);
      return true;
    }

    const startTime = Date.now();
    try {
      const msg = {
        to: params.to,
        from: params.from || this.defaultFrom,
        subject: params.subject,
        html: params.html,
        mailSettings: {
          sandboxMode: {
            enable: false
          }
        },
        trackingSettings: {
          clickTracking: {
            enable: false
          },
          openTracking: {
            enable: false
          }
        }
      };

      
      // Add timeout to prevent hanging
      const emailPromise = sgMail.send(msg);
      const timeoutPromise = new Promise((_, reject) => 
        setTimeout(() => reject(new Error('Email timeout')), 10000)
      );
      
      await Promise.race([emailPromise, timeoutPromise]);
      
      const duration = Date.now() - startTime;
      return true;
    } catch (error) {
      const duration = Date.now() - startTime;
      console.error(`❌ Email failed to ${params.to} after ${duration}ms:`);
      console.error('Full error details:', JSON.stringify((error as any).response?.body || (error as any).message, null, 2));
      
      if ((error as any).code === 403) {
        console.error('🚨 SendGrid 403 Error - Check: 1) API key validity, 2) Sender verification, 3) API permissions');
      }
      return false;
    }
  }

  static async sendPasswordResetEmail(email: string, resetCode: string): Promise<boolean> {
    const subject = 'Reset Your FuelFriendly Password';
    const html = `
      <div style="font-family:Arial,sans-serif;max-width:600px;margin:0 auto;padding:20px;background:#fff">
        <div style="text-align:center;margin-bottom:30px">
          <h1 style="color:#10b981;margin:0;font-size:24px">🚗 FUELFRIENDLY</h1>
        </div>
        
        <div style="text-align:center;padding:20px">
          <h2 style="color:#111;margin:0 0 20px;font-size:22px">Reset Your Password</h2>
          <p style="color:#666;margin:0 0 30px;font-size:16px">
            Use this verification code to reset your password:
          </p>
          
          <div style="background:#f5f5f5;border:2px solid #ddd;border-radius:8px;padding:20px;margin:20px 0;font-size:28px;font-weight:bold;letter-spacing:3px;color:#111">
            ${resetCode}
          </div>
          
          <p style="color:#999;font-size:14px;margin:30px 0 0">
            Code expires in 10 minutes. Ignore if you didn't request this.
          </p>
        </div>
        
        <div style="text-align:center;padding-top:20px;border-top:1px solid #eee;font-size:12px;color:#999">
          <p>© 2025 FuelFriendly. Automated email.</p>
        </div>
      </div>
    `;

    return this.sendEmail({
      to: email,
      subject,
      html,
    });
  }
}