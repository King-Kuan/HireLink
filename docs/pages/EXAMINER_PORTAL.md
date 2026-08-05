# Page Documentation: Examiner & Question Bank Suite

## Overview
The **Examiner Panel** (`/src/components/ExaminerPanel.tsx`) provides educators and psychometricians with tools to build question banks, assemble timed online exams, define passing cutoffs, and evaluate candidate performance metrics.

---

## Key Features

1. **Psychometric Question Item Bank**
   - Authoring multiple-choice, essay, and situational judgment questions with search tags and difficulty weightings.

2. **Exam Assembly & Configuration**
   - Setting total exam duration (minutes), passing percentages, random shuffle rules, and proctoring strictness levels.

3. **Results & Analytics Inspection**
   - Real-time score distributions, item discrimination indices, and proctoring violation reports.

---

## Technical Component Specs

- **Primary Component File**: `src/components/ExaminerPanel.tsx`
- **Sub-components**: `src/components/FormattedQuestionText.tsx`
- **Data Collections Used**: `exams`, `exam_results`, `proctoring_incidents`
