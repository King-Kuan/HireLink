/**
 * Category utility functions for psychometric and exam question processing.
 * Maps subcategories (Matrix Completion, Pattern Progression, Shape Rotation, Reflection & Mirror,
 * Shape Analogy, Hidden Rule Discovery, Spatial Orientation, Odd-One-Out, Multi-Rule / Mixed Reasoning)
 * to "Abstract Reasoning" so candidate exam generation and database filtering never miss them.
 */

export const ABSTRACT_REASONING_SUBCATEGORIES = [
  'Matrix Completion',
  'Pattern Progression',
  'Shape Rotation',
  'Reflection & Mirror',
  'Reflection and Mirror',
  'Shape Analogy',
  'Hidden Rule Discovery',
  'Spatial Orientation',
  'Odd-One-Out',
  'Multi-Rule / Mixed Reasoning',
  'Multi-Rule',
  'Mixed Reasoning',
  'Abstract Reasoning',
  'Abstract',
  'Spatial',
  'Matrix'
];

export function isAbstractReasoningCategory(category: string | undefined | null): boolean {
  if (!category) return true; // Default fallback to Abstract Reasoning if empty
  const lower = String(category).trim().toLowerCase();
  if (!lower) return true;

  return ABSTRACT_REASONING_SUBCATEGORIES.some(sub => {
    const subLower = sub.toLowerCase();
    return lower === subLower || lower.includes(subLower) || subLower.includes(lower);
  });
}

export function normalizeCategory(category: string | undefined | null): string {
  if (!category) return 'Abstract Reasoning';
  const trimmed = String(category).trim();
  if (isAbstractReasoningCategory(trimmed)) {
    return 'Abstract Reasoning';
  }
  return trimmed;
}

export function isCategoryMatch(questionCategory: string | undefined | null, targetCategory: string | undefined | null): boolean {
  if (!targetCategory || targetCategory === 'all' || targetCategory === 'All') return true;
  if (!questionCategory) return targetCategory === 'Abstract Reasoning';

  const qTrimmed = String(questionCategory).trim();
  const tTrimmed = String(targetCategory).trim();

  if (qTrimmed.toLowerCase() === tTrimmed.toLowerCase()) return true;

  // Both map to Abstract Reasoning
  if (isAbstractReasoningCategory(qTrimmed) && isAbstractReasoningCategory(tTrimmed)) {
    return true;
  }

  return false;
}
