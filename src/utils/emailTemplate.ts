import { normalizeActionUrl, resolveAppUrl } from './urlHelper.js';

export interface PasswordResetEmailParams {
  recipientEmail: string;
  recipientName?: string;
  resetToken: string;
  resetLink: string;
  expiresInMinutes?: number;
}

export interface CandidateStatusEmailParams {
  recipientEmail: string;
  recipientName: string;
  jobTitle: string;
  companyName: string;
  stage: 'shortlisted' | 'waiting_list' | 'rejected' | 'interview' | 'offer' | 'onboarding' | string;
  note?: string;
  actionUrl?: string;
}

/**
 * Generates a refined, professional HTML email template for password resets.
 */
export function generatePasswordResetEmailHtml(params: PasswordResetEmailParams): string {
  const {
    recipientEmail,
    recipientName = 'Valued User',
    resetToken,
    resetLink,
    expiresInMinutes = 60
  } = params;

  const normalizedResetLink = normalizeActionUrl(resetLink);

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>HireLink Security • Reset Your Password</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #090d16;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #e2e8f0;
      -webkit-font-smoothing: antialiased;
    }
    table { border-collapse: collapse; }
    .wrapper {
      width: 100%;
      table-layout: fixed;
      background-color: #090d16;
      padding: 40px 12px;
    }
    .main-card {
      max-width: 580px;
      margin: 0 auto;
      background-color: #0f172a;
      border: 1px solid #1e293b;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);
    }
    .header-banner {
      background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #312e81 100%);
      padding: 32px 32px 28px 32px;
      border-bottom: 1px solid #312e81;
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
      font-size: 20px;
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
    .body-content { padding: 32px; }
    .greeting {
      font-size: 17px;
      font-weight: 700;
      color: #f8fafc;
      margin-top: 0;
      margin-bottom: 14px;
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
      margin: 32px 0;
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
      font-size: 22px;
      font-weight: 900;
      color: #38bdf8;
      letter-spacing: 3px;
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
      margin: 0 0 6px 0;
    }
    .badge-tag {
      display: inline-block;
      background-color: rgba(99, 102, 241, 0.15);
      color: #818cf8;
      border: 1px solid rgba(99, 102, 241, 0.3);
      font-size: 10px;
      font-weight: 800;
      padding: 4px 12px;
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
            
            <!-- Header Banner -->
            <div class="header-banner">
              <table role="presentation" width="100%">
                <tr>
                  <td>
                    <div class="logo-container">
                      <div class="logo-icon">HL</div>
                      <div>
                        <h1 class="brand-title">HireLink</h1>
                        <div class="brand-subtitle">The Palace Tech House • Security Portal</div>
                      </div>
                    </div>
                  </td>
                  <td align="right" valign="top">
                    <span class="badge-tag">Password Security</span>
                  </td>
                </tr>
              </table>
            </div>

            <!-- Body Content -->
            <div class="body-content">
              <h2 class="greeting">Hello ${recipientName},</h2>
              <p class="paragraph">
                We received a security request to reset the password for your HireLink account associated with 
                <strong style="color: #f1f5f9;">${recipientEmail}</strong>.
              </p>

              <p class="paragraph">
                To create a new password and access your account, click the button below. This link remains valid for 
                <strong style="color: #38bdf8;">${expiresInMinutes} minutes</strong>.
              </p>

              <!-- CTA Button -->
              <div class="cta-container">
                <a href="${normalizedResetLink}" class="btn-primary" target="_blank">
                  Reset Password Now
                </a>
              </div>

              <!-- Manual Reset Token Block -->
              <div class="token-box">
                <div class="token-label">Security Verification Token</div>
                <div class="token-value">${resetToken}</div>
                <div style="font-size: 11px; color: #64748b; margin-top: 8px;">
                  If requested on the password reset screen, enter this security token.
                </div>
              </div>

              <!-- Security Notice -->
              <div class="notice-box">
                <p class="notice-title">🛡️ Didn't request a password reset?</p>
                <p class="notice-text">
                  If you did not make this request, you can safely ignore this email. Your password will remain completely secure and unchanged.
                </p>
              </div>
            </div>

            <!-- Corporate Footer -->
            <div class="footer">
              <p class="footer-text">
                <strong>HireLink Recruitment Platform</strong><br>
                Powered by The Palace Tech House
              </p>
              <p class="footer-text" style="font-size: 10px; color: #475569;">
                Automated security message sent to ${recipientEmail}. Please do not reply directly to this email.
              </p>
              <p class="footer-text" style="font-size: 10px; color: #334155; margin: 0;">
                © ${new Date().getFullYear()} HireLink. All rights reserved.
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

/**
 * Generates a descriptive, highly professional HTML email template for Candidate Status Updates.
 * Informs candidate about Shortlisting, Waiting List, Rejection, or Stage Advancement.
 */

export interface SystemNotificationEmailParams {
  type: 'institution_disabled' | 'institution_enabled' | 'institution_accepted' | 'claim_profile';
  recipientEmail: string;
  recipientName?: string;
  institutionName?: string;
  role?: string;
  reason?: string;
  actionUrl?: string;
}

/**
 * Generates an email template for system notifications:
 * - Institution Disabled / Suspended
 * - Institution Re-Enabled
 * - Institution Registration Accepted
 * - New User Profile Claiming (Recruiter, Examiner, Coordinator, Registrar)
 */
export function generateSystemNotificationEmailHtml(params: SystemNotificationEmailParams): string {
  const {
    type,
    recipientEmail,
    recipientName = 'Valued User',
    institutionName = 'HireLink Partner',
    role = 'Staff Member',
    reason = '',
    actionUrl
  } = params;

  const normalizedActionUrl = normalizeActionUrl(actionUrl);

  let badgeText = 'SYSTEM NOTIFICATION';
  let badgeBg = 'rgba(99, 102, 241, 0.1)';
  let badgeColor = '#818cf8';
  let badgeBorder = 'rgba(99, 102, 241, 0.3)';
  let headerTitle = 'HireLink Notification';
  let iconEmoji = '📢';

  let bodyTitle = '';
  let bodyHeadline = '';
  let detailsHtml = '';

  if (type === 'institution_disabled') {
    badgeText = 'WORKSPACE SUSPENDED';
    badgeBg = 'rgba(239, 68, 68, 0.1)';
    badgeColor = '#f87171';
    badgeBorder = 'rgba(239, 68, 68, 0.3)';
    headerTitle = 'Action Required: Workspace Disabled';
    iconEmoji = '⚠️';

    bodyTitle = 'Institutional Workspace Disabled';
    bodyHeadline = `Your institutional workspace for <strong>${institutionName}</strong> has been suspended by the Central Coordinator team.`;
    detailsHtml = `
      <div style="background-color: #020617; border: 1px solid #991b1b; border-radius: 12px; padding: 20px; margin: 20px 0;">
        <p style="margin: 0 0 8px 0; font-size: 11px; font-weight: 800; text-transform: uppercase; color: #f87171; letter-spacing: 1px;">Official Reason for Disabling:</p>
        <p style="margin: 0; font-size: 14px; font-style: italic; color: #fecdd3;">"${reason || 'Workspace suspended by Central Coordinator for administrative compliance review.'}"</p>
      </div>
      <div style="background-color: rgba(239, 68, 68, 0.05); border: 1px solid rgba(239, 68, 68, 0.2); border-radius: 12px; padding: 16px; margin: 20px 0;">
        <p style="margin: 0; font-size: 13px; color: #cbd5e1; line-height: 1.6;">
          <strong>Impact:</strong> In accordance with security policies, all job vacancy listings and worker profiles for <strong>${institutionName}</strong> have been hidden from public candidate search until re-enabled by the Coordinator team.<br><br>
          📞 <strong>Helpline & Contact:</strong> Please contact the Coordinator team at <strong>+250 792 612 139</strong> or via WhatsApp at <strong>+250 794 678 527</strong> to resolve this issue.
        </p>
      </div>
    `;
  } else if (type === 'institution_enabled') {
    badgeText = 'WORKSPACE ACTIVE';
    badgeBg = 'rgba(16, 185, 129, 0.1)';
    badgeColor = '#34d399';
    badgeBorder = 'rgba(16, 185, 129, 0.3)';
    headerTitle = 'Workspace Re-Enabled';
    iconEmoji = '✓';

    bodyTitle = 'Institutional Workspace Restored';
    bodyHeadline = `Great news! Your institutional workspace for <strong>${institutionName}</strong> has been re-enabled by the Central Coordinator.`;
    detailsHtml = `
      <div style="background-color: rgba(16, 185, 129, 0.08); border: 1px solid rgba(16, 185, 129, 0.2); border-radius: 12px; padding: 20px; margin: 20px 0;">
        <p style="margin: 0; font-size: 13px; color: #a7f3d0; line-height: 1.6;">
          Your vacancies, recruiter tools, and candidate evaluation dashboards are fully restored and active. You may now resume managing applications and conducting exams.
        </p>
      </div>
    `;
  } else if (type === 'institution_accepted') {
    badgeText = 'REGISTRATION APPROVED';
    badgeBg = 'rgba(16, 185, 129, 0.1)';
    badgeColor = '#34d399';
    badgeBorder = 'rgba(16, 185, 129, 0.3)';
    headerTitle = 'Registration Approved';
    iconEmoji = '🎉';

    bodyTitle = 'Welcome to HireLink!';
    bodyHeadline = `The registration request for <strong>${institutionName}</strong> has been officially accepted and approved by the HireLink Coordinator Team.`;
    detailsHtml = `
      <div style="background-color: #020617; border: 1px dashed #312e81; border-radius: 12px; padding: 20px; margin: 20px 0;">
        <p style="margin: 0 0 10px 0; font-size: 12px; font-weight: 800; color: #818cf8; text-transform: uppercase;">Next Steps for Your Institution:</p>
        <ul style="margin: 0; padding-left: 20px; color: #cbd5e1; font-size: 13px; line-height: 1.8;">
          <li>Log in to your Director Workspace using your registered email: <strong>${recipientEmail}</strong></li>
          <li>Assign recruiters and technical examiners to manage job postings.</li>
          <li>Review candidate applications and oversee proctored exams.</li>
        </ul>
      </div>
    `;
  } else if (type === 'claim_profile') {
    badgeText = 'CLAIM YOUR PROFILE';
    badgeBg = 'rgba(59, 130, 246, 0.1)';
    badgeColor = '#60a5fa';
    badgeBorder = 'rgba(59, 130, 246, 0.3)';
    headerTitle = 'Profile Access Assignment';
    iconEmoji = '💼';

    const roleName = role.toUpperCase();
    bodyTitle = `Appointed as ${roleName}`;
    bodyHeadline = `You have been appointed as <strong>${roleName}</strong> for <strong>${institutionName}</strong> on the HireLink recruitment platform.`;
    detailsHtml = `
      <div style="background-color: #020617; border: 1px solid #1e293b; border-radius: 12px; padding: 24px; margin: 20px 0;">
        <p style="margin: 0 0 12px 0; font-size: 12px; font-weight: 800; color: #38bdf8; text-transform: uppercase; letter-spacing: 0.5px;">
          How to Claim Your Profile (First-Time Sign In):
        </p>
        <ol style="margin: 0; padding-left: 20px; color: #cbd5e1; font-size: 13px; line-height: 1.9;">
          <li>Click the button below to open the <strong>HireLink Application</strong>.</li>
          <li>Click on <strong>"Sign In / Claim Profile"</strong> at the top of the page.</li>
          <li>Enter your registered email address: <strong style="color: #38bdf8;">${recipientEmail}</strong>.</li>
          <li>Click <strong>"First-Time Claim / Reset Password"</strong> to set your secret password.</li>
          <li>Sign in to access your customized <strong>${roleName} Dashboard</strong>!</li>
        </ol>
      </div>
    `;
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>HireLink System • ${headerTitle}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #090d16;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #e2e8f0;
      -webkit-font-smoothing: antialiased;
    }
    table { border-collapse: collapse; }
    .wrapper {
      width: 100%;
      table-layout: fixed;
      background-color: #090d16;
      padding: 40px 12px;
    }
    .main-card {
      max-width: 580px;
      margin: 0 auto;
      background-color: #0f172a;
      border: 1px solid #1e293b;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);
    }
    .header-banner {
      background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #312e81 100%);
      padding: 32px 32px 28px 32px;
      border-bottom: 1px solid #312e81;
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
      font-size: 20px;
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
    .body-content { padding: 32px; }
    .status-title {
      font-size: 18px;
      font-weight: 800;
      color: #f8fafc;
      margin-top: 0;
      margin-bottom: 14px;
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
      margin: 32px 0;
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
      margin: 0 0 6px 0;
    }
    .badge-tag {
      display: inline-block;
      background-color: ${badgeBg};
      color: ${badgeColor};
      border: 1px solid ${badgeBorder};
      font-size: 10px;
      font-weight: 800;
      padding: 4px 12px;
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
            
            <!-- Header Banner -->
            <div class="header-banner">
              <table role="presentation" width="100%">
                <tr>
                  <td>
                    <div class="logo-container">
                      <div class="logo-icon">HL</div>
                      <div>
                        <h1 class="brand-title">HireLink</h1>
                        <div class="brand-subtitle">System Administration • Institutional Hub</div>
                      </div>
                    </div>
                  </td>
                  <td align="right" valign="top">
                    <span class="badge-tag">${badgeText}</span>
                  </td>
                </tr>
              </table>
            </div>

            <!-- Body Content -->
            <div class="body-content">
              <h2 class="status-title">${iconEmoji} ${bodyTitle}</h2>
              <p class="paragraph">Dear <strong>${recipientName || recipientEmail}</strong>,</p>
              
              <p class="paragraph">${bodyHeadline}</p>

              ${detailsHtml}

              <!-- CTA Button -->
              <div class="cta-container">
                <a href="${normalizedActionUrl}" class="btn-primary" target="_blank">
                  Access HireLink System
                </a>
              </div>
            </div>

            <!-- Corporate Footer -->
            <div class="footer">
              <p class="footer-text">
                <strong>HireLink Recruitment & Institutional Platform</strong><br>
                Powered by The Palace Tech House
              </p>
              <p class="footer-text" style="font-size: 10px; color: #475569;">
                This system notification was sent to ${recipientEmail}.
              </p>
              <p class="footer-text" style="font-size: 10px; color: #334155; margin: 0;">
                © ${new Date().getFullYear()} HireLink. All rights reserved.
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

export function generateCandidateStatusEmailHtml(params: CandidateStatusEmailParams): string {
  const {
    recipientEmail,
    recipientName,
    jobTitle,
    companyName,
    stage,
    note,
    actionUrl
  } = params;

  const normalizedActionUrl = normalizeActionUrl(actionUrl);

  // Determine theme colors, badges, titles, and explanations based on stage
  let badgeText = 'Application Update';
  let badgeBg = 'rgba(99, 102, 241, 0.15)';
  let badgeColor = '#818cf8';
  let badgeBorder = 'rgba(99, 102, 241, 0.3)';
  let statusHeader = 'Application Status Update';
  let statusHeadline = '';
  let statusExplanation = '';
  let iconEmoji = '📋';

  if (stage === 'shortlisted') {
    badgeText = 'SHORTLISTED';
    badgeBg = 'rgba(16, 185, 129, 0.15)';
    badgeColor = '#34d399';
    badgeBorder = 'rgba(16, 185, 129, 0.3)';
    statusHeader = 'Congratulations! You Have Been Shortlisted';
    statusHeadline = `You have successfully passed the initial candidate screening phase for the position of <strong>${jobTitle}</strong> at <strong>${companyName}</strong>.`;
    statusExplanation = `Our recruitment committee has reviewed your Curriculum Vitae, certified academic qualifications, and professional background. Your profile meets our technical and qualification criteria. You are now officially <strong>Shortlisted</strong> to proceed to the examination and proctored assessment stage.`;
    iconEmoji = '🎉';
  } else if (stage === 'waiting_list') {
    badgeText = 'WAITING LIST';
    badgeBg = 'rgba(245, 158, 11, 0.15)';
    badgeColor = '#fbbf24';
    badgeBorder = 'rgba(245, 158, 11, 0.3)';
    statusHeader = 'Exam Complete • Placed on Organization Waiting List';
    statusHeadline = `You have completed your proctored evaluation for the position of <strong>${jobTitle}</strong> at <strong>${companyName}</strong>.`;
    statusExplanation = `Your performance has been evaluated and recorded. You have been placed on the organization's official <strong>Centralized Waiting List</strong>. The Organization Director and recruitment board are currently reviewing final candidate scores to finalize interview and job offer placements.`;
    iconEmoji = '⏳';
  } else if (stage === 'rejected') {
    badgeText = 'EVALUATION UPDATE';
    badgeBg = 'rgba(244, 63, 94, 0.15)';
    badgeColor = '#fb7185';
    badgeBorder = 'rgba(244, 63, 94, 0.3)';
    statusHeader = 'Application Status Notice';
    statusHeadline = `Thank you for taking the time to apply for the position of <strong>${jobTitle}</strong> at <strong>${companyName}</strong>.`;
    statusExplanation = `After careful review of all submitted credentials against the job requirements, we regret to inform you that your application was not selected to advance further for this position. We appreciate your interest in <strong>${companyName}</strong> and encourage you to apply for future openings that match your skills.`;
    iconEmoji = '📢';
  } else if (stage === 'interview') {
    badgeText = 'ADVANCED TO INTERVIEW';
    badgeBg = 'rgba(59, 130, 246, 0.15)';
    badgeColor = '#60a5fa';
    badgeBorder = 'rgba(59, 130, 246, 0.3)';
    statusHeader = 'You Have Been Selected for Interview';
    statusHeadline = `Great news! You have been selected to advance to the <strong>Interview Stage</strong> for <strong>${jobTitle}</strong> at <strong>${companyName}</strong>.`;
    statusExplanation = `The recruitment panel was impressed by your assessment performance. Please log in to your candidate portal to view your upcoming interview schedule, venue, and preparation guidelines.`;
    iconEmoji = '🎙️';
  } else if (stage === 'offer') {
    badgeText = 'OFFER EXTENDED';
    badgeBg = 'rgba(16, 185, 129, 0.15)';
    badgeColor = '#34d399';
    badgeBorder = 'rgba(16, 185, 129, 0.3)';
    statusHeader = 'Job Offer Extended';
    statusHeadline = `Congratulations! <strong>${companyName}</strong> is pleased to extend a formal job offer for the position of <strong>${jobTitle}</strong>.`;
    statusExplanation = `Please log in to your candidate portal to review your offer letter, contract details, and onboarding instructions.`;
    iconEmoji = '📜';
  } else {
    badgeText = 'STAGE ADVANCEMENT';
    badgeBg = 'rgba(129, 140, 248, 0.15)';
    badgeColor = '#a5b4fc';
    badgeBorder = 'rgba(129, 140, 248, 0.3)';
    statusHeader = `Application Status: ${stage.toUpperCase()}`;
    statusHeadline = `Your application for <strong>${jobTitle}</strong> at <strong>${companyName}</strong> has progressed to the <strong>${stage}</strong> stage.`;
    statusExplanation = `Please check your HireLink candidate dashboard for recent updates and instructions regarding your application.`;
    iconEmoji = '✨';
  }

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>HireLink Application Status Update</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #090d16;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #e2e8f0;
      -webkit-font-smoothing: antialiased;
    }
    table { border-collapse: collapse; }
    .wrapper {
      width: 100%;
      table-layout: fixed;
      background-color: #090d16;
      padding: 40px 12px;
    }
    .main-card {
      max-width: 580px;
      margin: 0 auto;
      background-color: #0f172a;
      border: 1px solid #1e293b;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);
    }
    .header-banner {
      background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #312e81 100%);
      padding: 32px 32px 28px 32px;
      border-bottom: 1px solid #312e81;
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
      font-size: 20px;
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
    .body-content { padding: 32px; }
    .status-title {
      font-size: 18px;
      font-weight: 800;
      color: #f8fafc;
      margin-top: 0;
      margin-bottom: 16px;
      line-height: 1.3;
    }
    .paragraph {
      font-size: 14px;
      line-height: 1.6;
      color: #94a3b8;
      margin-top: 0;
      margin-bottom: 20px;
    }
    .details-box {
      background-color: #020617;
      border: 1px solid #1e293b;
      border-radius: 12px;
      padding: 20px;
      margin: 24px 0;
    }
    .detail-row {
      display: flex;
      justify-content: space-between;
      padding: 8px 0;
      border-bottom: 1px solid #0f172a;
      font-size: 13px;
    }
    .detail-row:last-child { border-bottom: none; }
    .detail-label { color: #64748b; font-weight: 600; }
    .detail-value { color: #f1f5f9; font-weight: 700; text-align: right; }
    .note-box {
      background-color: rgba(99, 102, 241, 0.08);
      border-left: 3px solid #6366f1;
      border-radius: 6px;
      padding: 14px 16px;
      margin: 20px 0;
    }
    .note-title {
      font-size: 11px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #818cf8;
      margin: 0 0 6px 0;
    }
    .note-text {
      font-size: 13px;
      color: #cbd5e1;
      margin: 0;
      line-height: 1.5;
      font-style: italic;
    }
    .cta-container {
      text-align: center;
      margin: 32px 0 12px 0;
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
      margin: 0 0 6px 0;
    }
    .badge-tag {
      display: inline-block;
      background-color: ${badgeBg};
      color: ${badgeColor};
      border: 1px solid ${badgeBorder};
      font-size: 10px;
      font-weight: 800;
      padding: 4px 12px;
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
            
            <!-- Header Banner -->
            <div class="header-banner">
              <table role="presentation" width="100%">
                <tr>
                  <td>
                    <div class="logo-container">
                      <div class="logo-icon">HL</div>
                      <div>
                        <h1 class="brand-title">HireLink</h1>
                        <div class="brand-subtitle">The Palace Tech House • Candidate Portal</div>
                      </div>
                    </div>
                  </td>
                  <td align="right" valign="top">
                    <span class="badge-tag">${badgeText}</span>
                  </td>
                </tr>
              </table>
            </div>

            <!-- Body Content -->
            <div class="body-content">
              <h2 class="status-title">${iconEmoji} ${statusHeader}</h2>
              <p class="paragraph">Dear <strong>${recipientName}</strong>,</p>
              
              <p class="paragraph">${statusHeadline}</p>
              
              <p class="paragraph">${statusExplanation}</p>

              <!-- Application Summary Box -->
              <div class="details-box">
                <div class="detail-row">
                  <span class="detail-label">Position:</span>
                  <span class="detail-value">${jobTitle}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Organization:</span>
                  <span class="detail-value">${companyName}</span>
                </div>
                <div class="detail-row">
                  <span class="detail-label">Current Level / Stage:</span>
                  <span class="detail-value" style="color: ${badgeColor};">${stage.toUpperCase().replace('_', ' ')}</span>
                </div>
              </div>

              ${note ? `
              <!-- Official Note -->
              <div class="note-box">
                <div class="note-title">Official Recruitment Board Note</div>
                <p class="note-text">"${note}"</p>
              </div>
              ` : ''}

              <!-- CTA Button -->
              <div class="cta-container">
                <a href="${normalizedActionUrl}" class="btn-primary" target="_blank">
                  Access Candidate Portal
                </a>
              </div>
            </div>

            <!-- Corporate Footer -->
            <div class="footer">
              <p class="footer-text">
                <strong>HireLink Recruitment Platform</strong><br>
                Powered by The Palace Tech House
              </p>
              <p class="footer-text" style="font-size: 10px; color: #475569;">
                This notification was generated automatically for ${recipientEmail}. Please do not reply directly to this message.
              </p>
              <p class="footer-text" style="font-size: 10px; color: #334155; margin: 0;">
                © ${new Date().getFullYear()} HireLink. All rights reserved.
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

export interface CoordinatorDirectorEmailParams {
  recipientEmail: string;
  recipientName?: string;
  subject: string;
  message: string;
  senderRole?: string;
  senderName?: string;
  institutionName?: string;
  actionUrl?: string;
}

/**
 * Generates an ultra-clear, mobile-responsive HTML email template for Coordinator/Director outreach.
 */
export interface AppealDecisionEmailParams {
  recipientEmail: string;
  recipientName: string;
  jobTitle: string;
  companyName: string;
  decision: 'approved' | 'denied' | 'rejected';
  reason?: string;
  adminNotes?: string;
  actionUrl?: string;
  reviewerRole?: string;
}

/**
 * Generates an official, high-contrast HTML email notification for candidate appeal decisions (Approved vs Denied).
 */
export function generateAppealDecisionEmailHtml(params: AppealDecisionEmailParams): string {
  const {
    recipientEmail,
    recipientName = 'Candidate',
    jobTitle = 'Position Assessment',
    companyName = 'HireLink Partner',
    decision,
    reason = 'Your appeal claim has been reviewed by the authorization board.',
    adminNotes = '',
    actionUrl,
    reviewerRole = 'Directorate & Security Board'
  } = params;

  const normalizedActionUrl = normalizeActionUrl(actionUrl);

  const isApproved = decision === 'approved';
  const badgeColor = isApproved ? '#10b981' : '#f43f5e';
  const badgeBg = isApproved ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)';
  const badgeBorder = isApproved ? '#059669' : '#e11d48';
  const titleText = isApproved ? 'Appeal Claim Approved • Test Access Restored' : 'Appeal Claim Denied';

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>HireLink • ${titleText}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #090d16;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #e2e8f0;
      -webkit-font-smoothing: antialiased;
    }
    table { border-collapse: collapse; }
    .wrapper {
      width: 100%;
      table-layout: fixed;
      background-color: #090d16;
      padding: 40px 12px;
    }
    .main-card {
      max-width: 600px;
      margin: 0 auto;
      background-color: #0f172a;
      border: 1px solid #1e293b;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 20px 25px -5px rgba(0, 0, 0, 0.5);
    }
    .header-banner {
      background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #312e81 100%);
      padding: 32px 32px 28px 32px;
      border-bottom: 1px solid #312e81;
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
      font-size: 20px;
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
    .body-content { padding: 32px; }
    .status-badge {
      display: inline-block;
      padding: 6px 14px;
      border-radius: 9999px;
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: ${badgeColor};
      background-color: ${badgeBg};
      border: 1px solid ${badgeBorder};
      margin-bottom: 16px;
    }
    .greeting {
      font-size: 17px;
      font-weight: 700;
      color: #f8fafc;
      margin-top: 0;
      margin-bottom: 14px;
    }
    .paragraph {
      font-size: 14px;
      line-height: 1.6;
      color: #94a3b8;
      margin-top: 0;
      margin-bottom: 20px;
    }
    .info-card {
      background-color: #090d16;
      border: 1px solid #1e293b;
      border-radius: 12px;
      padding: 20px;
      margin: 20px 0;
    }
    .info-row {
      margin-bottom: 10px;
      font-size: 13px;
      color: #cbd5e1;
    }
    .info-label {
      font-weight: 700;
      color: #818cf8;
      display: inline-block;
      min-width: 130px;
    }
    .notice-box {
      background-color: ${isApproved ? 'rgba(16, 185, 129, 0.08)' : 'rgba(244, 63, 94, 0.08)'};
      border-left: 4px solid ${badgeColor};
      border-radius: 8px;
      padding: 16px;
      margin: 20px 0;
      font-size: 13px;
      line-height: 1.6;
      color: ${isApproved ? '#6ee7b7' : '#fda4af'};
    }
    .cta-container {
      text-align: center;
      margin: 32px 0 20px 0;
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
    .footer {
      background-color: #090d16;
      padding: 24px 32px;
      border-top: 1px solid #1e293b;
      text-align: center;
    }
    .footer-text {
      font-size: 11px;
      color: #64748b;
      line-height: 1.5;
      margin: 0 0 8px 0;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
      <tr>
        <td align="center">
          <div class="main-card">
            
            <div class="header-banner">
              <table role="presentation" width="100%" cellspacing="0" cellpadding="0">
                <tr>
                  <td>
                    <div class="logo-container">
                      <div class="logo-icon">HL</div>
                      <div>
                        <h1 class="brand-title">HireLink</h1>
                        <div class="brand-subtitle">Appeal & Security Directorate</div>
                      </div>
                    </div>
                  </td>
                  <td align="right" valign="top">
                    <span class="status-badge">${isApproved ? 'APPROVED' : 'DENIED'}</span>
                  </td>
                </tr>
              </table>
            </div>

            <div class="body-content">
              <h3 class="greeting">Dear ${recipientName},</h3>
              <p class="paragraph">
                This is an official notice regarding the appeal claim submitted for your application to <strong>${jobTitle}</strong> at <strong>${companyName}</strong>.
              </p>

              <div class="info-card">
                <div class="info-row"><span class="info-label">Position:</span> <strong>${jobTitle}</strong></div>
                <div class="info-row"><span class="info-label">Organization:</span> <strong>${companyName}</strong></div>
                <div class="info-row"><span class="info-label">Appeal Status:</span> <strong style="color: ${badgeColor};">${isApproved ? 'Approved & Authorized' : 'Denied / Disallowed'}</strong></div>
                <div class="info-row"><span class="info-label">Reviewing Body:</span> <span>${reviewerRole}</span></div>
                ${adminNotes ? `<div class="info-row"><span class="info-label">Official Notes:</span> <span style="font-style: italic;">${adminNotes}</span></div>` : ''}
              </div>

              ${isApproved ? `
                <div class="notice-box">
                  <strong>✓ Test Access Unlocked:</strong> Your security flag has been cleared and you are authorized to take/retake your examination. 
                  <br><br>
                  <em>⚠️ Important Rule:</em> This authorization is valid for this attempt. If you trigger security flags again during testing, this approval will automatically expire and a new appeal review will be mandatory.
                </div>

                <div class="cta-container">
                  <a href="${normalizedActionUrl}" class="btn-primary" target="_blank">
                    Log In to Take Your Assessment Now
                  </a>
                </div>
              ` : `
                <div class="notice-box">
                  <strong>⛔ Appeal Denied:</strong> After reviewing the telemetry logs, evidentiary snapshots, and submitted statement, the review committee has affirmed the security flag. Test access remains restricted for this vacancy.
                </div>

                <div class="cta-container">
                  <a href="${normalizedActionUrl}" class="btn-primary" target="_blank">
                    View Application Status
                  </a>
                </div>
              `}

              <p class="paragraph" style="font-size: 12px; color: #64748b; margin-top: 24px;">
                If you have questions regarding this decision, please reach out through the in-app message terminal in your candidate dashboard.
              </p>
            </div>

            <div class="footer">
              <p class="footer-text">
                <strong style="color: #f8fafc;">HireLink Examination & Proctoring Security System</strong><br>
                Official notification dispatched to ${recipientEmail} via ndangira.rw
              </p>
              <p class="footer-text" style="font-size: 10px; color: #64748b; margin: 0;">
                © ${new Date().getFullYear()} HireLink. All rights reserved.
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

export interface CoordinatorDirectorEmailParams {
  recipientEmail: string;
  recipientName?: string;
  subject: string;
  message: string;
  senderRole?: string;
  senderName?: string;
  institutionName?: string;
  actionUrl?: string;
}

/**
 * Generates an official, corporate HTML email template for Coordinator-to-Director communication.
 */
export function generateCoordinatorDirectorEmailHtml(params: CoordinatorDirectorEmailParams): string {
  const {
    recipientEmail,
    recipientName = 'Institutional Director',
    subject,
    message,
    senderRole = 'Central Coordinator',
    senderName = 'HireLink Coordinator',
    institutionName = '',
    actionUrl
  } = params;

  const normalizedActionUrl = normalizeActionUrl(actionUrl);

  // Format linebreaks in message safely
  const formattedMessage = message
    .split('\n')
    .map(line => line.trim())
    .filter(line => line.length > 0)
    .map(line => `<p style="margin: 0 0 14px 0; font-size: 15px; line-height: 1.65; color: #1e293b;">${line}</p>`)
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>HireLink • ${subject}</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #f1f5f9;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #0f172a;
      -webkit-font-smoothing: antialiased;
    }
    table { border-collapse: collapse; }
    .wrapper {
      width: 100%;
      table-layout: fixed;
      background-color: #f1f5f9;
      padding: 32px 12px;
    }
    .main-card {
      max-width: 600px;
      margin: 0 auto;
      background-color: #ffffff;
      border: 1px solid #cbd5e1;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.08);
    }
    .header-banner {
      background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 100%);
      padding: 28px 28px 24px 28px;
    }
    .logo-container {
      display: flex;
      align-items: center;
      gap: 12px;
    }
    .logo-icon {
      width: 40px;
      height: 40px;
      background: linear-gradient(135deg, #2563eb 0%, #4f46e5 100%);
      border-radius: 10px;
      display: inline-block;
      text-align: center;
      line-height: 40px;
      color: #ffffff;
      font-weight: 900;
      font-size: 18px;
      box-shadow: 0 4px 10px rgba(37, 99, 235, 0.3);
    }
    .brand-title {
      color: #ffffff;
      font-size: 19px;
      font-weight: 900;
      margin: 0;
      line-height: 1.2;
    }
    .brand-subtitle {
      color: #93c5fd;
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 1px;
      margin-top: 2px;
    }
    .badge-tag {
      display: inline-block;
      background-color: rgba(255, 255, 255, 0.15);
      color: #ffffff;
      border: 1px solid rgba(255, 255, 255, 0.25);
      font-size: 10px;
      font-weight: 800;
      padding: 4px 12px;
      border-radius: 20px;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }
    .body-content { padding: 32px 28px; }
    .subject-box {
      background-color: #f8fafc;
      border-left: 4px solid #2563eb;
      border-radius: 8px;
      padding: 14px 18px;
      margin-bottom: 24px;
    }
    .subject-label {
      font-size: 10px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 1px;
      color: #64748b;
      margin: 0 0 4px 0;
    }
    .subject-title {
      font-size: 16px;
      font-weight: 800;
      color: #0f172a;
      margin: 0;
    }
    .greeting {
      font-size: 16px;
      font-weight: 700;
      color: #0f172a;
      margin-top: 0;
      margin-bottom: 16px;
    }
    .message-container {
      margin: 20px 0 28px 0;
    }
    .signature-box {
      border-top: 1px solid #e2e8f0;
      padding-top: 20px;
      margin-top: 28px;
    }
    .signature-name {
      font-size: 14px;
      font-weight: 800;
      color: #0f172a;
      margin: 0;
    }
    .signature-title {
      font-size: 12px;
      color: #64748b;
      margin: 2px 0 0 0;
    }
    .cta-container {
      text-align: center;
      margin: 28px 0 12px 0;
    }
    .btn-primary {
      display: inline-block;
      background-color: #2563eb;
      color: #ffffff !important;
      text-decoration: none;
      font-weight: 800;
      font-size: 14px;
      padding: 12px 28px;
      border-radius: 10px;
      letter-spacing: 0.3px;
      box-shadow: 0 4px 12px rgba(37, 99, 235, 0.3);
    }
    .footer {
      background-color: #0f172a;
      padding: 24px 28px;
      text-align: center;
      color: #94a3b8;
    }
    .footer-text {
      font-size: 11px;
      color: #94a3b8;
      line-height: 1.6;
      margin: 0 0 6px 0;
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <table role="presentation" width="100%">
      <tr>
        <td align="center">
          <div class="main-card">
            
            <!-- Header Banner -->
            <div class="header-banner">
              <table role="presentation" width="100%">
                <tr>
                  <td>
                    <div class="logo-container">
                      <div class="logo-icon">HL</div>
                      <div>
                        <h1 class="brand-title">HireLink</h1>
                        <div class="brand-subtitle">Central Coordination Hub</div>
                      </div>
                    </div>
                  </td>
                  <td align="right" valign="top">
                    <span class="badge-tag">${senderRole.toUpperCase()}</span>
                  </td>
                </tr>
              </table>
            </div>

            <!-- Body Content -->
            <div class="body-content">
              
              <!-- Subject Header Box -->
              <div class="subject-box">
                <div class="subject-label">Official Communication</div>
                <h2 class="subject-title">${subject}</h2>
              </div>

              <h3 class="greeting">Dear ${recipientName}${institutionName ? ` (${institutionName})` : ''},</h3>
              
              <div class="message-container">
                ${formattedMessage}
              </div>

              <!-- CTA Button -->
              <div class="cta-container">
                <a href="${normalizedActionUrl}" class="btn-primary" target="_blank">
                  Open HireLink Dashboard
                </a>
              </div>

              <!-- Signature Box -->
              <div class="signature-box">
                <p class="signature-name">${senderName}</p>
                <p class="signature-title">${senderRole} • HireLink Administration</p>
                <p class="signature-title" style="font-[10px]; color: #94a3b8; margin-top: 4px;">
                  Direct Email: support@ndangira.rw
                </p>
              </div>
            </div>

            <!-- Corporate Footer -->
            <div class="footer">
              <p class="footer-text">
                <strong style="color: #f8fafc;">HireLink Recruitment & Institutional Platform</strong><br>
                Official communication sent to ${recipientEmail} via ndangira.rw
              </p>
              <p class="footer-text" style="font-size: 10px; color: #64748b; margin: 0;">
                © ${new Date().getFullYear()} HireLink. All rights reserved.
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

// ============================================================================
// PERIODICAL MARKETING & ENGAGEMENT EMAIL TEMPLATES (WORLD-CLASS STANDARDS)
// ============================================================================

export interface MarketingVacancySummary {
  id: string;
  title: string;
  companyName: string;
  requiredCertificate?: string;
  employmentType?: string;
  deadline?: string;
  shareUrl?: string;
  category?: string;
}

export interface ApplicantMarketingEmailParams {
  recipientEmail: string;
  recipientName: string;
  vacancies: MarketingVacancySummary[];
  appUrl: string;
  profileComplete?: boolean;
  unsubscribeUrl?: string;
}

export interface RecruiterMarketingEmailParams {
  recipientEmail: string;
  recipientName: string;
  companyName: string;
  activeVacanciesCount?: number;
  totalCandidatePool?: number;
  appUrl: string;
  supportEmail?: string;
  unsubscribeUrl?: string;
}

export interface DirectorMarketingEmailParams {
  recipientEmail: string;
  directorName: string;
  institutionName: string;
  activeVacanciesCount?: number;
  appUrl: string;
  supportEmail?: string;
  unsubscribeUrl?: string;
}

/**
 * World-Class Periodical Marketing Email for Applicants / Job Seekers
 * Modeled after Indeed & LinkedIn Job Alerts:
 * - Highlights recommended/open vacancies
 * - Prompts to revisit HireLink and keep profile 100% complete
 * - Encourages sharing vacancies with fellow applicants
 */
export function generateApplicantMarketingEmailHtml(params: ApplicantMarketingEmailParams): string {
  const {
    recipientEmail,
    recipientName = 'Candidate',
    vacancies = [],
    appUrl,
    profileComplete = false,
    unsubscribeUrl
  } = params;

  const targetAppUrl = normalizeActionUrl(appUrl);
  const targetUnsubscribeUrl = normalizeActionUrl(unsubscribeUrl || `${targetAppUrl}/?notifications=manage`);
  const currentYear = new Date().getFullYear();
  const firstName = recipientName.split(' ')[0] || 'there';

  const vacanciesHtml = vacancies.length > 0
    ? vacancies.slice(0, 4).map(v => {
        const rawShare = v.shareUrl || `${targetAppUrl}/?id=${encodeURIComponent(v.id)}`;
        const shareLink = normalizeActionUrl(rawShare);
        const reqCert = v.requiredCertificate && v.requiredCertificate !== 'None' && v.requiredCertificate !== 'None / No Certificate Required'
          ? v.requiredCertificate
          : 'Open Qualification (No Degree Required)';

        return `
          <!-- Vacancy Card -->
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 14px; background-color: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; overflow: hidden; box-shadow: 0 1px 3px rgba(0,0,0,0.05);">
            <tr>
              <td style="padding: 18px 20px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td valign="top">
                      <div style="display: inline-block; padding: 3px 8px; background-color: #eef2ff; color: #4338ca; border-radius: 6px; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.5px; margin-bottom: 8px;">
                        ${v.employmentType || 'Contract Position'}
                      </div>
                      <h4 style="margin: 0 0 6px 0; font-size: 16px; font-weight: 800; color: #0f172a; line-height: 1.3;">
                        <a href="${shareLink}" target="_blank" style="color: #1e293b; text-decoration: none;">
                          ${v.title}
                        </a>
                      </h4>
                      <p style="margin: 0 0 8px 0; font-size: 13px; color: #64748b; font-weight: 600;">
                        🏛️ ${v.companyName}
                      </p>
                      <div style="font-size: 12px; color: #475569; margin-bottom: 12px;">
                        <strong style="color: #334155;">Requirement:</strong> ${reqCert}
                      </div>
                      ${v.deadline ? `
                        <div style="font-size: 11px; color: #d97706; font-weight: 700; margin-bottom: 12px;">
                          ⏳ Deadline: ${new Date(v.deadline).toLocaleDateString()}
                        </div>
                      ` : ''}
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                        <tr>
                          <td align="left">
                            <a href="${shareLink}" target="_blank" style="display: inline-block; padding: 9px 18px; background-color: #2563eb; color: #ffffff; font-size: 12px; font-weight: 800; text-decoration: none; border-radius: 8px; text-align: center; box-shadow: 0 2px 4px rgba(37,99,235,0.2);">
                              View Vacancy & Apply →
                            </a>
                          </td>
                        </tr>
                      </table>
                    </td>
                  </tr>
                </table>
              </td>
            </tr>
          </table>
        `;
      }).join('')
    : `
      <div style="padding: 24px; text-align: center; background-color: #f8fafc; border: 1px dashed #cbd5e1; border-radius: 12px; margin-bottom: 16px;">
        <p style="margin: 0 0 8px 0; font-size: 14px; font-weight: 700; color: #334155;">New vacancies are being prepared by verified institutions.</p>
        <p style="margin: 0; font-size: 12px; color: #64748b;">Sign in to your candidate dashboard to keep your national ID and qualifications up to date.</p>
      </div>
    `;

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>HireLink Career Digest • Recommended Vacancies</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #f1f5f9;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #1e293b;
      -webkit-font-smoothing: antialiased;
    }
    table { border-collapse: collapse; }
    .wrapper {
      width: 100%;
      table-layout: fixed;
      background-color: #f1f5f9;
      padding: 32px 12px;
    }
    .main-card {
      max-width: 580px;
      margin: 0 auto;
      background-color: #ffffff;
      border: 1px solid #e2e8f0;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 10px 25px -5px rgba(0, 0, 0, 0.05);
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <!-- Preheader preview text for email clients -->
    <div style="display: none; font-size: 1px; color: #f1f5f9; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden;">
      Discover newly posted vacancies matching your background on HireLink. Complete your profile and apply with proctored psychometric assessments.
    </div>

    <table role="presentation" width="100%">
      <tr>
        <td align="center">
          <div class="main-card">
            
            <!-- Header Brand Banner -->
            <div style="background: linear-gradient(135deg, #1e1b4b 0%, #312e81 60%, #4338ca 100%); padding: 30px 28px 26px 28px; border-bottom: 1px solid #4338ca;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding-right: 12px;" valign="middle">
                          <div style="width: 40px; height: 40px; background: linear-gradient(135deg, #3b82f6 0%, #6366f1 100%); border-radius: 10px; text-align: center; line-height: 40px; color: #ffffff; font-weight: 900; font-size: 19px; box-shadow: 0 4px 12px rgba(59, 130, 246, 0.4);">
                            HL
                          </div>
                        </td>
                        <td valign="middle">
                          <h1 style="color: #ffffff; font-size: 20px; font-weight: 900; margin: 0; line-height: 1.2; letter-spacing: -0.5px;">
                            HireLink
                          </h1>
                          <div style="color: #a5b4fc; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.2px; margin-top: 2px;">
                            Career Digest & Job Alerts
                          </div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display: inline-block; padding: 4px 10px; background-color: rgba(255, 255, 255, 0.15); border: 1px solid rgba(255, 255, 255, 0.3); border-radius: 20px; color: #ffffff; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px;">
                      Active Opportunities
                    </span>
                  </td>
                </tr>
              </table>
            </div>

            <!-- Body Area -->
            <div style="padding: 28px;">
              
              <!-- Greeting & Hero Message -->
              <h2 style="font-size: 20px; font-weight: 900; color: #0f172a; margin: 0 0 8px 0; line-height: 1.3;">
                Hello ${firstName}, new opportunities are waiting for you!
              </h2>
              <p style="font-size: 14px; color: #475569; line-height: 1.6; margin: 0 0 22px 0;">
                Accredited institutions and employers across the HireLink network have recently published vacancies. Take a moment to review the latest openings below and apply while positions remain open.
              </p>

              <!-- Featured Vacancies List Header -->
              <div style="padding-bottom: 12px; border-bottom: 2px solid #f1f5f9; margin-bottom: 16px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td>
                      <span style="font-size: 12px; font-weight: 800; color: #0f172a; text-transform: uppercase; letter-spacing: 0.8px;">
                        📌 Featured Open Vacancies (${vacancies.length})
                      </span>
                    </td>
                    <td align="right">
                      <a href="${targetAppUrl}" target="_blank" style="font-size: 12px; font-weight: 700; color: #2563eb; text-decoration: none;">
                        Browse All →
                      </a>
                    </td>
                  </tr>
                </table>
              </div>

              <!-- Vacancies Cards Container -->
              ${vacanciesHtml}

              <!-- Profile Completion / Pro-tip Callout -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-top: 18px; margin-bottom: 24px; background: linear-gradient(135deg, #f0fdf4 0%, #ecfdf5 100%); border: 1px solid #86efac; border-radius: 12px;">
                <tr>
                  <td style="padding: 18px 20px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td valign="top" style="padding-right: 12px; width: 28px;">
                          <div style="font-size: 20px;">🛡️</div>
                        </td>
                        <td valign="top">
                          <h4 style="margin: 0 0 4px 0; font-size: 13px; font-weight: 800; color: #166534; text-transform: uppercase; letter-spacing: 0.5px;">
                            ${profileComplete ? '✓ Verified Candidate Profile Active' : '⚡ Complete Your Profile (100%) to Unlock Applications'}
                          </h4>
                          <p style="margin: 0 0 10px 0; font-size: 12px; color: #15803d; line-height: 1.5;">
                            ${profileComplete 
                              ? 'Your candidate profile is complete and ready. When you apply, you will immediately proceed to the proctored psychometric assessment.'
                              : 'Institutional hiring policy requires your National ID, Passport Photo, and Credentials to be complete before applying. Completed profiles get priority screening.'
                            }
                          </p>
                          <a href="${targetAppUrl}" target="_blank" style="font-size: 12px; font-weight: 800; color: #166534; text-decoration: underline;">
                            ${profileComplete ? 'Review Your Saved Profile →' : 'Update & Complete Profile Now →'}
                          </a>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Main Primary CTA Button -->
              <div style="text-align: center; margin: 26px 0 20px 0;">
                <a href="${targetAppUrl}" target="_blank" style="display: inline-block; padding: 14px 32px; background: linear-gradient(135deg, #2563eb 0%, #1d4ed8 100%); color: #ffffff; font-size: 14px; font-weight: 800; text-decoration: none; border-radius: 12px; box-shadow: 0 4px 14px rgba(37,99,235,0.35); text-transform: uppercase; letter-spacing: 0.5px;">
                  Explore All Open Vacancies on HireLink
                </a>
              </div>

              <!-- Share with Colleagues Box -->
              <div style="padding: 16px; background-color: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; text-align: center; margin-bottom: 12px;">
                <p style="margin: 0 0 6px 0; font-size: 12px; font-weight: 700; color: #334155;">
                  🤝 Know colleagues or classmates searching for a job?
                </p>
                <p style="margin: 0; font-size: 11px; color: #64748b; line-height: 1.5;">
                  Feel free to share these vacancies with friends. HireLink offers a 100% merit-based recruitment platform open to all qualified applicants.
                </p>
              </div>

            </div>

            <!-- Professional Footer (Like LinkedIn / Indeed) -->
            <div style="padding: 24px 28px; background-color: #0f172a; border-top: 1px solid #1e293b; text-align: center;">
              <p style="font-size: 11px; color: #94a3b8; line-height: 1.6; margin: 0 0 10px 0;">
                <strong style="color: #f8fafc;">HireLink Recruitment & Institutional Network</strong><br>
                Official career alert dispatched to <span style="color: #cbd5e1;">${recipientEmail}</span><br>
                 Kigali, Rwanda • Supported by The Palace Tech House
              </p>
              <div style="font-size: 10px; color: #64748b; line-height: 1.6; margin: 0 0 8px 0;">
                Need help or have questions? Contact us at <a href="mailto:support@ndangira.rw" style="color: #818cf8; text-decoration: none;">support@ndangira.rw</a>
              </div>
              <p style="font-size: 10px; color: #475569; margin: 0;">
                © ${currentYear} HireLink Platform. All rights reserved. • 
                <a href="${targetUnsubscribeUrl}" target="_blank" style="color: #64748b; text-decoration: underline;">Notification Preferences</a>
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

/**
 * World-Class Periodical Marketing Email for Recruiters / HR Managers
 * Modeled after LinkedIn Recruiter & Indeed for Employers:
 * - Highlights pre-screened talent pipeline ready for hire
 * - Encourages posting more vacancies as needed
 * - Highlights dedicated support & consultation line
 */
export function generateRecruiterMarketingEmailHtml(params: RecruiterMarketingEmailParams): string {
  const {
    recipientEmail,
    recipientName = 'Recruiter',
    companyName = 'Your Institution',
    activeVacanciesCount = 0,
    totalCandidatePool = 500,
    appUrl,
    supportEmail = 'support@ndangira.rw',
    unsubscribeUrl
  } = params;

  const targetAppUrl = normalizeActionUrl(appUrl);
  const targetUnsubscribeUrl = normalizeActionUrl(unsubscribeUrl || `${targetAppUrl}/?notifications=manage`);

  const currentYear = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>HireLink for Employers • Accelerate Your Hiring</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #0b0f19;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #e2e8f0;
      -webkit-font-smoothing: antialiased;
    }
    table { border-collapse: collapse; }
    .wrapper {
      width: 100%;
      table-layout: fixed;
      background-color: #0b0f19;
      padding: 32px 12px;
    }
    .main-card {
      max-width: 580px;
      margin: 0 auto;
      background-color: #111827;
      border: 1px solid #1f2937;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 15px 35px -5px rgba(0, 0, 0, 0.6);
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <!-- Preheader text -->
    <div style="display: none; font-size: 1px; color: #0b0f19; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden;">
      Accelerate your hiring at ${companyName}. Access pre-vetted candidates with proctored psychometric assessments and dedicated institutional support.
    </div>

    <table role="presentation" width="100%">
      <tr>
        <td align="center">
          <div class="main-card">
            
            <!-- Header Brand Banner -->
            <div style="background: linear-gradient(135deg, #111827 0%, #1e1b4b 50%, #312e81 100%); padding: 30px 28px 26px 28px; border-bottom: 1px solid #312e81;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding-right: 12px;" valign="middle">
                          <div style="width: 40px; height: 40px; background: linear-gradient(135deg, #4f46e5 0%, #06b6d4 100%); border-radius: 10px; text-align: center; line-height: 40px; color: #ffffff; font-weight: 900; font-size: 19px; box-shadow: 0 4px 12px rgba(79, 70, 229, 0.4);">
                            HL
                          </div>
                        </td>
                        <td valign="middle">
                          <h1 style="color: #ffffff; font-size: 20px; font-weight: 900; margin: 0; line-height: 1.2; letter-spacing: -0.5px;">
                            HireLink
                          </h1>
                          <div style="color: #38bdf8; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; margin-top: 2px;">
                            Talent Acquisition & Recruiter Pulse
                          </div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display: inline-block; padding: 4px 10px; background-color: rgba(56, 189, 248, 0.15); border: 1px solid rgba(56, 189, 248, 0.3); border-radius: 20px; color: #38bdf8; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px;">
                      Recruiter Partner
                    </span>
                  </td>
                </tr>
              </table>
            </div>

            <!-- Body Area -->
            <div style="padding: 28px;">
              
              <!-- Greeting & Value Proposition -->
              <h2 style="font-size: 20px; font-weight: 900; color: #f8fafc; margin: 0 0 8px 0; line-height: 1.3;">
                Dear ${recipientName} & Hiring Team at ${companyName},
              </h2>
              <p style="font-size: 14px; color: #94a3b8; line-height: 1.6; margin: 0 0 22px 0;">
                As the hiring season progresses, our certified candidate talent pool continues to expand with qualified professionals ready to contribute to your institution's growth.
              </p>

              <!-- Stat & Value Proposition Cards (Like LinkedIn Recruiter) -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom: 22px;">
                <tr>
                  <td width="33.3%" style="padding-right: 6px;" valign="top">
                    <div style="background-color: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 14px 12px; text-align: center;">
                      <div style="font-size: 22px; font-weight: 900; color: #38bdf8; margin-bottom: 2px;">
                        ${totalCandidatePool}+
                      </div>
                      <div style="font-size: 10px; color: #94a3b8; font-weight: 700; text-transform: uppercase;">
                        Active Talent Pool
                      </div>
                    </div>
                  </td>
                  <td width="33.3%" style="padding: 0 3px;" valign="top">
                    <div style="background-color: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 14px 12px; text-align: center;">
                      <div style="font-size: 22px; font-weight: 900; color: #10b981; margin-bottom: 2px;">
                        100%
                      </div>
                      <div style="font-size: 10px; color: #94a3b8; font-weight: 700; text-transform: uppercase;">
                        Proctored Tested
                      </div>
                    </div>
                  </td>
                  <td width="33.3%" style="padding-left: 6px;" valign="top">
                    <div style="background-color: #1e293b; border: 1px solid #334155; border-radius: 12px; padding: 14px 12px; text-align: center;">
                      <div style="font-size: 22px; font-weight: 900; color: #f59e0b; margin-bottom: 2px;">
                        ${activeVacanciesCount}
                      </div>
                      <div style="font-size: 10px; color: #94a3b8; font-weight: 700; text-transform: uppercase;">
                        Your Live Vacancies
                      </div>
                    </div>
                  </td>
                </tr>
              </table>

              <!-- Main Encouragement Section: Post More Vacancies -->
              <div style="background-color: #1e293b; border: 1px solid #334155; border-radius: 14px; padding: 20px; margin-bottom: 22px;">
                <h3 style="margin: 0 0 8px 0; font-size: 16px; font-weight: 800; color: #f8fafc;">
                  🚀 Have New Vacancies to Fill?
                </h3>
                <p style="margin: 0 0 14px 0; font-size: 13px; color: #cbd5e1; line-height: 1.6;">
                  Whether you are seeking permanent staff, contractual specialists, or academic instructors, posting your openings on HireLink allows you to:
                </p>
                <ul style="margin: 0 0 16px 0; padding-left: 20px; font-size: 12px; color: #94a3b8; line-height: 1.8;">
                  <li>Filter out unqualified applicants before they reach your desk</li>
                  <li>Review standardized psychometric assessment scores and anti-cheat proctoring logs</li>
                  <li>Generate complete candidate dossiers in one-click ZIP exports</li>
                  <li>Ensure 100% merit-based transparency for your leadership</li>
                </ul>
                <div style="text-align: center;">
                  <a href="${targetAppUrl}" target="_blank" style="display: inline-block; padding: 12px 28px; background: linear-gradient(135deg, #0ea5e9 0%, #2563eb 100%); color: #ffffff; font-size: 13px; font-weight: 800; text-decoration: none; border-radius: 10px; text-transform: uppercase; letter-spacing: 0.5px; box-shadow: 0 4px 12px rgba(14,165,233,0.3);">
                    + Post a New Vacancy (2 Minutes)
                  </a>
                </div>
              </div>

              <!-- Dedicated Support Callout Box -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, rgba(49,46,129,0.5) 0%, rgba(30,27,75,0.7) 100%); border: 1px solid #4338ca; border-radius: 14px; margin-bottom: 22px;">
                <tr>
                  <td style="padding: 18px 20px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td valign="top" style="padding-right: 14px; width: 32px;">
                          <div style="font-size: 24px;">🤝</div>
                        </td>
                        <td valign="top">
                          <h4 style="margin: 0 0 6px 0; font-size: 14px; font-weight: 800; color: #a5b4fc;">
                            Need Any Support or Custom Recruitment Assistance?
                          </h4>
                          <p style="margin: 0 0 10px 0; font-size: 12px; color: #c7d2fe; line-height: 1.6;">
                            Our Dedicated Recruitment Support Team is available to assist you. If you need help with:
                          </p>
                          <ul style="margin: 0 0 12px 0; padding-left: 18px; font-size: 11px; color: #c7d2fe; line-height: 1.6;">
                            <li>Designing custom examination questions or assessment benchmarks</li>
                            <li>Expediting candidate screening for urgent positions</li>
                            <li>Assisting with institution profile verification and branding</li>
                          </ul>
                          <p style="margin: 0; font-size: 12px; font-weight: 700; color: #e0e7ff;">
                            Direct Support Line: <a href="mailto:${supportEmail}" style="color: #38bdf8; text-decoration: underline;">${supportEmail}</a>
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Secondary Action Buttons -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td align="center">
                    <a href="mailto:${supportEmail}?subject=HireLink%20Recruitment%20Support%20Request%20-%20${encodeURIComponent(companyName)}" style="display: inline-block; padding: 10px 20px; background-color: transparent; border: 1px solid #475569; color: #cbd5e1; font-size: 12px; font-weight: 700; text-decoration: none; border-radius: 8px; margin-right: 8px;">
                      Email Dedicated Support
                    </a>
                    <a href="${targetAppUrl}" target="_blank" style="display: inline-block; padding: 10px 20px; background-color: #1e293b; border: 1px solid #334155; color: #ffffff; font-size: 12px; font-weight: 700; text-decoration: none; border-radius: 8px;">
                      Open Recruiter Dashboard →
                    </a>
                  </td>
                </tr>
              </table>

            </div>

            <!-- Professional Corporate Footer -->
            <div style="padding: 24px 28px; background-color: #0b0f19; border-top: 1px solid #1f2937; text-align: center;">
              <p style="font-size: 11px; color: #64748b; line-height: 1.6; margin: 0 0 10px 0;">
                <strong style="color: #94a3b8;">HireLink for Employers & Recruitment Teams</strong><br>
                Official update sent to <span style="color: #cbd5e1;">${recipientEmail}</span> for ${companyName}<br>
                Kigali, Rwanda • Developed by The Palace, Inc.
              </p>
              <div style="font-size: 10px; color: #64748b; margin: 0 0 6px 0;">
                Direct inquiries: <a href="mailto:${supportEmail}" style="color: #38bdf8; text-decoration: none;">${supportEmail}</a>
              </div>
              <p style="font-size: 10px; color: #475569; margin: 0;">
                © ${currentYear} HireLink. All rights reserved. • 
                <a href="${targetUnsubscribeUrl}" target="_blank" style="color: #475569; text-decoration: underline;">Employer Preferences</a>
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

/**
 * World-Class Periodical Marketing Email for Institutional Directors
 * Executive Leadership Briefing:
 * - Strategic staffing and talent pipeline oversight
 * - Encouraging publication of upcoming institutional vacancies
 * - Direct institutional executive support channel
 */
export function generateDirectorMarketingEmailHtml(params: DirectorMarketingEmailParams): string {
  const {
    recipientEmail,
    directorName = 'Director',
    institutionName = 'Your Institution',
    activeVacanciesCount = 0,
    appUrl,
    supportEmail = 'support@ndangira.rw',
    unsubscribeUrl
  } = params;

  const targetAppUrl = normalizeActionUrl(appUrl);
  const targetUnsubscribeUrl = normalizeActionUrl(unsubscribeUrl || `${targetAppUrl}/?notifications=manage`);

  const currentYear = new Date().getFullYear();

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>HireLink Directorate • Executive Briefing</title>
  <style>
    body {
      margin: 0;
      padding: 0;
      background-color: #080d1a;
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #e2e8f0;
      -webkit-font-smoothing: antialiased;
    }
    table { border-collapse: collapse; }
    .wrapper {
      width: 100%;
      table-layout: fixed;
      background-color: #080d1a;
      padding: 32px 12px;
    }
    .main-card {
      max-width: 580px;
      margin: 0 auto;
      background-color: #0f172a;
      border: 1px solid #1e293b;
      border-radius: 16px;
      overflow: hidden;
      box-shadow: 0 20px 35px -5px rgba(0, 0, 0, 0.7);
    }
  </style>
</head>
<body>
  <div class="wrapper">
    <!-- Preheader text -->
    <div style="display: none; font-size: 1px; color: #080d1a; line-height: 1px; max-height: 0px; max-width: 0px; opacity: 0; overflow: hidden;">
      Executive Briefing for Director ${directorName} at ${institutionName}. Institutional hiring pipeline, vacancy publication, and executive support.
    </div>

    <table role="presentation" width="100%">
      <tr>
        <td align="center">
          <div class="main-card">
            
            <!-- Executive Header Banner -->
            <div style="background: linear-gradient(135deg, #090d16 0%, #1e1b4b 60%, #312e81 100%); padding: 32px 28px 28px 28px; border-bottom: 1px solid #4338ca;">
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                <tr>
                  <td>
                    <table role="presentation" cellpadding="0" cellspacing="0">
                      <tr>
                        <td style="padding-right: 12px;" valign="middle">
                          <div style="width: 42px; height: 42px; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); border-radius: 10px; text-align: center; line-height: 42px; color: #ffffff; font-weight: 900; font-size: 20px; box-shadow: 0 4px 12px rgba(245, 158, 11, 0.35);">
                            HL
                          </div>
                        </td>
                        <td valign="middle">
                          <h1 style="color: #ffffff; font-size: 20px; font-weight: 900; margin: 0; line-height: 1.2; letter-spacing: -0.5px;">
                            HireLink
                          </h1>
                          <div style="color: #fbbf24; font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; margin-top: 2px;">
                            Institutional Directorate Briefing
                          </div>
                        </td>
                      </tr>
                    </table>
                  </td>
                  <td align="right" valign="middle">
                    <span style="display: inline-block; padding: 4px 12px; background-color: rgba(245, 158, 11, 0.15); border: 1px solid rgba(245, 158, 11, 0.4); border-radius: 20px; color: #fbbf24; font-size: 10px; font-weight: 800; text-transform: uppercase; letter-spacing: 0.8px;">
                      Executive Tier
                    </span>
                  </td>
                </tr>
              </table>
            </div>

            <!-- Body Area -->
            <div style="padding: 28px;">
              
              <!-- Salutation -->
              <h2 style="font-size: 20px; font-weight: 900; color: #f8fafc; margin: 0 0 10px 0; line-height: 1.3;">
                Dear Director ${directorName},
              </h2>
              <p style="font-size: 14px; color: #94a3b8; line-height: 1.6; margin: 0 0 20px 0;">
                We hope this briefing finds you well. As you oversee the human capital and staffing strategy at <strong style="color: #f1f5f9;">${institutionName}</strong>, HireLink remains committed to guaranteeing that your hiring processes adhere to the highest international standards of merit, transparency, and security.
              </p>

              <!-- Strategic Pillars Box -->
              <div style="background-color: #1e293b; border: 1px solid #334155; border-radius: 14px; padding: 20px; margin-bottom: 22px;">
                <h3 style="margin: 0 0 10px 0; font-size: 15px; font-weight: 800; color: #f8fafc; text-transform: uppercase; letter-spacing: 0.5px;">
                  🏛️ Strategic Institutional Staffing
                </h3>
                <p style="margin: 0 0 14px 0; font-size: 13px; color: #cbd5e1; line-height: 1.6;">
                  We encourage you and your department leaders to review upcoming workforce needs and post all vacant positions promptly on the HireLink Directorate Portal.
                </p>
                <div style="background-color: #0f172a; border-radius: 10px; padding: 14px; margin-bottom: 16px;">
                  <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                    <tr>
                      <td style="font-size: 12px; color: #94a3b8;">
                        Currently Published Vacancies for ${institutionName}:
                      </td>
                      <td align="right" style="font-size: 16px; font-weight: 900; color: #38bdf8;">
                        ${activeVacanciesCount} Active
                      </td>
                    </tr>
                  </table>
                </div>
                <div style="text-align: center;">
                  <a href="${targetAppUrl}" target="_blank" style="display: inline-block; padding: 12px 28px; background: linear-gradient(135deg, #f59e0b 0%, #d97706 100%); color: #ffffff; font-size: 13px; font-weight: 800; text-decoration: none; border-radius: 10px; text-transform: uppercase; letter-spacing: 0.5px; box-shadow: 0 4px 12px rgba(245,158,11,0.3);">
                    Open Director Portal & Post Openings
                  </a>
                </div>
              </div>

              <!-- Dedicated Directorate Support & Executive Advisory -->
              <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background: linear-gradient(135deg, rgba(15,23,42,0.8) 0%, rgba(30,27,75,0.6) 100%); border: 1px solid #4338ca; border-radius: 14px; margin-bottom: 22px;">
                <tr>
                  <td style="padding: 20px;">
                    <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                      <tr>
                        <td valign="top" style="padding-right: 14px; width: 32px;">
                          <div style="font-size: 24px;">🎖️</div>
                        </td>
                        <td valign="top">
                          <h4 style="margin: 0 0 6px 0; font-size: 14px; font-weight: 800; color: #a5b4fc;">
                            Direct Directorate Advisory & Priority Support
                          </h4>
                          <p style="margin: 0 0 10px 0; font-size: 12px; color: #cbd5e1; line-height: 1.6;">
                            As an Institutional Director, you enjoy direct priority access to our Central Coordination & Executive Advisory Office. We are available to support you whenever you require:
                          </p>
                          <ul style="margin: 0 0 12px 0; padding-left: 18px; font-size: 11px; color: #cbd5e1; line-height: 1.6;">
                            <li>Custom psychometric assessment configuration & competency benchmarks</li>
                            <li>Institutional multi-recruiter account delegation & permissions management</li>
                            <li>Bulk candidate dossier verification & audit export reports</li>
                            <li>Expedited candidate review during critical hiring periods</li>
                          </ul>
                          <p style="margin: 0; font-size: 12px; font-weight: 700; color: #f8fafc;">
                            Direct Executive Line: <a href="mailto:${supportEmail}" style="color: #38bdf8; text-decoration: underline;">${supportEmail}</a>
                          </p>
                        </td>
                      </tr>
                    </table>
                  </td>
                </tr>
              </table>

              <!-- Directorate Signature -->
              <div style="padding: 16px; border-top: 1px solid #1e293b; margin-top: 10px;">
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td>
                      <p style="margin: 0; font-size: 13px; font-weight: 800; color: #f1f5f9;">HireLink Directorate Relations Office</p>
                      <p style="margin: 2px 0 0 0; font-size: 11px; color: #64748b;">The Palace, Inc. • Kigali, Rwanda</p>
                    </td>
                    <td align="right">
                      <a href="mailto:${supportEmail}?subject=Directorate%20Consultation%20Request%20-%20${encodeURIComponent(institutionName)}" style="display: inline-block; padding: 8px 16px; background-color: #1e293b; border: 1px solid #334155; color: #cbd5e1; font-size: 11px; font-weight: 700; text-decoration: none; border-radius: 8px;">
                        Request Consultation →
                      </a>
                    </td>
                  </tr>
                </table>
              </div>

            </div>

            <!-- Executive Institutional Footer -->
            <div style="padding: 24px 28px; background-color: #090d16; border-top: 1px solid #1e293b; text-align: center;">
              <p style="font-size: 11px; color: #64748b; line-height: 1.6; margin: 0 0 10px 0;">
                <strong style="color: #94a3b8;">HireLink Institutional Directorate Network</strong><br>
                Executive communication issued to <span style="color: #cbd5e1;">${recipientEmail}</span> for ${institutionName}<br>
                Operated under ISO / ETS Standard Testing Frameworks
              </p>
              <div style="font-size: 10px; color: #64748b; margin: 0 0 6px 0;">
                Executive Support Office: <a href="mailto:${supportEmail}" style="color: #818cf8; text-decoration: none;">${supportEmail}</a>
              </div>
              <p style="font-size: 10px; color: #475569; margin: 0;">
                © ${currentYear} HireLink Platform. All rights reserved. • 
                <a href="${targetUnsubscribeUrl}" target="_blank" style="color: #475569; text-decoration: underline;">Manage Subscriptions</a>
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

