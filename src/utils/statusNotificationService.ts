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
