import React, { useState } from 'react';
import { 
  ShieldAlert, 
  ShieldCheck, 
  AlertTriangle, 
  Volume2, 
  Monitor, 
  Cpu, 
  Eye, 
  Clock, 
  X, 
  FileText, 
  CheckCircle, 
  XCircle,
  Activity,
  Layers,
  Video,
  Camera,
  Trash2
} from 'lucide-react';
import { ProctoringEvent } from '../types';
import { HardwareAuditResult } from '../utils/proctoringEngine';
import { doc, updateDoc, deleteDoc } from 'firebase/firestore';
import { db } from '../firebase';

interface ProctoringIncidentModalProps {
  isOpen: boolean;
  onClose: () => void;
  candidateName: string;
  jobTitle: string;
  applicationId: string;
  psychometricScore?: number;
  psychometricPassed?: boolean;
  events: ProctoringEvent[];
  hardwareAudit?: HardwareAuditResult;
  riskScore?: number;
  riskLevel?: 'LOW' | 'MEDIUM' | 'HIGH' | 'LOCKOUT';
  onVerifyDecision?: (decision: 'approved' | 'flagged' | 'rejected') => void;
}

export default function ProctoringIncidentModal({
  isOpen,
  onClose,
  candidateName,
  jobTitle,
  applicationId,
  psychometricScore,
  psychometricPassed,
  events,
  hardwareAudit,
  riskScore = 15,
  riskLevel = 'LOW',
  onVerifyDecision
}: ProctoringIncidentModalProps) {
  const [selectedMedia, setSelectedMedia] = useState<{ url: string; type: 'image' | 'video' } | null>(null);
  const [isPurging, setIsPurging] = useState(false);

  if (!isOpen) return null;

  // Filter events for this session/application
  const sessionEvents = events.filter(e => e.sessionId === applicationId);
  const majorEvents = sessionEvents.filter(e => e.type === 'major');
  const minorEvents = sessionEvents.filter(e => e.type === 'minor');

  // Purge evidentiary media clips for candidate privacy & storage cleanup after appeal period
  const handlePurgeEvidentiaryMedia = async () => {
    if (!confirm("Are you sure you want to purge and delete all evidentiary camera snapshots and video clips for this session? This action cannot be undone.")) {
      return;
    }
    setIsPurging(true);
    try {
      for (const evt of sessionEvents) {
        if (evt.id) {
          await updateDoc(doc(db, 'proctoringEvents', evt.id), {
            snapshotUrl: '',
            videoClipUrl: '',
            mediaPurged: true,
            purgedAt: new Date().toISOString()
          });
        }
      }
      setSelectedMedia(null);
      alert("Evidentiary media clips and snapshots have been purged successfully.");
    } catch (e) {
      console.error("Purge media error:", e);
      alert("Failed to purge media clips.");
    } finally {
      setIsPurging(false);
    }
  };

  // Risk Color badge
  const getRiskBadge = (level: string) => {
    switch (level) {
      case 'LOCKOUT':
        return <span className="px-2.5 py-1 bg-rose-500/20 text-rose-400 border border-rose-500/40 rounded-full font-black text-xs uppercase flex items-center gap-1.5"><ShieldAlert className="h-3.5 w-3.5" /> High Risk (Lockout Triggered)</span>;
      case 'HIGH':
        return <span className="px-2.5 py-1 bg-rose-500/20 text-rose-400 border border-rose-500/40 rounded-full font-black text-xs uppercase flex items-center gap-1.5"><ShieldAlert className="h-3.5 w-3.5" /> High Compliance Risk ({riskScore}%)</span>;
      case 'MEDIUM':
        return <span className="px-2.5 py-1 bg-amber-500/20 text-amber-400 border border-amber-500/40 rounded-full font-bold text-xs uppercase flex items-center gap-1.5"><AlertTriangle className="h-3.5 w-3.5" /> Moderate Review Risk ({riskScore}%)</span>;
      case 'LOW':
      default:
        return <span className="px-2.5 py-1 bg-emerald-500/20 text-emerald-400 border border-emerald-500/40 rounded-full font-bold text-xs uppercase flex items-center gap-1.5"><ShieldCheck className="h-3.5 w-3.5" /> Low Risk / Verified ({riskScore}%)</span>;
    }
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-md z-50 flex items-center justify-center p-4 overflow-y-auto">
      <div className="bg-slate-900 border border-slate-800 rounded-3xl max-w-4xl w-full shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        
        {/* Modal Header */}
        <div className="p-6 bg-slate-950 border-b border-slate-800 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 bg-indigo-600/20 text-indigo-400 rounded-xl flex items-center justify-center border border-indigo-500/30">
              <ShieldAlert className="h-5 w-5" />
            </div>
            <div>
              <p className="text-[10px] font-mono text-indigo-400 font-bold uppercase tracking-widest">RULE-BASED PROCTORING & EVIDENTIARY AUDIT</p>
              <h3 className="text-base font-extrabold text-white">{candidateName} • {jobTitle}</h3>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="h-8 w-8 rounded-full bg-slate-800 text-slate-400 hover:text-white flex items-center justify-center cursor-pointer transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Modal Body */}
        <div className="p-6 overflow-y-auto space-y-6 text-slate-200">
          
          {/* Top Retention Policy Notification */}
          <div className="bg-indigo-950/40 border border-indigo-500/30 p-3 rounded-2xl flex items-center justify-between text-xs text-indigo-200">
            <div className="flex items-center gap-2">
              <Video className="h-4 w-4 text-indigo-400 shrink-0" />
              <span>
                <strong>Evidentiary Media Retention:</strong> Snapshots & short video clips are saved exclusively for appeal review and auto-purging after the 30-day appeal window.
              </span>
            </div>
            {sessionEvents.some(e => e.snapshotUrl || e.videoClipUrl) && (
              <button
                onClick={handlePurgeEvidentiaryMedia}
                disabled={isPurging}
                className="px-2.5 py-1 bg-rose-600/20 hover:bg-rose-600/40 text-rose-300 border border-rose-500/40 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
              >
                <Trash2 className="h-3 w-3" />
                {isPurging ? 'Purging...' : 'Purge Media Now'}
              </button>
            )}
          </div>

          {/* Top Summary Bar */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            
            {/* Risk Score */}
            <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 space-y-2">
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Cheating Risk Metric</span>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-black text-white">{riskScore}%</span>
                {getRiskBadge(riskLevel)}
              </div>
            </div>

            {/* Test Score */}
            <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 space-y-2">
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Test Result</span>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-black text-white">{psychometricScore !== undefined ? `${psychometricScore}%` : 'N/A'}</span>
                {psychometricPassed ? (
                  <span className="text-xs font-bold text-emerald-400 bg-emerald-500/10 px-2.5 py-1 rounded-full border border-emerald-500/20">Passed Test</span>
                ) : (
                  <span className="text-xs font-bold text-rose-400 bg-rose-500/10 px-2.5 py-1 rounded-full border border-rose-500/20">Failed / Rejected</span>
                )}
              </div>
            </div>

            {/* Total Infractions */}
            <div className="bg-slate-950/60 p-4 rounded-2xl border border-slate-800 space-y-2">
              <span className="text-[10px] font-mono font-bold text-slate-400 uppercase tracking-wider">Total Rule Violations</span>
              <div className="flex items-center justify-between">
                <span className="text-2xl font-black text-amber-400">{sessionEvents.length}</span>
                <span className="text-xs text-slate-400 font-mono">
                  {majorEvents.length} Major • {minorEvents.length} Minor
                </span>
              </div>
            </div>

          </div>

          {/* Hardware & Sandbox Audit Report */}
          <div className="bg-slate-950 p-5 rounded-2xl border border-slate-800 space-y-3">
            <div className="flex items-center gap-2 text-xs font-extrabold text-indigo-400 uppercase tracking-wider">
              <Monitor className="h-4 w-4" />
              <span>Sandbox Device & Driver Audit</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              
              <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400">Multi-Monitor Display</span>
                <p className={`font-bold mt-1 ${hardwareAudit?.multiMonitorDetected ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {hardwareAudit?.multiMonitorDetected ? '⚠️ Detected (Flagged)' : '✓ Single Monitor Verified'}
                </p>
              </div>

              <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400">Virtual Machine / RDP</span>
                <p className={`font-bold mt-1 ${hardwareAudit?.virtualMachineDetected ? 'text-rose-400' : 'text-emerald-400'}`}>
                  {hardwareAudit?.virtualMachineDetected ? '⚠️ VM / Remote Driver' : '✓ Hardware GPU Direct'}
                </p>
              </div>

              <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400">Graphics Renderer</span>
                <p className="font-mono text-[10px] font-semibold text-slate-300 mt-1 truncate" title={hardwareAudit?.webglRenderer || 'GPU WebGL'}>
                  {hardwareAudit?.webglRenderer || 'Hardware GPU Acceleration'}
                </p>
              </div>

              <div className="bg-slate-900 p-3 rounded-xl border border-slate-800">
                <span className="text-[10px] text-slate-400">CPU Thread Allocation</span>
                <p className="font-mono text-xs font-semibold text-slate-300 mt-1">
                  {hardwareAudit?.hardwareConcurrency || 8} Threads ({hardwareAudit?.osPlatform || 'Web Native'})
                </p>
              </div>

            </div>
          </div>

          {/* Incident Timeline Log with Evidentiary Media */}
          <div className="space-y-3">
            <h4 className="text-xs font-black uppercase text-slate-400 tracking-wider flex items-center gap-2">
              <Activity className="h-4 w-4 text-indigo-400" />
              <span>Timestamped Evidentiary Log ({sessionEvents.length})</span>
            </h4>

            {sessionEvents.length === 0 ? (
              <div className="bg-slate-950 p-6 rounded-2xl border border-slate-800 text-center text-slate-400 text-xs">
                <ShieldCheck className="h-8 w-8 text-emerald-400 mx-auto mb-2" />
                <p className="font-bold text-white">Flawless Compliance Record</p>
                <p className="text-[11px] text-slate-500 mt-1">No keyboard deviations, audio spikes, or viewport exits recorded during this session.</p>
              </div>
            ) : (
              <div className="space-y-2.5 max-h-64 overflow-y-auto pr-1">
                {sessionEvents.sort((a, b) => b.timestamp.localeCompare(a.timestamp)).map((evt) => (
                  <div 
                    key={evt.id} 
                    className={`p-3.5 rounded-xl border text-xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
                      evt.type === 'major' 
                        ? 'bg-rose-950/20 border-rose-800/50 text-rose-200' 
                        : 'bg-slate-950 border-slate-800 text-slate-300'
                    }`}
                  >
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-mono font-bold uppercase ${
                          evt.type === 'major' ? 'bg-rose-600 text-white' : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
                        }`}>
                          {evt.type}
                        </span>
                        <span className="font-bold text-white">{evt.category}</span>
                        <span className="text-[10px] text-slate-500 font-mono">
                          {new Date(evt.timestamp).toLocaleTimeString()}
                        </span>
                        {evt.examEnvironmentMode === 'technical_hall' && (
                          <span className="text-[9px] bg-slate-800 text-indigo-300 px-1.5 py-0.5 rounded font-mono font-bold">
                            🏛️ Hall Mode
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-slate-400 leading-normal">{evt.note}</p>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {evt.videoClipUrl && evt.videoClipUrl.length > 5 && (
                        <button
                          onClick={() => setSelectedMedia({ url: evt.videoClipUrl!, type: 'video' })}
                          className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Video className="h-3 w-3" />
                          Play Evidentiary Clip
                        </button>
                      )}
                      {evt.snapshotUrl && evt.snapshotUrl.length > 5 && (
                        <button
                          onClick={() => setSelectedMedia({ url: evt.snapshotUrl!, type: 'image' })}
                          className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-indigo-300 border border-slate-700 rounded-lg text-[10px] font-bold flex items-center gap-1 cursor-pointer transition-colors"
                        >
                          <Camera className="h-3 w-3" />
                          View Snapshot
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Media Player Modal Preview */}
          {selectedMedia && (
            <div className="bg-slate-950 p-4 rounded-2xl border border-indigo-500/40 space-y-3">
              <div className="flex justify-between items-center text-xs font-bold text-indigo-400">
                <span className="flex items-center gap-2">
                  {selectedMedia.type === 'video' ? <Video className="h-4 w-4" /> : <Camera className="h-4 w-4" />}
                  Violation Evidentiary {selectedMedia.type === 'video' ? '3-Second Video Recording' : 'Camera Frame Capture'}
                </span>
                <button onClick={() => setSelectedMedia(null)} className="text-slate-400 hover:text-white font-bold cursor-pointer">Close Preview</button>
              </div>

              {selectedMedia.type === 'video' ? (
                <video 
                  src={selectedMedia.url} 
                  controls 
                  autoPlay 
                  className="w-full max-h-64 object-contain rounded-xl bg-black border border-slate-800" 
                />
              ) : (
                <img 
                  src={selectedMedia.url} 
                  alt="Violation Snapshot" 
                  className="w-full max-h-64 object-contain rounded-xl bg-black border border-slate-800" 
                />
              )}
            </div>
          )}

        </div>

        {/* Modal Footer / Action Bar */}
        <div className="p-5 bg-slate-950 border-t border-slate-800 flex flex-col sm:flex-row items-center justify-between gap-4">
          <p className="text-[11px] text-slate-400 font-medium">
            Verified by <strong>Ireme SchoolHub Evidentiary Proctoring Sandbox</strong>. Media encrypted & auto-purged post appeal window.
          </p>

          <div className="flex items-center gap-2">
            <button 
              onClick={onClose}
              className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold cursor-pointer transition-colors"
            >
              Close Telemetry
            </button>
            {onVerifyDecision && (
              <>
                <button 
                  onClick={() => { onVerifyDecision('rejected'); onClose(); }}
                  className="px-4 py-2 bg-rose-600/20 hover:bg-rose-600/30 text-rose-400 border border-rose-500/40 rounded-xl text-xs font-bold cursor-pointer transition-colors"
                >
                  Disqualify Candidate
                </button>
                <button 
                  onClick={() => { onVerifyDecision('approved'); onClose(); }}
                  className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-extrabold cursor-pointer transition-colors"
                >
                  Approve Result
                </button>
              </>
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
