# Page Documentation: National Credential Registrar Panel

## Overview
The **Registrar Panel** (`/src/components/RegistrarPanel.tsx`) provides national educational authorities with tools to register, index, verify, and validate academic degrees, secondary school completion certificates, and professional certifications.

---

## Key Features

1. **National Certificate Indexing**
   - Registry search interface (`SearchableCertificateSelect.tsx`, `SearchableCertificateMultiSelect.tsx`) mapping national identity numbers to verified credentials.

2. **Credential Verification API Support**
   - Automated badge issuance to candidate dossiers upon educational verification.

3. **Institutional Mapping**
   - Validation of degree-granting institutions across Rwanda.

---

## Technical Component Specs

- **Primary Component File**: `src/components/RegistrarPanel.tsx`
- **Sub-components**: `src/components/SearchableCertificateSelect.tsx`, `src/components/SearchableCertificateMultiSelect.tsx`
- **Data Collections Used**: `candidate_dossiers`, `users`
