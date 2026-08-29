import React, { useState, useMemo } from 'react';
import { ChevronDown, ChevronUp, Search, Trash2, Check, Sparkles, Filter } from 'lucide-react';
import FormattedQuestionText from './FormattedQuestionText';
import { motion, AnimatePresence } from 'motion/react';

export interface QuestionItem {
  id: string;
  question: string;
  options: string[];
  correctAnswer: number;
  marks?: number;
  subjectCategory?: string;
  category?: string;
  [key: string]: any;
}

interface ExpandableQuestionListProps {
  questions: QuestionItem[];
  initialLimit?: number;
  onDelete?: (id: string) => void;
  canDelete?: boolean;
  theme?: 'dark' | 'light';
  title?: string;
  showSearch?: boolean;
}

export default function ExpandableQuestionList({
  questions = [],
  initialLimit = 4,
  onDelete,
  canDelete = false,
  theme = 'dark',
  title,
  showSearch = true
}: ExpandableQuestionListProps) {
  const [isExpanded, setIsExpanded] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  // Extract unique categories
  const categories = useMemo(() => {
    const set = new Set<string>();
    questions.forEach(q => {
      const cat = q.subjectCategory || q.category;
      if (cat) set.add(cat);
    });
    return Array.from(set);
  }, [questions]);

  // Filtered list based on search and category
  const filteredQuestions = useMemo(() => {
    return questions.filter(q => {
      const qText = (q.question || '').toLowerCase();
      const cat = (q.subjectCategory || q.category || '').toLowerCase();
      const matchesSearch = !searchTerm.trim() || qText.includes(searchTerm.toLowerCase()) || cat.includes(searchTerm.toLowerCase());
      const matchesCat = selectedCategory === 'all' || (q.subjectCategory || q.category) === selectedCategory;
      return matchesSearch && matchesCat;
    });
  }, [questions, searchTerm, selectedCategory]);

  const displayedQuestions = isExpanded ? filteredQuestions : filteredQuestions.slice(0, initialLimit);
  const hiddenCount = filteredQuestions.length - initialLimit;

  const isDark = theme === 'dark';

  if (questions.length === 0) {
    return (
      <div className={`p-6 text-center rounded-xl border ${
        isDark ? 'bg-slate-900/60 border-slate-800 text-slate-400' : 'bg-slate-50 border-slate-200 text-slate-500'
      }`}>
        <p className="text-xs italic">No questions currently in this question pool.</p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Controls & Metrics Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pb-2 border-b border-slate-200 dark:border-slate-800">
        <div className="flex items-center gap-2">
          {title && (
            <span className={`text-xs font-bold ${isDark ? 'text-indigo-300' : 'text-indigo-900'}`}>
              {title}
            </span>
          )}
          <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full font-bold ${
            isDark ? 'bg-indigo-950/80 text-indigo-300 border border-indigo-900/50' : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
          }`}>
            Showing {Math.min(displayedQuestions.length, filteredQuestions.length)} of {questions.length} Questions
          </span>
        </div>

        {/* Search & Category Filter */}
        {showSearch && questions.length > 3 && (
          <div className="flex items-center gap-2">
            <div className="relative">
              <Search className="h-3 w-3 absolute left-2 top-2 text-slate-400" />
              <input
                type="text"
                placeholder="Search questions..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className={`text-[11px] pl-6 pr-2 py-1 rounded-lg border focus:outline-none ${
                  isDark
                    ? 'bg-slate-800/90 border-slate-700 text-white placeholder-slate-500'
                    : 'bg-white border-slate-200 text-slate-800 placeholder-slate-400'
                }`}
              />
            </div>

            {categories.length > 1 && (
              <select
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className={`text-[11px] px-2 py-1 rounded-lg border focus:outline-none font-medium ${
                  isDark
                    ? 'bg-slate-800/90 border-slate-700 text-slate-200'
                    : 'bg-white border-slate-200 text-slate-700'
                }`}
              >
                <option value="all">All Sectors</option>
                {categories.map(c => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            )}
          </div>
        )}
      </div>

      {/* Questions Stack */}
      <div className="space-y-3">
        {displayedQuestions.map((q, idx) => {
          const categoryName = q.subjectCategory || q.category || 'General';
          return (
            <motion.div
              key={q.id || idx}
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.2 }}
              className={`p-3.5 rounded-xl border transition-all text-xs space-y-2.5 ${
                isDark 
                  ? 'bg-slate-800/85 border-slate-700/80 hover:border-slate-600' 
                  : 'bg-white border-slate-200 hover:border-slate-300 shadow-2xs'
              }`}
            >
              {/* Question Header */}
              <div className="flex justify-between items-start gap-2">
                <div className="flex items-center gap-1.5 flex-wrap">
                  <span className="font-extrabold font-mono text-indigo-500 text-xs shrink-0">
                    Q{idx + 1}.
                  </span>
                  <span className={`text-[9px] uppercase font-extrabold px-2 py-0.5 rounded ${
                    isDark ? 'bg-indigo-950 text-indigo-300 border border-indigo-900/60' : 'bg-indigo-50 text-indigo-700 border border-indigo-100'
                  }`}>
                    {categoryName}
                  </span>
                </div>
                
                <div className="flex items-center gap-2 shrink-0">
                  {q.marks !== undefined && (
                    <span className={`font-mono text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      isDark ? 'bg-emerald-950/70 text-emerald-300 border border-emerald-900/60' : 'bg-emerald-50 text-emerald-700 border border-emerald-100'
                    }`}>
                      {q.marks} Marks
                    </span>
                  )}
                  {canDelete && onDelete && (
                    <button
                      onClick={() => onDelete(q.id)}
                      className="text-rose-500 hover:text-rose-600 p-1 rounded hover:bg-rose-500/10 transition-colors cursor-pointer"
                      title="Delete Question"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Statement */}
              <div className={`font-semibold leading-relaxed ${isDark ? 'text-slate-100' : 'text-slate-900'}`}>
                <FormattedQuestionText text={q.question} className="text-xs" />
              </div>

              {/* Options Grid */}
              {q.options && q.options.length > 0 && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                  {q.options.map((opt, oIdx) => {
                    const isCorrect = q.correctAnswer === oIdx;
                    return (
                      <div
                        key={oIdx}
                        className={`p-2 rounded-lg border text-[11px] flex items-center justify-between transition-all ${
                          isCorrect
                            ? isDark
                              ? 'bg-emerald-950/60 border-emerald-500/70 text-emerald-200 font-bold'
                              : 'bg-emerald-50 border-emerald-300 text-emerald-800 font-bold'
                            : isDark
                              ? 'bg-slate-900/60 border-slate-750 text-slate-300'
                              : 'bg-slate-50 border-slate-200 text-slate-600'
                        }`}
                      >
                        <div className="flex items-center gap-1.5 min-w-0">
                          <span className="font-mono font-bold shrink-0">{String.fromCharCode(65 + oIdx)}.</span>
                          <span className="truncate">
                            <FormattedQuestionText text={opt} className="inline-block" />
                          </span>
                        </div>
                        {isCorrect && (
                          <Check className={`h-3.5 w-3.5 shrink-0 ${isDark ? 'text-emerald-400' : 'text-emerald-600'}`} />
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </motion.div>
          );
        })}
      </div>

      {/* Show More / Show Less Toggle Button */}
      {filteredQuestions.length > initialLimit && (
        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={() => setIsExpanded(!isExpanded)}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer shadow-xs ${
              isDark
                ? 'bg-slate-800 hover:bg-slate-750 text-indigo-300 border border-slate-700 hover:border-slate-600'
                : 'bg-slate-100 hover:bg-slate-200 text-indigo-700 border border-slate-200'
            }`}
          >
            {isExpanded ? (
              <>
                <ChevronUp className="h-4 w-4" />
                <span>Show Less (Displaying Top {initialLimit})</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-4 w-4" />
                <span>Show More Questions (+{hiddenCount} remaining)</span>
              </>
            )}
          </button>
        </div>
      )}
    </div>
  );
}
