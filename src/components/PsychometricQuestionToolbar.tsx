import React, { useState } from 'react';
import { 
  Binary, 
  Sparkles, 
  Languages, 
  BrainCircuit, 
  Sliders, 
  HelpCircle,
  FileCode,
  CheckCircle2,
  ListOrdered,
  Type,
  LayoutGrid,
  Zap
} from 'lucide-react';

interface PsychometricQuestionToolbarProps {
  onInsert: (snippet: string) => void;
  targetFieldLabel?: string;
  onApplyTemplate?: (template: {
    category: string;
    question: string;
    options: string[];
    correctAnswer: number;
    difficulty: 1 | 2 | 3;
    marks: number;
  }) => void;
}

export default function PsychometricQuestionToolbar({
  onInsert,
  targetFieldLabel = 'Question Text',
  onApplyTemplate
}: PsychometricQuestionToolbarProps) {
  const [activeTab, setActiveTab] = useState<'abstract' | 'numerical' | 'verbal' | 'situational' | 'cognitive'>('abstract');

  // Symbol sets grouped by psychometric discipline
  const symbolSets = {
    abstract: [
      '⬡', '⬢', '▲', '▼', '◆', '◈', '→', '⇒', '↔', '⇄', '↻', '↺', '◼', '◻', '△', '▽', '◯', '⬤', '⬕', '⬖'
    ],
    numerical: [
      '%', '√', 'π', '∑', '∆', '±', '÷', '×', '≠', '≈', '≤', '≥', 'ƒ(x)', 'x²', 'y³', 'x₁', '1/2', '3/4', '∞', '‰'
    ],
    verbal: [
      '[bold]text[/bold]',
      '[italic]text[/italic]',
      '[underline]text[/underline]',
      '[code]code[/code]',
      '∴ (Therefore)',
      '∵ (Because)',
      '∀ (For all)',
      '∃ (Exists)',
      '∧ (AND)',
      '∨ (OR)',
      '¬ (NOT)',
      '→ (Implies)'
    ],
    situational: [
      '[Scenario]',
      '[Primary Objective]',
      '[Stakeholder Conflict]',
      '[Ethical Constraint]',
      '[High Priority]',
      '[Client Risk]',
      '[Action Option A]',
      '[Action Option B]'
    ],
    cognitive: [
      '[Target Set]',
      '[Distractor Set]',
      '[Match Check]',
      '[Sequence Speed]',
      '10110',
      'ABC-123',
      '↔ Reverse',
      '≠ Misalignment'
    ]
  };

  // Pre-configured Psychometric Question Templates
  const psychometricTemplates = [
    {
      label: '🔢 Numerical Series Deduction',
      category: 'Numerical Reasoning',
      difficulty: 2 as const,
      marks: 3,
      question: 'Complete the numerical sequence: 4, 9, 19, 39, [bold]79[/bold], __. What is the next number and its governing formula?',
      options: [
        '159 (Formula: 2x + 1)',
        '158 (Formula: 2x)',
        '160 (Formula: 2x + 2)',
        '149 (Formula: 2x - 9)'
      ],
      correctAnswer: 0
    },
    {
      label: '🧩 Abstract Matrix Pattern',
      category: 'Abstract Reasoning',
      difficulty: 3 as const,
      marks: 4,
      question: 'Given the 3x3 pattern matrix transformation: Row 1 [⬡ → ⬢ → ▲], Row 2 [◆ → ◈ → ▼], Row 3 [◼ → ◻ → __]. Which geometric shape logically completes the pattern?',
      options: [
        '◯ (Inverted Circle)',
        '△ (Hollow Triangle)',
        '⬤ (Filled Circle)',
        '⬕ (Bicolor Polygon)'
      ],
      correctAnswer: 1
    },
    {
      label: '🗣️ Verbal Syllogism',
      category: 'Verbal Logic',
      difficulty: 2 as const,
      marks: 2,
      question: 'Premise 1: All cybersecurity auditors hold CISA certifications. Premise 2: Some software engineers are cybersecurity auditors. Which conclusion [underline]must[/underline] be logically valid?',
      options: [
        'All software engineers hold CISA certifications.',
        'Some software engineers hold CISA certifications.',
        'No software engineer holds a CISA certification.',
        'CISA certifications are restricted to software engineers.'
      ],
      correctAnswer: 1
    },
    {
      label: '💼 Situational Judgement (SJR)',
      category: 'Situational Judgement',
      difficulty: 2 as const,
      marks: 5,
      question: '[Scenario]: A critical database migration fails during production hours due to an unverified third-party schema update. As the Lead System Architect, what is the most appropriate immediate action?',
      options: [
        'Trigger automatic rollback to the last verified snapshot and notify stakeholders via incident log.',
        'Attempt hot-patching the schema live without taking a backup to save time.',
        'Blame the third-party developer publicly on the team chat.',
        'Delay reporting the outage for 2 hours hoping it self-resolves.'
      ],
      correctAnswer: 0
    },
    {
      label: '⚡ Cognitive Speed & Visual Attention',
      category: 'Cognitive Speed',
      difficulty: 1 as const,
      marks: 2,
      question: 'Compare the two alphanumeric sequences: Sequence 1 [bold]HL-9842-XQ7[/bold] vs Sequence 2 [bold]HL-9842-X07[/bold]. Are they identical or different?',
      options: [
        'Different (Letter Q vs Number 0 in position 9)',
        'Identical in all characters',
        'Different in length only',
        'Cannot be determined without secondary check'
      ],
      correctAnswer: 0
    },
    {
      label: '🏆 Work Ethic & Conscientiousness (Standard Likert)',
      category: 'Work Ethic & Conscientiousness',
      difficulty: 2 as const,
      marks: 3,
      question: 'I double-check every deliverable against quality assurance guidelines before marking a task complete.',
      options: [
        'Strongly Disagree',
        'Disagree',
        'Agree',
        'Strongly Agree'
      ],
      correctAnswer: 3
    },
    {
      label: '🔄 Stress Tolerance (Reverse-Scored Likert)',
      category: 'Emotional Stability & Stress Tolerance',
      difficulty: 2 as const,
      marks: 3,
      question: '[Reverse-Scored] When sudden scope changes occur right before a deadline, I feel overwhelmed and lose focus on priority tasks.',
      options: [
        'Strongly Disagree',
        'Disagree',
        'Agree',
        'Strongly Agree'
      ],
      correctAnswer: 0
    },
    {
      label: '🛡️ Integrity & Compliance (Hybrid Ethical Scenario)',
      category: 'Integrity & Compliance',
      difficulty: 2 as const,
      marks: 3,
      question: '[Scenario]: You discover a minor security vulnerability in an internal tool. Fixing it properly will delay your sprint commitment by 1 day. What is the correct ethical action?',
      options: [
        'Log the vulnerability immediately, inform the security lead, and adjust the sprint scope transparently.',
        'Ignore the vulnerability to meet the deadline and hope nobody discovers it.',
        'Fix it secretly without recording the security change or ticket.',
        'Ask a teammate to take the blame for the sprint delay.'
      ],
      correctAnswer: 0
    },
    {
      label: '🤝 Agreeableness & Team Fit (Likert Trait)',
      category: 'Agreeableness & Team Fit',
      difficulty: 1 as const,
      marks: 2,
      question: 'I actively seek out constructive feedback from peers with contrasting viewpoints to refine my work.',
      options: [
        'Strongly Disagree',
        'Disagree',
        'Agree',
        'Strongly Agree'
      ],
      correctAnswer: 3
    }
  ];

  return (
    <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-slate-200 space-y-3 shadow-md">
      
      {/* Top Bar: Title & Target Info */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-800 pb-2.5">
        <div className="flex items-center gap-2">
          <div className="p-1.5 bg-indigo-600/20 text-indigo-400 rounded-lg">
            <BrainCircuit className="h-4 w-4" />
          </div>
          <div>
            <h4 className="text-xs font-bold text-white uppercase tracking-wider">Psychometric Question Designer Toolbar</h4>
            <p className="text-[10px] text-slate-400">Click any symbol or formatting tag to insert directly into active field.</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[10px] font-mono bg-slate-800 border border-slate-700 text-indigo-300 px-2 py-0.5 rounded-full">
            Target: <strong>{targetFieldLabel}</strong>
          </span>
        </div>
      </div>

      {/* Quick Text Formatting Action Buttons */}
      <div className="flex flex-wrap items-center gap-1.5 p-2 bg-slate-950/80 rounded-xl border border-slate-800">
        <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider mr-1">Formatting:</span>
        
        <button
          type="button"
          onClick={() => onInsert('[bold]bold text[/bold]')}
          className="px-2.5 py-1 bg-slate-800 hover:bg-indigo-600 text-white border border-slate-700 hover:border-indigo-500 rounded-lg text-xs font-black transition-all cursor-pointer shadow-2xs flex items-center gap-1"
          title="Insert Bold formatting tag"
        >
          <span className="font-extrabold text-indigo-300 group-hover:text-white">B</span>
          <span className="text-[10px] text-slate-300">Bold</span>
        </button>

        <button
          type="button"
          onClick={() => onInsert('[italic]italic text[/italic]')}
          className="px-2.5 py-1 bg-slate-800 hover:bg-indigo-600 text-white border border-slate-700 hover:border-indigo-500 rounded-lg text-xs italic transition-all cursor-pointer shadow-2xs flex items-center gap-1"
          title="Insert Italic formatting tag"
        >
          <span className="font-serif font-bold text-indigo-300">I</span>
          <span className="text-[10px] text-slate-300">Italic</span>
        </button>

        <button
          type="button"
          onClick={() => onInsert('[underline]underlined text[/underline]')}
          className="px-2.5 py-1 bg-slate-800 hover:bg-indigo-600 text-white border border-slate-700 hover:border-indigo-500 rounded-lg text-xs transition-all cursor-pointer shadow-2xs flex items-center gap-1"
          title="Insert Underline formatting tag"
        >
          <u className="font-bold text-indigo-300">U</u>
          <span className="text-[10px] text-slate-300">Underline</span>
        </button>

        <button
          type="button"
          onClick={() => onInsert('[code]code_snippet()[/code]')}
          className="px-2.5 py-1 bg-slate-800 hover:bg-purple-600 text-white border border-slate-700 hover:border-purple-500 rounded-lg text-xs font-mono transition-all cursor-pointer shadow-2xs flex items-center gap-1"
          title="Insert Code snippet tag"
        >
          <FileCode className="h-3.5 w-3.5 text-purple-300" />
          <span className="text-[10px] text-slate-300">Code</span>
        </button>

        <button
          type="button"
          onClick={() => onInsert('[highlight]important detail[/highlight]')}
          className="px-2.5 py-1 bg-slate-800 hover:bg-amber-600 text-white border border-slate-700 hover:border-amber-500 rounded-lg text-xs transition-all cursor-pointer shadow-2xs flex items-center gap-1"
          title="Insert Highlight mark tag"
        >
          <span className="bg-amber-300 text-amber-950 font-bold px-1 rounded text-[10px]">H</span>
          <span className="text-[10px] text-slate-300">Highlight</span>
        </button>

        <button
          type="button"
          onClick={() => onInsert('[Passage]: Enter reading comprehension text here...')}
          className="px-2.5 py-1 bg-slate-800 hover:bg-amber-700 text-amber-200 border border-slate-700 hover:border-amber-500 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-2xs flex items-center gap-1"
          title="Insert Comprehension Reading Passage callout box"
        >
          <Type className="h-3.5 w-3.5 text-amber-400" />
          <span className="text-[10px]">Passage Block</span>
        </button>

        <button
          type="button"
          onClick={() => onInsert('[Scenario]')}
          className="px-2.5 py-1 bg-slate-800 hover:bg-indigo-700 text-indigo-200 border border-slate-700 hover:border-indigo-500 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-2xs flex items-center gap-1"
          title="Insert Scenario Badge chip"
        >
          <Zap className="h-3.5 w-3.5 text-indigo-400" />
          <span className="text-[10px]">Scenario Tag</span>
        </button>

        <button
          type="button"
          onClick={() => onInsert('[Reverse-Scored] ')}
          className="px-2.5 py-1 bg-rose-950/70 hover:bg-rose-700 text-rose-200 border border-rose-800 hover:border-rose-500 rounded-lg text-xs font-bold transition-all cursor-pointer shadow-2xs flex items-center gap-1"
          title="Insert Reverse-Scored Trait Item tag (Strongly Disagree = 4 pts, Strongly Agree = 1 pt)"
        >
          <Sliders className="h-3.5 w-3.5 text-rose-400" />
          <span className="text-[10px]">Reverse-Scored Tag</span>
        </button>
      </div>

      {/* Discipline Tabs */}
      <div className="flex flex-wrap gap-1.5">
        {[
          { id: 'abstract', label: 'Abstract & Spatial', icon: <LayoutGrid className="h-3.5 w-3.5" /> },
          { id: 'numerical', label: 'Numerical & Data', icon: <Binary className="h-3.5 w-3.5" /> },
          { id: 'verbal', label: 'Verbal & Syllogism', icon: <Languages className="h-3.5 w-3.5" /> },
          { id: 'situational', label: 'Situational Judgement', icon: <Sliders className="h-3.5 w-3.5" /> },
          { id: 'cognitive', label: 'Cognitive Speed', icon: <Zap className="h-3.5 w-3.5" /> }
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveTab(tab.id as any)}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeTab === tab.id 
                ? 'bg-indigo-600 text-white shadow-sm' 
                : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
            }`}
          >
            {tab.icon}
            <span>{tab.label}</span>
          </button>
        ))}
      </div>

      {/* Symbol & Formatting Chip Palette */}
      <div className="flex flex-wrap gap-1.5 max-h-32 overflow-y-auto p-1 bg-slate-950/60 rounded-xl border border-slate-800/80">
        {symbolSets[activeTab].map((sym, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => onInsert(sym)}
            className="bg-slate-800 hover:bg-indigo-600 text-slate-200 hover:text-white border border-slate-700/80 hover:border-indigo-500 px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer active:scale-95 shadow-sm"
            title={`Click to insert "${sym}"`}
          >
            {sym}
          </button>
        ))}
      </div>

      {/* Quick Pre-filled Question Templates Dropdown / Palette */}
      {onApplyTemplate && (
        <div className="pt-1 border-t border-slate-800 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
          <span className="text-[10px] font-mono text-slate-400 font-bold uppercase tracking-wider flex items-center gap-1">
            <Sparkles className="h-3.5 w-3.5 text-amber-400" />
            Quick Question Templates:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {psychometricTemplates.map((tmpl, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => onApplyTemplate(tmpl)}
                className="bg-slate-800/90 hover:bg-indigo-900/60 text-slate-200 hover:text-indigo-200 border border-slate-700 hover:border-indigo-500/50 px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer flex items-center gap-1"
                title={`Auto-fill ${tmpl.label}`}
              >
                <span>{tmpl.label}</span>
              </button>
            ))}
          </div>
        </div>
      )}

    </div>
  );
}
