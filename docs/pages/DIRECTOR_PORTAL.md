# Page Documentation: Institution Director Panel

## Overview
The **Director Panel** (`/src/components/DirectorPanel.tsx`) provides executive leadership with tools to create and publish job vacancies, oversee institutional recruitment metrics, manage recruiter and examiner staff accounts, and receive official communications from Central Coordinators.

---

## Key Features

1. **Job Vacancy Creation & Publishing**
   - Detailed job posting form with requirements, salary ranges, location, and application deadlines.

2. **Institutional Staff Management**
   - Onboarding and managing recruiters and examiners associated with the institution.

3. **In-App Disappearing Communications Banner**
   - Active banner (`InAppNotificationsBanner.tsx`) rendering official outreach notices with real-time TTL expiration countdowns.

4. **Recruitment Analytics Dashboard**
   - High-level metrics showing total applicants, exam pass rates, interview stages, and offers extended.

---

## Technical Component Specs

- **Primary Component File**: `src/components/DirectorPanel.tsx`
- **Sub-components**: `src/components/InAppNotificationsBanner.tsx`, `src/components/SchoolInfoSection.tsx`
- **Data Collections Used**: `jobs`, `applications`, `users`, `inapp_notifications`, `coordinator_communications`
- **API Dependencies**: `/api/send-system-email`
