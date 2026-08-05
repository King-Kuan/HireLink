# Page Documentation: Super-Admin Security & Telemetry Dashboard

## Overview
The **Admin Panel** (`/src/components/AdminPanel.tsx`) is the central control console for system administration. It manages user accounts, platform security configurations, proctoring log audits, institutional provisioning, and system email notifications.

---

## Key Features

1. **User Account Governance**
   - Direct management of user roles, institution assignments, and account lock states.

2. **System Communication & Overrides**
   - Management and deletion of global in-app notifications (`inapp_notifications`).

3. **System Telemetry & Audit Logs**
   - Monitoring API request logs, Resend email status dispatches, and proctoring incident metrics.

---

## Technical Component Specs

- **Primary Component File**: `src/components/AdminPanel.tsx`
- **Data Collections Used**: `users`, `jobs`, `applications`, `inapp_notifications`, `coordinator_communications`, `proctoring_incidents`
- **API Dependencies**: `/api/send-system-email`
