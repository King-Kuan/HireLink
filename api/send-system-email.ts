import { Resend } from 'resend';
import { generateSystemNotificationEmailHtml } from '../src/utils/emailTemplate.js';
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
    let body = req.body;
    if (typeof body === 'string' && body.trim().length > 0) {
      try {
        body = JSON.parse(body);
      } catch (e) {
        // ignore
      }
    }

    const { type, recipientEmail, recipientName, institutionName, role, reason, actionUrl: rawActionUrl } = body || {};

    if (!recipientEmail || !type) {
      return res.status(400).json({
        error: 'Missing required parameters: recipientEmail or type'
      });
    }

    const actionUrl = normalizeActionUrl(rawActionUrl, req);

    const emailHtml = generateSystemNotificationEmailHtml({
      type,
      recipientEmail,
      recipientName: recipientName || recipientEmail.split('@')[0],
      institutionName: institutionName || 'HireLink Partner',
      role: role || 'Staff Member',
      reason: reason || '',
      actionUrl
    });

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey || apiKey.trim() === '') {
      console.warn("⚠️ RESEND_API_KEY is not configured in Vercel environment variables.");
      return res.status(200).json({
        success: true,
        simulated: true,
        message: `System notification email (${type}) recorded for ${recipientEmail}. (Resend API key not configured)`
      });
    }

    const resend = new Resend(apiKey.trim());
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'HireLink Administration <noreply@ndangira.rw>';

    let systemSubject = 'HireLink System Notification';
    if (type === 'institution_disabled') systemSubject = `⚠️ Action Required: Workspace Disabled for ${institutionName || 'Institution'}`;
    else if (type === 'institution_enabled') systemSubject = `✓ Institutional Workspace Re-Enabled: ${institutionName || 'HireLink'}`;
    else if (type === 'institution_accepted') systemSubject = `🎉 Registration Approved for ${institutionName || 'Your Institution'}`;
    else if (type === 'claim_profile') systemSubject = `💼 HireLink Profile Assigned: Claim Your Account as ${role?.toUpperCase() || 'Staff'}`;

    let data: any;
    try {
      data = await resend.emails.send({
        from: fromEmail,
        to: [recipientEmail],
        subject: systemSubject,
        html: emailHtml
      });

      if (data?.error && fromEmail.includes('ndangira.rw') && !process.env.RESEND_FROM_EMAIL) {
        console.warn("⚠️ Custom domain unverified on Resend. Retrying with onboarding@resend.dev:", data.error.message);
        data = await resend.emails.send({
          from: 'HireLink Administration <onboarding@resend.dev>',
          to: [recipientEmail],
          subject: systemSubject,
          html: emailHtml
        });
      }
    } catch (sendErr: any) {
      console.warn("Resend send error:", sendErr);
      throw sendErr;
    }

    console.log(`✓ System notification email (${type}) dispatched via Resend to ${recipientEmail}:`, data);

    return res.status(200).json({
      success: true,
      message: `System notification email (${type}) sent to ${recipientEmail}.`
    });
  } catch (error: any) {
    console.error("❌ Error sending system email via Resend on Vercel:", error);
    return res.status(500).json({
      error: error?.message || 'Failed to send system notification email.'
    });
  }
}
