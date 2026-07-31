import React from 'react';
import { Building2, MapPin, Globe, Mail, Phone, Calendar, BookOpen, GraduationCap, Info } from 'lucide-react';
import { Company } from '../types';

interface SchoolInfoSectionProps {
  company: Partial<Company> | null;
  className?: string;
  darkTheme?: boolean;
}

export default function SchoolInfoSection({ company, className = '', darkTheme = true }: SchoolInfoSectionProps) {
  if (!company) return null;

  const defaultPrograms = [
    'International Baccalaureate (IB)',
    'Cambridge Assessment International Education (CAIE)',
    'National Local Curriculum (REB / WDA)'
  ];

  const programs = company.programs && company.programs.length > 0 ? company.programs : defaultPrograms;
  const subjects = company.subjects || 'Mathematics, Sciences, Humanities, Languages, Technology';
  const location = company.location || 'Kigali, Rwanda';
  const foundedYear = company.foundedYear || '2005';
  const contactEmail = company.contactEmail || 'admissions@institution.edu.rw';
  const contactPhone = company.contactPhone || '+250 788 123 456';
  const website = company.website || 'https://hirelink.rw';
  const description = company.description || `${company.name || 'This educational institution'} is a leading accredited academic center committed to academic rigor, student mentorship, and holistic excellence.`;

  return (
    <div className={`rounded-2xl border p-5 space-y-4 shadow-sm ${
      darkTheme
        ? 'bg-slate-900 border-slate-800 text-slate-100'
        : 'bg-white border-slate-200 text-slate-800'
    } ${className}`}>
      
      {/* Header: Logo, Name, Location & Founded Year */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-4 border-b border-slate-200/60 dark:border-slate-800 pb-4">
        {company.logoUrl ? (
          <img
            src={company.logoUrl}
            alt={company.name || 'School Logo'}
            referrerPolicy="no-referrer"
            className="h-16 w-16 rounded-2xl object-cover border-2 border-indigo-500/30 shadow-md shrink-0 bg-white p-1"
          />
        ) : (
          <div className="h-16 w-16 rounded-2xl bg-gradient-to-br from-indigo-600 to-purple-600 flex items-center justify-center text-white shadow-md shrink-0 font-black text-xl">
            {(company.name || 'SCH').substring(0, 2).toUpperCase()}
          </div>
        )}

        <div className="space-y-1 flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <h3 className="text-base font-black tracking-tight truncate text-slate-900 dark:text-white">
              {company.name || 'Registered Educational Institution'}
            </h3>
            <span className="text-[10px] font-extrabold uppercase bg-indigo-100 dark:bg-indigo-950/80 text-indigo-700 dark:text-indigo-300 px-2 py-0.5 rounded-full border border-indigo-200 dark:border-indigo-800">
              Verified Institution
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500 dark:text-slate-400">
            <div className="flex items-center gap-1.5">
              <MapPin className="h-3.5 w-3.5 text-rose-500 shrink-0" />
              <span>{location}</span>
            </div>
            {foundedYear && (
              <div className="flex items-center gap-1.5">
                <Calendar className="h-3.5 w-3.5 text-amber-500 shrink-0" />
                <span>Founded in {foundedYear}</span>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* General Description */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs font-black uppercase text-slate-400 tracking-wider">
          <Info className="h-3.5 w-3.5 text-indigo-500" />
          <span>About the Institution</span>
        </div>
        <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed bg-slate-50 dark:bg-slate-950 p-3 rounded-xl border border-slate-100 dark:border-slate-850">
          {description}
        </p>
      </div>

      {/* Programs Offered */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs font-black uppercase text-slate-400 tracking-wider">
          <GraduationCap className="h-3.5 w-3.5 text-purple-500" />
          <span>Curriculum Programs Offered</span>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {programs.map((prog, idx) => (
            <span
              key={idx}
              className="text-xs font-bold px-2.5 py-1 rounded-lg bg-purple-50 dark:bg-purple-950/60 text-purple-700 dark:text-purple-300 border border-purple-200 dark:border-purple-800/60 flex items-center gap-1"
            >
              <span>🎓</span>
              <span>{prog}</span>
            </span>
          ))}
        </div>
      </div>

      {/* Optional Subjects Taught */}
      {subjects && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-black uppercase text-slate-400 tracking-wider">
            <BookOpen className="h-3.5 w-3.5 text-emerald-500" />
            <span>Academic Subjects & Departments</span>
          </div>
          <p className="text-xs font-medium text-slate-700 dark:text-slate-300 bg-emerald-50/50 dark:bg-emerald-950/20 p-2.5 rounded-xl border border-emerald-200/50 dark:border-emerald-900/40">
            {subjects}
          </p>
        </div>
      )}

      {/* Contact Information */}
      <div className="pt-2 border-t border-slate-200/60 dark:border-slate-800 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
        {contactEmail && (
          <a
            href={`mailto:${contactEmail}`}
            className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 text-slate-600 dark:text-slate-300 hover:text-indigo-600 transition-colors"
          >
            <Mail className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
            <span className="truncate">{contactEmail}</span>
          </a>
        )}

        {contactPhone && (
          <a
            href={`tel:${contactPhone}`}
            className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 text-slate-600 dark:text-slate-300 hover:text-indigo-600 transition-colors"
          >
            <Phone className="h-3.5 w-3.5 text-emerald-500 shrink-0" />
            <span className="truncate">{contactPhone}</span>
          </a>
        )}

        {website && (
          <a
            href={website.startsWith('http') ? website : `https://${website}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 p-2 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-850 text-indigo-600 dark:text-indigo-400 hover:underline font-semibold"
          >
            <Globe className="h-3.5 w-3.5 text-indigo-500 shrink-0" />
            <span className="truncate">{website.replace(/^https?:\/\//, '')}</span>
          </a>
        )}
      </div>

    </div>
  );
}
