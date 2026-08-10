import { Resend } from 'resend';
import { generateSystemNotificationEmailHtml } from '../src/utils/emailTemplate.js';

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
    if (typeof body === 'string') {
      try {
        body = JSON.parse(body);
      } catch (e) {
        // ignore
      }
    }

    const { type, recipientEmail, recipientName, institutionName, role, reason, actionUrl } = body || {};

    if (!recipientEmail || !type) {
      return res.status(400).json({
        error: 'Missing required parameters: recipientEmail or type'
      });
    }

    const emailHtml = generateSystemNotificationEmailHtml({
      type,
      recipientEmail,
      recipientName: recipientName || recipientEmail.split('@')[0],
      institutionName: institutionName || 'Ireme SchoolHub Partner',
      role: role || 'Staff Member',
      reason: reason || '',
      actionUrl: actionUrl || 'https://hirelink.rw'
    });

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey || apiKey.trim() === '') {
      console.warn("⚠️ RESEND_API_KEY is not configured in environment variables.");
      return res.status(500).json({
        error: 'RESEND_API_KEY environment variable is not configured. Please set RESEND_API_KEY in environment variables.'
      });
    }

    const resend = new Resend(apiKey.trim());
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'Ireme SchoolHub Administration <noreply@ndangira.rw>';

    let systemSubject = 'Ireme SchoolHub System Notification';
    if (type === 'institution_disabled') systemSubject = `⚠️ Action Required: Workspace Disabled for ${institutionName || 'Institution'}`;
    else if (type === 'institution_enabled') systemSubject = `✓ Institutional Workspace Re-Enabled: ${institutionName || 'Ireme SchoolHub'}`;
    else if (type === 'institution_accepted') systemSubject = `🎉 Registration Approved for ${institutionName || 'Your Institution'}`;
    else if (type === 'claim_profile') systemSubject = `💼 Ireme SchoolHub Profile Assigned: Claim Your Account as ${role?.toUpperCase() || 'Staff'}`;

    const data = await resend.emails.send({
      from: fromEmail,
      to: [recipientEmail],
      subject: systemSubject,
      html: emailHtml
    });

    console.log(`✓ System notification email (${type}) dispatched via Resend to ${recipientEmail}:`, data);

    return res.status(200).json({
      success: true,
      message: `System notification email (${type}) sent to ${recipientEmail}.`
    });
  } catch (error: any) {
    console.error("❌ Error sending system email via Resend:", error);
    return res.status(500).json({
      error: error?.message || 'Failed to send system notification email.'
    });
  }
}
