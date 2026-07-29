import { GlobalQuestion, PsychometricQuestion } from '../types';
import { normalizeCategory } from './categoryUtils';

export interface QuestionScoreResult {
  earnedMarks: number;
  maxMarks: number;
  scoreRatio: number; // 0.0 to 1.0
  isOptimal: boolean;
  scoreTierLabel: string; // e.g. "Optimal (100%)", "High Trait (75%)", "Moderate (50%)", "Low (25%)"
}

/**
 * Helper to determine if an option text array matches Likert scale options.
 */
export function isLikertOptionSet(options: string[]): boolean {
  if (!options || options.length < 3) return false;
  const combined = options.map(o => String(o).toLowerCase()).join(' ');
  return (
    combined.includes('agree') ||
    combined.includes('disagree') ||
    combined.includes('strongly') ||
    combined.includes('neutral') ||
    combined.includes('never') ||
    combined.includes('always') ||
    combined.includes('rarely') ||
    combined.includes('frequently')
  );
}

/**
 * Checks if a question is reverse-scored based on explicit flags, question text, or keywords.
 */
export function isQuestionReverseScored(q: GlobalQuestion | PsychometricQuestion): boolean {
  if (q.isReverseScored === true || q.scoringType === 'likert_reverse') {
    return true;
  }
  const qText = String(q.question || '').toLowerCase();
  if (
    qText.includes('[reverse') ||
    qText.includes('[r]') ||
    qText.includes('(reverse') ||
    qText.includes('reverse-scored')
  ) {
    return true;
  }

  // Keywords indicating counterproductive traits or negative behavior statements
  const counterproductiveKeywords = [
    'cut corners',
    'ignore safety',
    'lose my temper',
    'procrastinate',
    'blame others',
    'bypass protocol',
    'falsify',
    'hide mistakes',
    'argue aggressively',
    'skip verification',
    'feel overwhelmed easily',
    'quit when frustrated'
  ];

  return counterproductiveKeywords.some(kw => qText.includes(kw));
}

/**
 * Calculates candidate score for any psychometric question, supporting:
 * 1. Cognitive / Right-Wrong questions (100% or 0%)
 * 2. Standard Likert items (Strongly Disagree=1, Disagree=2, Agree=3, Strongly Agree=4)
 * 3. Reverse-scored Likert items (Strongly Disagree=4, Disagree=3, Agree=2, Strongly Agree=1)
 * 4. Custom weighted options or optionScores array
 * 5. Hybrid Integrity & Compliance scenario evaluations
 */
export function calculateQuestionScore(
  q: GlobalQuestion | PsychometricQuestion,
  selectedOptionIndex: number
): QuestionScoreResult {
  const maxMarks = Number(q.marks) || 2;

  // Unanswered / invalid choice
  if (
    selectedOptionIndex === undefined ||
    selectedOptionIndex === null ||
    selectedOptionIndex < 0 ||
    !q.options ||
    selectedOptionIndex >= q.options.length
  ) {
    return {
      earnedMarks: 0,
      maxMarks,
      scoreRatio: 0,
      isOptimal: false,
      scoreTierLabel: 'Unanswered (0%)'
    };
  }

  const normCategory = normalizeCategory(q.category);
  const options = q.options || [];
  const totalOptions = options.length;

  // Check explicit optionScores if present
  if (q.optionScores && Array.isArray(q.optionScores) && q.optionScores.length === totalOptions) {
    const maxPossScore = Math.max(...q.optionScores, 1);
    const rawScore = q.optionScores[selectedOptionIndex] ?? 0;
    const scoreRatio = Math.max(0, Math.min(1, rawScore / maxPossScore));
    const earnedMarks = Math.round(scoreRatio * maxMarks * 100) / 100;
    const isOptimal = scoreRatio === 1;

    return {
      earnedMarks,
      maxMarks,
      scoreRatio,
      isOptimal,
      scoreTierLabel: isOptimal ? 'Optimal (100%)' : `${Math.round(scoreRatio * 100)}% Performance`
    };
  }

  const isLikert = isLikertOptionSet(options) || q.scoringType === 'likert_standard' || q.scoringType === 'likert_reverse';
  const reverseScored = isQuestionReverseScored(q);

  // Is this a trait category?
  const isTraitCategory = [
    'Work Ethic & Conscientiousness',
    'Emotional Stability & Stress Tolerance',
    'Agreeableness & Team Fit',
    'Integrity & Compliance'
  ].includes(normCategory);

  // Handle Likert / Trait Scoring
  if (isLikert || (isTraitCategory && options.length >= 4 && !q.scoringType)) {
    // 4-point scale default mapping (or N-point scale)
    // Standard: 0 -> 1/N, ..., (N-1) -> N/N (100%)
    // Reverse:  0 -> N/N (100%), ..., (N-1) -> 1/N
    let scoreRatio = 0;

    if (reverseScored) {
      // Reverse scored item: Option 0 (Strongly Disagree) is highest (4 points out of 4)
      scoreRatio = (totalOptions - selectedOptionIndex) / totalOptions;
    } else {
      // Standard positive item: Option N-1 (Strongly Agree) is highest (4 points out of 4)
      scoreRatio = (selectedOptionIndex + 1) / totalOptions;
    }

    // Clamp scoreRatio between 0 and 1
    scoreRatio = Math.max(0, Math.min(1, scoreRatio));
    const earnedMarks = Math.round(scoreRatio * maxMarks * 100) / 100;
    const isOptimal = scoreRatio >= 0.99;

    let scoreTierLabel = `${Math.round(scoreRatio * 100)}% Trait Rating`;
    if (reverseScored) {
      if (selectedOptionIndex === 0) scoreTierLabel = 'Optimal Trait (100% - Strongly Disagree)';
      else if (selectedOptionIndex === 1) scoreTierLabel = 'High Trait (75% - Disagree)';
      else if (selectedOptionIndex === 2) scoreTierLabel = 'Moderate Trait (50% - Agree)';
      else scoreTierLabel = 'Low Trait (25% - Strongly Agree)';
    } else {
      if (selectedOptionIndex === totalOptions - 1) scoreTierLabel = 'Optimal Trait (100% - Strongly Agree)';
      else if (selectedOptionIndex === totalOptions - 2) scoreTierLabel = 'High Trait (75% - Agree)';
      else if (selectedOptionIndex === 1) scoreTierLabel = 'Moderate Trait (50% - Disagree)';
      else scoreTierLabel = 'Low Trait (25% - Strongly Disagree)';
    }

    return {
      earnedMarks,
      maxMarks,
      scoreRatio,
      isOptimal,
      scoreTierLabel
    };
  }

  // Hybrid Integrity & Compliance / Situational Scenarios with correct Answer index
  if (isTraitCategory && q.correctAnswer !== undefined && q.correctAnswer >= 0) {
    if (selectedOptionIndex === q.correctAnswer) {
      return {
        earnedMarks: maxMarks,
        maxMarks,
        scoreRatio: 1.0,
        isOptimal: true,
        scoreTierLabel: 'Optimal Ethical Decision (100%)'
      };
    } else {
      // Scenario options in SJR/Integrity: Best option gets 100%, second best 50%, others 25% or 0%
      const distFromCorrect = Math.abs(selectedOptionIndex - q.correctAnswer);
      const scoreRatio = distFromCorrect === 1 ? 0.5 : distFromCorrect === 2 ? 0.25 : 0;
      const earnedMarks = Math.round(scoreRatio * maxMarks * 100) / 100;
      return {
        earnedMarks,
        maxMarks,
        scoreRatio,
        isOptimal: false,
        scoreTierLabel: scoreRatio > 0 ? `Sub-optimal Choice (${Math.round(scoreRatio * 100)}%)` : 'Non-compliant Choice (0%)'
      };
    }
  }

  // Standard Cognitive / Aptitude questions (Abstract Reasoning, Numerical Reasoning, Verbal Logic, Cognitive Speed, General Technical)
  const isCorrect = selectedOptionIndex === q.correctAnswer;
  return {
    earnedMarks: isCorrect ? maxMarks : 0,
    maxMarks,
    scoreRatio: isCorrect ? 1.0 : 0,
    isOptimal: isCorrect,
    scoreTierLabel: isCorrect ? 'Correct Answer (100%)' : 'Incorrect Answer (0%)'
  };
}
