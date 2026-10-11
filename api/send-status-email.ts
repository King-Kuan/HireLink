import { Resend } from 'resend';
import { generateCandidateStatusEmailHtml } from '../src/utils/emailTemplate.js';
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

    const { recipientEmail, recipientName, jobTitle, companyName, stage, note, actionUrl: rawActionUrl } = body || {};

    if (!recipientEmail || !jobTitle || !companyName || !stage) {
      return res.status(400).json({
        error: 'Missing required parameters: recipientEmail, jobTitle, companyName, or stage'
      });
    }

    const actionUrl = normalizeActionUrl(rawActionUrl, req);

    const emailHtml = generateCandidateStatusEmailHtml({
      recipientEmail,
      recipientName: recipientName || 'Candidate',
      jobTitle,
      companyName,
      stage,
      note,
      actionUrl
    });

    const apiKey = process.env.RESEND_API_KEY;
    if (!apiKey || apiKey.trim() === '') {
      console.warn("⚠️ RESEND_API_KEY is not configured in Vercel environment variables.");
      return res.status(200).json({
        success: true,
        simulated: true,
        message: `Candidate status notification email (${stage}) recorded for ${recipientEmail}. (Resend API key not configured)`
      });
    }

    const resend = new Resend(apiKey.trim());
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'HireLink Recruitment <noreply@ndangira.rw>';

    let stageSubject = 'Application Status Update';
    if (stage === 'shortlisted') stageSubject = `🎉 You have been Shortlisted for ${jobTitle}!`;
    else if (stage === 'waiting_list') stageSubject = `⏳ Exam Complete: Placed on Waiting List for ${jobTitle}`;
    else if (stage === 'rejected') stageSubject = `Application Status Update for ${jobTitle}`;
    else if (stage === 'interview') stageSubject = `🎙️ Advanced to Interview Stage for ${jobTitle}`;
    else if (stage === 'offer') stageSubject = `📜 Job Offer Extended for ${jobTitle}`;

    let data: any;
    try {
      data = await resend.emails.send({
        from: fromEmail,
        to: [recipientEmail],
        subject: `HireLink • ${stageSubject}`,
        html: emailHtml
      });

      if (data?.error && fromEmail.includes('ndangira.rw') && !process.env.RESEND_FROM_EMAIL) {
        console.warn("⚠️ Custom domain unverified on Resend. Retrying with onboarding@resend.dev:", data.error.message);
        data = await resend.emails.send({
          from: 'HireLink Recruitment <onboarding@resend.dev>',
          to: [recipientEmail],
          subject: `HireLink • ${stageSubject}`,
          html: emailHtml
        });
      }
    } catch (sendErr: any) {
      console.warn("Resend send error:", sendErr);
      throw sendErr;
    }

    console.log(`✓ Candidate status email (${stage}) dispatched via Resend to ${recipientEmail}:`, data);

    return res.status(200).json({
      success: true,
      message: `Candidate status notification email sent to ${recipientEmail}.`
    });
  } catch (error: any) {
    console.error("❌ Error sending candidate status email via Resend on Vercel:", error);
    return res.status(500).json({
      error: error?.message || 'Failed to send candidate status notification email.'
    });
  }
}
