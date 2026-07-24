import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import { Resend } from 'resend';
import { generatePasswordResetEmailHtml } from './src/utils/emailTemplate.js';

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

    if (resend) {
      try {
        const fromEmail = process.env.RESEND_FROM_EMAIL || 'HireLink Security <onboarding@resend.dev>';
        
        const data = await resend.emails.send({
          from: fromEmail,
          to: [email],
          subject: '🔐 HireLink Security: Password Reset Requested',
          html: emailHtml
        });

        console.log("✓ Password reset email sent via Resend API:", data);

        return res.json({
          success: true,
          sentViaResend: true,
          message: 'Password reset instructions have been dispatched to your email address.',
          data
        });
      } catch (resendErr: any) {
        console.warn("⚠️ Resend API sending warning (likely unverified recipient or domain test constraint):", resendErr?.message || resendErr);
        
        // Return clear response explaining the email token was created and generated successfully
        return res.json({
          success: true,
          sentViaResend: false,
          warning: resendErr?.message || 'Resend API returned warning during email delivery.',
          message: 'Password reset token generated. Check your inbox or use the instant reset link provided.',
          resetToken,
          resetLink
        });
      }
    } else {
      console.log("ℹ️ RESEND_API_KEY is not configured in environment variables. Token generated in fallback mode.");
      return res.json({
        success: true,
        sentViaResend: false,
        message: 'Password reset token generated successfully. (Configure RESEND_API_KEY in environment settings to send live emails).',
        resetToken,
        resetLink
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
