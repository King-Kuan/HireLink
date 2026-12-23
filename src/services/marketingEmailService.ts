import { Resend } from 'resend';
import { 
  collection, 
  getDocs, 
  setDoc, 
  doc, 
  query, 
  where, 
  orderBy, 
  limit as firestoreLimit 
} from 'firebase/firestore';
import { db } from '../firebase.js';
import { 
  generateApplicantMarketingEmailHtml,
  generateRecruiterMarketingEmailHtml,
  generateDirectorMarketingEmailHtml,
  MarketingVacancySummary,
  ApplicantMarketingEmailParams,
  RecruiterMarketingEmailParams,
  DirectorMarketingEmailParams
} from '../utils/emailTemplate.js';
import { resolveAppUrl, normalizeActionUrl } from '../utils/urlHelper.js';

export interface DispatchOptions {
  audience: 'all' | 'applicants' | 'recruiters' | 'directors';
  batchLimit?: number;
  dryRun?: boolean;
  force?: boolean;
  runner?: 'github_actions' | 'manual_dashboard' | 'api_trigger';
  appUrl?: string;
  supportEmail?: string;
}

export interface DispatchResultItem {
  email: string;
  name: string;
  audience: 'applicant' | 'recruiter' | 'director';
  status: 'sent' | 'simulated' | 'failed' | 'skipped_cooldown';
  subject: string;
  messageId?: string;
  error?: string;
  vacanciesCount?: number;
}

export interface DispatchSummary {
  success: boolean;
  timestamp: string;
  audience: string;
  runner: string;
  targetedCount: number;
  sentCount: number;
  simulatedCount: number;
  skippedCooldownCount: number;
  failedCount: number;
  vacanciesFeaturedCount: number;
  expiredVacanciesExcludedCount?: number;
  totalActiveVacanciesCount?: number;
  results: DispatchResultItem[];
}

export interface ActiveVacancyDigestResult {
  featuredVacancies: MarketingVacancySummary[];
  totalActiveCount: number;
  expiredExcludedCount: number;
  countsByCompany: Record<string, number>;
}

/**
 * Determines whether a job posting's application deadline has passed.
 * - Date-only strings (YYYY-MM-DD) are treated as valid through the end of that UTC day (23:59:59.999Z).
 * - Full ISO/datetime strings are compared directly against nowMs.
 * - Missing or unparseable deadlines return false (treated as open-ended).
 */
export function isJobExpired(deadline?: string | null, nowMs: number = Date.now()): boolean {
  if (!deadline || typeof deadline !== 'string') return false;
  const trimmed = deadline.trim();
  if (!trimmed) return false;

  let deadlineMs: number;
  if (/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    deadlineMs = Date.parse(`${trimmed}T23:59:59.999Z`);
  } else {
    deadlineMs = Date.parse(trimmed);
  }

  if (Number.isNaN(deadlineMs)) return false;
  return nowMs > deadlineMs;
}

function isDomainVerificationError(errorMessage?: string): boolean {
  if (!errorMessage) return false;
  const msg = errorMessage.toLowerCase();
  return (
    msg.includes('not verified') ||
    msg.includes('verify a domain') ||
    msg.includes('domain is not verified') ||
    msg.includes('invalid `from`') ||
    msg.includes('invalid from')
  );
}

function formatResendErrorMessage(errorMessage: string, fallbackUsed: boolean): string {
  const lower = errorMessage.toLowerCase();
  if (lower.includes('only send testing emails to your own email address') || lower.includes('testing emails')) {
    return fallbackUsed
      ? `${errorMessage} (Sender domain is not verified on Resend yet, so only your verified Resend account email can receive test emails until the domain is verified in Resend.)`
      : errorMessage;
  }
  return errorMessage;
}

// Throttle helper to respect Resend's 2 requests/second rate limit
function delay(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

// Lazy Resend Client initializer
export function getResendClient(): Resend | null {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey || apiKey.trim() === '') {
    return null;
  }
  return new Resend(apiKey.trim());
}

/**
 * Scans published vacancies from active institutions, strictly excluding expired,
 * non-published, or deletion-requested jobs.
 */
export async function fetchActiveVacancyDigest(maxFeaturedCount = 6, appUrl?: string): Promise<ActiveVacancyDigestResult> {
  try {
    const targetUrl = appUrl ? normalizeActionUrl(appUrl) : resolveAppUrl();
    const companiesSnap = await getDocs(collection(db, 'companies'));
    const allActiveVacancies: (MarketingVacancySummary & { sortTime: number })[] = [];
    const countsByCompany: Record<string, number> = {};
    let expiredExcludedCount = 0;
    const nowMs = Date.now();

    for (const compDoc of companiesSnap.docs) {
      const compData = compDoc.data();
      // Skip disabled, cancelled, or inactive institutions
      if (compData.status === 'disabled' || compData.status === 'cancelled' || compData.billingStatus === 'Cancelled') {
        continue;
      }

      try {
        const jobsSnap = await getDocs(collection(db, 'companies', compDoc.id, 'jobs'));
        for (const jDoc of jobsSnap.docs) {
          const jData = jDoc.data();
          // Strictly require published status and exclude deletion-requested vacancies
          if (jData.status !== 'published' || jData.deletionRequested === true) {
            continue;
          }

          // Strictly exclude expired vacancies from outbound emails
          if (isJobExpired(jData.deadline, nowMs)) {
            expiredExcludedCount++;
            continue;
          }

          const titleSlug = (jData.title || 'vacancy')
            .toLowerCase()
            .trim()
            .replace(/[^\w\s-]/g, '')
            .replace(/[\s_-]+/g, '-')
            .replace(/^-+|-+$/g, '');

          const companyName = compData.name || jData.companyName || 'Accredited Institution';
          const companyKey = companyName.trim().toLowerCase();
          countsByCompany[companyKey] = (countsByCompany[companyKey] || 0) + 1;

          const createdRaw = jData.publishedAt || jData.createdAt || '';
          const parsedCreated = createdRaw ? Date.parse(createdRaw) : 0;

          allActiveVacancies.push({
            id: jDoc.id,
            title: jData.title || 'Institutional Vacancy',
            companyName,
            requiredCertificate: jData.requiredCertificate || 'Open Qualification',
            employmentType: jData.employmentType || 'Contract Position',
            deadline: jData.deadline || undefined,
            shareUrl: normalizeActionUrl(`${targetUrl}/?vacancy=${encodeURIComponent(titleSlug)}&id=${encodeURIComponent(jDoc.id)}`),
            category: jData.category || undefined,
            sortTime: Number.isNaN(parsedCreated) ? 0 : parsedCreated
          });
        }
      } catch (jobErr) {
        console.warn(`[MarketingService] Error reading jobs for company ${compDoc.id}:`, jobErr);
      }
    }

    // Prioritize most recently published active vacancies
    allActiveVacancies.sort((a, b) => b.sortTime - a.sortTime);
    const featuredVacancies: MarketingVacancySummary[] = allActiveVacancies
      .slice(0, Math.max(0, maxFeaturedCount))
      .map(({ sortTime: _sortTime, ...rest }) => rest);

    if (expiredExcludedCount > 0) {
      console.log(`✓ Excluded ${expiredExcludedCount} expired published vacanc${expiredExcludedCount === 1 ? 'y' : 'ies'} from email digest.`);
    }

    return {
      featuredVacancies,
      totalActiveCount: allActiveVacancies.length,
      expiredExcludedCount,
      countsByCompany
    };
  } catch (err) {
    console.error("[MarketingService] Error fetching published vacancies:", err);
    return {
      featuredVacancies: [],
      totalActiveCount: 0,
      expiredExcludedCount: 0,
      countsByCompany: {}
    };
  }
}

/**
 * Fetches recent active (non-expired) published vacancies from non-disabled companies.
 */
export async function fetchActivePublishedVacancies(maxCount = 6, appUrl?: string): Promise<MarketingVacancySummary[]> {
  const digest = await fetchActiveVacancyDigest(maxCount, appUrl);
  return digest.featuredVacancies;
}

/**
 * Checks if a recipient has received a marketing email within the cooldown window (default 7 days).
 */
export async function checkRecipientCooldown(email: string, cooldownDays = 7): Promise<boolean> {
  try {
    const cutoffTime = new Date(Date.now() - cooldownDays * 24 * 60 * 60 * 1000).toISOString();
    const logsRef = collection(db, 'marketing_email_logs');
    const q = query(
      logsRef,
      where('recipientEmail', '==', email.toLowerCase().trim()),
      where('status', 'in', ['sent', 'simulated']),
      firestoreLimit(1)
    );
    const snap = await getDocs(q);

    if (snap.empty) return false;

    // Verify timestamp if within cutoff
    const docData = snap.docs[0].data();
    if (docData.sentAt && docData.sentAt > cutoffTime) {
      return true; // Still in cooldown
    }

    return false;
  } catch (err) {
    console.warn("[MarketingService] Error checking cooldown log (proceeding safely):", err);
    return false;
  }
}

/**
 * Records a marketing email dispatch to Firestore for telemetry, audit, and deduplication.
 */
export async function recordMarketingEmailLog(logItem: {
  recipientEmail: string;
  recipientName: string;
  audience: 'applicant' | 'recruiter' | 'director';
  subject: string;
  status: 'sent' | 'simulated' | 'failed' | 'skipped_cooldown';
  vacanciesCount: number;
  messageId?: string;
  runner: string;
  error?: string;
}): Promise<void> {
  try {
    const logId = `mkt_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
    await setDoc(doc(db, 'marketing_email_logs', logId), {
      ...logItem,
      recipientEmail: logItem.recipientEmail.toLowerCase().trim(),
      sentAt: new Date().toISOString()
    });
  } catch (err) {
    console.warn("[MarketingService] Could not write marketing email log:", err);
  }
}

/**
 * Executes a periodical marketing email dispatch campaign.
 */
export async function dispatchPeriodicalMarketingEmails(options: DispatchOptions): Promise<DispatchSummary> {
  const targetAppUrl = options.appUrl ? normalizeActionUrl(options.appUrl) : resolveAppUrl();
  const {
    audience = 'all',
    batchLimit = 35,
    dryRun = false,
    force = false,
    runner = 'manual_dashboard',
    appUrl = targetAppUrl,
    supportEmail = 'support@ndangira.rw'
  } = options;

  console.log(`\n========================================================`);
  console.log(`📣 HireLink Marketing Dispatcher Starting`);
  console.log(`Target Audience: ${audience.toUpperCase()}`);
  console.log(`Mode: ${dryRun ? 'DRY-RUN (Preview Only)' : 'LIVE DISPATCH'}`);
  console.log(`Batch Limit: ${batchLimit} | Force Override: ${force}`);
  console.log(`Runner: ${runner}`);
  console.log(`========================================================\n`);

  const resend = getResendClient();
  const isResendConfigured = Boolean(resend);

  if (!isResendConfigured && !dryRun) {
    console.warn("⚠️ RESEND_API_KEY is not configured. Emails will be recorded in simulated mode.");
  }

  // 1. Fetch active (non-expired) vacancies for candidate digests & accurate institution counts
  const vacancyDigest = await fetchActiveVacancyDigest(4, appUrl);
  const vacancies = vacancyDigest.featuredVacancies;
  const getCompanyActiveCount = (companyName?: string): number => {
    if (!companyName) return 0;
    return vacancyDigest.countsByCompany[companyName.trim().toLowerCase()] || 0;
  };
  console.log(`✓ Fetched ${vacancies.length} featured active vacancies (${vacancyDigest.totalActiveCount} total active, ${vacancyDigest.expiredExcludedCount} expired excluded).`);

  // 2. Fetch target users from Firestore
  interface TargetRecipient {
    email: string;
    name: string;
    audience: 'applicant' | 'recruiter' | 'director';
    companyName?: string;
    profileComplete?: boolean;
    activeVacanciesCount?: number;
  }

  const targets: TargetRecipient[] = [];
  const seenEmails = new Set<string>();

  // Helper to safely add targets
  const addTarget = (t: TargetRecipient) => {
    const cleanEmail = (t.email || '').toLowerCase().trim();
    if (!cleanEmail || !cleanEmail.includes('@') || seenEmails.has(cleanEmail)) return;
    seenEmails.add(cleanEmail);
    targets.push({ ...t, email: cleanEmail });
  };

  try {
    // A. APPLICANTS (candidates)
    if (audience === 'all' || audience === 'applicants') {
      const candidatesSnap = await getDocs(collection(db, 'candidates'));
      candidatesSnap.docs.forEach(cDoc => {
        const cData = cDoc.data();
        if (cData.email) {
          addTarget({
            email: cData.email,
            name: cData.name || 'Candidate',
            audience: 'applicant',
            profileComplete: Boolean(cData.profileComplete || cData.idCardNumber)
          });
        }
      });

      // Also scan users collection for role candidate
      const candidateUsersSnap = await getDocs(query(collection(db, 'users'), where('role', '==', 'candidate')));
      candidateUsersSnap.docs.forEach(uDoc => {
        const uData = uDoc.data();
        if (uData.email) {
          addTarget({
            email: uData.email,
            name: uData.name || 'Candidate',
            audience: 'applicant',
            profileComplete: Boolean(uData.profileComplete)
          });
        }
      });
    }

    // B. RECRUITERS
    if (audience === 'all' || audience === 'recruiters') {
      const recruiterUsersSnap = await getDocs(query(collection(db, 'users'), where('role', '==', 'recruiter')));
      recruiterUsersSnap.docs.forEach(uDoc => {
        const uData = uDoc.data();
        if (uData.email) {
          addTarget({
            email: uData.email,
            name: uData.name || 'Hiring Recruiter',
            audience: 'recruiter',
            companyName: uData.companyName || uData.institutionName || 'Your Institution',
            activeVacanciesCount: getCompanyActiveCount(uData.companyName || uData.institutionName)
          });
        }
      });
    }

    // C. DIRECTORS
    if (audience === 'all' || audience === 'directors') {
      const directorUsersSnap = await getDocs(query(collection(db, 'users'), where('role', '==', 'director')));
      directorUsersSnap.docs.forEach(uDoc => {
        const uData = uDoc.data();
        if (uData.email) {
          addTarget({
            email: uData.email,
            name: uData.name || 'Director',
            audience: 'director',
            companyName: uData.companyName || uData.institutionName || 'Institutional Directorate',
            activeVacanciesCount: getCompanyActiveCount(uData.companyName || uData.institutionName)
          });
        }
      });

      // Also scan companies collection for directors contactEmail
      const companiesSnap = await getDocs(collection(db, 'companies'));
      companiesSnap.docs.forEach(cDoc => {
        const cData = cDoc.data();
        if (cData.contactEmail && (cData.status !== 'disabled' && cData.status !== 'cancelled')) {
          addTarget({
            email: cData.contactEmail,
            name: cData.directorName || 'Director',
            audience: 'director',
            companyName: cData.name || 'Accredited Institution',
            activeVacanciesCount: getCompanyActiveCount(cData.name)
          });
        }
      });
    }
  } catch (fetchErr) {
    console.error("[MarketingService] Error loading target user pool:", fetchErr);
  }

  console.log(`✓ Located ${targets.length} total unique potential recipients.`);

  // Apply batch limit for Resend free tier budget compliance
  const batchTargets = targets.slice(0, batchLimit);
  console.log(`✓ Processing batch of ${batchTargets.length} recipients for this cycle.`);

  const results: DispatchResultItem[] = [];
  let sentCount = 0;
  let simulatedCount = 0;
  let skippedCooldownCount = 0;
  let failedCount = 0;

  for (const target of batchTargets) {
    // 3. Deduplication check (Skip if emailed within last 7 days unless force is enabled)
    if (!force) {
      const inCooldown = await checkRecipientCooldown(target.email, 7);
      if (inCooldown) {
        console.log(`⏩ [Skipped - Cooldown] ${target.email} was contacted recently.`);
        skippedCooldownCount++;
        results.push({
          email: target.email,
          name: target.name,
          audience: target.audience,
          status: 'skipped_cooldown',
          subject: 'Skipped: In 7-day cooldown'
        });
        continue;
      }
    }

    // 4. Construct customized, professional marketing email HTML & Subject
    let emailHtml = '';
    let emailSubject = '';
    let textContent = '';

    if (target.audience === 'applicant') {
      emailSubject = `HireLink Career Digest • Fresh Opportunities & Assessment Status`;
      emailHtml = generateApplicantMarketingEmailHtml({
        recipientEmail: target.email,
        recipientName: target.name,
        vacancies,
        appUrl,
        profileComplete: target.profileComplete
      });
      textContent = `Hello ${target.name},\n\nNew opportunities are currently open on HireLink.\n\nBrowse open vacancies and ensure your candidate profile is 100% complete at: ${appUrl}\n\nHireLink Recruitment Team`;
    } else if (target.audience === 'recruiter') {
      emailSubject = `HireLink Recruiter Update • Accelerate Hiring at ${target.companyName || 'Your Institution'}`;
      emailHtml = generateRecruiterMarketingEmailHtml({
        recipientEmail: target.email,
        recipientName: target.name,
        companyName: target.companyName || 'Your Institution',
        activeVacanciesCount: target.activeVacanciesCount,
        totalCandidatePool: Math.max(120, targets.filter(t => t.audience === 'applicant').length),
        appUrl,
        supportEmail
      });
      textContent = `Dear ${target.name},\n\nAccelerate your hiring at ${target.companyName || 'your institution'} with pre-vetted, assessment-verified candidates.\n\nPost a new vacancy in 2 minutes: ${appUrl}\n\nDedicated support: ${supportEmail}\n\nHireLink Team`;
    } else {
      // Director
      emailSubject = `HireLink Directorate • Executive Staffing Briefing for ${target.companyName || 'Your Institution'}`;
      emailHtml = generateDirectorMarketingEmailHtml({
        recipientEmail: target.email,
        directorName: target.name,
        institutionName: target.companyName || 'Your Institution',
        activeVacanciesCount: target.activeVacanciesCount,
        appUrl,
        supportEmail
      });
      textContent = `Dear Director ${target.name},\n\nExecutive briefing regarding institutional talent acquisition at ${target.companyName || 'your institution'}.\n\nAccess your director portal: ${appUrl}\nDirect advisory line: ${supportEmail}\n\nHireLink Institutional Relations`;
    }

    // 5. Dispatch or Simulate
    if (dryRun) {
      console.log(`[Dry-Run Preview] Prepared email for ${target.email} (${target.audience}): "${emailSubject}"`);
      simulatedCount++;
      results.push({
        email: target.email,
        name: target.name,
        audience: target.audience,
        status: 'simulated',
        subject: emailSubject,
        vacanciesCount: vacancies.length
      });
      continue;
    }

    if (!resend) {
      // Resend API key not configured: Record as simulated
      console.log(`[Simulated - No Resend Key] ${target.email} (${target.audience}): "${emailSubject}"`);
      simulatedCount++;
      await recordMarketingEmailLog({
        recipientEmail: target.email,
        recipientName: target.name,
        audience: target.audience,
        subject: emailSubject,
        status: 'simulated',
        vacanciesCount: vacancies.length,
        runner
      });
      results.push({
        email: target.email,
        name: target.name,
        audience: target.audience,
        status: 'simulated',
        subject: emailSubject,
        vacanciesCount: vacancies.length
      });
      continue;
    }

    // Live Send via Resend with Rate Limiting Throttle
    try {
      const fromEmail = process.env.RESEND_FROM_EMAIL || 'HireLink <marketing@ndangira.rw>';

      let response: any;
      let usedOnboardingFallback = false;
      try {
        response = await resend.emails.send({
          from: fromEmail,
          to: [target.email],
          replyTo: supportEmail,
          subject: emailSubject,
          html: emailHtml,
          text: textContent
        });

        // Fallback for unverified domains: retry with onboarding@resend.dev
        if (
          response?.error &&
          !fromEmail.includes('onboarding@resend.dev') &&
          (isDomainVerificationError(response.error.message) || (fromEmail.includes('ndangira.rw') && !process.env.RESEND_FROM_EMAIL))
        ) {
          console.warn(`⚠️ Custom domain unverified on Resend. Retrying ${target.email} with onboarding@resend.dev...`);
          usedOnboardingFallback = true;
          response = await resend.emails.send({
            from: 'HireLink <onboarding@resend.dev>',
            to: [target.email],
            replyTo: supportEmail,
            subject: emailSubject,
            html: emailHtml,
            text: textContent
          });
        }
      } catch (sdkErr: any) {
        console.warn(`⚠️ Resend SDK exception for ${target.email}:`, sdkErr?.message || sdkErr);
        response = { error: { message: sdkErr?.message || 'SDK exception' } };
      }

      if (response?.error) {
        const friendlyError = formatResendErrorMessage(response.error.message || 'Unknown Resend error', usedOnboardingFallback);
        console.warn(`❌ Resend returned error for ${target.email}:`, friendlyError);
        failedCount++;
        await recordMarketingEmailLog({
          recipientEmail: target.email,
          recipientName: target.name,
          audience: target.audience,
          subject: emailSubject,
          status: 'failed',
          vacanciesCount: vacancies.length,
          runner,
          error: friendlyError
        });
        results.push({
          email: target.email,
          name: target.name,
          audience: target.audience,
          status: 'failed',
          subject: emailSubject,
          error: friendlyError
        });
      } else {
        const messageId = response?.data?.id || `res_${Date.now()}`;
        console.log(`✓ Dispatched marketing email to ${target.email} (${target.audience}) [${messageId}]`);
        sentCount++;
        await recordMarketingEmailLog({
          recipientEmail: target.email,
          recipientName: target.name,
          audience: target.audience,
          subject: emailSubject,
          status: 'sent',
          messageId,
          vacanciesCount: vacancies.length,
          runner
        });
        results.push({
          email: target.email,
          name: target.name,
          audience: target.audience,
          status: 'sent',
          subject: emailSubject,
          messageId,
          vacanciesCount: vacancies.length
        });
      }

      // Safe throttle delay (600ms) to ensure <= 2 req/s Resend API compliance
      await delay(600);

    } catch (sendErr: any) {
      console.error(`❌ Unexpected error sending to ${target.email}:`, sendErr);
      failedCount++;
      results.push({
        email: target.email,
        name: target.name,
        audience: target.audience,
        status: 'failed',
        subject: emailSubject,
        error: sendErr?.message || String(sendErr)
      });
    }
  }

  const summary: DispatchSummary = {
    success: failedCount === 0 || sentCount > 0 || simulatedCount > 0,
    timestamp: new Date().toISOString(),
    audience,
    runner,
    targetedCount: batchTargets.length,
    sentCount,
    simulatedCount,
    skippedCooldownCount,
    failedCount,
    vacanciesFeaturedCount: vacancies.length,
    expiredVacanciesExcludedCount: vacancyDigest.expiredExcludedCount,
    totalActiveVacanciesCount: vacancyDigest.totalActiveCount,
    results
  };

  console.log(`\n========================================================`);
  console.log(`📊 Marketing Campaign Summary:`);
  console.log(`Sent: ${sentCount} | Simulated: ${simulatedCount} | Skipped: ${skippedCooldownCount} | Failed: ${failedCount}`);
  console.log(`========================================================\n`);

  return summary;
}

/**
 * Sends a single test preview email immediately to verify Resend setup.
 */
export async function sendMarketingPreviewEmail(params: {
  recipientEmail: string;
  templateType: 'applicant' | 'recruiter' | 'director';
  appUrl?: string;
  supportEmail?: string;
}): Promise<{ success: boolean; simulated: boolean; message: string; messageId?: string }> {
  const targetAppUrl = params.appUrl ? normalizeActionUrl(params.appUrl) : resolveAppUrl();
  const {
    recipientEmail,
    templateType,
    appUrl = targetAppUrl,
    supportEmail = 'support@ndangira.rw'
  } = params;

  if (!recipientEmail || !recipientEmail.includes('@')) {
    throw new Error('Valid recipient email address is required.');
  }

  const vacancies = await fetchActivePublishedVacancies(3, appUrl);
  const sampleVacancies: MarketingVacancySummary[] = vacancies.length > 0 ? vacancies : [
    {
      id: 'sample_vac_1',
      title: 'Senior Mathematics & Physics Instructor',
      companyName: 'Kigali International Leadership Academy',
      requiredCertificate: 'Bachelor of Science in Education (A0)',
      employmentType: 'Permanent Position',
      deadline: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      shareUrl: `${appUrl}/?vacancy=senior-instructor&id=sample_vac_1`
    },
    {
      id: 'sample_vac_2',
      title: 'Institutional Accountant & Financial Officer',
      companyName: 'Rwanda Technical Polytechnic Institute',
      requiredCertificate: 'Bachelor in Accounting / Finance (A0)',
      employmentType: 'Contract Position',
      deadline: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000).toISOString(),
      shareUrl: `${appUrl}/?vacancy=institutional-accountant&id=sample_vac_2`
    }
  ];

  let emailHtml = '';
  let emailSubject = '';

  if (templateType === 'applicant') {
    emailSubject = `[TEST PREVIEW] HireLink Career Digest • Fresh Vacancies & Assessment Status`;
    emailHtml = generateApplicantMarketingEmailHtml({
      recipientEmail,
      recipientName: recipientEmail.split('@')[0],
      vacancies: sampleVacancies,
      appUrl,
      profileComplete: true
    });
  } else if (templateType === 'recruiter') {
    emailSubject = `[TEST PREVIEW] HireLink Recruiter Update • Accelerate Your Hiring`;
    emailHtml = generateRecruiterMarketingEmailHtml({
      recipientEmail,
      recipientName: recipientEmail.split('@')[0],
      companyName: 'Sample Accredited Institution',
      activeVacanciesCount: sampleVacancies.length,
      totalCandidatePool: 850,
      appUrl,
      supportEmail
    });
  } else {
    emailSubject = `[TEST PREVIEW] HireLink Directorate • Executive Staffing Briefing`;
    emailHtml = generateDirectorMarketingEmailHtml({
      recipientEmail,
      directorName: recipientEmail.split('@')[0],
      institutionName: 'Sample Accredited Academy',
      activeVacanciesCount: sampleVacancies.length,
      appUrl,
      supportEmail
    });
  }

  const resend = getResendClient();

  if (!resend) {
    return {
      success: true,
      simulated: true,
      message: `Test email (${templateType}) preview generated successfully. (Resend API key not set in environment, simulated to ${recipientEmail})`
    };
  }

  try {
    const fromEmail = process.env.RESEND_FROM_EMAIL || 'HireLink <marketing@ndangira.rw>';

    let response: any;
    let usedOnboardingFallback = false;
    try {
      response = await resend.emails.send({
        from: fromEmail,
        to: [recipientEmail],
        replyTo: supportEmail,
        subject: emailSubject,
        html: emailHtml,
        text: `HireLink Marketing Preview (${templateType}) sent to ${recipientEmail}. Visit ${appUrl}`
      });

      if (
        response?.error &&
        !fromEmail.includes('onboarding@resend.dev') &&
        (isDomainVerificationError(response.error.message) || (fromEmail.includes('ndangira.rw') && !process.env.RESEND_FROM_EMAIL))
      ) {
        usedOnboardingFallback = true;
        response = await resend.emails.send({
          from: 'HireLink <onboarding@resend.dev>',
          to: [recipientEmail],
          replyTo: supportEmail,
          subject: emailSubject,
          html: emailHtml,
          text: `HireLink Marketing Preview (${templateType}) sent to ${recipientEmail}. Visit ${appUrl}`
        });
      }
    } catch (e: any) {
      return {
        success: false,
        simulated: false,
        message: `Resend dispatch failed: ${e?.message || e}`
      };
    }

    if (response?.error) {
      const friendlyError = formatResendErrorMessage(response.error.message || 'Unknown Resend error', usedOnboardingFallback);
      return {
        success: false,
        simulated: false,
        message: `Resend error: ${friendlyError}`
      };
    }

    return {
      success: true,
      simulated: false,
      message: `Test preview email successfully sent to ${recipientEmail}! Check your inbox.`,
      messageId: response?.data?.id
    };
  } catch (err: any) {
    return {
      success: false,
      simulated: false,
      message: `Unexpected error: ${err?.message || err}`
    };
  }
}
