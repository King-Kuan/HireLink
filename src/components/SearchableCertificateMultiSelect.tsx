import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Check, X, GraduationCap, Plus } from 'lucide-react';

interface SearchableCertificateMultiSelectProps {
  options: string[];
  selectedValues: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  label?: string;
  allowNone?: boolean;
  noneLabel?: string;
  className?: string;
  disabled?: boolean;
  darkTheme?: boolean;
}

export default function SearchableCertificateMultiSelect({
  options,
  selectedValues = [],
  onChange,
  placeholder = "Search and select certificate degrees...",
  label,
  allowNone = true,
  noneLabel = "None / No Certificate Required",
  className = "",
  disabled = false,
  darkTheme = false
}: SearchableCertificateMultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const isNoneSelected = selectedValues.length === 0 || selectedValues.includes('None / No Certificate Required') || selectedValues.includes('None');

  // Filter options dynamically based on search query
  const filteredOptions = React.useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return options;
    return options.filter(opt => opt.toLowerCase().includes(query));
  }, [options, searchQuery]);

  const toggleOption = (optName: string) => {
    if (optName === noneLabel || optName === 'None') {
      onChange([noneLabel]);
      return;
    }

    let updated = selectedValues.filter(v => v !== noneLabel && v !== 'None');
    if (updated.includes(optName)) {
      updated = updated.filter(v => v !== optName);
    } else {
      updated.push(optName);
    }

    if (updated.length === 0) {
      updated = [noneLabel];
    }
    onChange(updated);
  };

  const removeValue = (optName: string, e: React.MouseEvent) => {
    e.stopPropagation();
    let updated = selectedValues.filter(v => v !== optName);
    if (updated.length === 0 && allowNone) {
      updated = [noneLabel];
    }
    onChange(updated);
  };

  return (
    <div className={`relative w-full ${className}`} ref={containerRef}>
      {label && (
        <label className={`block text-xs font-bold mb-1 ${darkTheme ? 'text-slate-300' : 'text-slate-700'}`}>
          {label}
        </label>
      )}

      {/* Main Trigger Box */}
      <div
        onClick={() => !disabled && setIsOpen(!isOpen)}
        className={`w-full text-left p-2 rounded-xl border transition-all cursor-pointer flex flex-wrap items-center gap-1.5 min-h-[44px] ${
          darkTheme
            ? 'bg-slate-900 border-slate-800 text-slate-100 hover:border-slate-700'
            : 'bg-white border-slate-200 text-slate-800 hover:border-indigo-400'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <GraduationCap className={`h-4 w-4 shrink-0 mx-1 ${darkTheme ? 'text-indigo-400' : 'text-indigo-600'}`} />

        {isNoneSelected ? (
          <span className="text-xs text-slate-400 font-medium px-1">
            {noneLabel}
          </span>
        ) : (
          <div className="flex flex-wrap items-center gap-1.5 flex-1">
            {selectedValues.map(val => (
              <span
                key={val}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg text-xs font-bold bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800"
              >
                <span>{val}</span>
                <button
                  type="button"
                  onClick={(e) => removeValue(val, e)}
                  className="hover:text-rose-500 rounded-full p-0.5 transition-colors"
                >
                  <X className="h-3 w-3" />
                </button>
              </span>
            ))}
          </div>
        )}

        <div className="ml-auto flex items-center gap-1 shrink-0">
          <span className="text-[10px] font-bold text-slate-400 bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded">
            {isNoneSelected ? '0 Selected' : `${selectedValues.length} Selected`}
          </span>
          <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''} ${darkTheme ? 'text-slate-400' : 'text-slate-500'}`} />
        </div>
      </div>

      {/* Floating Dropdown Menu */}
      {isOpen && (
        <div className={`absolute left-0 right-0 mt-1 z-50 rounded-xl border shadow-2xl overflow-hidden animate-in fade-in-50 zoom-in-95 ${
          darkTheme
            ? 'bg-slate-900 border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-slate-800'
        }`}>
          {/* Search Bar Input */}
          <div className="p-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
            <Search className="h-3.5 w-3.5 text-slate-400 shrink-0 ml-1" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search or filter certificate degrees..."
              className={`w-full text-xs bg-transparent focus:outline-none ${darkTheme ? 'text-white placeholder-slate-500' : 'text-slate-900 placeholder-slate-400'}`}
              autoFocus
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 p-0.5"
              >
                <X className="h-3 w-3" />
              </button>
            )}
          </div>

          {/* Options List */}
          <div className="max-h-56 overflow-y-auto p-1 space-y-0.5 scrollbar-thin">
            {allowNone && (
              <button
                type="button"
                onClick={() => toggleOption(noneLabel)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                  isNoneSelected
                    ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold'
                    : darkTheme ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-50 text-slate-700'
                }`}
              >
                <span>{noneLabel}</span>
                {isNoneSelected && <Check className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />}
              </button>
            )}

            {filteredOptions.map((opt) => {
              const isSelected = selectedValues.includes(opt);
              return (
                <button
                  key={opt}
                  type="button"
                  onClick={() => toggleOption(opt)}
                  className={`w-full text-left px-3 py-2 rounded-lg text-xs font-semibold flex items-center justify-between transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 font-bold'
                      : darkTheme ? 'hover:bg-slate-800 text-slate-300' : 'hover:bg-slate-50 text-slate-700'
                  }`}
                >
                  <span className="truncate pr-2">{opt}</span>
                  {isSelected && <Check className="h-4 w-4 text-indigo-600 dark:text-indigo-400 shrink-0" />}
                </button>
              );
            })}

            {filteredOptions.length === 0 && (
              <div className="p-4 text-center text-xs text-slate-400">
                No matching certificate degrees found for "{searchQuery}".
              </div>
            )}
          </div>

          {/* Footer summary */}
          <div className="p-2 border-t border-slate-100 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 flex items-center justify-between text-[11px] text-slate-500">
            <span>Candidates with ANY selected degree can apply</span>
            <button
              type="button"
              onClick={() => setIsOpen(false)}
              className="px-2 py-0.5 bg-indigo-600 text-white rounded font-bold text-[10px] cursor-pointer"
            >
              Done
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
