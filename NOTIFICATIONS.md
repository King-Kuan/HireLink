# Ireme SchoolHub Notifications Architecture & Delivery System

## Executive Overview
The **Ireme SchoolHub Notification Engine** is a dual-channel communication infrastructure designed for high-stakes institutional recruitment. It supports both **In-App Disappearing Portal Notifications** (with automated Time-To-Live expiration) and **Transactional Outbound Email Dispatch** (via the Resend API with domain fallbacks).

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
| **Coordinator Outreach** | `POST /api/send-coordinator-email` | Coordinator Panel | `Ireme SchoolHub Coordinator <coordinator@ndangira.rw>` |
| **Candidate Status** | `POST /api/send-status-email` | Recruiter Panel | `Ireme SchoolHub Recruitment <recruitment@ndangira.rw>` |
| **System Notice** | `POST /api/send-system-email` | Admin / Director Panel | `Ireme SchoolHub Administration <admin@ndangira.rw>` |
| **Password Reset** | `POST /api/send-reset-email` | Auth Panel | `Ireme SchoolHub Security <security@ndangira.rw>` |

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
