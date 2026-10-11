import { sendMarketingPreviewEmail } from '../src/services/marketingEmailService.js';
import { resolveAppUrl, normalizeActionUrl } from '../src/utils/urlHelper.js';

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

    const { recipientEmail, templateType = 'applicant' } = body || {};

    if (!recipientEmail || !recipientEmail.includes('@')) {
      return res.status(400).json({
        error: 'Missing or invalid recipientEmail parameter.'
      });
    }

    const rawAppUrl = body?.appUrl || req.query?.app_url;
    const appUrl = rawAppUrl ? normalizeActionUrl(rawAppUrl, req) : resolveAppUrl(req);

    const result = await sendMarketingPreviewEmail({
      recipientEmail: recipientEmail.trim(),
      templateType: templateType as any,
      appUrl
    });

    return res.status(200).json(result);
  } catch (error: any) {
    console.error("❌ Error sending marketing preview email via Vercel:", error);
    return res.status(500).json({
      success: false,
      error: error?.message || 'Failed to dispatch marketing preview email'
    });
  }
}
