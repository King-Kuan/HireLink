/**
 * Utility to resolve the authoritative public application URL across all execution environments:
 * - Vercel Serverless Functions (req.headers, process.env.APP_URL, process.env.VERCEL_PROJECT_PRODUCTION_URL, process.env.VERCEL_URL)
 * - Node.js Express server (req.headers, process.env.APP_URL)
 * - Browser / Frontend Client (window.location.origin)
 * - GitHub Actions Runner (process.env.APP_URL, vars.APP_URL)
 * 
 * Ensures all Call-To-Action (CTA) buttons, vacancy links, reset links, and verification URLs
 * point to the live Vercel domain or configured custom domain rather than any static fallback.
 */

export function resolveAppUrl(req?: any): string {
  // 1. If explicit environment variable is set (Vercel env vars or GitHub Actions env/vars)
  const envAppUrl = 
    process.env.APP_URL || 
    process.env.APPURL ||
    process.env.VITE_APP_URL || 
    process.env.NEXT_PUBLIC_APP_URL || 
    process.env.VITE_PUBLIC_APP_URL;

  if (envAppUrl && envAppUrl.trim() !== '') {
    let clean = envAppUrl.trim();
    if (!clean.startsWith('http://') && !clean.startsWith('https://')) {
      clean = `https://${clean}`;
    }
    return clean.replace(/\/+$/, '');
  }

  // 2. Server-side Request Context: Inspect incoming HTTP headers from Vercel edge/proxy
  if (req && typeof req === 'object') {
    // A. Forwarded host (Vercel always injects x-forwarded-host)
    const forwardedHost = req.headers?.['x-forwarded-host'] || (req.get ? req.get('x-forwarded-host') : null);
    const forwardedProto = req.headers?.['x-forwarded-proto'] || (req.get ? req.get('x-forwarded-proto') : null) || 'https';
    
    if (forwardedHost) {
      const host = Array.isArray(forwardedHost) ? forwardedHost[0] : String(forwardedHost).split(',')[0].trim();
      return `${forwardedProto}://${host}`.replace(/\/+$/, '');
    }

    // B. Direct Host header
    const hostHeader = req.headers?.['host'] || (req.get ? req.get('host') : null);
    if (hostHeader && !hostHeader.includes('localhost') && !hostHeader.includes('127.0.0.1')) {
      const host = Array.isArray(hostHeader) ? hostHeader[0] : String(hostHeader).split(',')[0].trim();
      return `https://${host}`.replace(/\/+$/, '');
    }
  }

  // 3. Vercel System Environment Variables (automatically present on Vercel deployments)
  const vercelProductionUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  if (vercelProductionUrl && vercelProductionUrl.trim() !== '') {
    return `https://${vercelProductionUrl.trim()}`.replace(/\/+$/, '');
  }

  const vercelUrl = process.env.VERCEL_URL || process.env.VERCEL_BRANCH_URL;
  if (vercelUrl && vercelUrl.trim() !== '') {
    return `https://${vercelUrl.trim()}`.replace(/\/+$/, '');
  }

  // 4. Browser / Client-side context
  if (typeof window !== 'undefined' && window.location?.origin) {
    return window.location.origin.replace(/\/+$/, '');
  }

  // 5. Default production domain fallback
  return 'https://ndangira.rw';
}

/**
 * Normalizes any action URL (e.g., CTA button href) to guarantee it uses the authoritative base domain
 * while preserving deep-link query parameters, paths, or tokens.
 */
export function normalizeActionUrl(url: string | undefined, req?: any): string {
  const baseUrl = resolveAppUrl(req);
  if (!url || url.trim() === '') {
    return baseUrl;
  }

  const trimmed = url.trim();

  // If already starts with http/https
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    try {
      const parsed = new URL(trimmed);
      const hostLower = parsed.hostname.toLowerCase();
      const baseParsed = new URL(baseUrl);

      // If the URL points to an old hardcoded placeholder domain or local host,
      // and a distinct Vercel / APP_URL is active, rewrite to the current baseUrl
      if (
        (hostLower === 'hirelink.rw' || 
         hostLower === 'ndangira.rw' || 
         hostLower === 'localhost' || 
         hostLower === '127.0.0.1') && 
        baseParsed.hostname.toLowerCase() !== hostLower
      ) {
        const path = parsed.pathname === '/' ? '' : parsed.pathname;
        return `${baseUrl}${path}${parsed.search}${parsed.hash}` || baseUrl;
      }
      return trimmed;
    } catch {
      return trimmed;
    }
  }

  // Relative path (e.g. "/?vacancy=abc" or "auth")
  const pathWithSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return `${baseUrl}${pathWithSlash}`;
}
