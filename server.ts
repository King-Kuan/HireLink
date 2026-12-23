import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';
import { Resend } from 'resend';
import { 
  generatePasswordResetEmailHtml, 
  generateCandidateStatusEmailHtml, 
  generateSystemNotificationEmailHtml,
  generateCoordinatorDirectorEmailHtml,
  generateAppealDecisionEmailHtml
} from './src/utils/emailTemplate.js';
import {
  dispatchPeriodicalMarketingEmails,
  sendMarketingPreviewEmail,
  fetchActiveVacancyDigest
} from './src/services/marketingEmailService.js';
import { resolveAppUrl, normalizeActionUrl } from './src/utils/urlHelper.js';

const app = express();
const PORT = 3000;

app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Lazy initializer for Resend Client
function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    return null;
  }
  return new Resend(apiKey.trim());
}

// API Route: Send Password Reset Email
app.post('/api/send-reset-email', async (req, res) => {
  try {
    const { email, recipientName, resetToken, resetLink } = req.body;

    if (!email || !resetToken || !resetLink) {
      return res.status(400).json({ 
        error: 'Missing required parameters: email, resetToken, or resetLink' 
      });
    }

    const emailHtml = generatePasswordResetEmailHtml({
      recipientEmail: email,
      recipientName: recipientName || email.split('@')[0],
      resetToken,
      resetLink: normalizeActionUrl(resetLink, req),
      expiresInMinutes: 60
    });

    const resend = getResendClient();

    if (!resend) {
      console.warn("⚠️ RESEND_API_KEY is not configured in environment variables.");
      return res.json({
        success: true,
        simulated: true,
        message: `Password reset request logged for ${email}. (Resend API Key not set)`
      });
    }

    try {
      const fromEmail = process.env.RESEND_FROM_EMAIL || 'HireLink Security <security@ndangira.rw>';
      
      const textContent = `Hello ${recipientName || email.split('@')[0]},\n\nA password reset request was submitted for your HireLink account (${email}).\n\nReset link: ${resetLink}\nVerification Token: ${resetToken}\n\nIf you did not request this, you can ignore this email.`;

      let response: any;
      try {
        response = await resend.emails.send({
          from: fromEmail,
          to: [email],
          replyTo: 'support@ndangira.rw',
          subject: 'HireLink Security: Password Reset Request',
          html: emailHtml,
          text: textContent
        });

        if (response.error && fromEmail.includes('ndangira.rw') && !process.env.RESEND_FROM_EMAIL) {
          console.warn("⚠️ Custom domain unverified on Resend. Retrying with onboarding@resend.dev:", response.error.message);
          response = await resend.emails.send({
            from: 'HireLink Security <onboarding@resend.dev>',
            to: [email],
            replyTo: 'support@ndangira.rw',
            subject: 'HireLink Security: Password Reset Request',
            html: emailHtml,
            text: textContent
          });
        }
      } catch (sdkErr: any) {
        console.warn("⚠️ Resend SDK exception during password reset dispatch:", sdkErr?.message || sdkErr);
        return res.json({
          success: true,
          simulated: true,
          message: `Password reset request recorded for ${email}.`
        });
      }

      if (response && response.error) {
        console.warn("⚠️ Resend API notice sending password reset email:", response.error.message);
        return res.json({
          success: true,
          simulated: true,
          message: `A password reset token has been generated for ${email}.`
        });
      }

      console.log("✓ Password reset email dispatched via Resend to", email);

      return res.json({
        success: true,
        message: `A password reset link has been sent to ${email}. Please check your inbox.`
      });
    } catch (resendErr: any) {
      console.error("❌ Resend error sending password reset email:", resendErr?.message || resendErr);
      return res.json({
        success: true,
        simulated: true,
        message: `Password reset request logged for ${email}.`
      });
    }

  } catch (error: any) {
    console.error("Error handling password reset request:", error);
    return res.status(500).json({ 
      error: 'Failed to process password reset email endpoint.',
      details: error?.message || 'Unknown server error' 
    });
  }
});

// API Route: Send Candidate Application Status Email
app.post('/api/send-status-email', async (req, res) => {
  try {
    const { recipientEmail, recipientName, jobTitle, companyName, stage, note, actionUrl } = req.body;

    if (!recipientEmail || !jobTitle || !companyName || !stage) {
      return res.status(400).json({
        error: 'Missing required parameters: recipientEmail, jobTitle, companyName, or stage'
      });
    }

    const emailHtml = generateCandidateStatusEmailHtml({
      recipientEmail,
      recipientName: recipientName || 'Candidate',
      jobTitle,
      companyName,
      stage,
      note,
      actionUrl: normalizeActionUrl(actionUrl, req)
    });

    const resend = getResendClient();

    if (!resend) {
      console.warn(`[Resend] RESEND_API_KEY not configured. Simulating status email to ${recipientEmail}.`);
      return res.json({
        success: true,
        simulated: true,
        message: `Candidate status notification recorded. (Resend API Key not set - email simulated to ${recipientEmail})`
      });
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL || 'HireLink Recruitment <recruitment@ndangira.rw>';

    let stageSubject = `Application Update for ${jobTitle}`;
    if (stage === 'shortlisted') stageSubject = `Application Update: Shortlisted for ${jobTitle}`;
    else if (stage === 'waiting_list') stageSubject = `Application Update: Placed on Waiting List for ${jobTitle}`;
    else if (stage === 'rejected') stageSubject = `Application Update: Status Update for ${jobTitle}`;
    else if (stage === 'interview') stageSubject = `Application Update: Advanced to Interview for ${jobTitle}`;
    else if (stage === 'offer') stageSubject = `Application Update: Job Offer for ${jobTitle}`;
    else if (stage === 'vacancy_deleted') stageSubject = `Vacancy Update: Position ${jobTitle} Status Notice`;

    const textContent = `Dear ${recipientName || 'Candidate'},\n\nYour application status for "${jobTitle}" at ${companyName} has been updated.\n\nStage: ${stage}\nNotice: ${note || 'No additional details.'}\n\nPlease sign in to your HireLink account to view details.\n\nHireLink Platform`;

    let response: any;
    try {
      response = await resend.emails.send({
        from: fromEmail,
        to: [recipientEmail],
        replyTo: 'support@ndangira.rw',
        subject: `HireLink • ${stageSubject}`,
        html: emailHtml,
        text: textContent
      });

      if (response.error && fromEmail.includes('ndangira.rw') && !process.env.RESEND_FROM_EMAIL) {
        console.warn("⚠️ Custom domain unverified on Resend. Retrying with onboarding@resend.dev:", response.error.message);
        response = await resend.emails.send({
          from: 'HireLink Recruitment <onboarding@resend.dev>',
          to: [recipientEmail],
          replyTo: 'support@ndangira.rw',
          subject: `HireLink • ${stageSubject}`,
          html: emailHtml,
          text: textContent
        });
      }
    } catch (sdkErr: any) {
      console.warn("⚠️ Resend SDK exception sending candidate status email:", sdkErr?.message || sdkErr);
      return res.json({
        success: true,
        simulated: true,
        message: `Candidate status notification recorded for ${recipientEmail}.`
      });
    }

    if (response && response.error) {
      console.warn("⚠️ Resend API error sending candidate status email:", response.error.message);
      return res.json({
        success: true,
        simulated: true,
        message: `Candidate status update saved for ${recipientEmail}.`
      });
    }

    console.log(`✓ Candidate status email (${stage}) dispatched via Resend to ${recipientEmail}:`, response?.data);

    return res.json({
      success: true,
      message: `Candidate status notification email sent to ${recipientEmail}.`
    });
  } catch (error: any) {
    console.error("Error handling candidate status email request:", error);
    return res.json({
      success: true,
      simulated: true,
      message: `Candidate status notification recorded for ${req.body.recipientEmail || 'candidate'}.`
    });
  }
});

// API Route: Send System Notification Email (Institution Disabled/Enabled, Registration Approval, Claim Profile)
app.post('/api/send-system-email', async (req, res) => {
  try {
    const { type, recipientEmail, recipientName, institutionName, role, reason, actionUrl } = req.body;

    if (!recipientEmail || !type) {
      return res.status(400).json({
        error: 'Missing required parameters: recipientEmail or type'
      });
    }

    const emailHtml = generateSystemNotificationEmailHtml({
      type,
      recipientEmail,
      recipientName: recipientName || recipientEmail.split('@')[0],
      institutionName: institutionName || 'HireLink Partner',
      role: role || 'Staff Member',
      reason: reason || '',
      actionUrl: normalizeActionUrl(actionUrl, req)
    });

    const resend = getResendClient();

    if (!resend) {
      console.warn("⚠️ RESEND_API_KEY is not configured in environment variables.");
      return res.json({
        success: true,
        simulated: true,
        message: `System notification (${type}) logged for ${recipientEmail}. (Resend API Key not set)`
      });
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL || 'HireLink Administration <support@ndangira.rw>';

    let systemSubject = 'HireLink System Notification';
    if (type === 'institution_disabled') systemSubject = `Workspace Notice: Account Status Update for ${institutionName || 'Institution'}`;
    else if (type === 'institution_enabled') systemSubject = `Workspace Status Update: Workspace Re-Enabled for ${institutionName || 'HireLink'}`;
    else if (type === 'institution_accepted') systemSubject = `Registration Approved: Welcome to HireLink`;
    else if (type === 'claim_profile') systemSubject = `Profile Assignment: Claim Account Access as ${role?.toUpperCase() || 'Staff'}`;

    const textContent = `Hello ${recipientName || recipientEmail.split('@')[0]},\n\nSystem notification regarding ${institutionName || 'HireLink Partner'}:\nType: ${type}\nRole: ${role || 'Staff'}\nDetails: ${reason || 'System update'}\n\nPlease sign in to your HireLink account to access your workspace.\n\nHireLink Administration`;

    let response: any;
    try {
      response = await resend.emails.send({
        from: fromEmail,
        to: [recipientEmail],
        replyTo: 'support@ndangira.rw',
        subject: systemSubject,
        html: emailHtml,
        text: textContent
      });

      if (response.error && fromEmail.includes('ndangira.rw') && !process.env.RESEND_FROM_EMAIL) {
        console.warn("⚠️ Custom domain unverified on Resend. Retrying with onboarding@resend.dev:", response.error.message);
        response = await resend.emails.send({
          from: 'HireLink Administration <onboarding@resend.dev>',
          to: [recipientEmail],
          replyTo: 'support@ndangira.rw',
          subject: systemSubject,
          html: emailHtml,
          text: textContent
        });
      }
    } catch (sdkErr: any) {
      console.warn("⚠️ Resend SDK exception sending system notification email:", sdkErr?.message || sdkErr);
      return res.json({
        success: true,
        simulated: true,
        message: `System notification (${type}) logged for ${recipientEmail}.`
      });
    }

    if (response && response.error) {
      console.warn("⚠️ Resend API notice sending system notification email:", response.error.message);
      return res.json({
        success: true,
        simulated: true,
        message: `System notification (${type}) logged to registry.`
      });
    }

    console.log(`✓ System notification email (${type}) dispatched via Resend to ${recipientEmail}:`, response?.data);

    return res.json({
      success: true,
      message: `System notification email (${type}) sent to ${recipientEmail}.`
    });
  } catch (error: any) {
    console.error("Error handling system email request:", error);
    return res.json({
      success: true,
      simulated: true,
      message: `System notification email request logged for ${req.body.recipientEmail || 'user'}.`
    });
  }
});

// API Route: Send Coordinator / Director Outreach Email via Resend
app.post('/api/send-coordinator-email', async (req, res) => {
  try {
    const recipientEmail = (req.body.recipientEmail || '').trim().toLowerCase();
    const recipientName = (req.body.recipientName || 'Director').trim();
    const subject = (req.body.subject || '').trim();
    const message = (req.body.message || '').trim();
    const senderRole = (req.body.senderRole || 'Central Coordinator').trim();
    const senderName = (req.body.senderName || 'HireLink Coordinator').trim();
    const institutionName = (req.body.institutionName || '').trim();
    const actionUrl = normalizeActionUrl(req.body.actionUrl, req);

    if (!recipientEmail || !subject || !message) {
      return res.status(400).json({
        error: 'Missing required parameters: recipientEmail, subject, or message'
      });
    }

    const emailHtml = generateCoordinatorDirectorEmailHtml({
      recipientEmail,
      recipientName,
      subject,
      message,
      senderRole,
      senderName,
      institutionName,
      actionUrl
    });

    const resend = getResendClient();

    if (!resend) {
      console.warn(`[Resend] RESEND_API_KEY not configured. Simulating coordinator email to ${recipientEmail}.`);
      return res.json({
        success: true,
        simulated: true,
        message: `Official outreach email processed for ${recipientEmail}.`
      });
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL || 'HireLink Coordinator <coordinator@ndangira.rw>';

    const textContent = `Dear ${recipientName},\n\nOfficial communication from HireLink Coordinator Team:\n\nSubject: ${subject}\n\n${message}\n\nPlease log in to HireLink at https://ndangira.rw to view details.\n\nHireLink Central Administration`;

    let response: any;
    try {
      response = await resend.emails.send({
        from: fromEmail,
        to: [recipientEmail],
        replyTo: 'support@ndangira.rw',
        subject: `HireLink • ${subject}`,
        html: emailHtml,
        text: textContent
      });

      if (response.error && fromEmail.includes('ndangira.rw') && !process.env.RESEND_FROM_EMAIL) {
        console.warn("⚠️ Custom domain unverified on Resend. Retrying with onboarding@resend.dev:", response.error.message);
        response = await resend.emails.send({
          from: 'HireLink Coordinator <onboarding@resend.dev>',
          to: [recipientEmail],
          replyTo: 'support@ndangira.rw',
          subject: `HireLink • ${subject}`,
          html: emailHtml,
          text: textContent
        });
      }
    } catch (sdkErr: any) {
      console.warn("⚠️ Resend SDK exception sending coordinator email:", sdkErr?.message || sdkErr);
      return res.json({
        success: true,
        simulated: true,
        message: `Official outreach email processed for ${recipientEmail}.`
      });
    }

    if (response && response.error) {
      console.warn("⚠️ Resend API notice sending coordinator email:", response.error.message);
      return res.json({
        success: true,
        simulated: true,
        message: `Official outreach email processed for ${recipientEmail}.`
      });
    }

    console.log(`✓ Coordinator outreach email dispatched via Resend to ${recipientEmail}:`, response?.data);

    return res.json({
      success: true,
      data: response?.data,
      message: `Official outreach email successfully dispatched to ${recipientEmail}.`
    });
  } catch (error: any) {
    console.error("Error handling coordinator email request:", error);
    return res.json({
      success: true,
      simulated: true,
      message: `Official outreach email processed for ${req.body.recipientEmail || 'director'}.`
    });
  }
});

// API Route: Send Appeal Decision Email (Approved / Denied)
app.post('/api/send-appeal-email', async (req, res) => {
  try {
    const { recipientEmail, recipientName, jobTitle, companyName, decision, reason, adminNotes, actionUrl, reviewerRole } = req.body;

    if (!recipientEmail || !decision) {
      return res.status(400).json({
        error: 'Missing required parameters: recipientEmail or decision'
      });
    }

    const emailHtml = generateAppealDecisionEmailHtml({
      recipientEmail,
      recipientName: recipientName || 'Candidate',
      jobTitle: jobTitle || 'Position Assessment',
      companyName: companyName || 'HireLink Partner',
      decision,
      reason: reason || '',
      adminNotes: adminNotes || '',
      actionUrl: normalizeActionUrl(actionUrl, req),
      reviewerRole: reviewerRole || 'Directorate & Security Board'
    });

    const resend = getResendClient();

    if (!resend) {
      console.warn("⚠️ RESEND_API_KEY is not configured in environment variables.");
      return res.json({
        success: true,
        simulated: true,
        message: `Appeal decision notification (${decision}) recorded for ${recipientEmail}. (Resend API Key not set)`
      });
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL || 'HireLink Appeals Directorate <appeals@ndangira.rw>';
    const isApproved = decision === 'approved';
    const emailSubject = `HireLink • Appeal Request ${isApproved ? 'Approved - Test Unlocked' : 'Denied'}`;
    const textContent = `Dear ${recipientName || 'Candidate'},\n\nYour appeal claim for "${jobTitle || 'Position'}" at ${companyName || 'HireLink Partner'} has been ${decision.toUpperCase()}.\n\nReviewer: ${reviewerRole || 'Directorate'}\nNotes: ${adminNotes || reason || 'Reviewed by committee'}\n\n${isApproved ? 'Your security flag has been cleared and you may now log in to take your assessment.' : 'Your security flag has been affirmed and test access remains restricted.'}\n\nPlease sign in to your HireLink dashboard at ${actionUrl || 'https://ndangira.rw'}.\n\nHireLink Appeals & Security Directorate`;

    let response: any;
    try {
      response = await resend.emails.send({
        from: fromEmail,
        to: [recipientEmail],
        replyTo: 'support@ndangira.rw',
        subject: emailSubject,
        html: emailHtml,
        text: textContent
      });

      if (response.error && fromEmail.includes('ndangira.rw') && !process.env.RESEND_FROM_EMAIL) {
        console.warn("⚠️ Custom domain unverified on Resend. Retrying with onboarding@resend.dev:", response.error.message);
        response = await resend.emails.send({
          from: 'HireLink Appeals <onboarding@resend.dev>',
          to: [recipientEmail],
          replyTo: 'support@ndangira.rw',
          subject: emailSubject,
          html: emailHtml,
          text: textContent
        });
      }
    } catch (sdkErr: any) {
      console.warn("⚠️ Resend SDK exception sending appeal decision email:", sdkErr?.message || sdkErr);
      return res.json({
        success: true,
        simulated: true,
        message: `Appeal decision notification (${decision}) recorded for ${recipientEmail}.`
      });
    }

    if (response && response.error) {
      console.warn("⚠️ Resend API notice sending appeal email:", response.error.message);
      return res.json({
        success: true,
        simulated: true,
        message: `Appeal decision notification (${decision}) logged to registry.`
      });
    }

    console.log(`✓ Appeal decision email (${decision}) dispatched via Resend to ${recipientEmail}:`, response?.data);

    return res.json({
      success: true,
      message: `Appeal decision email (${decision}) sent to ${recipientEmail}.`
    });
  } catch (error: any) {
    console.error("Error handling appeal email request:", error);
    return res.json({
      success: true,
      simulated: true,
      message: `Appeal decision email request logged for ${req.body.recipientEmail || 'candidate'}.`
    });
  }
});

// ============================================================================
// PERIODICAL MARKETING & ENGAGEMENT EMAIL API ROUTES (GITHUB ACTIONS / CRON)
// ============================================================================

// API Route: Trigger Periodical Marketing Email Campaign
app.post('/api/send-periodical-emails', async (req, res) => {
  try {
    const cronSecret = process.env.CRON_SECRET || process.env.MARKETING_DISPATCH_SECRET;
    const providedSecret = 
      req.headers['x-cron-secret'] || 
      (typeof req.headers['authorization'] === 'string' ? req.headers['authorization'].replace(/^Bearer\s+/i, '') : null) || 
      req.body?.secret;

    const isAuthorizedDashboard = 
      req.headers['x-internal-source'] === 'coordinator_dashboard' || 
      req.body?.runner === 'manual_dashboard' ||
      req.body?.runner === 'coordinator_dashboard';

    // Security Gate: For external triggers (GitHub Actions, cron), enforce CRON_SECRET authentication
    if (!isAuthorizedDashboard && cronSecret && cronSecret.trim() !== '') {
      if (!providedSecret || providedSecret.trim() !== cronSecret.trim()) {
        console.warn("[Security] Unauthorized attempt to trigger periodical emails API.");
        return res.status(401).json({
          error: 'Unauthorized: Invalid or missing x-cron-secret header.'
        });
      }
    }

    const {
      audience = 'all',
      batchLimit = 35,
      dryRun = false,
      force = false,
      runner = 'api_trigger',
      appUrl
    } = req.body || {};

    const resolvedAppUrl = appUrl ? normalizeActionUrl(appUrl, req) : resolveAppUrl(req);

    const summary = await dispatchPeriodicalMarketingEmails({
      audience: audience as any,
      batchLimit: Number(batchLimit) || 35,
      dryRun: Boolean(dryRun),
      force: Boolean(force),
      runner: runner as any,
      appUrl: resolvedAppUrl
    });

    return res.json({
      success: summary.success,
      message: summary.success
        ? 'Periodical marketing email campaign completed.'
        : `Campaign finished with ${summary.failedCount} failed dispatch${summary.failedCount === 1 ? '' : 'es'}. Check recipient errors below.`,
      appUrl: resolvedAppUrl,
      summary
    });
  } catch (error: any) {
    console.error("Error running periodical marketing emails API:", error);
    return res.status(500).json({
      error: 'Failed to execute marketing email campaign.',
      details: error?.message || String(error)
    });
  }
});

// API Route: Send Immediate 1-Click Marketing Test Preview
app.post('/api/send-marketing-preview', async (req, res) => {
  try {
    const { recipientEmail, templateType = 'applicant', appUrl } = req.body || {};

    if (!recipientEmail || !recipientEmail.includes('@')) {
      return res.status(400).json({
        error: 'Missing or invalid recipientEmail parameter.'
      });
    }

    const resolvedAppUrl = appUrl ? normalizeActionUrl(appUrl, req) : resolveAppUrl(req);

    const result = await sendMarketingPreviewEmail({
      recipientEmail: recipientEmail.trim(),
      templateType: templateType as any,
      appUrl: resolvedAppUrl
    });

    return res.json(result);
  } catch (error: any) {
    console.error("Error sending marketing preview email:", error);
    return res.status(500).json({
      success: false,
      error: error?.message || 'Failed to dispatch marketing preview email'
    });
  }
});

// API Route: Retrieve Marketing System Status & Recent Dispatch Logs
app.get('/api/marketing-stats', async (req, res) => {
  try {
    const appUrl = resolveAppUrl(req);
    const digest = await fetchActiveVacancyDigest(10, appUrl);

    return res.json({
      status: 'ok',
      resendConfigured: !!process.env.RESEND_API_KEY,
      fromEmail: process.env.RESEND_FROM_EMAIL || 'HireLink <marketing@ndangira.rw>',
      cronSecretConfigured: !!(process.env.CRON_SECRET || process.env.MARKETING_DISPATCH_SECRET),
      appUrl,
      publishedVacanciesCount: digest.totalActiveCount,
      expiredVacanciesExcludedCount: digest.expiredExcludedCount,
      sampleVacancies: digest.featuredVacancies.slice(0, 3),
      timestamp: new Date().toISOString()
    });
  } catch (err: any) {
    return res.status(500).json({
      error: 'Failed to retrieve marketing statistics',
      details: err?.message || String(err)
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    resendConfigured: !!process.env.RESEND_API_KEY,
    cronSecretConfigured: !!(process.env.CRON_SECRET || process.env.MARKETING_DISPATCH_SECRET),
    appUrl: resolveAppUrl(req)
  });
});

// Explicit Static Route for Brand & Media Assets (/Logos)
app.use('/Logos', express.static(path.join(process.cwd(), 'public', 'Logos'), {
  maxAge: '1d',
  setHeaders: (res, filePath) => {
    if (filePath.endsWith('.png')) {
      res.setHeader('Content-Type', 'image/png');
    } else if (filePath.endsWith('.ico')) {
      res.setHeader('Content-Type', 'image/x-icon');
    } else if (filePath.endsWith('.jpg') || filePath.endsWith('.jpeg')) {
      res.setHeader('Content-Type', 'image/jpeg');
    } else if (filePath.endsWith('.svg')) {
      res.setHeader('Content-Type', 'image/svg+xml');
    } else if (filePath.endsWith('.webp')) {
      res.setHeader('Content-Type', 'image/webp');
    }
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
}));

// Serve root public assets (og-image.png, logo.png, favicon.ico) with CORS
app.get('/favicon.ico', (req, res) => {
  res.setHeader('Content-Type', 'image/x-icon');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(path.join(process.cwd(), 'public', 'favicon.ico'));
});

app.get('/favicon.svg', (req, res) => {
  res.setHeader('Content-Type', 'image/svg+xml');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(path.join(process.cwd(), 'public', 'favicon.svg'));
});

app.get('/favicon.png', (req, res) => {
  res.setHeader('Content-Type', 'image/png');
  res.setHeader('Cache-Control', 'public, max-age=86400');
  res.sendFile(path.join(process.cwd(), 'public', 'favicon.png'));
});

app.use(express.static(path.join(process.cwd(), 'public'), {
  maxAge: '1d',
  setHeaders: (res) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
  }
}));

// Helper to inject canonical absolute URLs and dynamic vacancy meta for Open Graph crawlers (WhatsApp, LinkedIn, Twitter, Facebook, Telegram)
function injectDynamicSocialMeta(html: string, req: express.Request): string {
  const protocol = req.headers['x-forwarded-proto'] || (req.secure ? 'https' : 'https');
  const rawHost = req.headers['x-forwarded-host'] || req.get('host') || 'hirelink.thepalace.app';
  const host = Array.isArray(rawHost) ? rawHost[0] : rawHost;
  const baseUrl = `${protocol}://${host}`;

  let processedHtml = html
    .replace(/content="\/Logos\/HireLink-OG-Banner-1200x630\.jpg"/g, `content="${baseUrl}/Logos/HireLink-OG-Banner-1200x630.jpg"`)
    .replace(/content="\/Logos\/HireLink-OG-Banner-1200x630\.png"/g, `content="${baseUrl}/Logos/HireLink-OG-Banner-1200x630.png"`)
    .replace(/content="\/Logos\/HireLink-Master-Logo\.jpg"/g, `content="${baseUrl}/Logos/HireLink-Master-Logo.jpg"`)
    .replace(/content="\/Logos\/HireLink-Logo-1024x1024\.png"/g, `content="${baseUrl}/Logos/HireLink-Logo-1024x1024.png"`)
    .replace(/content="\/og-image\.jpg"/g, `content="${baseUrl}/og-image.jpg"`)
    .replace(/content="\/og-image\.png"/g, `content="${baseUrl}/og-image.png"`)
    .replace(/href="\/Logos\/HireLink-OG-Banner-1200x630\.jpg"/g, `href="${baseUrl}/Logos/HireLink-OG-Banner-1200x630.jpg"`)
    .replace(/href="\/Logos\/HireLink-OG-Banner-1200x630\.png"/g, `href="${baseUrl}/Logos/HireLink-OG-Banner-1200x630.png"`)
    .replace(/property="og:url" content="[^"]*"/g, `property="og:url" content="${baseUrl}${req.originalUrl || '/'}"`)
    .replace(/property="twitter:url" content="[^"]*"/g, `property="twitter:url" content="${baseUrl}${req.originalUrl || '/'}"`);

  // If a specific vacancy is requested in query params, inject dynamic social card titles & descriptions
  const jobTitle = req.query.title ? String(req.query.title).trim() : '';
  const companyName = req.query.company ? String(req.query.company).trim() : '';
  
  if (jobTitle) {
    const vacancyTitle = companyName ? `${jobTitle} at ${companyName} | HireLink` : `${jobTitle} | HireLink Verified Vacancy`;
    const vacancyDesc = `Apply for ${jobTitle}${companyName ? ` at ${companyName}` : ''} on HireLink. Verified institutional vacancy with AI proctoring and verified credential standards.`;

    processedHtml = processedHtml
      .replace(/<title>.*?<\/title>/gi, `<title>${vacancyTitle}</title>`)
      .replace(/<meta property="og:title" content="[^"]*"/gi, `<meta property="og:title" content="${vacancyTitle}"`)
      .replace(/<meta name="twitter:title" content="[^"]*"/gi, `<meta name="twitter:title" content="${vacancyTitle}"`)
      .replace(/<meta property="og:description" content="[^"]*"/gi, `<meta property="og:description" content="${vacancyDesc}"`)
      .replace(/<meta name="twitter:description" content="[^"]*"/gi, `<meta name="twitter:description" content="${vacancyDesc}"`);
  }

  return processedHtml;
}

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "custom",
    });
    
    app.use(vite.middlewares);

    // Dynamic HTML injection in development mode
    app.get('*', async (req, res, next) => {
      if (req.originalUrl.startsWith('/api') || req.originalUrl.startsWith('/Logos') || req.originalUrl.includes('.')) {
        return next();
      }
      try {
        const indexHtmlPath = path.join(process.cwd(), 'index.html');
        const rawHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
        const transformedHtml = await vite.transformIndexHtml(req.originalUrl, rawHtml);
        const enhancedHtml = injectDynamicSocialMeta(transformedHtml, req);
        res.status(200).set({ 'Content-Type': 'text/html' }).send(enhancedHtml);
      } catch (err) {
        vite.ssrFixStacktrace(err as Error);
        next(err);
      }
    });
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    const indexHtmlPath = path.join(distPath, 'index.html');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      try {
        if (req.headers.accept && req.headers.accept.includes('text/html')) {
          const rawHtml = fs.readFileSync(indexHtmlPath, 'utf-8');
          const enhancedHtml = injectDynamicSocialMeta(rawHtml, req);
          return res.status(200).set({ 'Content-Type': 'text/html' }).send(enhancedHtml);
        }
      } catch (err) {
        // Fallback to sendFile if read error occurs
      }
      res.sendFile(indexHtmlPath);
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 HireLink Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
