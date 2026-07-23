import React from 'react';
import { BookOpen } from 'lucide-react';

interface FormattedQuestionTextProps {
  text: string;
  className?: string;
}

export default function FormattedQuestionText({ text, className = '' }: FormattedQuestionTextProps) {
  if (!text) return null;

  // Extract passage if present: [Passage]: ... or [Passage] ...
  let passagePart = '';
  let mainText = text;

  // Match [Passage]: text or [Passage] text
  const passageMatch = text.match(/\[Passage\]:?\s*([\s\S]*?)(?=\n\n[A-Z0-9]|\n\nQuestions?|$)/i) || text.match(/\[Passage\]:?\s*([\s\S]*)/i);
  if (passageMatch && (text.includes('[Passage]') || text.includes('[Passage]:'))) {
    // If the text contains [Passage]
    const fullMatch = passageMatch[0];
    passagePart = passageMatch[1].trim();
    
    // Check if there is remaining question text after passage
    const splitIndex = text.indexOf(fullMatch);
    if (splitIndex >= 0) {
      const before = text.substring(0, splitIndex).trim();
      const after = text.substring(splitIndex + fullMatch.length).trim();
      mainText = [before, after].filter(Boolean).join('\n');
    }
  }

  const parseInline = (str: string) => {
    if (!str) return null;

    // Regex to split by formatting tags: **bold**, *italic*, <u>underline</u>, <mark>highlight</mark>
    const regex = /(\*\*.*?\*\*|\*.*?\*|<u>.*?<\/u>|<mark>.*?<\/mark>)/g;
    const parts = str.split(regex);

    return parts.map((part, i) => {
      if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
        return (
          <strong key={i} className="font-extrabold text-indigo-950 dark:text-indigo-200 bg-indigo-50/50 dark:bg-indigo-950/40 px-1 rounded">
            {part.slice(2, -2)}
          </strong>
        );
      }
      if (part.startsWith('*') && part.endsWith('*') && part.length >= 2 && !part.startsWith('**')) {
        return (
          <em key={i} className="italic text-slate-800 dark:text-slate-200">
            {part.slice(1, -1)}
          </em>
        );
      }
      if (part.startsWith('<u>') && part.endsWith('</u>')) {
        return (
          <u key={i} className="underline decoration-indigo-500 decoration-2 font-semibold">
            {part.slice(3, -4)}
          </u>
        );
      }
      if (part.startsWith('<mark>') && part.endsWith('</mark>')) {
        return (
          <mark key={i} className="bg-amber-200 text-amber-950 px-1 py-0.5 rounded font-bold dark:bg-amber-500/30 dark:text-amber-200 border border-amber-300 dark:border-amber-700">
            {part.slice(6, -7)}
          </mark>
        );
      }
      return <span key={i}>{part}</span>;
    });
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {passagePart && (
        <div className="bg-amber-50/90 dark:bg-amber-950/30 border-l-4 border-amber-500 p-3.5 rounded-r-xl text-xs space-y-1.5 my-2 shadow-xs">
          <div className="flex items-center gap-1.5 text-amber-800 dark:text-amber-300 font-extrabold uppercase text-[10px] tracking-wider">
            <BookOpen className="h-3.5 w-3.5 text-amber-600" />
            <span>Reading Comprehension Passage</span>
          </div>
          <p className="font-serif text-slate-800 dark:text-slate-200 leading-relaxed italic text-xs whitespace-pre-wrap">
            "{parseInline(passagePart)}"
          </p>
        </div>
      )}
      {mainText && (
        <div className="leading-relaxed whitespace-pre-wrap">
          {parseInline(mainText)}
        </div>
      )}
    </div>
  );
}
