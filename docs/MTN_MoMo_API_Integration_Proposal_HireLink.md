# MTN Mobile Money (MoMo) Open API Integration Proposal
## System Technical Description & Production Accreditation Application

**Organization:** The Palace Tech House  
**Flagship Platform:** HireLink — Enterprise Recruitment & Automated Examination Portal  
**Target Service:** MTN MoMo Open API (Collections, USSD Push & Webhooks)  
**Jurisdiction:** Kigali, Republic of Rwanda  
**Classification:** Official Accreditation Document  
**Date:** September 2026  

---

### Executive Submission & Summary
This formal application specifies the architectural purpose, transaction mechanics, compliance standards, and projected volume for integrating the **MTN Mobile Money (MoMo) Open API** services into the **HireLink Digital Recruitment & Examination Ecosystem**.

**The Palace Tech House** is an accredited Rwandan technology innovation enterprise specializing in automated talent verification, secure psychometric evaluation, and cloud-native digital infrastructure. Our flagship enterprise platform, **HireLink**, is an end-to-end recruitment, automated examination, and anti-fraud candidate assessment portal engineered specifically for private corporations, financial institutions, academic bodies, and non-governmental organizations (NGOs) operating in the Republic of Rwanda and the East African Community (EAC).

To deliver seamless, frictionless, and automated financial settlements for our nationwide user base, The Palace Tech House requests official accreditation and production access to the **MTN MoMo Open API (Collections & Push USSD Services)**.

---

### 1. System Purpose: The Private-Sector Alternative to MIFOTRA

In the public sector, the **Ministry of Public Service and Labour (MIFOTRA)** e-Recruitment system revolutionized civil service employment through standardized digital applications and centralized examinations. 

However, Rwanda’s vast and burgeoning **private sector**—comprising commercial banks, telecom operators, private universities, healthcare networks, manufacturing conglomerates, IT startups, and international development agencies—has historically lacked a unified, anti-fraud digital recruitment and proctored examination infrastructure.

**HireLink** bridges this critical institutional void as the private sector’s modern digital counterpart to MIFOTRA by providing:

1. **Standardized Digital Vacancy Management:** Private institutions publish vetted corporate vacancies with structured competency criteria and customized candidate screening requirements.
2. **AI-Assisted & Proctored Examination Suite:** End-to-end online candidate testing equipped with continuous audio-visual, browser-tab, and multi-face anti-cheating telemetry.
3. **Merit-Based Verified Dossiers:** Comprehensive candidate scorecards, psychometric assessments, verified certificates, and automated shortlists delivered directly to hiring executives.
4. **Complete Anti-Corruption Governance:** Elimination of manual recruitment bias, favoritism, and credential manipulation across private enterprise hiring.

---

### 2. MTN MoMo API Integration Architecture & Monetization Structure

The integration of MTN Mobile Money is fundamental to HireLink’s zero-friction user journey, enabling instant micro-transaction settlements directly through Rwanda’s dominant digital payments network (`*182#` / MoMo App).

The platform employs a transparent, highly accessible micro-fee model designed to maintain platform sustainability, guarantee robust server infrastructure, and eliminate invalid application spam:

| Fee Classification | Tariff Rate (RWF) | Billing Frequency | Payer Demographic | Settlement Flow |
| :--- | :--- | :--- | :--- | :--- |
| **Candidate Annual Access & Verification Pass** | **1,000 RWF** | Per Candidate / Year | Job Seekers & Applicants | Automated MTN MoMo Collections API (USSD Push) |
| **Institutional Vacancy Publication & Processing** | **10,000 RWF** | Per Vacancy Posted | Private Companies & Employers | Instant MoMo Corporate Collections & Reconciled Invoice |
| **Enterprise Account Verification & Setup** | **Tiered / Standard** | One-time on onboarding | Registered Institutions | Direct MoMo Merchant Collection & Bank Settlement |

#### Practical Significance of the Micro-Fee Model:
- **1,000 RWF / Year Candidate Pass:** By charging a negligible annual fee of 1,000 RWF to job applicants, HireLink ensures serious candidate intent while granting them full-year access to verified private-sector job postings, proctored mock assessments, and verified talent dossiers.
- **10,000 RWF / Vacancy Employer Fee:** Charging 10,000 RWF per corporate vacancy provides private employers with automated candidate shortlisting, anti-cheat test administration, and candidate ranking without expensive manual recruitment overhead.

---

### 3. Technical Integration Specifications & Webhook Workflow

HireLink’s backend architecture incorporates a secure, idempotent payment microservice designed specifically for the **MTN MoMo API v1.0 / v2.0 Collections Gateway**:

```
[Candidate / Employer]
        │
        ▼ (Selects MoMo Payment & Enters +250 78/79 Number)
[HireLink Payment Engine]
        │
        ▼ (POST /collection/v1_0/requesttopay with X-Reference-Id UUIDv4)
[MTN MoMo Open API Gateway]
        │
        ▼ (USSD Push Prompt on Handset: "Approve 1,000 RWF to HireLink")
[User Enters MoMo PIN on Mobile Phone]
        │
        ▼ (Instant Transaction Settlement)
[MTN MoMo Webhook Listener] ──► (POST /api/momo/callback with Cryptographic Signature)
        │
        ▼
[HireLink Access Unlocked] (Instant Talent Pass Activation / Vacancy Published)
```

1. **Initiation (USSD Push):** When a candidate confirms their annual pass or an employer posts a vacancy, HireLink dispatches a secure `POST /collection/v1_0/requesttopay` payload containing the unique `X-Reference-Id` (UUID v4), payer MSISDN (`+25078/79...`), exact amount in RWF, and structured transaction metadata.
2. **User Authorization:** The applicant or employer receives an instant MTN MoMo PIN prompt on their handset and authorizes the payment.
3. **Asynchronous Webhook Callback:** MTN’s API notifies HireLink’s webhook listener (`/api/momo/callback`) with cryptographic signature validation. Upon confirmation of the `SUCCESSFUL` status, the candidate account or job posting is unlocked in real time.
4. **Idempotency & Re-query Engine:** Automatic background reconciliation checks (`GET /collection/v1_0/requesttopay/{referenceId}`) guarantee zero duplicate charges and immediate status recovery during network fluctuations.

---

### 4. Projected Transaction Volumes for MTN Rwanda

Given HireLink’s strategic positioning across Rwanda’s university graduates, technical colleges, and private corporate networks, the platform will drive high-frequency, sticky micro-transaction volume through MTN MoMo:

| Operational Horizon | Active Job Seekers (1,000 RWF/yr) | Private Vacancies (10,000 RWF/post) | Total Monthly MoMo Volume (RWF) | Annual MoMo Processing Volume (RWF) |
| :--- | :--- | :--- | :--- | :--- |
| **Month 1 - 3 (Pilot Phase)** | 15,000 candidates | 250 vacancies | 5,800,000 RWF | 17,500,000 RWF |
| **Month 4 - 6 (Scale Phase)** | 45,000 candidates | 800 vacancies | 17,500,000 RWF | 53,000,000 RWF |
| **Year 1 Full Execution** | 120,000 candidates | 3,500 vacancies | 30,000,000 RWF | 155,000,000 RWF |
| **Year 2 EAC Expansion** | 350,000 candidates | 12,000 vacancies | 85,000,000 RWF | 470,000,000 RWF |

---

### 5. Legal, Security & Regulatory Compliance

The Palace Tech House and HireLink operate with strict adherence to the regulatory guidelines established by the Government of Rwanda and the National Bank of Rwanda (BNR):

- **Data Privacy Protection:** Fully compliant with Rwanda **Law Nº 058/2021 relating to the Protection of Personal Data and Privacy** overseen by the National Cyber Security Authority (NCSA). All candidate identifiable information and payment logs are encrypted using AES-256 at rest and TLS 1.3 in transit.
- **Anti-Money Laundering (AML/CFT):** Strict limits and traceability on all incoming payments. No anonymous transactions; every transaction is mapped to a verified Rwandan National ID (NID) and MTN SIM identity.
- **Audit Trails & Reporting:** Comprehensive financial ledgers and exportable reconciliation reports accessible for tax (RRA) compliance and institutional reporting.

---

### 6. Required MTN MoMo API Products & Production Checklist

We respectfully request the MTN Fintech / Business Integration Team to provision:

1. **Collections API Access:** Primary product for collecting candidate annual passes (1,000 RWF) and vacancy posting fees (10,000 RWF).
2. **Production API User & Key:** `X-Reference-Id` and API Secret for live URL `https://proxy.momoapi.mtn.com`.
3. **Primary Target Environment:** Production environment configured for Currency: `RWF` and Country Code: `250`.
4. **Dedicated Corporate Merchant Wallet / MSISDN:** Mapped to The Palace Tech House business account for automated fund consolidation.

---

### 7. Institutional Sign-Off & Contact Details

For technical inquiries, compliance audits, or contractual finalization, please contact:

- **Organization:** The Palace Tech House (HireLink Recruitment Technologies)
- **Platform Web Address:** https://hirelink.rw (Live Portal)
- **Official Email:** info@thepalacetechhouse.com / fridomiamovement@gmail.com
- **Headquarters:** Kigali, Rwanda
- **Authorized Representative:** Directorate of Technology & Systems Architecture
