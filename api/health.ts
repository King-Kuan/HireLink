import { resolveAppUrl } from '../src/utils/urlHelper.js';

export default async function handler(req: any, res: any) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  const appUrl = resolveAppUrl(req);
  res.status(200).json({ 
    status: 'ok', 
    timestamp: new Date().toISOString(),
    resendConfigured: !!process.env.RESEND_API_KEY,
    cronSecretConfigured: !!(process.env.CRON_SECRET || process.env.MARKETING_DISPATCH_SECRET),
    appUrl
  });
}
