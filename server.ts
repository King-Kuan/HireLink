import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { Resend } from 'resend';
import { generatePasswordResetEmailHtml, generateCandidateStatusEmailHtml, generateSystemNotificationEmailHtml } from './src/utils/emailTemplate.js';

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
      resetLink,
      expiresInMinutes: 60
    });

    const resend = getResendClient();

    if (!resend) {
      console.warn("⚠️ RESEND_API_KEY is not configured in environment variables.");
      return res.status(500).json({
        error: 'Email service is not configured. Please add RESEND_API_KEY to environment variables.'
      });
    }

    try {
      const fromEmail = process.env.RESEND_FROM_EMAIL || 'HireLink Security <noreply@ndangira.rw>';
      
      const data = await resend.emails.send({
        from: fromEmail,
        to: [email],
        subject: '🔐 HireLink Security: Reset Your Password',
        html: emailHtml
      });

      console.log("✓ Password reset email dispatched via Resend to", email, ":", data);

      return res.json({
        success: true,
        message: `A password reset link has been sent to ${email}. Please check your inbox.`
      });
    } catch (resendErr: any) {
      console.error("❌ Resend API error sending password reset email:", resendErr?.message || resendErr);
      return res.status(500).json({
        error: resendErr?.message || 'Failed to send password reset email via Resend API.'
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
      actionUrl
    });

    const resend = getResendClient();

    if (!resend) {
      console.warn("⚠️ RESEND_API_KEY is not configured in environment variables.");
      return res.status(500).json({
        error: 'Email service is not configured. Please add RESEND_API_KEY to environment variables.'
      });
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL || 'HireLink Recruitment <noreply@ndangira.rw>';

    let stageSubject = 'Application Status Update';
    if (stage === 'shortlisted') stageSubject = `🎉 You have been Shortlisted for ${jobTitle}!`;
    else if (stage === 'waiting_list') stageSubject = `⏳ Exam Complete: Placed on Waiting List for ${jobTitle}`;
    else if (stage === 'rejected') stageSubject = `Application Status Update for ${jobTitle}`;
    else if (stage === 'interview') stageSubject = `🎙️ Advanced to Interview Stage for ${jobTitle}`;
    else if (stage === 'offer') stageSubject = `📜 Job Offer Extended for ${jobTitle}`;
    else if (stage === 'vacancy_deleted') stageSubject = `⚠️ Important Notice: Vacancy (${jobTitle}) Cancelled & Deleted by Employer`;

    const data = await resend.emails.send({
      from: fromEmail,
      to: [recipientEmail],
      subject: `HireLink • ${stageSubject}`,
      html: emailHtml
    });

    console.log(`✓ Candidate status email (${stage}) dispatched via Resend to ${recipientEmail}:`, data);

    return res.json({
      success: true,
      message: `Candidate status notification email sent to ${recipientEmail}.`
    });
  } catch (error: any) {
    console.error("Error handling candidate status email request:", error);
    return res.status(500).json({
      error: 'Failed to process candidate status email endpoint.',
      details: error?.message || 'Unknown server error'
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
      actionUrl: actionUrl || 'https://hirelink.rw'
    });

    const resend = getResendClient();

    if (!resend) {
      console.warn("⚠️ RESEND_API_KEY is not configured in environment variables.");
      return res.status(500).json({
        error: 'Email service is not configured. Please add RESEND_API_KEY to environment variables.'
      });
    }

    const fromEmail = process.env.RESEND_FROM_EMAIL || 'HireLink Administration <noreply@ndangira.rw>';

    let systemSubject = 'HireLink System Notification';
    if (type === 'institution_disabled') systemSubject = `⚠️ Action Required: Workspace Disabled for ${institutionName || 'Institution'}`;
    else if (type === 'institution_enabled') systemSubject = `✓ Institutional Workspace Re-Enabled: ${institutionName || 'HireLink'}`;
    else if (type === 'institution_accepted') systemSubject = `🎉 Registration Approved for ${institutionName || 'Your Institution'}`;
    else if (type === 'claim_profile') systemSubject = `💼 HireLink Profile Assigned: Claim Your Account as ${role?.toUpperCase() || 'Staff'}`;

    const data = await resend.emails.send({
      from: fromEmail,
      to: [recipientEmail],
      subject: systemSubject,
      html: emailHtml
    });

    console.log(`✓ System notification email (${type}) dispatched via Resend to ${recipientEmail}:`, data);

    return res.json({
      success: true,
      message: `System notification email (${type}) sent to ${recipientEmail}.`
    });
  } catch (error: any) {
    console.error("Error handling system email request:", error);
    return res.status(500).json({
      error: 'Failed to process system email endpoint.',
      details: error?.message || 'Unknown server error'
    });
  }
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  res.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    resendConfigured: !!process.env.RESEND_API_KEY 
  });
});

async function startServer() {
  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`🚀 HireLink Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
