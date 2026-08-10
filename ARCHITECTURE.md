# Ireme SchoolHub Architecture & Systems Specification

## Executive Overview
**Ireme SchoolHub** is a production-grade, multi-tenant recruitment, exam proctoring, and credential verification platform built for high-stakes institutional hiring, educational verification, and candidate evaluation in Rwanda (`ndangira.rw`).

The system unites national educational registrars, institution directors, central coordinators, examiners, recruiters, and job candidates into a single unified cloud ecosystem backed by Firebase Firestore, an Express API server, and automated AI proctoring engines.

---

## 1. High-Level System Architecture

```
[ Client Browser (React 18 + Vite + Tailwind CSS) ]
  ├── Shared State & Context (Role-Based Routing)
  ├── Live Audio/Video Proctoring (WebRTC / Canvas Face Tracker)
  ├── Document Generator (html2pdf.js Client-Side Export)
  └── Firebase Web SDK v11 (Direct Firestore Realtime Subscriptions)
          │
          ├── Cloud Firestore Database (Multi-Tenant Collections)
          │     ├── users / candidate_dossiers
          │     ├── jobs / applications / exams / results
          │     └── inapp_notifications / coordinator_communications
          │
          └── API Endpoints (Express Server on Port 3000)
                ├── POST /api/send-reset-email
                ├── POST /api/send-status-email
                ├── POST /api/send-system-email
                └── POST /api/send-coordinator-email
                      └── Resend API Transporter (Domain: ndangira.rw)
```

---

## 2. Technology Stack & Key Subsystems

| Subsystem | Technology / Library | Architectural Role |
| :--- | :--- | :--- |
| **Frontend Framework** | React 18, TypeScript, Vite | Single-page reactive user interface |
| **Styling Engine** | Tailwind CSS 3.4 | Utility-first responsive design system |
| **Icons & Motion** | Lucide React, Motion (`motion/react`) | Accessible visual cues and smooth transitions |
| **Database & Auth** | Firebase Firestore & Auth | Persistent real-time data layer with granular security rules |
| **Backend API Gateway** | Express.js (Node.js CJS Bundle via Esbuild) | Secure transactional proxy for outbound mail & privileged logic |
| **Email Dispatch Engine** | Resend API SDK | High-deliverability transactional emails with custom domain fallback (`ndangira.rw`) |
| **PDF Dossier Export** | `html2pdf.js` | Client-side vector-rendered credential and exam result reports |
| **Proctoring Engine** | WebSockets / Canvas API / Face Tracker | Real-time candidate webcam monitoring and incident detection |

---

## 3. Role-Based Access Control (RBAC) & Multi-Tenancy

Ireme SchoolHub supports nine distinct user roles, each isolated to its operational boundary:

```
                  ┌───────────────────────────────┐
                  │    Super Admin (System Core)  │
                  └──────────────┬────────────────┘
                                 │
         ┌───────────────────────┴───────────────────────┐
         ▼                                               ▼
┌─────────────────────────────────┐           ┌───────────────────────────┐
│ Central Coordinator (Auditing)  │           │ Registrar (Certificates)  │
└────────────────┬────────────────┘           └───────────────────────────┘
                 │
                 ▼
┌─────────────────────────────────┐
│ Institutional Director          │
└────────────────┬────────────────┘
                 │
         ┌───────┴───────┐
         ▼               ▼
┌─────────────────┐ ┌───────────────┐
│ Recruiter Staff │ │ Examiner Team │
└─────────────────┘ └───────────────┘
         │               │
         └───────┬───────┘
                 ▼
┌─────────────────────────────────┐
│ Job Candidate / Applicant       │
└─────────────────────────────────┘
```

1. **Super Admin (`admin`)**: Platform-wide configuration, institution management, global audit logs, system telemetry, and emergency overrides.
2. **Central Coordinator (`coordinator`)**: National agency auditor overseeing institutional compliance, inter-institution communications, and audit trails.
3. **National Registrar (`registrar`)**: Educational background validator issuing, verifying, and indexing national academic certificates and degrees.
4. **Institution Director (`director`)**: Executive leader of an employer or educational institution controlling job openings, recruitment budgets, and staff access.
5. **Recruiter (`recruiter`)**: Hiring manager evaluating candidate dossiers, managing stage movements (Screening, Interview, Offer, Rejected), and scheduling assessments.
6. **Examiner (`examiner`)**: Psychometric test author crafting question banks, creating timed online exams, setting grading weights, and analyzing score distributions.
7. **Candidate (`candidate`)**: Job seeker creating digital professional dossiers, applying for open vacancies, taking proctored exams, and tracking application progress.
8. **Public Visitor**: Browses published job openings, verifies public institution registries, and accesses legal documentation.

---

## 4. Firestore Database Architecture

The data layer uses non-relational Firestore collections designed for rapid document reads, real-time listeners, and optimized query performance:

- **`users`**: User profiles containing security credentials, role assignments, institution bindings, and verification status.
- **`candidate_dossiers`**: Central candidate portfolios storing work experience, verified degrees, identity documents, and skills.
- **`jobs`**: Job postings published by directors and managed by recruiters, including requirements, locations, and deadlines.
- **`applications`**: Job applications mapping candidates to jobs with workflow stages (`submitted`, `reviewing`, `shortlisted`, `exam_pending`, `interviewed`, `offered`, `rejected`).
- **`exams` & `exam_results`**: Question banks, psychometric tests, timed session state, candidate response matrices, and score metrics.
- **`proctoring_incidents`**: Automated violation flags captured during exam sessions (multiple faces, look-aways, tab switches, audio anomalies).
- **`inapp_notifications`**: Temporary portal notifications with automated Time-To-Live (`disappearingDurationHours`).
- **`coordinator_communications`**: Immutable logs of official communications sent by central coordinators to institution directors.

---

## 5. Security & Isolation Matrix

1. **API Key Confidentiality**: All external credentials (such as `RESEND_API_KEY`) remain strictly on the Express backend server (`server.ts`).
2. **Input Sanitization**: Client payloads sent to Express endpoints are normalized, trimmed, and validated before being passed to third-party SDKs.
3. **Error Resilience & Fallback**: Outbound email requests dynamically fall back to system defaults (`onboarding@resend.dev`) if custom domain verification (`ndangira.rw`) experiences DNS resolution delays.
4. **Graceful Fail-Safe**: In test or sandbox environments without active API keys, the server logs simulated dispatches to ensure UI workflows complete smoothly without throwing fatal errors.

---

## 6. Scalability & Maintenance Guidelines

- **Stateless Server**: `server.ts` is stateless and scales horizontally on Google Cloud Run containers.
- **Production Build Bundling**: Backend code is pre-compiled using `esbuild` into a single, high-performance CJS file (`dist/server.cjs`), reducing startup latency and filesystem overhead.
- **Client Bundling**: Vite optimizes frontend chunks and lazy-loads heavy components (such as PDF generators and chart rendering libraries).
