import React, { useState, useRef, useEffect } from 'react';
import { Search, ChevronDown, Check, X, Award, GraduationCap } from 'lucide-react';

interface SearchableCertificateSelectProps {
  options: string[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  label?: string;
  allowAll?: boolean;
  allLabel?: string;
  allowNone?: boolean;
  noneLabel?: string;
  allowCustom?: boolean;
  customValue?: string;
  onCustomChange?: (val: string) => void;
  className?: string;
  disabled?: boolean;
  icon?: 'graduation' | 'award';
  darkTheme?: boolean;
}

export default function SearchableCertificateSelect({
  options,
  value,
  onChange,
  placeholder = "Select Certificate Degree...",
  label,
  allowAll = false,
  allLabel = "All Certificates",
  allowNone = false,
  noneLabel = "None / No Certificate Required",
  allowCustom = false,
  customValue = "",
  onCustomChange,
  className = "",
  disabled = false,
  icon = 'graduation',
  darkTheme = false
}: SearchableCertificateSelectProps) {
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

  // Filter options dynamically based on search query
  const filteredOptions = React.useMemo(() => {
    const query = searchQuery.toLowerCase().trim();
    if (!query) return options;
    return options.filter(opt => opt.toLowerCase().includes(query));
  }, [options, searchQuery]);

  const displayLabel = React.useMemo(() => {
    if (allowAll && value === 'all') return allLabel;
    if (allowNone && (value === 'none' || value === 'None / No Certificate Required' || value === '')) return noneLabel;
    if (value === 'Custom') return customValue ? `Custom: ${customValue}` : 'Custom Certificate Name';
    return value || placeholder;
  }, [value, allowAll, allLabel, allowNone, noneLabel, customValue, placeholder]);

  const IconComponent = icon === 'award' ? Award : GraduationCap;

  return (
    <div className={`relative w-full ${className}`} ref={containerRef}>
      {label && (
        <label className={`block text-xs font-bold mb-1 ${darkTheme ? 'text-slate-300' : 'text-slate-600'}`}>
          {label}
        </label>
      )}

      {/* Main Trigger Button */}
      <button
        type="button"
        disabled={disabled}
        onClick={() => setIsOpen(!isOpen)}
        className={`w-full text-left px-3 py-2 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-2 min-h-[42px] ${
          darkTheme
            ? 'bg-slate-900 border-slate-800 text-slate-100 hover:border-slate-700'
            : 'bg-white border-slate-200 text-slate-800 hover:border-indigo-400'
        } ${disabled ? 'opacity-50 cursor-not-allowed' : ''}`}
      >
        <div className="flex items-center gap-2 min-w-0 flex-1">
          <IconComponent className={`h-4 w-4 shrink-0 ${darkTheme ? 'text-indigo-400' : 'text-indigo-600'}`} />
          <span className={`text-xs font-semibold leading-tight line-clamp-2 break-words ${
            !value || value === 'all' ? (darkTheme ? 'text-slate-400' : 'text-slate-500') : ''
          }`}>
            {displayLabel}
          </span>
        </div>

        <div className="flex items-center gap-1 shrink-0">
          {value && value !== 'all' && (
            <span
              onClick={(e) => {
                e.stopPropagation();
                onChange(allowAll ? 'all' : '');
                if (onCustomChange) onCustomChange('');
              }}
              className="p-1 rounded-full hover:bg-slate-200 dark:hover:bg-slate-800 text-slate-400 hover:text-slate-600 transition-colors cursor-pointer"
              title="Clear selection"
            >
              <X className="h-3 w-3" />
            </span>
          )}
          <ChevronDown className={`h-4 w-4 transition-transform duration-200 ${isOpen ? 'rotate-180' : ''} ${
            darkTheme ? 'text-slate-400' : 'text-slate-500'
          }`} />
        </div>
      </button>

      {/* Dropdown Popover */}
      {isOpen && (
        <div className={`absolute left-0 right-0 top-full mt-1 z-50 rounded-2xl shadow-2xl border p-2 space-y-2 max-w-full ${
          darkTheme
            ? 'bg-slate-900 border-slate-800 text-slate-100'
            : 'bg-white border-slate-200 text-slate-800'
        }`}>
          {/* Dynamic Search Input Bar */}
          <div className="relative">
            <Search className="h-3.5 w-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              autoFocus
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Type to filter certificates..."
              className={`w-full pl-8 pr-8 py-1.5 text-xs rounded-xl focus:outline-none border ${
                darkTheme
                  ? 'bg-slate-950 border-slate-800 text-white placeholder-slate-500 focus:border-indigo-500'
                  : 'bg-slate-50 border-slate-200 text-slate-900 placeholder-slate-400 focus:border-indigo-500'
              }`}
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-2.5 top-2 text-slate-400 hover:text-slate-600"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
          </div>

          {/* Certificates Options List (Responsive & Word Wrap) */}
          <div className="max-h-56 sm:max-h-64 overflow-y-auto divide-y divide-slate-100 dark:divide-slate-800/60 pr-1 scrollbar-thin">
            
            {/* Option: All Certificates */}
            {allowAll && (!searchQuery || allLabel.toLowerCase().includes(searchQuery.toLowerCase())) && (
              <button
                type="button"
                onClick={() => {
                  onChange('all');
                  setIsOpen(false);
                  setSearchQuery('');
                }}
                className={`w-full text-left py-2 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-between gap-2 ${
                  value === 'all'
                    ? 'bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-200'
                }`}
              >
                <span className="whitespace-normal break-words">{allLabel}</span>
                {value === 'all' && <Check className="h-3.5 w-3.5 text-indigo-600 shrink-0" />}
              </button>
            )}

            {/* Option: None / No Certificate Required */}
            {allowNone && (!searchQuery || noneLabel.toLowerCase().includes(searchQuery.toLowerCase())) && (
              <button
                type="button"
                onClick={() => {
                  onChange(noneLabel);
                  setIsOpen(false);
                  setSearchQuery('');
                }}
                className={`w-full text-left py-2 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-between gap-2 ${
                  value === noneLabel || value === 'none'
                    ? 'bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-700 dark:text-slate-200'
                }`}
              >
                <span className="whitespace-normal break-words">{noneLabel}</span>
                {(value === noneLabel || value === 'none') && <Check className="h-3.5 w-3.5 text-indigo-600 shrink-0" />}
              </button>
            )}

            {/* Filtered Certificates */}
            {filteredOptions.length === 0 ? (
              <div className="p-4 text-center text-xs text-slate-400 space-y-1">
                <p className="font-semibold">No matching certificates found</p>
                <p className="text-[10px]">Try searching with a different keyword</p>
              </div>
            ) : (
              filteredOptions.map((certName, idx) => {
                const isSelected = value === certName;
                return (
                  <button
                    key={`${certName}_${idx}`}
                    type="button"
                    onClick={() => {
                      onChange(certName);
                      setIsOpen(false);
                      setSearchQuery('');
                    }}
                    className={`w-full text-left py-2.5 px-3 rounded-xl text-xs font-medium transition-colors flex items-center justify-between gap-2 cursor-pointer ${
                      isSelected
                        ? 'bg-indigo-50 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 font-bold'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-slate-800 dark:text-slate-200'
                    }`}
                  >
                    <span className="whitespace-normal break-words leading-snug">{certName}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" />}
                  </button>
                );
              })
            )}

            {/* Option: Custom Certificate */}
            {allowCustom && (!searchQuery || "custom certificate".includes(searchQuery.toLowerCase())) && (
              <button
                type="button"
                onClick={() => {
                  onChange('Custom');
                  setIsOpen(false);
                  setSearchQuery('');
                }}
                className={`w-full text-left py-2.5 px-3 rounded-xl text-xs font-bold transition-colors flex items-center justify-between gap-2 cursor-pointer border-t border-slate-100 dark:border-slate-800 ${
                  value === 'Custom'
                    ? 'bg-purple-50 dark:bg-purple-950/80 text-purple-700 dark:text-purple-300'
                    : 'hover:bg-slate-50 dark:hover:bg-slate-800/60 text-purple-600 dark:text-purple-400'
                }`}
              >
                <span className="whitespace-normal break-words">+ Custom Certificate Name</span>
                {value === 'Custom' && <Check className="h-3.5 w-3.5 text-purple-600 shrink-0" />}
              </button>
            )}

          </div>

          {/* Custom Certificate Input if Custom Selected */}
          {allowCustom && value === 'Custom' && (
            <div className="p-2 bg-purple-50/50 dark:bg-purple-950/30 rounded-xl border border-purple-200 dark:border-purple-800/50 space-y-1 mt-2">
              <label className="block text-[10px] font-bold text-purple-800 dark:text-purple-300">Specify Custom Certificate Name</label>
              <input
                type="text"
                value={customValue}
                onChange={(e) => onCustomChange && onCustomChange(e.target.value)}
                placeholder="e.g. Higher Diploma in Mechatronics"
                className="w-full text-xs px-2.5 py-1.5 rounded-lg border border-purple-300 dark:border-purple-700 bg-white dark:bg-slate-900 text-slate-900 dark:text-white focus:outline-none"
              />
            </div>
          )}

        </div>
      )}
    </div>
  );
}
