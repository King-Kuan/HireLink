export interface PasswordResetEmailParams {
  recipientEmail: string;
  recipientName?: string;
  resetToken: string;
  resetLink: string;
  expiresInMinutes?: number;
}

/**
 * Generates an authoritative, highly professional HTML email template for password resets.
 * Features HireLink identity, high-contrast security badge, CTA button, copyable token,
 * security instructions, and formal corporate footer.
 */
export function generatePasswordResetEmailHtml(params: PasswordResetEmailParams): string {
  const {
    recipientEmail,
    recipientName = 'Valued User',
    resetToken,
    resetLink,
    expiresInMinutes = 60
  } = params;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>HireLink Password Reset</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #090d16;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #e2e8f0;
      -webkit-font-smoothing: antialiased;
    }
    table {
      border-collapse: collapse;
    }
    .wrapper {
      width: 100%;
      table-layout: fixed;
      background-color: #090d16;
      padding: 40px 10px;
    }
    .main-card {
      max-width: 580px;
      margin: 0 auto;
      background-color: #0f172a;
      border: 1px solid #1e293b;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5), 0 8px 10px -6px rgba(0, 0, 0, 0.5);
    }
    .header-banner {
      background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #312e81 100%);
      padding: 32px 32px 28px 32px;
      border-bottom: 1px solid #312e81;
      text-align: left;
    }
    .logo-container {
      display: inline-flex;
      align-items: center;
      gap: 12px;
    }
    .logo-icon {
      width: 42px;
      height: 42px;
      background: linear-gradient(135deg, #3b82f6 0%, #6366f1 100%);
      border-radius: 12px;
      display: inline-block;
      text-align: center;
      line-height: 42px;
      color: #ffffff;
      font-weight: 900;
      font-size: 22px;
      box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);
    }
    .brand-title {
      color: #ffffff;
      font-size: 20px;
      font-weight: 900;
      letter-spacing: -0.5px;
      margin: 0;
      line-height: 1.2;
    }
    .brand-subtitle {
      color: #818cf8;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1.5px;
      margin-top: 2px;
    }
    .body-content {
      padding: 32px;
    }
    .greeting {
      font-size: 16px;
      font-weight: 700;
      color: #f8fafc;
      margin-top: 0;
      margin-bottom: 12px;
    }
    .paragraph {
      font-size: 14px;
      line-height: 1.6;
      color: #94a3b8;
      margin-top: 0;
      margin-bottom: 20px;
    }
    .cta-container {
      text-align: center;
      margin: 30px 0;
    }
    .btn-primary {
      display: inline-block;
      background: linear-gradient(135deg, #4f46e5 0%, #4338ca 100%);
      color: #ffffff !important;
      text-decoration: none;
      font-weight: 800;
      font-size: 14px;
      padding: 14px 32px;
      border-radius: 12px;
      letter-spacing: 0.3px;
      box-shadow: 0 10px 15px -3px rgba(79, 70, 229, 0.4);
    }
    .token-box {
      background-color: #020617;
      border: 1px dashed #312e81;
      border-radius: 12px;
      padding: 20px;
      text-align: center;
      margin: 24px 0;
    }
    .token-label {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #818cf8;
      margin-bottom: 8px;
    }
    .token-value {
      font-family: 'Courier New', Courier, monospace;
      font-size: 24px;
      font-weight: 900;
      color: #38bdf8;
      letter-spacing: 4px;
    }
    .notice-box {
      background-color: rgba(245, 158, 11, 0.08);
      border: 1px solid rgba(245, 158, 11, 0.25);
      border-radius: 10px;
      padding: 14px 16px;
      margin-top: 24px;
    }
    .notice-title {
      font-size: 12px;
      font-weight: 800;
      color: #fbbf24;
      margin: 0 0 4px 0;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .notice-text {
      font-size: 12px;
      color: #cbd5e1;
      margin: 0;
      line-height: 1.5;
    }
    .footer {
      background-color: #020617;
      padding: 24px 32px;
      border-top: 1px solid #1e293b;
      text-align: center;
    }
    .footer-text {
      font-size: 11px;
      color: #64748b;
      line-height: 1.6;
      margin: 0 0 8px 0;
    }
    .badge-tag {
      display: inline-block;
      background-color: rgba(16, 185, 129, 0.1);
      color: #34d399;
      border: 1px solid rgba(16, 185, 129, 0.2);
      font-size: 10px;
      font-weight: 800;
      padding: 3px 10px;
      border-radius: 20px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <table role="presentation" width="100%">
      <tr>
        <td align="center">
          <div class="main-card">
            
            <!-- Header Banner with Logo -->
            <div class="header-banner">
              <table role="presentation" width="100%">
                <tr>
                  <td>
                    <div class="logo-container">
                      <div class="logo-icon">HL</div>
                      <div>
                        <h1 class="brand-title">HireLink</h1>
                        <div class="brand-subtitle">The Palace Tech House • ndangira.rw</div>
                      </div>
                    </div>
                  </td>
                  <td align="right" valign="top">
                    <span class="badge-tag">Security Service</span>
                  </td>
                </tr>
              </table>
            </div>

            <!-- Body Content -->
            <div class="body-content">
              <h2 class="greeting">Hello, ${recipientName}</h2>
              <p class="paragraph">
                We received a security request to reset the password for your HireLink account associated with 
                <strong style="color: #f1f5f9;">${recipientEmail}</strong>.
              </p>

              <p class="paragraph">
                To proceed with setting a new secure password, click the button below. This link is valid for 
                <strong style="color: #38bdf8;">${expiresInMinutes} minutes</strong>.
              </p>

              <!-- CTA Button Link to Password Reset Interface -->
              <div class="cta-container">
                <a href="${resetLink}" class="btn-primary" target="_blank">
                  Reset Password Now
                </a>
              </div>

              <!-- Direct Link Fallback -->
              <div style="background-color: #020617; border: 1px solid #1e293b; border-radius: 12px; padding: 16px; margin: 20px 0; font-size: 12px; word-break: break-all;">
                <div style="font-weight: 700; color: #818cf8; margin-bottom: 6px;">Direct Reset Link:</div>
                <a href="${resetLink}" style="color: #38bdf8; text-decoration: underline;" target="_blank">${resetLink}</a>
              </div>

              <!-- Backup Manual Token Box -->
              <div class="token-box">
                <div class="token-label">Alternative Manual Reset Token</div>
                <div class="token-value">${resetToken}</div>
                <div style="font-size: 11px; color: #64748b; margin-top: 8px;">
                  If requested on the password reset screen, you may enter this security token.
                </div>
              </div>

              <!-- Security Notice -->
              <div class="notice-box">
                <p class="notice-title">🛡️ Didn't request a password reset?</p>
                <p class="notice-text">
                  If you did not make this request, you can safely disregard this email. Your existing password will remain completely secure and unchanged.
                </p>
              </div>
            </div>

            <!-- Professional Corporate Footer -->
            <div class="footer">
              <p class="footer-text">
                <strong>HireLink Authoritative Recruitment Platform</strong><br>
                Powered by The Palace Tech House • Verified Domain ndangira.rw
              </p>
              <p class="footer-text" style="font-size: 10px; color: #475569;">
                This is an automated security transaction message sent to ${recipientEmail}. Please do not reply directly to this message.
              </p>
              <p class="footer-text" style="font-size: 10px; color: #334155; margin-bottom: 0;">
                © ${new Date().getFullYear()} HireLink & ndangira.rw. All rights reserved.
              </p>
            </div>

          </div>
        </td>
      </tr>
    </table>
  </div>
</body>
</html>`;
}
