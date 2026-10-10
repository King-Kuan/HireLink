# HireLink Notifications Architecture & Delivery System

## Executive Overview
The **HireLink Notification Engine** is a dual-channel communication infrastructure designed for high-stakes institutional recruitment. It supports both **In-App Disappearing Portal Notifications** (with automated Time-To-Live expiration) and **Transactional Outbound Email Dispatch** (via the Resend API with domain fallbacks).

---

## 1. Notification Dual-Channel Flow

```
                     ┌──────────────────────────────────────────────┐
                     │ Coordinator / Director / System Action Event │
                     └──────────────────────┬───────────────────────┘
                                            │
                    ┌───────────────────────┴───────────────────────┐
                    ▼                                               ▼
    ┌───────────────────────────────┐               ┌───────────────────────────────┐
    │ Channel A: In-App Portal      │               │ Channel B: Outbound Email     │
    │ (Firestore Collection)        │               │ (Express REST API Server)     │
    └───────────────┬───────────────┘               └───────────────┬───────────────┘
                    │                                               │
                    ▼                                               ▼
    ┌───────────────────────────────┐               ┌───────────────────────────────┐
    │ In-App Banner Component       │               │ Resend API Transporter        │
    │ - Realtime Firestore Listener │               │ - Primary: @ndangira.rw       │
    │ - Active Expiration Check     │               │ - Fallback: @resend.dev       │
    │ - Auto-Disappear TTL          │               │ - Simulation Fail-Safe        │
    └───────────────────────────────┘               └───────────────────────────────┘
```

---

## 2. Channel A: In-App Disappearing Portal Notifications

### Operational Concept
In-App Notifications are temporary banner messages created by Central Coordinators or System Administrators to communicate urgent directives, audit reminders, or system updates directly on a Director's dashboard.

### Data Model (`inapp_notifications` collection)
```typescript
interface InAppNotificationDoc {
  id?: string;
  title: string;
  message: string;
  targetUserType: 'specific_director' | 'all_directors' | 'all_users';
  targetUserId?: string;
  targetUserEmail?: string;
  disappearingDurationHours: number; // e.g., 24, 48, 72 hours
  createdAt: string;                 // ISO 8601 Timestamp
  expiresAt: string;                 // ISO 8601 Timestamp (createdAt + TTL)
  createdBy: string;
  status: 'active' | 'dismissed' | 'expired';
  overwrittenByAdmin?: boolean;
}
```

### Real-Time TTL & Expiration Pipeline
1. **Creation**: When created, `expiresAt` is calculated:
   $$\text{expiresAt} = \text{nowMs} + (\text{disappearingDurationHours} \times 3600 \times 1000)$$
2. **Display & Subscription**: The `InAppNotificationsBanner.tsx` component subscribes to active notifications using Firestore `onSnapshot`.
3. **Filtering**: The client filters records matching:
   - `targetUserId === currentUserId` or `targetUserType === 'all_directors'`
   - `new Date(expiresAt) > new Date()`
4. **Countdown Render**: Displays an interactive countdown timer (e.g., *"Auto-disappears in 18 hours 24 minutes"*).

---

## 3. Channel B: Transactional Outbound Email System

### Transporter Architecture
Outbound emails are proxied through server-side Express routes to protect credentials and sanitize payloads before calling the Resend SDK.

| Email Type | API Endpoint | Trigger Source | Sender Address |
| :--- | :--- | :--- | :--- |
| **Coordinator Outreach** | `POST /api/send-coordinator-email` | Coordinator Panel | `HireLink Coordinator <coordinator@ndangira.rw>` |
| **Candidate Status** | `POST /api/send-status-email` | Recruiter Panel | `HireLink Recruitment <recruitment@ndangira.rw>` |
| **System Notice** | `POST /api/send-system-email` | Admin / Director Panel | `HireLink Administration <admin@ndangira.rw>` |
| **Password Reset** | `POST /api/send-reset-email` | Auth Panel | `HireLink Security <security@ndangira.rw>` |

---

## 4. Delivery Guarantee & Fallback Chain

To maintain seamless platform operation across sandbox, staging, and production environments, email requests execute a 3-tier fallback chain:

```
[ Tier 1: Custom Domain Dispatch ]
  ├── Sends via `coordinator@ndangira.rw` using Resend API key.
  └── If domain is unverified or returns a DNS error ──┐
                                                       │
[ Tier 2: Resend Sandbox Fallback ] <──────────────────┘
  ├── Retries automatically using `onboarding@resend.dev`.
  └── If Resend API key is missing or invalid ────────┐
                                                       │
[ Tier 3: Simulated Fail-Safe Log ] <──────────────────┘
  ├── Logs event to console and returns `{ success: true, simulated: true }`.
  └── Ensures client UI workflows complete without breaking.
```

---

## 5. Audit Logging & Compliance Registry

All official outbound coordinator communications are recorded in the `coordinator_communications` Firestore collection to ensure an immutable audit trail for legal and administrative oversight:

```typescript
interface CoordinatorCommunicationAuditDoc {
  directorId: string;
  directorName: string;
  directorEmail: string;
  institutionName: string;
  subject: string;
  message: string;
  type: 'email' | 'portal';
  disappearingDurationHours: number;
  sentAt: string;
  sentBy: string;
}
```

---

## 6. Channel C: Periodical Marketing & Engagement Automation (GitHub Actions Runner)

### Operational Concept
To maintain continuous engagement across the HireLink recruitment network without breaching Vercel's serverless timeout or free cron limits, periodical re-engagement emails are triggered via a dedicated **GitHub Actions Runner** (`.github/workflows/periodical-emails.yml`).

### Marketing Email Templates & Content Strategy
1. **Applicants (Career Digest & Job Alerts)**:
   - Formatted after **LinkedIn Job Alerts** and **Indeed Digests**.
   - Curated list of active, accredited vacancies with clean share links.
   - Profile completion status check (prompts 100% completion of National ID, CV, and credentials).
   - Direct call-to-action to browse openings and apply.

2. **Recruiters (Talent Acquisition & Vacancy Promotion)**:
   - Formatted after **LinkedIn Recruiter** and **Workable**.
   - Highlights the active certified candidate pool (tested via ISO/ETS proctored psychometrics).
   - Encourages publishing open roles in 2 minutes.
   - Dedicated direct line to the HireLink Support Team (`support@ndangira.rw`).

3. **Institutional Directors (Executive Briefing)**:
   - Executive-tier staffing briefing for institutional leadership.
   - Encourages strategic vacancy publication before academic/administrative deadlines.
   - Direct advisory channel for custom examination weighting, multi-recruiter permissions, and audit exports.

### Free Tier Safety & Delivery Guardrails
- **Rate-Limiting Throttle**: Automated 600ms sleep delay between calls to comply with Resend's free tier rate limit of 2 requests/second.
- **7-Day Cooldown Deduplication**: Checks `marketing_email_logs` to prevent emailing the same user within 7 days unless explicitly overridden (`--force`).
- **Batch Limit Protection**: Default batch cap of 35 recipients per run prevents exhausting the free tier 100 emails/day budget.
- **Bypassing Vercel Cron Limits**: Runs completely inside an Ubuntu runner on GitHub Actions with scheduled cron: `0 9 * * 1,4` (Mondays & Thursdays at 09:00 UTC).

