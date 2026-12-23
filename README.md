# HireLink

**HireLink** (`ndangira.rw`) is a multi-tenant recruitment, AI-proctored assessment, and credential verification platform designed for institutions, educators, employers, and job candidates in Rwanda.

Built with React, TypeScript, Vite, Tailwind CSS, Express, Firebase Firestore, and Resend, HireLink connects national registrars, central coordinators, institutional directors, recruiters, examiners, and applicants inside a single cloud workspace.

---

## Key Features

- **Role-Based Portals & Multi-Tenancy**: Isolated workspaces for Super Admins, Central Coordinators, National Registrars, Institutional Directors, Recruiters, Examiners, Candidates, and public visitors.
- **Public Vacancy Directory**: Live job board that automatically excludes expired vacancies past their application deadline.
- **Candidate Dossiers & PDF/ZIP Export**: Structured candidate profiles, academic credentials, identity records, and client-side report generation via `html2pdf.js`, `jspdf`, and `jszip`.
- **AI-Assisted Assessments & Proctoring**: Timed online exams, question bank auditing, webcam/face tracking (`@mediapipe/tasks-vision`), incident logging, and appeal review workflows.
- **Transactional & Periodical Email Automation**:
  - Password resets, candidate application stage updates, system notices, coordinator-director outreach, and appeal decisions via **Resend**.
  - Scheduled and on-demand marketing digests for **Applicants**, **Recruiters**, and **Directors** via Vercel Serverless Functions and GitHub Actions.
  - **Automatic Expired-Job Exclusion**: Jobs that are past their `deadline`, not `published`, or flagged with `deletionRequested` are strictly excluded from all outbound email digests.
  - **Dynamic Domain Resolution**: All email CTA buttons automatically use the active deployment URL (`APP_URL` / Vercel domain).
  - **Deliverability Guardrails**: 7-day per-recipient cooldown deduplication, 600ms rate-limit throttling (Resend free tier safe), and automatic domain-verification fallback to `onboarding@resend.dev`.

---

## Tech Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 6, Tailwind CSS 4, Lucide React, Motion |
| **Backend (Dev / Node)** | Express 4 (`server.ts`, bundled to `dist/server.cjs` via `esbuild`) |
| **Serverless API (Vercel)** | Node.js ESM handlers under `/api/*.ts` |
| **Database & Auth** | Firebase Firestore & Firebase Auth |
| **Email Engine** | Resend SDK (`resend`) |
| **Media & Uploads** | ImageKit (candidate document uploads) |
| **AI & Proctoring** | `@google/genai`, `@mediapipe/tasks-vision` |
| **Document Export** | `html2pdf.js`, `html2canvas`, `jspdf`, `jszip`, `pdf-lib`, `docx` |
| **Automation** | GitHub Actions (`periodical-emails.yml`) + Vercel Cron (`vercel.json`) |

---

## User Roles

| Role | Access Scope |
| :--- | :--- |
| `admin` | Global platform settings, institution management, telemetry, audit logs, overrides |
| `coordinator` | Cross-institution compliance, security monitoring, outreach, and Marketing Email Center |
| `registrar` | Academic credential validation, verification, and national indexing |
| `director` | Institutional executive oversight, job approvals, recruitment staff access (no platform marketing center access) |
| `recruiter` | Vacancy publishing, candidate screening, stage management, and interview scheduling |
| `examiner` | Question banks, timed assessments, scoring, and exam deadlines |
| `candidate` | Digital dossiers, vacancy applications, proctored assessments, and status tracking |
| Public Visitor | Browse active non-expired vacancies, verify registries, view legal pages |

---

## Project Structure

```text
.
├── .github/workflows/
│   └── periodical-emails.yml      # Scheduled (Mon/Thu 09:00 UTC) & manual email runner
├── api/                           # Vercel Serverless Function endpoints (ESM)
│   ├── health.ts
│   ├── marketing-stats.ts
│   ├── send-appeal-email.ts
│   ├── send-coordinator-email.ts
│   ├── send-marketing-preview.ts
│   ├── send-periodical-emails.ts
│   ├── send-reset-email.ts
│   ├── send-status-email.ts
│   └── send-system-email.ts
├── scripts/
│   └── send-periodical-emails.ts  # CLI runner used by GitHub Actions
├── src/
│   ├── components/                # Role dashboards, MarketingEmailCenter, modals, UI
│   ├── services/
│   │   └── marketingEmailService.ts  # Email dispatch, cooldown logs, expired-job filter
│   ├── utils/
│   │   ├── emailTemplate.ts       # Responsive HTML email generators
│   │   └── urlHelper.ts           # Dynamic Vercel/APP_URL CTA link resolution
│   ├── firebase.ts                # Firebase Web SDK initialization
│   └── types.ts                   # Shared TypeScript interfaces
├── docs/                          # Proposals and supplementary documentation
├── public/                        # Static assets, logos, favicons, OG banners
├── server.ts                      # Express API + Vite dev middleware / static server
├── vercel.json                    # Vercel rewrites and cron schedule
├── firestore.rules                # Firestore security rules
├── firebase-blueprint.json        # Firestore schema blueprint
├── .env.example                   # Environment variable template
└── package.json
```

---

## Getting Started

### Prerequisites

- **Node.js 20+**
- **npm**
- A **Firebase** project (Firestore + Auth enabled)
- A **Resend** API key (optional for local development; simulated mode is used if unset)

### Installation

```bash
npm install
cp .env.example .env
```

Fill in the values in `.env` (see [Environment Variables](#environment-variables) below).

### Local Development

```bash
npm run dev
```

Starts the Express server with Vite middleware on `http://localhost:3000`.

### Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start full-stack development server (`tsx server.ts`) on port 3000 |
| `npm run build` | Build frontend (`dist/`) and bundle backend (`dist/server.cjs`) |
| `npm start` | Run the production Express server (`node dist/server.cjs`) |
| `npm run lint` | Run TypeScript type-checking (`tsc --noEmit`) |
| `npm run preview` | Preview the built Vite frontend |
| `npm run send:marketing-emails` | Execute the periodical marketing email CLI runner |
| `npm run build:docs` | Generate `.docx` files from documentation scripts |

---

## Environment Variables

Configure these in `.env` locally, in **Vercel Project Settings → Environment Variables**, and in **GitHub Actions** (as noted below). Never commit real keys or secrets.

| Variable | Required | Description |
| :--- | :--- | :--- |
| `GEMINI_API_KEY` | Optional | Gemini API key for AI-powered features |
| `APP_URL` | Recommended | Base production URL used for CTA links in outbound emails (e.g., `https://your-app.vercel.app`) |
| `RESEND_API_KEY` | For live email | Resend API key for transactional and marketing emails |
| `RESEND_FROM_EMAIL` | Optional | Verified sender address (defaults to `HireLink <marketing@ndangira.rw>`) |
| `CRON_SECRET` | Recommended | Shared bearer/header secret protecting `/api/send-periodical-emails` from external callers |
| `VITE_IMAGEKIT_PUBLIC_KEY` | For uploads | ImageKit public key for candidate document uploads |
| `VITE_IMAGEKIT_PRIVATE_KEY` | For uploads | ImageKit private key |
| `VITE_IMAGEKIT_URL_ENDPOINT` | For uploads | ImageKit delivery URL endpoint |

---

## Email Automation & Expired-Job Filtering

### How Expired Jobs Are Excluded

Before generating any digest or counting open positions per institution, `fetchActiveVacancyDigest()` in `src/services/marketingEmailService.ts` filters every job with the following rules:

1. **Company Status**: Skips institutions marked `disabled`, `cancelled`, or `billingStatus === 'Cancelled'`.
2. **Job Status**: Only includes vacancies where `status === 'published'` and `deletionRequested !== true`.
3. **Deadline Check (`isJobExpired`)**:
   - Date-only deadlines (`YYYY-MM-DD`) remain eligible through `23:59:59.999Z` on that UTC date and are excluded immediately afterward.
   - Full ISO timestamps are compared directly against the current UTC time.
   - Vacancies with no deadline remain eligible.

Only active, non-expired vacancies are featured in emails or counted in recruiter/director digests.

### Running Manually via CLI

```bash
# Dry-run preview (does not send real emails)
npm run send:marketing-emails -- --audience=all --limit=35 --dry-run

# Live send targeting applicants only with explicit domain
npm run send:marketing-emails -- --audience=applicants --limit=35 --app-url=https://your-app.vercel.app

# Override 7-day cooldown deduplication
npm run send:marketing-emails -- --audience=all --limit=10 --force
```

### API Endpoints

| Endpoint | Method | Purpose |
| :--- | :--- | :--- |
| `/api/health` | `GET` | Health status, resolved `appUrl`, Resend & cron secret config flags |
| `/api/marketing-stats` | `GET` | Active open vacancy count, excluded expired vacancy count, Resend config |
| `/api/send-marketing-preview` | `POST` | Sends a single test preview email (`applicant`, `recruiter`, or `director`) |
| `/api/send-periodical-emails` | `POST` / Cron | Triggers a batch marketing dispatch (requires `CRON_SECRET` via `x-cron-secret` or `Authorization: Bearer` for external triggers) |
| `/api/send-reset-email` | `POST` | Password reset email |
| `/api/send-status-email` | `POST` | Candidate application stage notification |
| `/api/send-system-email` | `POST` | Institution/profile system notification |
| `/api/send-coordinator-email` | `POST` | Coordinator-to-director official outreach |
| `/api/send-appeal-email` | `POST` | Assessment appeal decision notification |

> **Resend Sandbox Note:** If your custom sending domain (`RESEND_FROM_EMAIL`) is not yet verified in Resend, the server automatically falls back to `onboarding@resend.dev`. On Resend's unverified sandbox tier, test and batch emails can only be delivered to the email address registered on your Resend account until you verify your domain in the Resend dashboard.

---

## Deploying to Vercel & GitHub Actions

### 1. Vercel Deployment

1. Import this repository into Vercel.
2. Add environment variables in **Project Settings → Environment Variables**:
   - `APP_URL` (your production Vercel domain)
   - `RESEND_API_KEY`
   - `RESEND_FROM_EMAIL` (once your domain is verified in Resend)
   - `CRON_SECRET`
3. Deploy. `vercel.json` routes `/api/(.*)` to the ESM serverless functions in `/api/` and configures a cron job at `0 9 * * 1,4` (Mondays & Thursdays, 09:00 UTC).

### 2. GitHub Actions Scheduled Runner

In **GitHub → Settings → Secrets and variables → Actions**:

- **Secrets**:
  - `RESEND_API_KEY` — your Resend API key
  - `CRON_SECRET` — strong random token matching your Vercel `CRON_SECRET`
- **Variables**:
  - `APP_URL` — your live Vercel domain (e.g., `https://your-app.vercel.app`)

The workflow `.github/workflows/periodical-emails.yml` runs every Monday and Thursday at `09:00 UTC`, and can also be triggered manually from the **Actions** tab with inputs for `audience`, `batch_limit`, `dry_run`, and `force`.

### 3. Coordinator Dashboard Controls

Coordinators and Admins can manage templates, send test previews, view active vs. excluded expired vacancy counts, monitor dispatch logs, and trigger batch runs directly from the **Marketing Email Center** inside the Coordinator Dashboard.

---

## Additional Documentation

- `ARCHITECTURE.md` — System architecture, RBAC diagram, and Firestore collections
- `DESIGN.md` — Design guidelines and visual system
- `EXTERNAL_APIS.md` — Third-party API integration references
- `NOTIFICATIONS.md` — In-app and email notification flows
- `firestore.rules` & `firebase-blueprint.json` — Database security rules and schema blueprint

---

## License

Proprietary — developed for **HireLink** / **The Palace Tech House** (`ndangira.rw`).
