import { fetchActiveVacancyDigest } from '../src/services/marketingEmailService.js';
import { resolveAppUrl } from '../src/utils/urlHelper.js';

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    const appUrl = resolveAppUrl(req);
    const digest = await fetchActiveVacancyDigest(10, appUrl);

    return res.status(200).json({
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
    console.error("Error retrieving marketing statistics on Vercel:", err);
    return res.status(500).json({
      error: 'Failed to retrieve marketing statistics',
      details: err?.message || String(err)
    });
  }
}
