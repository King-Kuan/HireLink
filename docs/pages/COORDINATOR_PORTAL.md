# Page Documentation: Central Coordinator Command Center

## Overview
The **Coordinator Panel** (`/src/components/CoordinatorPanel.tsx`) serves as the central audit and outreach management interface for national oversight bodies. It enables coordinators to review institutional compliance, inspect recruitment operations, and dispatch dual-channel communications.

---

## Key Features

1. **Dual-Channel Outreach Engine**
   - Transmit official communications via **Email** (`/api/send-coordinator-email`) or **In-App Portal Notification**.
   - Configurable Time-To-Live duration (`disappearingDurationHours`) for portal notifications.

2. **Institutional Audit Directory**
   - Comprehensive directory of registered employer institutions, universities, and schools.

3. **Communication Audit Log**
   - Immutable historical record of all coordinator communications saved to `coordinator_communications`.

---

## Technical Component Specs

- **Primary Component File**: `src/components/CoordinatorPanel.tsx`
- **Data Collections Used**: `users` (institutions), `inapp_notifications`, `coordinator_communications`
- **API Dependencies**: `/api/send-coordinator-email`
