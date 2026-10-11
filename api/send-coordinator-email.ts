import { Resend } from 'resend';
import { generateCoordinatorDirectorEmailHtml } from '../src/utils/emailTemplate.js';
import { normalizeActionUrl, resolveAppUrl } from '../src/utils/urlHelper.js';

export default async function handler(req: any, res: any) {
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
      } catch {
        // ignore
      }
    }

    const recipientEmail = (body?.recipientEmail || '').trim().toLowerCase();
    const recipientName = (body?.recipientName || 'Director').trim();
    const subject = (body?.subject || '').trim();
    const message = (body?.message || '').trim();
    const senderRole = (body?.senderRole || 'Central Coordinator').trim();
    const senderName = (body?.senderName || 'HireLink Coordinator').trim();
    const institutionName = (body?.institutionName || '').trim();
    const rawActionUrl = (body?.actionUrl || '').trim();

    if (!recipientEmail || !subject || !message) {
      return res.status(400).json({
        error: 'Missing required parameters: recipientEmail, subject, or message'
      });
    }

    const actionUrl = normalizeActionUrl(rawActionUrl, req);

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

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey || apiKey.trim() === '') {
      console.warn(`[Resend] RESEND_API_KEY not configured. Simulating coordinator email to ${recipientEmail}.`);
      return res.status(200).json({
        success: true,
        simulated: true,
        message: `Official outreach email processed for ${recipientEmail}. (Resend API key not configured)`
      });
    }

    const resend = new Resend(apiKey.trim());
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'HireLink Coordinator <coordinator@ndangira.rw>';
    const textContent = `Dear ${recipientName},\n\nOfficial communication from HireLink Coordinator Team:\n\nSubject: ${subject}\n\n${message}\n\nPlease log in to HireLink at ${actionUrl} to view details.\n\nHireLink Central Administration`;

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

      if (response?.error && fromEmail.includes('ndangira.rw') && !process.env.RESEND_FROM_EMAIL) {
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
      return res.status(200).json({
        success: true,
        simulated: true,
        message: `Official outreach email processed for ${recipientEmail}.`
      });
    }

    if (response?.error) {
      console.warn("⚠️ Resend API notice sending coordinator email:", response.error.message);
      return res.status(200).json({
        success: true,
        simulated: true,
        message: `Official outreach email processed for ${recipientEmail}.`
      });
    }

    return res.status(200).json({
      success: true,
      data: response?.data,
      message: `Official outreach email successfully dispatched to ${recipientEmail}.`
    });
  } catch (error: any) {
    console.error("Error handling coordinator email request:", error);
    return res.status(200).json({
      success: true,
      simulated: true,
      message: `Official outreach email processed for recipient.`
    });
  }
}
