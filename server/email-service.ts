import { Resend } from 'resend';

// Resend client connection settings
let connectionSettings: any;

async function getCredentials() {
  const hostname = process.env.REPLIT_CONNECTORS_HOSTNAME;
  const xReplitToken = process.env.REPL_IDENTITY 
    ? 'repl ' + process.env.REPL_IDENTITY 
    : process.env.WEB_REPL_RENEWAL 
    ? 'depl ' + process.env.WEB_REPL_RENEWAL 
    : null;

  if (!xReplitToken) {
    throw new Error('X_REPLIT_TOKEN not found for repl/depl');
  }

  connectionSettings = await fetch(
    'https://' + hostname + '/api/v2/connection?include_secrets=true&connector_names=resend',
    {
      headers: {
        'Accept': 'application/json',
        'X-Replit-Token': xReplitToken
      }
    }
  ).then(res => res.json()).then(data => data.items?.[0]);

  if (!connectionSettings || (!connectionSettings.settings.api_key)) {
    throw new Error('Resend not connected');
  }
  return {
    apiKey: connectionSettings.settings.api_key, 
    fromEmail: connectionSettings.settings.from_email || 'hello@jamjarpro.com'
  };
}

// WARNING: Never cache this client.
// Access tokens expire, so a new client must be created each time.
async function getUncachableResendClient() {
  const credentials = await getCredentials();
  return {
    client: new Resend(credentials.apiKey),
    fromEmail: credentials.fromEmail
  };
}

const FROM_NAME = 'JamJar Pro';

export interface EmailTemplate {
  to: string;
  subject: string;
  text: string;
  html: string;
}

export class EmailService {
  static async sendEmail(template: EmailTemplate): Promise<boolean> {
    try {
      const { client, fromEmail } = await getUncachableResendClient();
      
      const { data, error } = await client.emails.send({
        from: `${FROM_NAME} <${fromEmail}>`,
        to: [template.to],
        subject: template.subject,
        text: template.text,
        html: template.html,
      });

      if (error) {
        console.error('[EMAIL] Resend error:', error);
        return false;
      }

      console.log(`[EMAIL] Successfully sent to ${template.to}: ${template.subject}`);
      return true;
    } catch (error: any) {
      console.error('[EMAIL] Failed to send email:', error);
      if (error.response) {
        console.error('[EMAIL] Resend error details:', error.response);
      }
      return false;
    }
  }

  static async sendWelcomeEmail(email: string, role: string): Promise<boolean> {
    const roleLabel = this.getRoleLabel(role);
    
    const template: EmailTemplate = {
      to: email,
      subject: '🎵 Welcome to JamJar Pro - You\'re on the list!',
      text: this.getWelcomeTextTemplate(roleLabel),
      html: this.getWelcomeHtmlTemplate(roleLabel)
    };

    return this.sendEmail(template);
  }

  static async sendPasswordResetEmail(email: string, resetUrl: string): Promise<boolean> {
    const template: EmailTemplate = {
      to: email,
      subject: 'Reset your JamJar Pro password',
      text: `You requested a password reset. Click the link below to set a new password (valid for 1 hour):\n\n${resetUrl}\n\nIf you didn't request this, you can safely ignore this email.\n\n---\nJamJar Pro - Built for musicians, by musicians`,
      html: `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Reset your JamJar Pro password</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f8f9fa; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #1f2937 0%, #374151 100%); color: white; padding: 40px 30px; text-align: center; }
        .logo { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
        .content { padding: 40px 30px; }
        .button { display: inline-block; background: #1f2937; color: white !important; padding: 14px 28px; text-decoration: none; border-radius: 8px; margin: 24px 0; font-weight: 600; font-size: 15px; }
        .footer { background: #f3f4f6; padding: 30px; text-align: center; font-size: 14px; color: #6b7280; }
        .note { background: #f9fafb; border-left: 4px solid #d1d5db; padding: 12px 16px; margin-top: 24px; border-radius: 4px; font-size: 13px; color: #6b7280; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">🎵 JamJar Pro</div>
            <h1 style="margin: 0; font-size: 24px;">Password Reset</h1>
        </div>
        <div class="content">
            <p><strong>Hi there!</strong></p>
            <p>We received a request to reset the password for your JamJar Pro account. Click the button below to choose a new password:</p>
            <div style="text-align: center; margin: 32px 0;">
                <a href="${resetUrl}" class="button">Reset my password</a>
            </div>
            <p>This link will expire in <strong>1 hour</strong>.</p>
            <div class="note">
                If you didn't request a password reset, you can safely ignore this email — your account remains secure.
            </div>
        </div>
        <div class="footer">
            <p><strong>JamJar Pro</strong> - Built for musicians, by musicians</p>
            <p>Website: <a href="https://www.jamjarpro.com" style="color: #1f2937;">www.jamjarpro.com</a> | Support: hello@jamjarpro.com</p>
        </div>
    </div>
</body>
</html>
      `.trim()
    };

    return this.sendEmail(template);
  }

  static async sendSupportAcknowledgment(email: string, subject: string): Promise<boolean> {
    const template: EmailTemplate = {
      to: email,
      subject: 'Re: ' + subject + ' - We received your message',
      text: this.getSupportTextTemplate(),
      html: this.getSupportHtmlTemplate()
    };

    return this.sendEmail(template);
  }

  private static getRoleLabel(role: string): string {
    switch (role) {
      case 'artist': return 'artist';
      case 'manager': return 'manager';
      case 'venue': return 'venue owner';
      default: return 'music professional';
    }
  }

  private static getWelcomeTextTemplate(roleLabel: string): string {
    return `
Welcome to JamJar Pro!

Hi there! 👋

Thanks for joining our waitlist as a ${roleLabel}. You're now part of an exclusive group getting early access to the future of music business management.

What happens next?
✓ You'll be the first to know when we launch
✓ Get early access before the general public
✓ Receive updates about new features built for musicians like you

Why JamJar Pro?
We're building the digital back office every musician deserves - from gig tracking to expense management, all designed by musicians who understand your workflow.

Questions? Just reply to this email - we read every message.

Rock on! 🎸
The JamJar Pro Team

---
JamJar Pro - Built for musicians, by musicians
Website: https://www.jamjarpro.com
Support: hello@jamjarpro.com
    `.trim();
  }

  private static getWelcomeHtmlTemplate(roleLabel: string): string {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Welcome to JamJar Pro</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f8f9fa; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #1f2937 0%, #374151 100%); color: white; padding: 40px 30px; text-align: center; }
        .logo { font-size: 24px; font-weight: bold; margin-bottom: 10px; }
        .content { padding: 40px 30px; }
        .button { display: inline-block; background: #1f2937; color: white; padding: 12px 24px; text-decoration: none; border-radius: 8px; margin: 20px 0; font-weight: 500; }
        .feature { display: flex; align-items: center; margin: 15px 0; }
        .checkmark { color: #059669; font-weight: bold; margin-right: 10px; }
        .footer { background: #f3f4f6; padding: 30px; text-align: center; font-size: 14px; color: #6b7280; }
        .emoji { font-size: 20px; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <div class="logo">🎵 JamJar Pro</div>
            <h1 style="margin: 0; font-size: 28px;">You're on the list!</h1>
        </div>
        
        <div class="content">
            <p><strong>Hi there! <span class="emoji">👋</span></strong></p>
            
            <p>Thanks for joining our waitlist as a <strong>${roleLabel}</strong>. You're now part of an exclusive group getting early access to the future of music business management.</p>
            
            <h3 style="color: #1f2937; margin-top: 30px;">What happens next?</h3>
            <div class="feature"><span class="checkmark">✓</span> You'll be the first to know when we launch</div>
            <div class="feature"><span class="checkmark">✓</span> Get early access before the general public</div>
            <div class="feature"><span class="checkmark">✓</span> Receive updates about new features built for musicians like you</div>
            
            <h3 style="color: #1f2937; margin-top: 30px;">Why JamJar Pro?</h3>
            <p>We're building the digital back office every musician deserves - from gig tracking to expense management, all designed by musicians who understand your workflow.</p>
            
            <div style="text-align: center; margin: 30px 0;">
                <a href="https://www.jamjarpro.com" class="button">Visit Our Website</a>
            </div>
            
            <p style="margin-top: 30px;"><strong>Questions?</strong> Just reply to this email - we read every message.</p>
            
            <p><strong>Rock on! <span class="emoji">🎸</span></strong><br>
            The JamJar Pro Team</p>
        </div>
        
        <div class="footer">
            <p><strong>JamJar Pro</strong> - Built for musicians, by musicians</p>
            <p>Website: <a href="https://www.jamjarpro.com" style="color: #1f2937;">www.jamjarpro.com</a> | Support: hello@jamjarpro.com</p>
        </div>
    </div>
</body>
</html>
    `.trim();
  }

  private static getSupportTextTemplate(): string {
    return `
Thank you for contacting JamJar Pro Support!

Hi there!

We've received your message and one of our team members will get back to you within 24 hours.

In the meantime, you might find answers to common questions on our website at https://www.jamjarpro.com

Thanks for being part of the JamJar Pro community!

Best regards,
The JamJar Pro Support Team

---
JamJar Pro - Built for musicians, by musicians
Website: https://www.jamjarpro.com
Support: hello@jamjarpro.com
    `.trim();
  }

  private static getSupportHtmlTemplate(): string {
    return `
<!DOCTYPE html>
<html>
<head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>JamJar Pro Support</title>
    <style>
        body { font-family: 'Segoe UI', Tahoma, Geneva, Verdana, sans-serif; line-height: 1.6; color: #333; margin: 0; padding: 0; background-color: #f8f9fa; }
        .container { max-width: 600px; margin: 0 auto; background: white; }
        .header { background: linear-gradient(135deg, #1f2937 0%, #374151 100%); color: white; padding: 30px; text-align: center; }
        .content { padding: 30px; }
        .footer { background: #f3f4f6; padding: 20px; text-align: center; font-size: 14px; color: #6b7280; }
    </style>
</head>
<body>
    <div class="container">
        <div class="header">
            <h1 style="margin: 0;">🎵 JamJar Pro Support</h1>
        </div>
        
        <div class="content">
            <h2 style="color: #1f2937;">Thank you for contacting us!</h2>
            
            <p><strong>Hi there!</strong></p>
            
            <p>We've received your message and one of our team members will get back to you within <strong>24 hours</strong>.</p>
            
            <p>In the meantime, you might find answers to common questions on our website at <a href="https://www.jamjarpro.com" style="color: #1f2937;">www.jamjarpro.com</a></p>
            
            <p>Thanks for being part of the JamJar Pro community!</p>
            
            <p><strong>Best regards,</strong><br>
            The JamJar Pro Support Team</p>
        </div>
        
        <div class="footer">
            <p><strong>JamJar Pro</strong> - Built for musicians, by musicians</p>
            <p>Website: <a href="https://www.jamjarpro.com" style="color: #1f2937;">www.jamjarpro.com</a> | Support: hello@jamjarpro.com</p>
        </div>
    </div>
</body>
</html>
    `.trim();
  }
}
