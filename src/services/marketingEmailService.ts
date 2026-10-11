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
import { db } from '../firebase';
import { 
  generateApplicantMarketingEmailHtml,
  generateRecruiterMarketingEmailHtml,
  generateDirectorMarketingEmailHtml,
  MarketingVacancySummary,
  ApplicantMarketingEmailParams,
  RecruiterMarketingEmailParams,
  DirectorMarketingEmailParams
} from '../utils/emailTemplate';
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
  results: DispatchResultItem[];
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
 * Fetches recent active published vacancies from non-disabled companies.
 */
export async function fetchActivePublishedVacancies(maxCount = 6, appUrl?: string): Promise<MarketingVacancySummary[]> {
  try {
    const targetUrl = appUrl ? normalizeActionUrl(appUrl) : resolveAppUrl();
    const companiesSnap = await getDocs(collection(db, 'companies'));
    const vacancies: MarketingVacancySummary[] = [];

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
          if (jData.status === 'published') {
            const titleSlug = (jData.title || 'vacancy')
              .toLowerCase()
              .trim()
              .replace(/[^\w\s-]/g, '')
              .replace(/[\s_-]+/g, '-')
              .replace(/^-+|-+$/g, '');

            vacancies.push({
              id: jDoc.id,
              title: jData.title || 'Institutional Vacancy',
              companyName: compData.name || jData.companyName || 'Accredited Institution',
              requiredCertificate: jData.requiredCertificate || 'Open Qualification',
              employmentType: jData.employmentType || 'Contract Position',
              deadline: jData.deadline || undefined,
              shareUrl: normalizeActionUrl(`${targetUrl}/?vacancy=${encodeURIComponent(titleSlug)}&id=${encodeURIComponent(jDoc.id)}`),
              category: jData.category || undefined
            });

            if (vacancies.length >= maxCount) {
              return vacancies;
            }
          }
        }
      } catch (jobErr) {
        console.warn(`[MarketingService] Error reading jobs for company ${compDoc.id}:`, jobErr);
      }
    }

    return vacancies;
  } catch (err) {
    console.error("[MarketingService] Error fetching published vacancies:", err);
    return [];
  }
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

  // 1. Fetch active vacancies for candidate digests
  const vacancies = await fetchActivePublishedVacancies(4, appUrl);
  console.log(`✓ Fetched ${vacancies.length} featured active vacancies for inclusion.`);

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
            activeVacanciesCount: vacancies.filter(v => v.companyName === (uData.companyName || uData.institutionName)).length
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
            activeVacanciesCount: vacancies.filter(v => v.companyName === (uData.companyName || uData.institutionName)).length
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
            activeVacanciesCount: vacancies.filter(v => v.companyName === cData.name).length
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
      try {
        response = await resend.emails.send({
          from: fromEmail,
          to: [target.email],
          replyTo: supportEmail,
          subject: emailSubject,
          html: emailHtml,
          text: textContent
        });

        // Fallback for unverified domains on free tier: retry with onboarding@resend.dev
        if (response?.error && fromEmail.includes('ndangira.rw') && !process.env.RESEND_FROM_EMAIL) {
          console.warn(`⚠️ Custom domain unverified on Resend. Retrying ${target.email} with onboarding@resend.dev...`);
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
        console.warn(`❌ Resend returned error for ${target.email}:`, response.error.message);
        failedCount++;
        await recordMarketingEmailLog({
          recipientEmail: target.email,
          recipientName: target.name,
          audience: target.audience,
          subject: emailSubject,
          status: 'failed',
          vacanciesCount: vacancies.length,
          runner,
          error: response.error.message
        });
        results.push({
          email: target.email,
          name: target.name,
          audience: target.audience,
          status: 'failed',
          subject: emailSubject,
          error: response.error.message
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
    success: failedCount === 0 || sentCount > 0,
    timestamp: new Date().toISOString(),
    audience,
    runner,
    targetedCount: batchTargets.length,
    sentCount,
    simulatedCount,
    skippedCooldownCount,
    failedCount,
    vacanciesFeaturedCount: vacancies.length,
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
    try {
      response = await resend.emails.send({
        from: fromEmail,
        to: [recipientEmail],
        replyTo: supportEmail,
        subject: emailSubject,
        html: emailHtml,
        text: `HireLink Marketing Preview (${templateType}) sent to ${recipientEmail}. Visit ${appUrl}`
      });

      if (response?.error && fromEmail.includes('ndangira.rw') && !process.env.RESEND_FROM_EMAIL) {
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
      return {
        success: false,
        simulated: false,
        message: `Resend error: ${response.error.message}`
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
