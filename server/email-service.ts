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

// ─── Shared HTML email wrapper — Midnight Stage brand ────────────────────────
// Uses table-based layout for maximum email client compatibility.
// Playfair Display loaded via Google Fonts (supported in Gmail desktop,
// Apple Mail, Outlook.com, iOS Mail — falls back to Georgia elsewhere).
function emailWrapper(subtitleLine: string, bodyHtml: string): string {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <meta http-equiv="X-UA-Compatible" content="IE=edge">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link href="https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400;1,700&display=swap" rel="stylesheet">
  <title>JamJar Pro</title>
</head>
<body style="margin:0;padding:0;background-color:#f0ece6;font-family:Arial,Helvetica,sans-serif;-webkit-text-size-adjust:100%;-ms-text-size-adjust:100%;">
  <table width="100%" cellpadding="0" cellspacing="0" border="0" role="presentation" style="background-color:#f0ece6;">
    <tr>
      <td align="center" style="padding:40px 16px 48px;">
        <table width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:600px;" role="presentation">

          <!-- HEADER: Midnight Stage dark band -->
          <tr>
            <td style="background-color:#0a0a0f;padding:36px 40px 28px;border-radius:4px 4px 0 0;">
              <!-- Wordmark -->
              <div style="margin-bottom:14px;line-height:1;">
                <span style="font-family:'Playfair Display',Georgia,'Times New Roman',serif;font-size:26px;color:#f5f5dc;font-style:normal;font-weight:400;letter-spacing:-0.02em;">JamJar</span><span style="font-family:'Playfair Display',Georgia,'Times New Roman',serif;font-size:26px;color:#f59e0b;font-style:italic;font-weight:400;letter-spacing:-0.02em;"> Pro</span><span style="font-family:'Playfair Display',Georgia,'Times New Roman',serif;font-size:26px;color:#f59e0b;font-style:normal;">.</span>
              </div>
              <!-- Amber rule -->
              <div style="height:1px;width:36px;background-color:#f59e0b;opacity:0.45;margin-bottom:14px;"></div>
              <!-- Subtitle line -->
              <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:11px;color:rgba(245,239,226,0.45);letter-spacing:0.18em;text-transform:uppercase;">${subtitleLine}</p>
            </td>
          </tr>

          <!-- BODY -->
          <tr>
            <td style="background-color:#ffffff;padding:40px 40px 36px;border-left:1px solid #e8e3dc;border-right:1px solid #e8e3dc;color:#2d2a24;font-family:Arial,Helvetica,sans-serif;font-size:15px;line-height:1.6;">
              ${bodyHtml}
            </td>
          </tr>

          <!-- FOOTER: Midnight Stage dark band -->
          <tr>
            <td style="background-color:#0a0a0f;padding:24px 40px;border-radius:0 0 4px 4px;text-align:center;">
              <p style="margin:0 0 6px;font-family:'Playfair Display',Georgia,serif;font-size:15px;line-height:1;"><span style="color:#f5f5dc;font-style:normal;">JamJar</span> <span style="color:#f59e0b;font-style:italic;">Pro.</span></p>
              <p style="margin:0;font-family:Arial,Helvetica,sans-serif;font-size:11px;color:rgba(245,239,226,0.35);">hello@jamjarpro.com &nbsp;&middot;&nbsp; <a href="https://www.jamjarpro.com" style="color:rgba(245,158,11,0.55);text-decoration:none;">jamjarpro.com</a></p>
            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`;
}

// Reusable amber CTA button (inline-block, email-safe)
function ctaButton(href: string, label: string): string {
  return `<a href="${href}" style="display:inline-block;background-color:#f59e0b;color:#0a0a0f;padding:13px 28px;text-decoration:none;font-family:Arial,Helvetica,sans-serif;font-weight:700;font-size:12px;letter-spacing:0.12em;text-transform:uppercase;border-radius:3px;">${label} &rarr;</a>`;
}

// Reusable amber highlight box
function highlightBox(content: string): string {
  return `<div style="border-left:3px solid #f59e0b;padding:16px 20px;background-color:#fdf9f0;margin:24px 0;">${content}</div>`;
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
      subject: `Welcome to JamJar Pro — you're on the list`,
      text: this.getWelcomeTextTemplate(roleLabel),
      html: this.getWelcomeHtmlTemplate(roleLabel)
    };

    return this.sendEmail(template);
  }

  static async sendReferralConfirmationEmail(email: string, role: string, referralCode: string, appBaseUrl: string): Promise<boolean> {
    const roleLabel = this.getRoleLabel(role);
    const referralLink = `${appBaseUrl}/waitlist?ref=${referralCode}`;
    const confirmationLink = `${appBaseUrl}/waitlist/confirmed?code=${referralCode}`;
    const checklistUrl = `${appBaseUrl}/downloads/musicians-tax-deduction-checklist.pdf`;

    const bodyHtml = `
      <p style="margin:0 0 6px;font-size:13px;color:#8a7a60;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;font-family:Arial,sans-serif;">Hi there</p>
      <p style="margin:0 0 20px;">Thanks for joining the JamJar Pro waitlist as a <strong>${roleLabel}</strong>. We're building the go-to finance app for UK musicians — gigs, invoices, expenses, and tax, all in one place.</p>

      ${highlightBox(`
        <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#8a7a60;font-family:Arial,sans-serif;">Your free gift</p>
        <p style="margin:0 0 14px;font-size:14px;color:#2d2a24;">Download the <strong>Musicians' Tax Deduction Checklist</strong> — the most commonly missed UK deductions for self-employed musicians.</p>
        <a href="${checklistUrl}" style="display:inline-block;background-color:#16a34a;color:#ffffff;padding:11px 22px;text-decoration:none;font-family:Arial,sans-serif;font-weight:700;font-size:12px;letter-spacing:0.1em;text-transform:uppercase;border-radius:3px;">Download Checklist (PDF) &rarr;</a>
      `)}

      <div style="border:1px solid rgba(245,158,11,0.25);border-radius:3px;padding:20px 24px;background-color:#fdf9f0;margin:24px 0;">
        <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#8a7a60;font-family:Arial,sans-serif;">Refer 3 musicians = 6 months Pro free</p>
        <p style="margin:6px 0 14px;font-size:14px;color:#2d2a24;">Share JamJar Pro with your bandmates. When 3 people sign up using your link, you'll unlock 6 months of Pro for free at launch.</p>
        <p style="margin:0 0 8px;font-size:12px;font-weight:700;color:#8a7a60;font-family:Arial,sans-serif;">Your unique referral link:</p>
        <p style="margin:0 0 16px;font-family:'Courier New',Courier,monospace;font-size:13px;background-color:#fff8ec;border:1px solid rgba(245,158,11,0.2);border-radius:2px;padding:9px 12px;word-break:break-all;color:#2d2a24;">${referralLink}</p>
        ${ctaButton(confirmationLink, 'Track My Referrals')}
      </div>

      <p style="margin:0;font-size:14px;color:#8a7a60;">We'll be in touch as soon as early access opens. In the meantime, share the love.</p>
      <p style="margin:16px 0 0;font-size:14px;color:#2d2a24;">— The JamJar Pro Team</p>
    `;

    const template: EmailTemplate = {
      to: email,
      subject: "You're on the JamJar Pro waitlist — here's your free checklist",
      text: [
        `Hi there,`,
        ``,
        `Thanks for joining the JamJar Pro waitlist as a ${roleLabel}! We're building the go-to finance app for UK musicians.`,
        ``,
        `YOUR FREE GIFT`,
        `Download the Musicians' Tax Deduction Checklist (PDF):`,
        checklistUrl,
        ``,
        `YOUR REFERRAL LINK`,
        `Share this link with fellow musicians. For every 3 people you refer, you'll get 6 months of JamJar Pro free:`,
        referralLink,
        ``,
        `Track your referrals here: ${confirmationLink}`,
        ``,
        `See you at launch,`,
        `The JamJar Pro Team`,
      ].join('\n'),
      html: emailWrapper("You're on the waitlist", bodyHtml),
    };

    return this.sendEmail(template);
  }

  static async sendReferralMilestoneEmail(email: string, proCode: string): Promise<boolean> {
    const bodyHtml = `
      <p style="margin:0 0 20px;">You've referred <strong>3 musicians</strong> to JamJar Pro. That's brilliant — thank you for helping us grow.</p>
      <p style="margin:0 0 20px;">Here's your exclusive Pro unlock code, redeemable when JamJar Pro launches:</p>

      <div style="border:1px solid rgba(245,158,11,0.3);border-radius:3px;padding:24px;background-color:#fdf9f0;text-align:center;margin:24px 0;">
        <p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:11px;color:#8a7a60;font-weight:700;text-transform:uppercase;letter-spacing:0.18em;">Your 6-Month Pro Code</p>
        <p style="margin:0;font-family:'Courier New',Courier,monospace;font-size:26px;font-weight:700;color:#f59e0b;letter-spacing:4px;">${proCode}</p>
      </div>

      <p style="margin:0 0 16px;font-size:14px;color:#2d2a24;">Keep this email safe. When we launch, head to the subscription page, enter your code, and enjoy 6 months of JamJar Pro on us — gig management, invoicing, expense tracking, and tax tools all included.</p>
      <p style="margin:0;font-size:14px;color:#2d2a24;">Thank you for helping us build something better for musicians.</p>
      <p style="margin:16px 0 0;font-size:14px;color:#2d2a24;">— The JamJar Pro Team</p>
    `;

    const template: EmailTemplate = {
      to: email,
      subject: "You did it — 6 months of JamJar Pro is yours",
      text: [
        `Congratulations!`,
        ``,
        `You've referred 3 musicians to JamJar Pro and unlocked 6 months of Pro free.`,
        ``,
        `YOUR PRO UNLOCK CODE`,
        proCode,
        ``,
        `Keep this safe. When JamJar Pro launches, enter this code to activate your 6-month Pro subscription.`,
        ``,
        `Thank you for spreading the word — you're helping build a better future for musicians.`,
        ``,
        `— The JamJar Pro Team`,
      ].join('\n'),
      html: emailWrapper("Milestone unlocked", bodyHtml),
    };

    return this.sendEmail(template);
  }

  static async sendPasswordResetEmail(email: string, resetUrl: string): Promise<boolean> {
    const bodyHtml = `
      <p style="margin:0 0 20px;color:#2d2a24;">We received a request to reset the password for your JamJar Pro account. Click the button below to choose a new password.</p>

      <div style="text-align:center;margin:32px 0;">
        ${ctaButton(resetUrl, 'Reset my password')}
      </div>

      <p style="margin:0 0 20px;font-size:14px;color:#2d2a24;">This link will expire in <strong>1 hour</strong>.</p>

      <div style="border-left:3px solid #d1d5db;padding:12px 16px;background-color:#f9fafb;margin-top:24px;">
        <p style="margin:0;font-size:13px;color:#6b7280;">If you didn't request a password reset, you can safely ignore this email — your account remains secure.</p>
      </div>
    `;

    const template: EmailTemplate = {
      to: email,
      subject: 'Reset your JamJar Pro password',
      text: `You requested a password reset. Click the link below to set a new password (valid for 1 hour):\n\n${resetUrl}\n\nIf you didn't request this, you can safely ignore this email.\n\n---\nJamJar Pro — jamjarpro.com`,
      html: emailWrapper("Password reset", bodyHtml),
    };

    return this.sendEmail(template);
  }

  static async sendSupportAcknowledgment(email: string, subject: string): Promise<boolean> {
    const template: EmailTemplate = {
      to: email,
      subject: 'Re: ' + subject + ' — We received your message',
      text: this.getSupportTextTemplate(),
      html: this.getSupportHtmlTemplate()
    };

    return this.sendEmail(template);
  }

  // ─── Public HTML builders (no sending) — used by dev preview route ──────
  static buildWelcomeHtml(roleLabel = 'artist'): string {
    return this.getWelcomeHtmlTemplate(roleLabel);
  }

  static buildReferralConfirmHtml(referralLink: string, confirmLink: string, checklistUrl = 'https://www.jamjarpro.com/downloads/musicians-tax-deduction-checklist.pdf', roleLabel = 'artist'): string {
    const bodyHtml = `
      <p style="margin:0 0 6px;font-size:13px;color:#8a7a60;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;font-family:Arial,sans-serif;">Hi there</p>
      <p style="margin:0 0 20px;">Thanks for joining the JamJar Pro waitlist as a <strong>${roleLabel}</strong>. We're building the go-to finance app for UK musicians — gigs, invoices, expenses, and tax, all in one place.</p>

      ${highlightBox(`
        <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#8a7a60;font-family:Arial,sans-serif;">Your free gift</p>
        <p style="margin:0 0 14px;font-size:14px;color:#2d2a24;">Download the <strong>Musicians' Tax Deduction Checklist</strong> — the most commonly missed UK deductions for self-employed musicians.</p>
        <a href="${checklistUrl}" style="display:inline-block;background-color:#16a34a;color:#ffffff;padding:11px 22px;text-decoration:none;font-family:Arial,sans-serif;font-weight:700;font-size:12px;letter-spacing:0.1em;text-transform:uppercase;border-radius:3px;">Download Checklist (PDF) &rarr;</a>
      `)}

      <div style="border:1px solid rgba(245,158,11,0.25);border-radius:3px;padding:20px 24px;background-color:#fdf9f0;margin:24px 0;">
        <p style="margin:0 0 4px;font-size:11px;font-weight:700;letter-spacing:0.15em;text-transform:uppercase;color:#8a7a60;font-family:Arial,sans-serif;">Refer 3 musicians = 6 months Pro free</p>
        <p style="margin:6px 0 14px;font-size:14px;color:#2d2a24;">Share JamJar Pro with your bandmates. When 3 people sign up using your link, you'll unlock 6 months of Pro for free at launch.</p>
        <p style="margin:0 0 8px;font-size:12px;font-weight:700;color:#8a7a60;font-family:Arial,sans-serif;">Your unique referral link:</p>
        <p style="margin:0 0 16px;font-family:'Courier New',Courier,monospace;font-size:13px;background-color:#fff8ec;border:1px solid rgba(245,158,11,0.2);border-radius:2px;padding:9px 12px;word-break:break-all;color:#2d2a24;">${referralLink}</p>
        ${ctaButton(confirmLink, 'Track My Referrals')}
      </div>

      <p style="margin:0;font-size:14px;color:#8a7a60;">We'll be in touch as soon as early access opens. In the meantime, share the love.</p>
      <p style="margin:16px 0 0;font-size:14px;color:#2d2a24;">— The JamJar Pro Team</p>
    `;
    return emailWrapper("You're on the waitlist", bodyHtml);
  }

  static buildReferralMilestoneHtml(proCode: string): string {
    const bodyHtml = `
      <p style="margin:0 0 20px;">You've referred <strong>3 musicians</strong> to JamJar Pro. That's brilliant — thank you for helping us grow.</p>
      <p style="margin:0 0 20px;">Here's your exclusive Pro unlock code, redeemable when JamJar Pro launches:</p>

      <div style="border:1px solid rgba(245,158,11,0.3);border-radius:3px;padding:24px;background-color:#fdf9f0;text-align:center;margin:24px 0;">
        <p style="margin:0 0 8px;font-family:Arial,sans-serif;font-size:11px;color:#8a7a60;font-weight:700;text-transform:uppercase;letter-spacing:0.18em;">Your 6-Month Pro Code</p>
        <p style="margin:0;font-family:'Courier New',Courier,monospace;font-size:26px;font-weight:700;color:#f59e0b;letter-spacing:4px;">${proCode}</p>
      </div>

      <p style="margin:0 0 16px;font-size:14px;color:#2d2a24;">Keep this email safe. When we launch, head to the subscription page, enter your code, and enjoy 6 months of JamJar Pro on us.</p>
      <p style="margin:0;font-size:14px;color:#2d2a24;">Thank you for helping us build something better for musicians.</p>
      <p style="margin:16px 0 0;font-size:14px;color:#2d2a24;">— The JamJar Pro Team</p>
    `;
    return emailWrapper("Milestone unlocked", bodyHtml);
  }

  static buildPasswordResetHtml(resetUrl: string): string {
    const bodyHtml = `
      <p style="margin:0 0 20px;color:#2d2a24;">We received a request to reset the password for your JamJar Pro account. Click the button below to choose a new password.</p>

      <div style="text-align:center;margin:32px 0;">
        ${ctaButton(resetUrl, 'Reset my password')}
      </div>

      <p style="margin:0 0 20px;font-size:14px;color:#2d2a24;">This link will expire in <strong>1 hour</strong>.</p>

      <div style="border-left:3px solid #d1d5db;padding:12px 16px;background-color:#f9fafb;margin-top:24px;">
        <p style="margin:0;font-size:13px;color:#6b7280;">If you didn't request a password reset, you can safely ignore this email — your account remains secure.</p>
      </div>
    `;
    return emailWrapper("Password reset", bodyHtml);
  }

  static buildSupportHtml(): string {
    return this.getSupportHtmlTemplate();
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
Welcome to JamJar Pro

Hi there,

Thanks for joining our waitlist as a ${roleLabel}. You're now part of an exclusive group getting early access to the future of music business management.

What happens next?
→ You'll be the first to know when we launch
→ Get early access before the general public
→ Receive updates about new features built for musicians like you

We're building the digital back office every musician deserves — from gig tracking to expense management, all in one place.

Questions? Just reply to this email — we read every message.

— The JamJar Pro Team

---
JamJar Pro — jamjarpro.com | hello@jamjarpro.com
    `.trim();
  }

  private static getWelcomeHtmlTemplate(roleLabel: string): string {
    const bodyHtml = `
      <p style="margin:0 0 20px;color:#2d2a24;">Thanks for joining our waitlist as a <strong>${roleLabel}</strong>. You're now part of an exclusive group getting early access to the future of music business management.</p>

      <p style="margin:0 0 8px;font-size:13px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;color:#8a7a60;font-family:Arial,sans-serif;">What happens next</p>
      <table cellpadding="0" cellspacing="0" border="0" style="margin-bottom:24px;">
        <tr><td style="padding:5px 0;font-size:14px;color:#2d2a24;"><span style="color:#f59e0b;font-weight:700;margin-right:10px;">&rarr;</span> You'll be the first to know when we launch</td></tr>
        <tr><td style="padding:5px 0;font-size:14px;color:#2d2a24;"><span style="color:#f59e0b;font-weight:700;margin-right:10px;">&rarr;</span> Get early access before the general public</td></tr>
        <tr><td style="padding:5px 0;font-size:14px;color:#2d2a24;"><span style="color:#f59e0b;font-weight:700;margin-right:10px;">&rarr;</span> Receive updates about new features built for musicians</td></tr>
      </table>

      ${highlightBox(`<p style="margin:0;font-size:14px;color:#2d2a24;font-style:italic;">"The digital back office every musician deserves — gig tracking, invoices, expenses, and tax, all in one place."</p>`)}

      <p style="margin:0 0 20px;font-size:14px;color:#2d2a24;"><strong>Questions?</strong> Just reply to this email — we read every message.</p>

      <div style="text-align:center;margin:28px 0;">
        ${ctaButton('https://www.jamjarpro.com', 'Visit Our Website')}
      </div>

      <p style="margin:0;font-size:14px;color:#2d2a24;">— The JamJar Pro Team</p>
    `;
    return emailWrapper("You're on the list", bodyHtml);
  }

  private static getSupportTextTemplate(): string {
    return `
Thank you for contacting JamJar Pro Support

Hi there,

We've received your message and one of our team members will get back to you within 24 hours.

In the meantime, you might find answers to common questions on our website at https://www.jamjarpro.com

Thanks for being part of the JamJar Pro community.

Best regards,
The JamJar Pro Support Team

---
JamJar Pro — jamjarpro.com | hello@jamjarpro.com
    `.trim();
  }

  private static getSupportHtmlTemplate(): string {
    const bodyHtml = `
      <p style="margin:0 0 20px;color:#2d2a24;">We've received your message and one of our team members will get back to you within <strong>24 hours</strong>.</p>
      <p style="margin:0 0 20px;font-size:14px;color:#2d2a24;">In the meantime, you might find answers to common questions on our website at <a href="https://www.jamjarpro.com" style="color:#f59e0b;text-decoration:none;">jamjarpro.com</a>.</p>
      <p style="margin:0 0 20px;font-size:14px;color:#2d2a24;">Thanks for being part of the JamJar Pro community.</p>
      <p style="margin:0;font-size:14px;color:#2d2a24;">— The JamJar Pro Support Team</p>
    `;
    return emailWrapper("Support acknowledgement", bodyHtml);
  }
}
