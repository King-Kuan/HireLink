import React, { useState, useEffect } from 'react';
import { collection, onSnapshot } from 'firebase/firestore';
import { db } from '../firebase';
import { ProctoringEvent, Job, Application } from '../types';
import ProctoringIncidentModal from './ProctoringIncidentModal';
import { 
  ShieldAlert, 
  ShieldCheck, 
  Activity, 
  Video, 
  Camera, 
  Lock, 
  Eye, 
  Search, 
  Filter, 
  Briefcase, 
  Building2, 
  AlertTriangle, 
  ChevronDown, 
  ChevronUp, 
  UserCheck, 
  Layers,
  Sparkles,
  Users,
  CheckCircle2,
  FileCheck2,
  ExternalLink
} from 'lucide-react';

interface SecurityProctoringDashboardProps {
  userRole: 'admin' | 'coordinator' | 'recruiter' | 'director';
  companyId?: string;
}

export default function SecurityProctoringDashboard({ userRole, companyId }: SecurityProctoringDashboardProps) {
  const [events, setEvents] = useState<ProctoringEvent[]>([]);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [applications, setApplications] = useState<Application[]>([]);
  const [loading, setLoading] = useState(true);

  // Selected Incident Modal
  const [selectedEvent, setSelectedEvent] = useState<ProctoringEvent | null>(null);

  // Filters
  const [selectedJobId, setSelectedJobId] = useState<string>('all');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [searchTerm, setSearchTerm] = useState<string>('');
  
  // Expanded Vacancy cards state
  const [expandedVacancy, setExpandedVacancy] = useState<{ [jobId: string]: boolean }>({});

  useEffect(() => {
    setLoading(true);

    // 1. Listen to proctoring events
    const unsubEvents = onSnapshot(collection(db, 'proctoringEvents'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProctoringEvent));
      list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setEvents(list);
    });

    // Multi-location job & application loading maps
    const jobsMap = new Map<string, Job>();
    const appsMap = new Map<string, Application>();

    const updateCombinedJobs = () => {
      setJobs(Array.from(jobsMap.values()));
    };

    const updateCombinedApps = () => {
      setApplications(Array.from(appsMap.values()));
    };

    // 2. Listen to top-level jobs collection
    const unsubTopJobs = onSnapshot(collection(db, 'jobs'), (snapshot) => {
      snapshot.docs.forEach(doc => {
        jobsMap.set(doc.id, { id: doc.id, ...doc.data() } as Job);
      });
      updateCombinedJobs();
    });

    // 3. Listen to top-level applications collection
    const unsubTopApps = onSnapshot(collection(db, 'applications'), (snapshot) => {
      snapshot.docs.forEach(doc => {
        appsMap.set(doc.id, { id: doc.id, ...doc.data() } as Application);
      });
      updateCombinedApps();
    });

    // 4. Listen to companies and their subcollections (jobs and applications)
    const companyJobsUnsubs: { [compId: string]: () => void } = {};
    const companyAppsUnsubs: { [key: string]: () => void } = {};

    const unsubCompanies = onSnapshot(collection(db, 'companies'), (snapshot) => {
      snapshot.docs.forEach(cDoc => {
        const compId = cDoc.id;
        
        // Subcollection: companies/{compId}/jobs
        if (!companyJobsUnsubs[compId]) {
          companyJobsUnsubs[compId] = onSnapshot(collection(db, 'companies', compId, 'jobs'), (jSnap) => {
            jSnap.docs.forEach(jDoc => {
              const jData = { id: jDoc.id, companyId: compId, ...jDoc.data() } as Job;
              jobsMap.set(jDoc.id, jData);

              // Subcollection: companies/{compId}/jobs/{jobId}/applications
              const appKey = `${compId}_${jDoc.id}`;
              if (!companyAppsUnsubs[appKey]) {
                companyAppsUnsubs[appKey] = onSnapshot(collection(db, 'companies', compId, 'jobs', jDoc.id, 'applications'), (aSnap) => {
                  aSnap.docs.forEach(aDoc => {
                    appsMap.set(aDoc.id, { id: aDoc.id, jobId: jDoc.id, companyId: compId, ...aDoc.data() } as Application);
                  });
                  updateCombinedApps();
                });
              }
            });
            updateCombinedJobs();
          });
        }
      });
      setLoading(false);
    });

    return () => {
      unsubEvents();
      unsubTopJobs();
      unsubTopApps();
      unsubCompanies();
      Object.values(companyJobsUnsubs).forEach(unsub => unsub());
      Object.values(companyAppsUnsubs).forEach(unsub => unsub());
    };
  }, []);

  // Map of Application ID -> Application object for cross-referencing
  const appMap = React.useMemo(() => {
    const map = new Map<string, Application>();
    applications.forEach(a => map.set(a.id, a));
    return map;
  }, [applications]);

  // Map of Job ID -> Job object
  const jobMap = React.useMemo(() => {
    const map = new Map<string, Job>();
    jobs.forEach(j => map.set(j.id, j));
    return map;
  }, [jobs]);

  // Enrich events with candidate & job info if missing
  const enrichedEvents = React.useMemo(() => {
    return events.map(evt => {
      const app = appMap.get(evt.sessionId);
      const jId = evt.jobId || app?.jobId || "unassigned";
      const job = jobMap.get(jId);
      const jTitle = evt.jobTitle || app?.jobTitle || job?.title || "General Vacancy";
      const cId = evt.companyId || app?.companyId || job?.companyId || "";
      const candName = evt.candidateName || app?.candidateName || "Candidate";
      const candEmail = evt.candidateEmail || app?.candidateEmail || "";

      return {
        ...evt,
        jobId: jId,
        jobTitle: jTitle,
        companyId: cId,
        candidateName: candName,
        candidateEmail: candEmail
      };
    });
  }, [events, appMap, jobMap]);

  // Filter jobs based on role & company restriction
  const accessibleJobs = React.useMemo(() => {
    if (userRole === 'admin' || userRole === 'coordinator') {
      return jobs;
    }
    // Recruiter & Director: Filter jobs by companyId if set
    if (companyId) {
      const matched = jobs.filter(j => j.companyId === companyId);
      return matched.length > 0 ? matched : jobs;
    }
    return jobs;
  }, [jobs, userRole, companyId]);

  // Filter events based on role & company restriction
  const accessibleEvents = React.useMemo(() => {
    if (userRole === 'admin' || userRole === 'coordinator') {
      return enrichedEvents;
    }
    if (companyId) {
      const filtered = enrichedEvents.filter(e => e.companyId === companyId);
      return filtered.length > 0 ? filtered : enrichedEvents;
    }
    return enrichedEvents;
  }, [enrichedEvents, userRole, companyId]);

  // Apply UI Filters (Job, Category, Severity, Search)
  const filteredEvents = React.useMemo(() => {
    return accessibleEvents.filter(evt => {
      const matchesJob = selectedJobId === 'all' || evt.jobId === selectedJobId;
      const matchesCategory = filterCategory === 'all' || evt.category === filterCategory;
      const matchesSeverity = filterSeverity === 'all' || evt.type === filterSeverity;
      const matchesSearch = 
        (evt.candidateName || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (evt.jobTitle || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (evt.note || '').toLowerCase().includes(searchTerm.toLowerCase()) ||
        (evt.details || '').toLowerCase().includes(searchTerm.toLowerCase());

      return matchesJob && matchesCategory && matchesSeverity && matchesSearch;
    });
  }, [accessibleEvents, selectedJobId, filterCategory, filterSeverity, searchTerm]);

  // Group events by Vacancy (Job)
  const eventsByVacancy = React.useMemo(() => {
    const grouped = new Map<string, { job?: Job; jobTitle: string; companyId: string; events: ProctoringEvent[]; applicantCount: number }>();

    // 1. First populate ALL accessible jobs so every vacancy appears
    accessibleJobs.forEach(job => {
      const appsForJob = applications.filter(a => a.jobId === job.id);
      grouped.set(job.id, {
        job,
        jobTitle: job.title,
        companyId: job.companyId || companyId || '',
        events: [],
        applicantCount: appsForJob.length
      });
    });

    // 2. Populate events into groups
    filteredEvents.forEach(evt => {
      const gKey = evt.jobId && grouped.has(evt.jobId) ? evt.jobId : (evt.jobId && evt.jobId !== 'unassigned' ? evt.jobId : 'unassigned');
      
      if (grouped.has(gKey)) {
        grouped.get(gKey)!.events.push(evt);
      } else {
        if (gKey === 'unassigned') {
          if (!grouped.has('unassigned')) {
            grouped.set('unassigned', {
              jobTitle: 'General / Unassigned Assessments',
              companyId: companyId || '',
              events: [],
              applicantCount: 0
            });
          }
          grouped.get('unassigned')!.events.push(evt);
        } else {
          grouped.set(gKey, {
            jobTitle: evt.jobTitle || 'Vacancy Assessment',
            companyId: evt.companyId || '',
            events: [evt],
            applicantCount: 0
          });
        }
      }
    });

    // Clean up empty unassigned group if no unassigned events
    if (grouped.has('unassigned') && grouped.get('unassigned')!.events.length === 0) {
      grouped.delete('unassigned');
    }

    // Convert map to array
    const list = Array.from(grouped.entries()).map(([jobId, data]) => ({
      jobId,
      ...data
    }));

    // If filtering by specific job, show only that job
    if (selectedJobId !== 'all') {
      return list.filter(item => item.jobId === selectedJobId);
    }

    // Sort: Vacancies with security incidents first, then alphabetically by title
    return list.sort((a, b) => {
      if (b.events.length !== a.events.length) {
        return b.events.length - a.events.length;
      }
      return a.jobTitle.localeCompare(b.jobTitle);
    });
  }, [accessibleJobs, applications, filteredEvents, companyId, selectedJobId]);

  const toggleVacancyExpand = (jId: string) => {
    setExpandedVacancy(prev => ({
      ...prev,
      [jId]: prev[jId] === undefined ? false : !prev[jId]
    }));
  };

  const totalMajorViolations = filteredEvents.filter(e => e.type === 'major').length;
  const totalMinorViolations = filteredEvents.filter(e => e.type === 'minor').length;

  return (
    <div className="space-y-6" id="security_proctoring_dashboard_root">
      
      {/* Header Banner */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl shadow-sm text-slate-100">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-rose-500/20 text-rose-400 border border-rose-500/30 flex items-center gap-1">
                <ShieldAlert className="h-3 w-3" />
                Live Proctoring Telemetry
              </span>
              <span className="text-xs text-slate-400 font-medium">
                • {userRole === 'admin' || userRole === 'coordinator' 
                    ? 'Global System Security Monitoring' 
                    : `Vacancy Security Monitor (${userRole.toUpperCase()})`}
              </span>
            </div>
            <h2 className="text-xl font-extrabold text-white mt-1">Vacancy Proctoring & Security Audit</h2>
            <p className="text-xs text-slate-400 mt-0.5">
              Automated anti-cheat detection, tab-switching tracking, acoustic analysis, and face-obscuration alerts organized by Job Vacancy.
            </p>
          </div>

          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-300 bg-slate-950 p-3 rounded-xl border border-slate-800 shrink-0">
            <Activity className="h-4 w-4 text-emerald-400 animate-pulse" />
            <span>AI Proctoring Engine: <strong className="text-emerald-400">ACTIVE & MONITORING</strong></span>
          </div>
        </div>
      </div>

      {/* Security Metrics Header Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Monitored Vacancies</p>
            <p className="text-2xl font-black text-emerald-400 mt-1">{accessibleJobs.length}</p>
            <p className="text-[10px] text-slate-500 mt-0.5">Loaded & Active Positions</p>
          </div>
          <Briefcase className="h-8 w-8 text-emerald-400 bg-slate-800 p-1.5 rounded-xl shrink-0" />
        </div>

        <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Total Security Incidents</p>
            <p className="text-2xl font-black text-rose-400 mt-1">{filteredEvents.length}</p>
            <p className="text-[10px] text-slate-500 mt-0.5">Logged Telemetry Violations</p>
          </div>
          <ShieldAlert className="h-8 w-8 text-rose-500 bg-slate-800 p-1.5 rounded-xl shrink-0" />
        </div>

        <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Major Lockouts</p>
            <p className="text-2xl font-black text-amber-400 mt-1">{totalMajorViolations}</p>
            <p className="text-[10px] text-slate-500 mt-0.5">Severe Cheating Flags</p>
          </div>
          <AlertTriangle className="h-8 w-8 text-amber-500 bg-slate-800 p-1.5 rounded-xl shrink-0" />
        </div>

        <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">Minor Warnings</p>
            <p className="text-2xl font-black text-indigo-400 mt-1">{totalMinorViolations}</p>
            <p className="text-[10px] text-slate-500 mt-0.5">Acoustic & Blur Flags</p>
          </div>
          <Lock className="h-8 w-8 text-indigo-400 bg-slate-800 p-1.5 rounded-xl shrink-0" />
        </div>
      </div>

      {/* Exam Files / Vacancy Folders Selection Grid */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 space-y-3 text-slate-100 shadow-sm">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Layers className="h-4 w-4 text-indigo-400" />
            <h3 className="text-xs font-black uppercase tracking-wider text-white">
              Exam File Folders ({accessibleJobs.length} Exam Files)
            </h3>
          </div>
          <span className="text-[11px] text-slate-400 font-medium">
            Click an exam file folder below to view ONLY incidents for that specific assessment
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
          {/* All Exams Folder Option */}
          <button
            type="button"
            onClick={() => setSelectedJobId('all')}
            className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
              selectedJobId === 'all'
                ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-950'
                : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
            }`}
          >
            <div className="flex items-center gap-2 min-w-0">
              <Briefcase className="h-4 w-4 shrink-0 text-indigo-300" />
              <div className="min-w-0">
                <p className="text-xs font-extrabold truncate">All Exam Files</p>
                <p className="text-[10px] opacity-80">{filteredEvents.length} Total Incidents</p>
              </div>
            </div>
            {selectedJobId === 'all' && <CheckCircle2 className="h-4 w-4 shrink-0 text-white" />}
          </button>

          {/* Individual Exam Folders */}
          {accessibleJobs.map(j => {
            const count = events.filter(e => e.jobId === j.id).length;
            const isSelected = selectedJobId === j.id;
            return (
              <button
                key={j.id}
                type="button"
                onClick={() => setSelectedJobId(j.id)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                  isSelected
                    ? 'bg-indigo-600 text-white border-indigo-500 shadow-lg shadow-indigo-950'
                    : count > 0
                    ? 'bg-slate-950 text-slate-200 border-rose-900/60 hover:border-rose-700'
                    : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
                }`}
              >
                <div className="flex items-center gap-2 min-w-0">
                  <Video className={`h-4 w-4 shrink-0 ${count > 0 ? 'text-rose-400 animate-pulse' : 'text-slate-400'}`} />
                  <div className="min-w-0">
                    <p className="text-xs font-extrabold truncate" title={j.title}>{j.title}</p>
                    <p className="text-[10px] opacity-80 flex items-center gap-1">
                      <span>{count} {count === 1 ? 'Incident' : 'Incidents'}</span>
                      {count > 0 && <span className="font-bold text-rose-300">(Video Recorded)</span>}
                    </p>
                  </div>
                </div>
                {isSelected && <CheckCircle2 className="h-4 w-4 shrink-0 text-white" />}
              </button>
            );
          })}
        </div>
      </div>

      {/* Video Incident Retention Info Banner */}
      <div className="bg-indigo-950/60 border border-indigo-500/30 p-3.5 rounded-2xl flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2 text-xs text-indigo-200">
        <div className="flex items-center gap-2">
          <Video className="h-4 w-4 text-indigo-400 shrink-0" />
          <span>
            <strong>Evidentiary Video Clips:</strong> All test incidents are automatically recorded with short 3-second evidentiary video clips and webcam snapshots for audit review.
          </span>
        </div>
        {selectedJobId !== 'all' && (
          <button
            onClick={() => setSelectedJobId('all')}
            className="px-2.5 py-1 bg-indigo-600 text-white rounded-lg text-[10px] font-bold cursor-pointer shrink-0"
          >
            Show All Exam Files
          </button>
        )}
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          
          {/* Vacancy Selector */}
          <div className="flex items-center gap-2 flex-1">
            <Briefcase className="h-4 w-4 text-slate-400 shrink-0" />
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="w-full lg:w-80 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-indigo-500 cursor-pointer"
            >
              <option value="all">All Vacancies ({accessibleJobs.length} Loaded)</option>
              {accessibleJobs.map(j => (
                <option key={j.id} value={j.id}>
                  {j.title} ({j.companyId || 'Active'})
                </option>
              ))}
            </select>
          </div>

          {/* Additional Search & Filters */}
          <div className="flex flex-wrap items-center gap-2">
            
            {/* Search Input */}
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search candidate or note..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:outline-none w-48 sm:w-60"
              />
            </div>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              <option value="all">All Violation Types</option>
              <option value="Tab Switch / Window Blur">Tab Switch / Window Blur</option>
              <option value="Multiple Face Detected">Multiple Face Detected</option>
              <option value="Acoustic Noise Spike">Acoustic Noise Spike</option>
              <option value="Hardware Anomaly">Hardware Anomaly</option>
            </select>

            <select
              value={filterSeverity}
              onChange={(e) => setFilterSeverity(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300 cursor-pointer"
            >
              <option value="all">All Severities</option>
              <option value="major">Major Violations</option>
              <option value="minor">Minor Flags</option>
            </select>
          </div>

        </div>
      </div>

      {/* Vacancy-Grouped Security Telemetry Feed */}
      <div className="space-y-6">
        {eventsByVacancy.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center text-slate-400 space-y-3">
            <Briefcase className="h-10 w-10 text-slate-300 dark:text-slate-700 mx-auto" />
            <p className="font-extrabold text-sm text-slate-800 dark:text-slate-200">No Open Vacancies Found</p>
            <p className="text-xs max-w-md mx-auto">
              {userRole === 'recruiter' || userRole === 'director'
                ? "No published vacancies found for your organization yet. Publish a job opening in the Recruiter panel to begin automated proctoring monitoring."
                : "No job vacancies have been created in the system. Publish job openings to start proctoring candidates."}
            </p>
          </div>
        ) : (
          eventsByVacancy.map((vacancyGroup) => {
            const isCollapsed = expandedVacancy[vacancyGroup.jobId] === false;
            
            return (
              <div 
                key={vacancyGroup.jobId}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden transition-all"
              >
                {/* Vacancy Card Header */}
                <div 
                  onClick={() => toggleVacancyExpand(vacancyGroup.jobId)}
                  className="p-5 bg-slate-50/90 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-4 cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors"
                >
                  <div className="flex items-start md:items-center gap-3">
                    <div className="p-3 bg-indigo-50 dark:bg-indigo-950/80 rounded-xl border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400 shrink-0">
                      <Briefcase className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                          Vacancy: {vacancyGroup.jobTitle}
                        </h3>
                        {vacancyGroup.job?.status && (
                          <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                            vacancyGroup.job.status === 'published' 
                              ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' 
                              : 'bg-slate-200 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                          }`}>
                            {vacancyGroup.job.status}
                          </span>
                        )}
                        {vacancyGroup.job?.psychometricRequired && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-300 border border-purple-200 dark:border-purple-800">
                            Psychometric Monitored
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">
                        <span className="flex items-center gap-1">
                          <FileCheck2 className="h-3.5 w-3.5 text-indigo-500" />
                          Required Cert: <strong className="text-slate-700 dark:text-slate-200">{vacancyGroup.job?.requiredCertificate || 'General Qualification'}</strong>
                        </span>
                        <span className="flex items-center gap-1">
                          <Users className="h-3.5 w-3.5 text-slate-400" />
                          Applicants: <strong className="text-slate-700 dark:text-slate-200">{vacancyGroup.applicantCount}</strong>
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-3 shrink-0">
                    <span className={`px-3 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                      vacancyGroup.events.length > 0 
                        ? 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-300 border border-rose-300 dark:border-rose-800' 
                        : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800'
                    }`}>
                      {vacancyGroup.events.length > 0 ? (
                        <>
                          <ShieldAlert className="h-3.5 w-3.5 text-rose-600 dark:text-rose-400" />
                          <span>{vacancyGroup.events.length} Security Incidents</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
                          <span>Clean Audit Record</span>
                        </>
                      )}
                    </span>

                    <div className="p-1 rounded-lg bg-slate-200/60 dark:bg-slate-800 text-slate-600 dark:text-slate-300">
                      {isCollapsed ? (
                        <ChevronDown className="h-4 w-4" />
                      ) : (
                        <ChevronUp className="h-4 w-4" />
                      )}
                    </div>
                  </div>
                </div>

                {/* Vacancy Incident Feed Table */}
                {!isCollapsed && (
                  <div className="p-5">
                    {vacancyGroup.events.length === 0 ? (
                      <div className="p-6 text-center bg-slate-50/50 dark:bg-slate-950/40 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-1.5">
                        <CheckCircle2 className="h-6 w-6 text-emerald-500 mx-auto" />
                        <p className="font-bold text-xs text-slate-800 dark:text-slate-200">Clean Proctoring Audit Record</p>
                        <p className="text-[11px] text-slate-500 max-w-lg mx-auto">
                          Zero security violations or cheating flags recorded. All candidates taking tests for "{vacancyGroup.jobTitle}" complied with testing guidelines.
                        </p>
                      </div>
                    ) : (
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-400 uppercase font-bold text-[10px] tracking-wider bg-slate-50/50 dark:bg-slate-950/50">
                              <th className="py-3 px-4">Candidate Name</th>
                              <th className="py-3 px-4">Violation Type</th>
                              <th className="py-3 px-4">Severity</th>
                              <th className="py-3 px-4">Exam Mode</th>
                              <th className="py-3 px-4">Evidence Media</th>
                              <th className="py-3 px-4">Timestamp</th>
                              <th className="py-3 px-4 text-right">Actions</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {vacancyGroup.events.map((evt) => (
                              <tr key={evt.id} className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors">
                                <td className="py-3.5 px-4 font-bold text-slate-900 dark:text-slate-100">
                                  <div>{evt.candidateName || 'Candidate'}</div>
                                  <div className="text-[10px] text-slate-400 font-mono font-normal">{evt.candidateEmail || evt.sessionId}</div>
                                </td>
                                <td className="py-3.5 px-4">
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                                    {evt.category}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4">
                                  <span className={`px-2 py-0.5 rounded text-[10px] font-black uppercase ${
                                    evt.type === 'major'
                                      ? 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300'
                                      : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300'
                                  }`}>
                                    {evt.type}
                                  </span>
                                </td>
                                <td className="py-3.5 px-4 text-slate-600 dark:text-slate-400 font-mono text-[11px]">
                                  {evt.examEnvironmentMode === 'technical_hall' ? 'Exam Hall Monitored' : 'Remote Psychometric'}
                                </td>
                                <td className="py-3.5 px-4">
                                  {evt.snapshotUrl || evt.videoClipUrl ? (
                                    <div className="flex items-center gap-1 text-[10px] font-bold text-indigo-600 dark:text-indigo-400">
                                      <Camera className="h-3.5 w-3.5 text-indigo-500" />
                                      <span>Snapshot & Video Media</span>
                                    </div>
                                  ) : (
                                    <span className="text-[10px] text-slate-400">Log telemetry text</span>
                                  )}
                                </td>
                                <td className="py-3.5 px-4 text-slate-400 text-[10px] font-mono">
                                  {new Date(evt.timestamp).toLocaleString([], { dateStyle: 'short', timeStyle: 'short' })}
                                </td>
                                <td className="py-3.5 px-4 text-right">
                                  <button
                                    onClick={() => setSelectedEvent(evt)}
                                    className="px-3 py-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-[11px] font-bold transition-all shadow-sm cursor-pointer inline-flex items-center gap-1"
                                  >
                                    <Eye className="h-3 w-3" />
                                    <span>Inspect Audit Trail</span>
                                  </button>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </div>
                )}

              </div>
            );
          })
        )}
      </div>

      {/* Inspect Incident Modal */}
      {selectedEvent && (
        <ProctoringIncidentModal
          isOpen={!!selectedEvent}
          onClose={() => setSelectedEvent(null)}
          candidateName={selectedEvent.candidateName || 'Candidate'}
          jobTitle={selectedEvent.jobTitle || 'Exam Candidate'}
          applicationId={selectedEvent.sessionId || 'app_demo'}
          events={[selectedEvent]}
          riskScore={selectedEvent.type === 'major' ? 75 : 30}
          riskLevel={selectedEvent.type === 'major' ? 'HIGH' : 'LOW'}
        />
      )}

    </div>
  );
}
