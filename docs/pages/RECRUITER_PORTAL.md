# Page Documentation: Recruiter Workspace & Evaluation Panel

## Overview
The **Recruiter Panel** (`/src/components/RecruiterPanel.tsx`) empowers hiring managers to review job applications, inspect verified candidate dossiers, update application stages, schedule interviews, and dispatch automated status notification emails.

---

## Key Features

1. **Candidate Application Pipeline**
   - Kanban board and list views categorizing candidates by recruitment stage.

2. **Dossier & Certificate Verification Inspector**
   - Direct verification of candidate qualifications against the National Registrar database.

3. **Stage Movement & Notification Trigger**
   - One-click application stage updates (e.g., Shortlisted, Interview Scheduled, Offer Extended).
   - Automated dispatch of status notification emails to candidates via `/api/send-status-email`.

4. **PDF Dossier Export**
   - Vector PDF generation of applicant profiles using `html2pdf.js`.

---

## Technical Component Specs

- **Primary Component File**: `src/components/RecruiterPanel.tsx`
- **Data Collections Used**: `applications`, `candidate_dossiers`, `jobs`, `exam_results`
- **API Dependencies**: `/api/send-status-email`
