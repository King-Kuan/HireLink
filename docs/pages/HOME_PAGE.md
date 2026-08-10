# Page Documentation: Public Home & Landing Portal

## Overview
The **Home Panel** (`/src/components/HomePanel.tsx`) serves as the public gateway for the Ireme SchoolHub platform. It presents published vacancies, institutional registries, candidate sign-up pathways, and platform capability overviews.

---

## Key Features

1. **Public Job Board & Search Engine**
   - Real-time filtering by job title, institution, employment type, location, and key skills.
   - Quick application modal trigger for registered candidates.

2. **Institutional Directory View**
   - Public listing of verified partner universities, government ministries, and private employers across Rwanda.

3. **Interactive Cartoon & Animated Visuals**
   - Engaging vector animations (`HomePanelCartoonAnimations.tsx`) illustrating candidate career growth, certificate verification, and AI exam proctoring.

4. **Multi-Role Entry Gateway**
   - Quick navigation links directing candidates, recruiters, institution directors, examiners, and registrars to their respective portals.

---

## Technical Component Specs

- **Primary Component File**: `src/components/HomePanel.tsx`
- **Sub-components**: `src/components/HomePanelCartoonAnimations.tsx`, `src/components/InstitutionDirectoryView.tsx`
- **Data Collections Used**: `jobs`, `users` (institutions view)
- **State Dependencies**: Filter strings, category selections, active job modal state.
