import React from 'react';
import { BookOpen, Zap } from 'lucide-react';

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
    const fullMatch = passageMatch[0];
    passagePart = passageMatch[1].trim();
    
    const splitIndex = text.indexOf(fullMatch);
    if (splitIndex >= 0) {
      const before = text.substring(0, splitIndex).trim();
      const after = text.substring(splitIndex + fullMatch.length).trim();
      mainText = [before, after].filter(Boolean).join('\n');
    }
  }

  // Pre-process string to normalize BBCode and HTML tags to standard markup while stripping inline style color conflicts
  const normalizeTags = (input: string) => {
    if (!input) return '';
    return input
      // Remove inline style, color, bgcolor attributes that cause white text / white background invisibility
      .replace(/style\s*=\s*["'][^"']*["']/gi, '')
      .replace(/color\s*=\s*["'][^"']*["']/gi, '')
      .replace(/bgcolor\s*=\s*["'][^"']*["']/gi, '')
      .replace(/\[bold\]/gi, '**').replace(/\[\/bold\]/gi, '**')
      .replace(/\[b\]/gi, '**').replace(/\[\/b\]/gi, '**')
      .replace(/<strong>/gi, '**').replace(/<\/strong>/gi, '**')
      .replace(/<b>/gi, '**').replace(/<\/b>/gi, '**')
      .replace(/\[italic\]/gi, '*').replace(/\[\/italic\]/gi, '*')
      .replace(/\[i\]/gi, '*').replace(/\[\/i\]/gi, '*')
      .replace(/<em>/gi, '*').replace(/<\/em>/gi, '*')
      .replace(/<i>/gi, '*').replace(/<\/i>/gi, '*')
      .replace(/\[underline\]/gi, '<u>').replace(/\[\/underline\]/gi, '</u>')
      .replace(/\[u\]/gi, '<u>').replace(/\[\/u\]/gi, '</u>')
      .replace(/\[code\]/gi, '<code>').replace(/\[\/code\]/gi, '</code>')
      .replace(/\[highlight\]/gi, '<mark>').replace(/\[\/highlight\]/gi, '</mark>')
      .replace(/\[hl\]/gi, '<mark>').replace(/\[\/hl\]/gi, '</mark>')
      .replace(/\[mark\]/gi, '<mark>').replace(/\[\/mark\]/gi, '</mark>')
      .replace(/<highlight>/gi, '<mark>').replace(/<\/highlight>/gi, '</mark>')
      .replace(/<p[^>]*>/gi, '').replace(/<\/p>/gi, '\n')
      .replace(/<div[^>]*>/gi, '').replace(/<\/div>/gi, '\n')
      .replace(/<span[^>]*>/gi, '').replace(/<\/span>/gi, '');
  };

  const parseInline = (rawStr: string) => {
    if (!rawStr) return null;
    const str = normalizeTags(rawStr);

    // Regex to split by formatting tokens: **bold**, *italic*, <u>underline</u>, <code>code</code>, <mark>highlight</mark>, `code`, or any bracketed badge like [Scenario], [Matrix Completion], etc.
    const regex = /(\*\*.*?\*\*|\*.*?\*|<u>.*?<\/u>|<code>.*?<\/code>|<mark>.*?<\/mark>|`.*?`|\[[^/\]]+\])/g;
    const parts = str.split(regex);

    return parts.map((part, i) => {
      if (!part) return null;

      // Bold: **text**
      if (part.startsWith('**') && part.endsWith('**') && part.length >= 4) {
        return (
          <strong key={i} className="font-extrabold text-indigo-900 dark:text-indigo-100 bg-indigo-100/80 dark:bg-indigo-950/90 px-1 rounded border border-indigo-300 dark:border-indigo-700">
            {part.slice(2, -2)}
          </strong>
        );
      }
      // Italic: *text*
      if (part.startsWith('*') && part.endsWith('*') && part.length >= 2 && !part.startsWith('**')) {
        return (
          <em key={i} className="italic text-slate-800 dark:text-slate-100 font-serif font-medium">
            {part.slice(1, -1)}
          </em>
        );
      }
      // Underline: <u>text</u>
      if (part.startsWith('<u>') && part.endsWith('</u>')) {
        return (
          <u key={i} className="underline decoration-indigo-500 decoration-2 font-semibold text-slate-900 dark:text-white">
            {part.slice(3, -4)}
          </u>
        );
      }
      // Code: <code>text</code> or `text`
      if ((part.startsWith('<code>') && part.endsWith('</code>')) || (part.startsWith('`') && part.endsWith('`'))) {
        const codeContent = part.startsWith('<code>') ? part.slice(6, -7) : part.slice(1, -1);
        return (
          <code key={i} className="font-mono text-[11px] bg-slate-100 dark:bg-slate-800 text-purple-800 dark:text-purple-200 px-1.5 py-0.5 rounded border border-slate-300 dark:border-slate-700 font-bold">
            {codeContent}
          </code>
        );
      }
      // Mark / Highlight: <mark>text</mark>
      if (part.startsWith('<mark>') && part.endsWith('</mark>')) {
        return (
          <mark key={i} className="bg-amber-300 dark:bg-amber-400 text-amber-950 font-black px-1.5 py-0.5 rounded shadow-xs border border-amber-400 dark:border-amber-300">
            {part.slice(6, -7)}
          </mark>
        );
      }
      // Scenario / Subcategory / Badge Chips: [Scenario], [Matrix Completion], [High Priority], etc.
      if (part.startsWith('[') && part.endsWith(']') && part.length > 2 && !part.startsWith('[/')) {
        const badgeText = part.slice(1, -1);
        return (
          <span key={i} className="inline-flex items-center gap-1 mx-1 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 shadow-2xs">
            <Zap className="h-3 w-3 text-indigo-600 dark:text-indigo-400 shrink-0" />
            {badgeText}
          </span>
        );
      }

      return <span key={i} className="text-slate-900 dark:text-slate-100">{part}</span>;
    });
  };

  return (
    <div className={`space-y-2 ${className}`}>
      {passagePart && (
        <div className="bg-amber-950/80 border-l-4 border-amber-500 p-4 rounded-r-xl text-xs space-y-2 my-2 shadow-md text-amber-50">
          <div className="flex items-center gap-1.5 text-amber-400 font-extrabold uppercase text-[10px] tracking-wider">
            <BookOpen className="h-4 w-4 text-amber-400" />
            <span>Reading Comprehension Passage</span>
          </div>
          <p className="font-serif text-slate-100 dark:text-slate-100 leading-relaxed italic text-xs whitespace-pre-wrap bg-slate-900/60 p-3 rounded-lg border border-amber-500/30">
            "{parseInline(passagePart)}"
          </p>
        </div>
      )}
      {mainText && (
        <div className="leading-relaxed whitespace-pre-wrap text-slate-900 dark:text-slate-100">
          {parseInline(mainText)}
        </div>
      )}
    </div>
  );
}
