import React, { useState } from 'react';
import { AppealIncidentData, QuestionResultRecord, ProctorIncidentSignal } from '../types';
import { 
  ChevronDown, 
  ChevronRight, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  ShieldAlert, 
  Award, 
  ListOrdered, 
  Radio, 
  HelpCircle,
  Eye,
  Info
} from 'lucide-react';

interface AppealIncidentInspectorProps {
  incidentData?: AppealIncidentData | null;
  candidateName?: string;
  theme?: 'light' | 'dark';
}

export default function AppealIncidentInspector({ 
  incidentData, 
  candidateName = 'Applicant',
  theme = 'light' 
}: AppealIncidentInspectorProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [activeSubTab, setActiveSubTab] = useState<'overview' | 'questions' | 'signals'>('overview');
  const [questionFilter, setQuestionFilter] = useState<'all' | 'correct' | 'wrong'>('all');

  if (!incidentData) {
    return (
      <div className="text-[11px] text-slate-400 italic py-1">
        No incident or test marks telemetry attached to this claim.
      </div>
    );
  }

  const {
    testType,
    score,
    passScoreRequired,
    passed,
    disqualified,
    disqualificationReason,
    screenedOutReason,
    totalMarksEarned,
    totalMarksPossible,
    questionsBreakdown = [],
    signalsTriggered = [],
    timestamp
  } = incidentData;

  const correctCount = questionsBreakdown.filter(q => q.isCorrect).length;
  const wrongCount = questionsBreakdown.length - correctCount;
  const filteredQuestions = questionsBreakdown.filter(q => {
    if (questionFilter === 'correct') return q.isCorrect;
    if (questionFilter === 'wrong') return !q.isCorrect;
    return true;
  });

  return (
    <div className="border border-indigo-100 rounded-xl overflow-hidden bg-white shadow-sm">
      {/* Click to Reveal Master Toggle Header */}
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="w-full p-3 bg-indigo-50/70 hover:bg-indigo-100/70 text-indigo-950 flex items-center justify-between transition-colors cursor-pointer text-left"
      >
        <div className="flex items-center gap-2.5 flex-wrap">
          <ShieldAlert className="h-4 w-4 text-indigo-600 shrink-0" />
          <span className="text-xs font-extrabold tracking-tight">
            Incident Telemetry & Marks Record
          </span>
          <span className="text-[10px] font-mono px-2 py-0.5 rounded-md bg-indigo-100/90 text-indigo-800 font-bold uppercase">
            {testType || 'Assessment'}
          </span>
          {score !== undefined && (
            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-md font-mono ${
              passed ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
            }`}>
              Score: {score}% ({passed ? 'Passed' : 'Failed'})
            </span>
          )}
          {signalsTriggered.length > 0 && (
            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-amber-100 text-amber-900 flex items-center gap-1">
              <AlertTriangle className="h-3 w-3 text-amber-700" />
              {signalsTriggered.length} Proctor Flag{signalsTriggered.length > 1 ? 's' : ''}
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 text-indigo-600 text-xs font-bold shrink-0 ml-2">
          <span>{isOpen ? 'Hide Details' : 'Click to Inspect Incident'}</span>
          {isOpen ? <ChevronDown className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
        </div>
      </button>

      {/* Collapsible Content Area */}
      {isOpen && (
        <div className="p-4 space-y-4 text-xs border-t border-indigo-100 bg-slate-50/50">
          {/* Sub-Navigation Buttons */}
          <div className="flex items-center gap-2 border-b border-slate-200 pb-2.5">
            <button
              type="button"
              onClick={() => setActiveSubTab('overview')}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                activeSubTab === 'overview'
                  ? 'bg-indigo-600 text-white shadow-xs'
                  : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
              }`}
            >
              Overview & Marks
            </button>

            {questionsBreakdown.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveSubTab('questions')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeSubTab === 'questions'
                    ? 'bg-indigo-600 text-white shadow-xs'
                    : 'bg-white text-slate-700 hover:bg-slate-100 border border-slate-200'
                }`}
              >
                <span>Questions Breakdown</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-extrabold ${
                  activeSubTab === 'questions' ? 'bg-indigo-800 text-white' : 'bg-slate-100 text-slate-600'
                }`}>
                  {questionsBreakdown.length}
                </span>
              </button>
            )}

            {signalsTriggered.length > 0 && (
              <button
                type="button"
                onClick={() => setActiveSubTab('signals')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all cursor-pointer flex items-center gap-1.5 ${
                  activeSubTab === 'signals'
                    ? 'bg-amber-600 text-white shadow-xs'
                    : 'bg-white text-amber-800 hover:bg-amber-50 border border-amber-200'
                }`}
              >
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Proctor Signals & Cheating Triggers</span>
                <span className={`text-[10px] px-1.5 py-0.2 rounded-full font-mono font-extrabold ${
                  activeSubTab === 'signals' ? 'bg-amber-800 text-white' : 'bg-amber-100 text-amber-800'
                }`}>
                  {signalsTriggered.length}
                </span>
              </button>
            )}
          </div>

          {/* VIEW 1: OVERVIEW & SCORE SUMMARY */}
          {activeSubTab === 'overview' && (
            <div className="space-y-3">
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
                  <p className="text-[10px] text-slate-500 font-semibold uppercase">Exam Type</p>
                  <p className="text-xs font-extrabold text-slate-800 mt-0.5 uppercase font-mono">
                    {testType || 'Standard Test'}
                  </p>
                </div>

                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
                  <p className="text-[10px] text-slate-500 font-semibold uppercase">Candidate Score</p>
                  <p className={`text-xs font-extrabold font-mono mt-0.5 ${
                    passed ? 'text-emerald-600' : 'text-rose-600'
                  }`}>
                    {score !== undefined ? `${score}%` : 'N/A'} {passed ? '(Passed)' : '(Failed)'}
                  </p>
                </div>

                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
                  <p className="text-[10px] text-slate-500 font-semibold uppercase">Pass Threshold</p>
                  <p className="text-xs font-extrabold font-mono text-slate-800 mt-0.5">
                    {passScoreRequired !== undefined ? `${passScoreRequired}%` : '60%'}
                  </p>
                </div>

                <div className="bg-white p-3 rounded-xl border border-slate-200 shadow-xs">
                  <p className="text-[10px] text-slate-500 font-semibold uppercase">Timestamp</p>
                  <p className="text-[10px] font-mono font-bold text-slate-700 mt-0.5 truncate">
                    {timestamp ? new Date(timestamp).toLocaleString() : 'N/A'}
                  </p>
                </div>
              </div>

              {/* Screened Out or Disqualification Banner if any */}
              {disqualified && (
                <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-950 space-y-1">
                  <p className="font-extrabold flex items-center gap-1.5 text-xs text-rose-900">
                    <XCircle className="h-4 w-4 text-rose-600" />
                    Proctored Assessment Disqualification
                  </p>
                  <p className="text-[11px] leading-relaxed text-rose-900/90 font-medium">
                    {disqualificationReason || 'Cheating signals or security protocol strikes exceeded permissible threshold.'}
                  </p>
                </div>
              )}

              {screenedOutReason && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 space-y-1">
                  <p className="font-extrabold flex items-center gap-1.5 text-xs text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    Automated Qualification Screening Rejection
                  </p>
                  <p className="text-[11px] leading-relaxed text-amber-900/90 font-medium">
                    {screenedOutReason}
                  </p>
                </div>
              )}

              {/* Questions Stats Card */}
              {questionsBreakdown.length > 0 && (
                <div className="p-3 rounded-xl bg-white border border-slate-200 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <Award className="h-5 w-5 text-indigo-600" />
                    <div>
                      <p className="font-bold text-slate-800 text-xs">Question Performance</p>
                      <p className="text-[10px] text-slate-500">
                        {correctCount} Correct • {wrongCount} Incorrect out of {questionsBreakdown.length} Total Questions
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => setActiveSubTab('questions')}
                    className="text-xs text-indigo-600 font-bold hover:underline cursor-pointer"
                  >
                    View All Questions ↗
                  </button>
                </div>
              )}
            </div>
          )}

          {/* VIEW 2: QUESTIONS BREAKDOWN (CORRECT / WRONG LIST) */}
          {activeSubTab === 'questions' && (
            <div className="space-y-3">
              {/* Question Filters */}
              <div className="flex items-center justify-between gap-2 flex-wrap text-xs">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setQuestionFilter('all')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors ${
                      questionFilter === 'all' ? 'bg-slate-900 text-white' : 'bg-white text-slate-600 border border-slate-200'
                    }`}
                  >
                    All ({questionsBreakdown.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuestionFilter('correct')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors flex items-center gap-1 ${
                      questionFilter === 'correct' ? 'bg-emerald-600 text-white' : 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                    }`}
                  >
                    <CheckCircle2 className="h-3 w-3" />
                    Correct ({correctCount})
                  </button>
                  <button
                    type="button"
                    onClick={() => setQuestionFilter('wrong')}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-bold cursor-pointer transition-colors flex items-center gap-1 ${
                      questionFilter === 'wrong' ? 'bg-rose-600 text-white' : 'bg-rose-50 text-rose-800 border border-rose-200'
                    }`}
                  >
                    <XCircle className="h-3 w-3" />
                    Wrong ({wrongCount})
                  </button>
                </div>

                <span className="text-[10px] text-slate-400 font-mono">
                  Showing {filteredQuestions.length} of {questionsBreakdown.length} questions
                </span>
              </div>

              {/* Questions List */}
              <div className="space-y-2 max-h-[380px] overflow-y-auto pr-1">
                {filteredQuestions.map((q, idx) => (
                  <div 
                    key={q.questionId || idx}
                    className={`p-3 rounded-xl border transition-all ${
                      q.isCorrect 
                        ? 'bg-emerald-50/40 border-emerald-200' 
                        : 'bg-rose-50/40 border-rose-200'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2">
                        <span className={`mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[9px] font-black ${
                          q.isCorrect ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                        }`}>
                          {q.isCorrect ? '✓' : '✗'}
                        </span>
                        <div className="space-y-1">
                          <p className="font-bold text-slate-900 text-xs leading-snug">
                            Q{idx + 1}: {q.questionText}
                          </p>
                          {q.category && (
                            <span className="text-[9px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-100 px-1.5 py-0.2 rounded font-mono">
                              {q.category}
                            </span>
                          )}
                        </div>
                      </div>

                      <span className={`text-[10px] font-extrabold px-2 py-0.5 rounded shrink-0 font-mono ${
                        q.isCorrect ? 'bg-emerald-100 text-emerald-800' : 'bg-rose-100 text-rose-800'
                      }`}>
                        {q.marksEarned !== undefined ? `${q.marksEarned}/${q.marksPossible || 1} M` : (q.isCorrect ? '1/1 M' : '0/1 M')}
                      </span>
                    </div>

                    {/* Answers Breakdown */}
                    <div className="mt-2.5 pt-2 border-t border-slate-200/60 grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                      <div className="bg-white/80 p-2 rounded-lg border border-slate-200">
                        <span className="text-[10px] text-slate-400 font-semibold block">Candidate's Selected Answer:</span>
                        <span className={`font-bold ${q.isCorrect ? 'text-emerald-700' : 'text-rose-700'}`}>
                          {q.selectedAnswer || 'No Answer Selected'}
                        </span>
                      </div>
                      <div className="bg-white/80 p-2 rounded-lg border border-slate-200">
                        <span className="text-[10px] text-slate-400 font-semibold block">Correct Answer Key:</span>
                        <span className="font-bold text-emerald-700">
                          {q.correctAnswer}
                        </span>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* VIEW 3: PROCTORING SIGNALS & CHEATING TRIGGERS */}
          {activeSubTab === 'signals' && (
            <div className="space-y-3">
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-amber-950 space-y-1">
                <p className="font-extrabold text-xs flex items-center gap-1.5">
                  <ShieldAlert className="h-4 w-4 text-amber-700" />
                  Proctoring Surveillance Telemetry Logs
                </p>
                <p className="text-[11px] text-amber-900/90 leading-relaxed">
                  These security signals were triggered in real time during the applicant's test session through AI vision, acoustic gating, and browser lockdown listeners.
                </p>
              </div>

              <div className="space-y-2 max-h-[350px] overflow-y-auto pr-1">
                {signalsTriggered.map((sig, idx) => (
                  <div 
                    key={sig.id || idx}
                    className="p-3 rounded-xl bg-white border border-amber-200 shadow-2xs space-y-1.5"
                  >
                    <div className="flex items-center justify-between gap-2 flex-wrap">
                      <div className="flex items-center gap-2">
                        <span className={`text-[9px] font-extrabold px-1.5 py-0.5 rounded uppercase font-mono ${
                          sig.severity === 'strike' 
                            ? 'bg-rose-100 text-rose-800 border border-rose-200' 
                            : sig.severity === 'critical'
                            ? 'bg-rose-600 text-white'
                            : 'bg-amber-100 text-amber-800 border border-amber-200'
                        }`}>
                          {sig.severity || 'Warning'}
                        </span>
                        <span className="font-bold text-slate-800 text-xs capitalize">
                          {sig.type.replace(/_/g, ' ')}
                        </span>
                      </div>

                      <span className="text-[10px] text-slate-400 font-mono">
                        {sig.timestamp ? new Date(sig.timestamp).toLocaleTimeString() : `Strike #${idx + 1}`}
                      </span>
                    </div>

                    <p className="text-[11px] text-slate-600 leading-relaxed font-medium">
                      {sig.message || sig.details || 'Proctor protocol anomaly recorded.'}
                    </p>

                    {/* Snapshot Preview if present */}
                    {sig.snapshotUrl && (
                      <div className="pt-2">
                        <a 
                          href={sig.snapshotUrl} 
                          target="_blank" 
                          rel="noreferrer"
                          className="text-[10px] text-indigo-600 font-bold hover:underline inline-flex items-center gap-1"
                        >
                          <Eye className="h-3 w-3" />
                          View Captured Camera Snapshot ↗
                        </a>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
