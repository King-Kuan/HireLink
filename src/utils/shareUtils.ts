/**
 * Helper to generate clean, short, semantic share URLs for job vacancies.
 * Eliminates noisy/sensitive URL parameters (like raw database IDs, internal company IDs, etc.)
 * Produces clean slugged query parameters like: ?v=software-engineer-kigali-tech-hub-j_abc123
 * or ?vacancy=software-engineer&id=abc123
 */

export function createSlug(text: string): string {
  if (!text) return '';
  return text
    .toLowerCase()
    .trim()
    .replace(/[^\w\s-]/g, '')
    .replace(/[\s_-]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

/**
 * Builds a clean, human-readable share URL displaying the vacancy name prominently
 * without exposing sensitive backend fields or lengthy query parameters.
 */
export function buildVacancyShareUrl(job: { id: string; title: string; companyName?: string }): string {
  const origin = typeof window !== 'undefined' && window.location?.origin ? window.location.origin : '';
  const titleSlug = createSlug(job.title) || 'vacancy';
  const companySlug = createSlug(job.companyName || '') || 'partner';
  
  // Format: /?job=${titleSlug}-${companySlug}&id=${encodeURIComponent(job.id)}
  // Or /?v=${encodeURIComponent(job.id)}&title=${encodeURIComponent(job.title)}
  return `${origin}/?vacancy=${encodeURIComponent(titleSlug)}&id=${encodeURIComponent(job.id)}`;
}

/**
 * Parses query parameters from window.location.search to identify the requested vacancy ID or slug.
 */
export function parseVacancyDeepLink(search: string): { jobId: string | null; slug: string | null } {
  if (!search) return { jobId: null, slug: null };
  const params = new URLSearchParams(search);
  
  // Supports legacy ?jobId=, new ?id=, or ?v=
  const jobId = params.get('id') || params.get('jobId') || params.get('v') || null;
  const slug = params.get('vacancy') || params.get('title') || null;
  
  return { jobId, slug };
}
