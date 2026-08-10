# Ireme SchoolHub External & System API Reference

## Executive Summary
This document provides full technical documentation for all external integrations, internal REST endpoints, SDK connections, and fail-safe fallback behaviors implemented across the **Ireme SchoolHub** recruitment platform.

---

## 1. Internal REST API Gateway (`server.ts`)

The Express backend application handles server-side operations requiring secret credentials (such as the `RESEND_API_KEY`).

### General Gateway Properties
- **Base Host**: `0.0.0.0:3000` (Cloud Run Container Ingress)
- **Content-Type**: `application/json`
- **Error Safety**: Fail-safe JSON architecture ensures API endpoints handle missing keys or domain configuration notices gracefully without crashing frontend workflows.

---

### Endpoint Specifications

#### 1. Password Reset Dispatch
`POST /api/send-reset-email`

- **Purpose**: Dispatches a password reset link and verification token to a registered user.
- **Request Body**:
  ```json
  {
    "email": "candidate@example.rw",
    "recipientName": "Jean Claude",
    "resetToken": "SEC-849201",
    "resetLink": "https://hirelink.rw/reset?token=SEC-849201"
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "message": "Password reset instructions sent to candidate@example.rw."
  }
  ```

---

#### 2. Candidate Status Update Email
`POST /api/send-status-email`

- **Purpose**: Notifies job candidates of stage movements (e.g., Shortlisted, Exam Invited, Offer Extended).
- **Request Body**:
  ```json
  {
    "recipientEmail": "applicant@example.rw",
    "recipientName": "Marie Rwanda",
    "jobTitle": "Senior Systems Engineer",
    "companyName": "Ministry of ICT",
    "stage": "Shortlisted",
    "note": "Please review your candidate dashboard for your upcoming assessment schedule."
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "message": "Candidate status notification sent."
  }
  ```

---

#### 3. System Administration Email
`POST /api/send-system-email`

- **Purpose**: Sends operational alerts to institution directors and staff regarding account activations, role updates, or policy changes.
- **Request Body**:
  ```json
  {
    "recipientEmail": "director@university.rw",
    "recipientName": "Prof. Gasana",
    "type": "account_approval",
    "institutionName": "University of Rwanda",
    "role": "Institution Director",
    "reason": "Official registration approved by Central Coordinator."
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "message": "System notification dispatched."
  }
  ```

---

#### 4. Coordinator Outreach Email
`POST /api/send-coordinator-email`

- **Purpose**: Transmits official communication from Central Coordinators to Institution Directors.
- **Request Body**:
  ```json
  {
    "recipientEmail": "director@partner.rw",
    "recipientName": "Dr. Keza",
    "subject": "Institutional Recruitment Compliance Audit 2026",
    "message": "Please ensure all pending exam score sheets are submitted prior to Friday.",
    "senderRole": "Central Coordinator",
    "senderName": "National Oversight Officer",
    "institutionName": "Kigali Health Institute",
    "actionUrl": "https://hirelink.rw"
  }
  ```
- **Response**:
  ```json
  {
    "success": true,
    "message": "Official outreach email successfully dispatched to director@partner.rw."
  }
  ```

---

## 2. Resend Email Transporter & Domain Fallback

Ireme SchoolHub utilizes the **Resend API SDK** (`@resend/node`) for transactional email delivery:

- **Primary Outbound Sender**: `coordinator@ndangira.rw` / `support@ndangira.rw`
- **Fallback Senders**: If custom domain verification (`ndangira.rw`) is pending in test environments, the server automatically retries using `onboarding@resend.dev` to ensure delivery continuity.
- **Simulation Layer**: If `RESEND_API_KEY` is omitted, requests safely return `{ success: true, simulated: true }`, allowing development and UI testing to proceed unhindered.

---

## 3. Firebase SDK Services (v11)

- **Firebase Authentication**: Client-side identity provider executing email/password logins and user credential management.
- **Cloud Firestore**: Real-time Document Store holding application datasets (`users`, `jobs`, `applications`, `exams`, `proctoring_incidents`, `inapp_notifications`, `coordinator_communications`).

---

## 4. Hardware & Client Media Interfaces

- **WebRTC Camera & Microphone Stream**: `navigator.mediaDevices.getUserMedia({ video: true, audio: true })` captured during psychometric testing sessions.
- **Face Tracker & Canvas Overlay**: Processes live video frames to flag potential proctoring infractions (gaze deviation, secondary faces).
- **Client PDF Renderer (`html2pdf.js`)**: Converts candidate dossier DOM nodes directly into vector-formatted PDF documents.
