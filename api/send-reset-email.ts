import { Resend } from 'resend';
import { generatePasswordResetEmailHtml } from '../src/utils/emailTemplate.js';
import { normalizeActionUrl } from '../src/utils/urlHelper.js';

export default async function handler(req: any, res: any) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  try {
    // Parse body if stringified
    let body = req.body;
    if (typeof body === 'string' && body.trim().length > 0) {
      try {
        body = JSON.parse(body);
      } catch (e) {
        // ignore
      }
    }

    const { email, recipientName, resetToken, resetLink } = body || {};

    if (!email || !resetToken || !resetLink) {
      return res.status(400).json({ 
        error: 'Missing required parameters: email, resetToken, or resetLink' 
      });
    }

    // Normalize reset link to use authoritative domain set by Vercel
    const normalizedResetLink = normalizeActionUrl(resetLink, req);

    const emailHtml = generatePasswordResetEmailHtml({
      recipientEmail: email,
      recipientName: recipientName || email.split('@')[0],
      resetToken,
      resetLink: normalizedResetLink,
      expiresInMinutes: 60
    });

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey || apiKey.trim() === '') {
      console.warn("⚠️ RESEND_API_KEY is not configured in Vercel environment variables.");
      return res.status(500).json({
        error: 'RESEND_API_KEY environment variable is not configured in Vercel. Please set RESEND_API_KEY in your Vercel project environment variables.'
      });
    }

    const resend = new Resend(apiKey.trim());
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'HireLink Security <noreply@ndangira.rw>';

    let data: any;
    try {
      data = await resend.emails.send({
        from: fromEmail,
        to: [email],
        subject: '🔐 HireLink Security: Reset Your Password',
        html: emailHtml
      });

      if (data?.error && fromEmail.includes('ndangira.rw') && !process.env.RESEND_FROM_EMAIL) {
        console.warn("⚠️ Custom domain unverified on Resend. Retrying with onboarding@resend.dev:", data.error.message);
        data = await resend.emails.send({
          from: 'HireLink Security <onboarding@resend.dev>',
          to: [email],
          subject: '🔐 HireLink Security: Reset Your Password',
          html: emailHtml
        });
      }
    } catch (sendErr: any) {
      console.warn("Resend send error:", sendErr);
      throw sendErr;
    }

    console.log("✓ Password reset email dispatched via Resend to", email, ":", data);

    return res.status(200).json({
      success: true,
      message: `A password reset link has been sent to ${email}. Please check your inbox.`
    });
  } catch (error: any) {
    console.error("❌ Error in Vercel send-reset-email API:", error);
    return res.status(500).json({ 
      error: error?.message || 'Failed to send password reset email via Resend API.' 
    });
  }
}
