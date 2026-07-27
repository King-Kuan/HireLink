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
  Info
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
    // 1. Listen to proctoring events
    const unsubEvents = onSnapshot(collection(db, 'proctoringEvents'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as ProctoringEvent));
      list.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setEvents(list);
    });

    // 2. Listen to jobs
    const unsubJobs = onSnapshot(collection(db, 'jobs'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Job));
      setJobs(list);
    });

    // 3. Listen to applications
    const unsubApps = onSnapshot(collection(db, 'applications'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Application));
      setApplications(list);
    });

    setLoading(false);

    return () => {
      unsubEvents();
      unsubJobs();
      unsubApps();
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
    // Recruiter & Director: Only jobs belonging to their company
    if (companyId) {
      return jobs.filter(j => j.companyId === companyId);
    }
    return jobs;
  }, [jobs, userRole, companyId]);

  // Filter events based on role & company restriction
  const accessibleEvents = React.useMemo(() => {
    if (userRole === 'admin' || userRole === 'coordinator') {
      return enrichedEvents;
    }
    // Recruiter & Director: Only events for candidates who applied in their company's vacancies
    if (companyId) {
      return enrichedEvents.filter(e => e.companyId === companyId);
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
    const grouped = new Map<string, { job?: Job; jobTitle: string; companyId: string; events: ProctoringEvent[] }>();

    // First populate accessible jobs
    accessibleJobs.forEach(job => {
      grouped.set(job.id, {
        job,
        jobTitle: job.title,
        companyId: job.companyId,
        events: []
      });
    });

    // Add unassigned group if any
    grouped.set('unassigned', {
      jobTitle: 'General / Unassigned Assessments',
      companyId: companyId || '',
      events: []
    });

    // Populate events into groups
    filteredEvents.forEach(evt => {
      const gKey = evt.jobId && grouped.has(evt.jobId) ? evt.jobId : 'unassigned';
      const grp = grouped.get(gKey);
      if (grp) {
        grp.events.push(evt);
      } else {
        grouped.set(gKey, {
          jobTitle: evt.jobTitle || 'Vacancy Assessment',
          companyId: evt.companyId || '',
          events: [evt]
        });
      }
    });

    // Convert map to array and sort: vacancies with security events first
    const list = Array.from(grouped.entries()).map(([jobId, data]) => ({
      jobId,
      ...data
    }));

    // If filtering by specific job, show only that job
    if (selectedJobId !== 'all') {
      return list.filter(item => item.jobId === selectedJobId);
    }

    return list.sort((a, b) => b.events.length - a.events.length);
  }, [accessibleJobs, filteredEvents, companyId, selectedJobId]);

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
              <span className="text-xs text-slate-400">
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

          <div className="flex items-center gap-2 text-[11px] font-mono text-slate-400 bg-slate-950 p-3 rounded-xl border border-slate-800">
            <Activity className="h-4 w-4 text-emerald-400 animate-pulse" />
            <span>AI Proctoring Engine: <strong className="text-white">ACTIVE</strong></span>
          </div>
        </div>
      </div>

      {/* Security Metrics Header Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Recorded Incidents</p>
            <p className="text-2xl font-black text-rose-400 mt-1">{filteredEvents.length}</p>
          </div>
          <ShieldAlert className="h-8 w-8 text-rose-500 bg-slate-800 p-1.5 rounded-xl" />
        </div>

        <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Major Lockouts Triggered</p>
            <p className="text-2xl font-black text-amber-400 mt-1">{totalMajorViolations}</p>
          </div>
          <AlertTriangle className="h-8 w-8 text-amber-500 bg-slate-800 p-1.5 rounded-xl" />
        </div>

        <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Minor Warnings Flagged</p>
            <p className="text-2xl font-black text-indigo-400 mt-1">{totalMinorViolations}</p>
          </div>
          <Lock className="h-8 w-8 text-indigo-400 bg-slate-800 p-1.5 rounded-xl" />
        </div>

        <div className="bg-slate-900 text-slate-100 p-5 rounded-2xl border border-slate-800 shadow-sm flex items-center justify-between">
          <div>
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Monitored Vacancies</p>
            <p className="text-2xl font-black text-emerald-400 mt-1">{accessibleJobs.length}</p>
          </div>
          <Briefcase className="h-8 w-8 text-emerald-400 bg-slate-800 p-1.5 rounded-xl" />
        </div>
      </div>

      {/* Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          
          {/* Vacancy Selector */}
          <div className="flex items-center gap-2 flex-1">
            <Briefcase className="h-4 w-4 text-slate-400" />
            <select
              value={selectedJobId}
              onChange={(e) => setSelectedJobId(e.target.value)}
              className="w-full lg:w-72 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-1 focus:ring-rose-500"
            >
              <option value="all">All Vacancies ({accessibleJobs.length})</option>
              {accessibleJobs.map(j => (
                <option key={j.id} value={j.id}>
                  {j.title}
                </option>
              ))}
            </select>
          </div>

          {/* Additional Category & Severity Filters */}
          <div className="flex flex-wrap items-center gap-2">
            
            {/* Search Input */}
            <div className="relative">
              <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
              <input
                type="text"
                placeholder="Search candidate name or details..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-8 pr-3 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs text-slate-800 dark:text-slate-100 focus:outline-none w-48 sm:w-60"
              />
            </div>

            <select
              value={filterCategory}
              onChange={(e) => setFilterCategory(e.target.value)}
              className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300"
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
              className="px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-xs font-bold text-slate-700 dark:text-slate-300"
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
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-12 text-center text-slate-400 space-y-2">
            <ShieldCheck className="h-10 w-10 text-emerald-500 mx-auto" />
            <p className="font-extrabold text-sm text-slate-800 dark:text-slate-200">No Security Violations Recorded</p>
            <p className="text-xs">There are no proctoring incidents or suspicious behavior flags for the selected vacancy filters.</p>
          </div>
        ) : (
          eventsByVacancy.map((vacancyGroup) => {
            const isCollapsed = expandedVacancy[vacancyGroup.jobId] === false;
            
            return (
              <div 
                key={vacancyGroup.jobId}
                className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden"
              >
                {/* Vacancy Card Header */}
                <div 
                  onClick={() => toggleVacancyExpand(vacancyGroup.jobId)}
                  className="p-5 bg-slate-50/80 dark:bg-slate-950 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-900/80 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 bg-indigo-50 dark:bg-indigo-950/60 rounded-xl border border-indigo-200 dark:border-indigo-800 text-indigo-600 dark:text-indigo-400">
                      <Briefcase className="h-5 w-5" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <h3 className="font-extrabold text-sm text-slate-900 dark:text-white">
                          Vacancy: {vacancyGroup.jobTitle}
                        </h3>
                        {vacancyGroup.job?.psychometricRequired && (
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-purple-100 text-purple-900 dark:bg-purple-950 dark:text-purple-300">
                            Psychometric Monitored
                          </span>
                        )}
                      </div>
                      <p className="text-xs text-slate-400 mt-0.5">
                        {vacancyGroup.job ? `Requirements: ${vacancyGroup.job.requiredCertificate}` : 'General Candidate Pool'}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1.5 ${
                      vacancyGroup.events.length > 0 
                        ? 'bg-rose-100 text-rose-900 dark:bg-rose-950 dark:text-rose-300 border border-rose-300' 
                        : 'bg-emerald-100 text-emerald-900 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300'
                    }`}>
                      {vacancyGroup.events.length > 0 ? (
                        <>
                          <ShieldAlert className="h-3.5 w-3.5 text-rose-600" />
                          <span>{vacancyGroup.events.length} Security Incidents</span>
                        </>
                      ) : (
                        <>
                          <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Clean Audit Record</span>
                        </>
                      )}
                    </span>

                    {isCollapsed ? (
                      <ChevronDown className="h-4 w-4 text-slate-400" />
                    ) : (
                      <ChevronUp className="h-4 w-4 text-slate-400" />
                    )}
                  </div>
                </div>

                {/* Vacancy Incident Feed Table */}
                {!isCollapsed && (
                  <div className="p-5">
                    {vacancyGroup.events.length === 0 ? (
                      <div className="p-6 text-center text-slate-400 text-xs border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
                        <p className="font-bold">No proctoring violations recorded for candidates in this vacancy.</p>
                        <p className="text-[11px]">All candidates taking tests for "{vacancyGroup.jobTitle}" complied with testing guidelines.</p>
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
