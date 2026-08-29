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
                <a href="${resetLink}" class="btn-primary" target="_blank">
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
    actionUrl = 'https://hirelink.rw'
  } = params;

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
                <a href="${actionUrl}" class="btn-primary" target="_blank">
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
    actionUrl = 'https://hirelink.rw'
  } = params;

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
                <a href="${actionUrl}" class="btn-primary" target="_blank">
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
    actionUrl = 'https://ndangira.rw',
    reviewerRole = 'Directorate & Security Board'
  } = params;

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
                  <a href="${actionUrl}" class="btn-primary" target="_blank">
                    Log In to Take Your Assessment Now
                  </a>
                </div>
              ` : `
                <div class="notice-box">
                  <strong>⛔ Appeal Denied:</strong> After reviewing the telemetry logs, evidentiary snapshots, and submitted statement, the review committee has affirmed the security flag. Test access remains restricted for this vacancy.
                </div>

                <div class="cta-container">
                  <a href="${actionUrl}" class="btn-primary" target="_blank">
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
    actionUrl = 'https://hirelink.rw'
  } = params;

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
                <a href="${actionUrl}" class="btn-primary" target="_blank">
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
