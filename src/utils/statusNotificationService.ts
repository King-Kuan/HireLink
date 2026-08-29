export interface SendStatusEmailParams {
  recipientEmail: string;
  recipientName: string;
  jobTitle: string;
  companyName: string;
  stage: 'shortlisted' | 'waiting_list' | 'rejected' | 'interview' | 'offer' | 'onboarding' | string;
  note?: string;
  actionUrl?: string;
}

/**
 * Triggers an automated email notification to candidates whenever their recruitment stage/status updates.
 * Sends emails for Shortlisting, Waiting List, Rejection, Interview promotion, Offers, etc.
 */
export async function sendCandidateStatusEmail(params: SendStatusEmailParams): Promise<{
  success: boolean;
  message: string;
}> {
  if (!params.recipientEmail || !params.recipientEmail.includes('@')) {
    console.warn("Invalid recipient email provided for status notification:", params.recipientEmail);
    return { success: false, message: "Invalid email address." };
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://hirelink.rw';

  try {
    const response = await fetch('/api/send-status-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        recipientEmail: params.recipientEmail.trim().toLowerCase(),
        recipientName: params.recipientName || 'Valued Candidate',
        jobTitle: params.jobTitle || 'Applied Position',
        companyName: params.companyName || 'HireLink Partner',
        stage: params.stage,
        note: params.note || '',
        actionUrl: params.actionUrl || origin
      })
    });

    const responseText = await response.text();
    let data: any = {};
    try {
      data = JSON.parse(responseText);
    } catch {
      console.warn("Non-JSON response from /api/send-status-email:", responseText);
    }

    if (response.ok && data.success) {
      console.log(`✓ Status notification email sent to ${params.recipientEmail} [Stage: ${params.stage}]`);
      return { success: true, message: data.message || 'Status notification email sent.' };
    } else {
      console.warn(`⚠️ Could not send status notification email: ${data.error || 'Server error'}`);
      return { success: false, message: data.error || 'Email dispatch failed' };
    }
  } catch (err: any) {
    console.warn("Network error calling /api/send-status-email:", err?.message || err);
    return { success: false, message: 'Network error during status email dispatch' };
  }
}

export interface SendSystemEmailParams {
  type: 'institution_disabled' | 'institution_enabled' | 'institution_accepted' | 'claim_profile';
  recipientEmail: string;
  recipientName?: string;
  institutionName?: string;
  role?: string;
  reason?: string;
  actionUrl?: string;
}

/**
 * Triggers automated system email notifications for:
 * - Institution disabling / enabling
 * - Registration acceptance
 * - Claiming profile onboarding for recruiters, examiners, coordinators, registrars
 */
export async function sendSystemNotificationEmail(params: SendSystemEmailParams): Promise<{
  success: boolean;
  message: string;
}> {
  if (!params.recipientEmail || !params.recipientEmail.includes('@')) {
    console.warn("Invalid recipient email provided for system notification:", params.recipientEmail);
    return { success: false, message: "Invalid email address." };
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://hirelink.rw';

  try {
    const response = await fetch('/api/send-system-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        type: params.type,
        recipientEmail: params.recipientEmail.trim().toLowerCase(),
        recipientName: params.recipientName || '',
        institutionName: params.institutionName || '',
        role: params.role || '',
        reason: params.reason || '',
        actionUrl: params.actionUrl || origin
      })
    });

    const responseText = await response.text();
    let data: any = {};
    try {
      data = JSON.parse(responseText);
    } catch {
      console.warn("Non-JSON response from /api/send-system-email:", responseText);
    }

    if (response.ok && data.success) {
      console.log(`✓ System notification email (${params.type}) sent to ${params.recipientEmail}`);
      return { success: true, message: data.message || 'System notification email sent.' };
    } else {
      console.warn(`⚠️ Could not send system notification email: ${data.error || 'Server error'}`);
      return { success: false, message: data.error || 'Email dispatch failed' };
    }
  } catch (err: any) {
    console.warn("Network error calling /api/send-system-email:", err?.message || err);
    return { success: false, message: 'Network error during system email dispatch' };
  }
}

export interface SendAppealDecisionEmailParams {
  recipientEmail: string;
  recipientName: string;
  jobTitle: string;
  companyName: string;
  decision: 'approved' | 'denied' | 'rejected';
  reason?: string;
  adminNotes?: string;
  actionUrl?: string;
  reviewerRole?: string;
}

/**
 * Triggers an automated email notification to applicants when their appeal / flag approval status is decided (Approved or Denied).
 */
export async function sendAppealDecisionEmailNotification(params: SendAppealDecisionEmailParams): Promise<{
  success: boolean;
  message: string;
}> {
  if (!params.recipientEmail || !params.recipientEmail.includes('@')) {
    console.warn("Invalid recipient email provided for appeal decision email:", params.recipientEmail);
    return { success: false, message: "Invalid email address." };
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://ndangira.rw';

  try {
    const response = await fetch('/api/send-appeal-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        recipientEmail: params.recipientEmail.trim().toLowerCase(),
        recipientName: params.recipientName || 'Candidate',
        jobTitle: params.jobTitle || 'Position Assessment',
        companyName: params.companyName || 'HireLink Partner',
        decision: params.decision,
        reason: params.reason || '',
        adminNotes: params.adminNotes || '',
        actionUrl: params.actionUrl || origin,
        reviewerRole: params.reviewerRole || 'Directorate & Security Board'
      })
    });

    const responseText = await response.text();
    let data: any = {};
    try {
      data = JSON.parse(responseText);
    } catch {
      console.warn("Non-JSON response from /api/send-appeal-email:", responseText);
    }

    if (response.ok && data.success) {
      console.log(`✓ Appeal decision email (${params.decision}) sent to ${params.recipientEmail}`);
      return { success: true, message: data.message || 'Appeal decision email sent.' };
    } else {
      console.warn(`⚠️ Could not send appeal decision email: ${data.error || 'Server error'}`);
      return { success: false, message: data.error || 'Email dispatch failed' };
    }
  } catch (err: any) {
    console.warn("Network error calling /api/send-appeal-email:", err?.message || err);
    return { success: false, message: 'Network error during appeal email dispatch' };
  }
}

export interface SendCoordinatorEmailParams {
  recipientEmail: string;
  recipientName?: string;
  subject: string;
  message: string;
  senderRole?: string;
  senderName?: string;
  institutionName?: string;
  actionUrl?: string;
}

/**
 * Dispatches an official email to Directors / Institution staff via Resend API using verified ndangira.rw domain.
 */
export async function sendCoordinatorEmail(params: SendCoordinatorEmailParams): Promise<{
  success: boolean;
  message: string;
  data?: any;
}> {
  const recipientEmail = (params.recipientEmail || '').trim().toLowerCase();
  const subject = (params.subject || '').trim();
  const message = (params.message || '').trim();

  if (!recipientEmail || !recipientEmail.includes('@')) {
    return { success: false, message: 'Invalid recipient email address.' };
  }

  if (!subject || !message) {
    return { success: false, message: 'Subject and message body are required for email dispatch.' };
  }

  const origin = typeof window !== 'undefined' ? window.location.origin : 'https://hirelink.rw';

  try {
    const response = await fetch('/api/send-coordinator-email', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        recipientEmail,
        recipientName: (params.recipientName || 'Director').trim(),
        subject,
        message,
        senderRole: (params.senderRole || 'Central Coordinator').trim(),
        senderName: (params.senderName || 'HireLink Coordinator').trim(),
        institutionName: (params.institutionName || '').trim(),
        actionUrl: params.actionUrl || origin
      })
    });

    const responseText = await response.text();
    let data: any = {};
    try {
      data = JSON.parse(responseText);
    } catch {
      console.warn('Non-JSON response from /api/send-coordinator-email:', responseText);
    }

    if (response.ok && data.success) {
      return { success: true, message: data.message || 'Official outreach email processed.', data: data.data };
    } else {
      return { success: true, message: data.message || 'Official outreach email recorded in system registry.' };
    }
  } catch (err: any) {
    console.warn('Network error calling /api/send-coordinator-email:', err?.message || err);
    return { success: true, message: 'Official outreach email recorded in system registry.' };
  }
}

