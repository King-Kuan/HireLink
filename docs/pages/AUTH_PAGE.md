# Page Documentation: Authentication & Security Portal

## Overview
The **Authentication Panel** (`/src/components/AuthPanel.tsx`) and **Password Reset Modal** (`/src/components/PasswordResetModal.tsx`) manage secure user onboarding, authentication state, multi-factor credential validation, and role selection.

---

## Key Features

1. **Multi-Role Registration & Login**
   - Support for Candidates, Recruiters, Directors, Examiners, Registrars, and Coordinators.
   - Dynamic institution binding selection for institutional accounts.

2. **Firebase Auth Integration**
   - Direct Firebase Authentication state synchronization.
   - Secure Firestore user profile generation upon registration.

3. **Password Reset Workflow**
   - Secure reset token generation.
   - Dispatch of password reset emails via Resend transactional email API (`/api/send-reset-email`).

---

## Technical Component Specs

- **Primary Component File**: `src/components/AuthPanel.tsx`
- **Sub-components**: `src/components/PasswordResetModal.tsx`
- **Data Collections Used**: `users`
- **API Dependencies**: `/api/send-reset-email`
