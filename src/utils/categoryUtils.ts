/**
 * Centralized Category Definitions and Utilities for Industry-Level Recruitment Psychometric Testing.
 * Aligns Registrar, Coordinator, Recruiter, Admin, and Candidate exam generation.
 */

export interface PsychometricCategoryDef {
  id: string;
  name: string;
  subLabel: string;
  subcategories: string[];
}

export const PSYCHOMETRIC_CATEGORIES: PsychometricCategoryDef[] = [
  {
    id: "Abstract Reasoning",
    name: "Abstract Reasoning",
    subLabel: "Matrix, Spatial & Pattern Progression",
    subcategories: [
      "Matrix Completion",
      "Pattern Progression",
      "Shape Rotation",
      "Reflection & Mirror",
      "Shape Analogy",
      "Hidden Rule Discovery",
      "Spatial Orientation",
      "Odd-One-Out",
      "Multi-Rule / Mixed Reasoning",
      "Cognitive Ability",
      "Spatial Reasoning",
      "Abstract"
    ]
  },
  {
    id: "Numerical Reasoning",
    name: "Numerical Reasoning",
    subLabel: "Data Interpretation, Financial Math & Quantitative Ratios",
    subcategories: [
      "Data Interpretation",
      "Financial Math",
      "Chart & Table Analysis",
      "Quantitative Logic",
      "Numerical Series"
    ]
  },
  {
    id: "Verbal Logic",
    name: "Verbal Logic",
    subLabel: "Syllogisms, Critical Verbal Reasoning & Deduction",
    subcategories: [
      "Syllogism",
      "Reading Comprehension",
      "Critical Verbal Reasoning",
      "Deductive Logic"
    ]
  },
  {
    id: "Situational Judgement",
    name: "Situational Judgement",
    subLabel: "Workplace Scenarios, Decision Making & Leadership (SJR)",
    subcategories: [
      "Workplace Scenarios",
      "Problem Solving",
      "Decision Making",
      "Leadership Judgement",
      "SJR"
    ]
  },
  {
    id: "Cognitive Speed",
    name: "Cognitive Speed",
    subLabel: "Perceptual Accuracy, Visual Checking & Working Memory",
    subcategories: [
      "Perceptual Speed",
      "Pattern Checking",
      "Working Memory",
      "Cognitive Speed & Attention",
      "Speed & Accuracy"
    ]
  },
  {
    id: "General Technical",
    name: "General Technical",
    subLabel: "Domain Knowledge, Technical Literacy & Industry Fundamentals",
    subcategories: [
      "Core Technical Literacy",
      "Industry Fundamentals",
      "General Technical / Domain Knowledge",
      "Domain Knowledge"
    ]
  },
  {
    id: "Work Ethic & Conscientiousness",
    name: "Work Ethic & Conscientiousness",
    subLabel: "Detail Orientation, Reliability & Professional Conduct",
    subcategories: [
      "Detail Orientation",
      "Reliability",
      "Professional Conduct",
      "Conscientiousness"
    ]
  },
  {
    id: "Emotional Stability & Stress Tolerance",
    name: "Emotional Stability & Stress Tolerance",
    subLabel: "Resilience Under Pressure & Conflict Management",
    subcategories: [
      "Resilience",
      "Adaptability",
      "Conflict Resolution",
      "Stress Tolerance"
    ]
  },
  {
    id: "Agreeableness & Team Fit",
    name: "Agreeableness & Team Fit",
    subLabel: "Collaboration, Interpersonal Fit & Stakeholder Alignment",
    subcategories: [
      "Collaboration",
      "Interpersonal Communication",
      "Stakeholder Alignment",
      "Team Fit"
    ]
  },
  {
    id: "Integrity & Compliance",
    name: "Integrity & Compliance",
    subLabel: "Ethics, Counterproductive Work Behavior Prevention & Risk",
    subcategories: [
      "Ethics",
      "Integrity & Counterproductive Work Behavior",
      "Compliance",
      "Risk Awareness"
    ]
  }
];

export const PRIMARY_CATEGORY_IDS = PSYCHOMETRIC_CATEGORIES.map(c => c.id);

/**
 * Normalizes any category string or subcategory alias to its primary parent category.
 */
export function normalizeCategory(category: string | undefined | null): string {
  if (!category) return "Abstract Reasoning";
  const str = String(category).trim();
  if (!str) return "Abstract Reasoning";

  const lower = str.toLowerCase();

  for (const catDef of PSYCHOMETRIC_CATEGORIES) {
    if (catDef.id.toLowerCase() === lower || catDef.name.toLowerCase() === lower) {
      return catDef.id;
    }
    for (const sub of catDef.subcategories) {
      const subLower = sub.toLowerCase();
      if (lower === subLower || lower.includes(subLower) || subLower.includes(lower)) {
        return catDef.id;
      }
    }
  }

  // Generic fallback keyword matching
  if (lower.includes("abstract") || lower.includes("matrix") || lower.includes("spatial") || lower.includes("pattern") || lower.includes("cognitive ability")) {
    return "Abstract Reasoning";
  }
  if (lower.includes("numeric") || lower.includes("math") || lower.includes("data") || lower.includes("chart")) {
    return "Numerical Reasoning";
  }
  if (lower.includes("verbal") || lower.includes("syllogism") || lower.includes("reading")) {
    return "Verbal Logic";
  }
  if (lower.includes("situational") || lower.includes("sjr") || lower.includes("scenario") || lower.includes("judgement")) {
    return "Situational Judgement";
  }
  if (lower.includes("speed") || lower.includes("attention") || lower.includes("perceptual")) {
    return "Cognitive Speed";
  }
  if (lower.includes("tech") || lower.includes("domain") || lower.includes("industry")) {
    return "General Technical";
  }
  if (lower.includes("ethic") || lower.includes("conscientious")) {
    return "Work Ethic & Conscientiousness";
  }
  if (lower.includes("emotional") || lower.includes("stress")) {
    return "Emotional Stability & Stress Tolerance";
  }
  if (lower.includes("agreeable") || lower.includes("team")) {
    return "Agreeableness & Team Fit";
  }
  if (lower.includes("integrity") || lower.includes("compliance") || lower.includes("ethics")) {
    return "Integrity & Compliance";
  }

  return str;
}

/**
 * Checks if a question's category matches a target category, handling subcategories,
 * aliasing, and normalization seamlessly.
 */
export function isCategoryMatch(
  questionCategory: string | undefined | null,
  targetCategory: string | undefined | null
): boolean {
  if (!targetCategory || targetCategory === 'all' || targetCategory === 'All') return true;
  if (!questionCategory) return targetCategory === 'Abstract Reasoning';

  const qNorm = normalizeCategory(questionCategory);
  const tNorm = normalizeCategory(targetCategory);

  if (qNorm.toLowerCase() === tNorm.toLowerCase()) {
    return true;
  }

  // Exact raw match
  if (String(questionCategory).trim().toLowerCase() === String(targetCategory).trim().toLowerCase()) {
    return true;
  }

  return false;
}
