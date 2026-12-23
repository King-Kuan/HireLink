import { dispatchPeriodicalMarketingEmails } from '../src/services/marketingEmailService.js';
import { resolveAppUrl, normalizeActionUrl } from '../src/utils/urlHelper.js';

export default async function handler(req: any, res: any) {
  // CORS Headers
  res.setHeader('Access-Control-Allow-Credentials', 'true');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET,OPTIONS,PATCH,DELETE,POST,PUT');
  res.setHeader(
    'Access-Control-Allow-Headers',
    'X-CSRF-Token, X-Requested-With, Accept, Accept-Version, Content-Length, Content-MD5, Content-Type, Date, X-Api-Version, Authorization, x-cron-secret, x-internal-source'
  );

  if (req.method === 'OPTIONS') {
    return res.status(200).end();
  }

  try {
    let body = req.body;
    if (typeof body === 'string' && body.trim().length > 0) {
      try {
        body = JSON.parse(body);
      } catch {
        // ignore JSON parse error
      }
    }

    const cronSecret = process.env.CRON_SECRET || process.env.MARKETING_DISPATCH_SECRET;
    const providedSecret =
      req.headers?.['x-cron-secret'] ||
      (typeof req.headers?.['authorization'] === 'string'
        ? req.headers['authorization'].replace(/^Bearer\s+/i, '').trim()
        : null) ||
      req.query?.secret ||
      body?.secret;

    const isAuthorizedDashboard = 
      req.headers?.['x-internal-source'] === 'coordinator_dashboard' || 
      body?.runner === 'manual_dashboard' ||
      body?.runner === 'coordinator_dashboard';

    // Security Gate: For external triggers, enforce CRON_SECRET if configured
    if (!isAuthorizedDashboard && cronSecret && cronSecret.trim() !== '') {
      if (!providedSecret || providedSecret.trim() !== cronSecret.trim()) {
        console.warn("[Security] Unauthorized attempt to trigger Vercel periodical marketing emails API.");
        return res.status(401).json({
          error: 'Unauthorized: Invalid or missing CRON_SECRET. Please provide matching x-cron-secret header or Bearer authorization token.'
        });
      }
    }

    const audience = req.query?.audience || body?.audience || 'all';
    const batchLimit = Number(req.query?.limit || body?.batchLimit || body?.limit) || 35;
    const dryRun = req.query?.dry_run === 'true' || Boolean(body?.dryRun);
    const force = req.query?.force === 'true' || Boolean(body?.force);
    const runner = body?.runner || (req.headers?.['x-vercel-cron'] ? 'vercel_cron' : 'vercel_serverless_api');

    // Automatically resolve the authoritative Vercel domain for CTA buttons
    const rawAppUrl = body?.appUrl || req.query?.app_url;
    const appUrl = rawAppUrl ? normalizeActionUrl(rawAppUrl, req) : resolveAppUrl(req);

    console.log(`[Vercel Serverless] Dispatching periodical marketing emails. Domain: ${appUrl}, Audience: ${audience}, Limit: ${batchLimit}`);

    const summary = await dispatchPeriodicalMarketingEmails({
      audience: audience as any,
      batchLimit,
      dryRun,
      force,
      runner: runner as any,
      appUrl
    });

    return res.status(200).json({
      success: summary.success,
      message: summary.success
        ? 'Periodical marketing email campaign completed successfully on Vercel.'
        : `Campaign finished with ${summary.failedCount} failed dispatch${summary.failedCount === 1 ? '' : 'es'}. Check recipient errors below.`,
      appUrl,
      summary
    });
  } catch (error: any) {
    console.error("❌ Error running Vercel send-periodical-emails API:", error);
    return res.status(500).json({
      error: error?.message || 'Failed to dispatch periodical marketing emails.',
      details: String(error)
    });
  }
}
