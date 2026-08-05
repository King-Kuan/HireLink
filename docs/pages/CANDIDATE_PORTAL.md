# Page Documentation: Candidate Portal & Exam Platform

## Overview
The **Candidate Panel** (`/src/components/CandidatePanel.tsx`) is the central hub for job seekers to manage their digital professional dossier, submit job applications, track recruitment progress, take timed psychometric exams, and inspect certificate verifications.

---

## Key Features

1. **Digital Dossier Manager**
   - Profile management (`CandidateDossierManager.tsx`) supporting work history, educational achievements, skills, and document attachments.

2. **Application Tracker**
   - Real-time status timeline for submitted applications (Screening → Exam Pending → Interview → Offer / Rejected).

3. **Timed Exam Proctoring Suite**
   - Secure online testing environment with countdown timers, question navigation toolbars (`PsychometricQuestionToolbar.tsx`), and automated question rendering (`FormattedQuestionText.tsx`).
   - Integrated live proctoring (`SecurityProctoringDashboard.tsx`, `FaceTrackerOverlay.tsx`, `ProctoringIncidentModal.tsx`) tracking tab switches, face presence, and audio activity.

4. **Credential Verification View**
   - Inspection of verified academic degrees issued by the National Registrar.

---

## Technical Component Specs

- **Primary Component File**: `src/components/CandidatePanel.tsx`
- **Sub-components**: `src/components/CandidateDossierManager.tsx`, `src/components/SecurityProctoringDashboard.tsx`, `src/components/FaceTrackerOverlay.tsx`, `src/components/PsychometricQuestionToolbar.tsx`
- **Data Collections Used**: `candidate_dossiers`, `jobs`, `applications`, `exams`, `exam_results`, `proctoring_incidents`
