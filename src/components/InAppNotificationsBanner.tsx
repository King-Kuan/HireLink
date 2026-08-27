import React, { useState, useEffect } from 'react';
import { collection, onSnapshot, query, where } from 'firebase/firestore';
import { db } from '../firebase';
import { Bell, X, Info, AlertTriangle, CheckCircle, Clock, ShieldCheck, Mail } from 'lucide-react';

export interface InAppNotification {
  id: string;
  title: string;
  message: string;
  targetUserType: 'all_directors' | 'specific_director' | 'specific_user' | 'all_users' | 'role_based';
  targetUserId?: string;
  targetUserEmail?: string;
  targetRole?: string;
  targetInstitutionId?: string;
  targetInstitutionName?: string;
  disappearingDurationHours: number;
  createdAt: string;
  expiresAt: string;
  createdBy: string;
  createdByRole?: string;
  priority?: 'normal' | 'important' | 'critical';
  overwrittenByAdmin?: boolean;
  overwrittenAt?: string;
  overwriteNotes?: string;
  status: 'active' | 'overwritten' | 'expired' | 'revoked';
}

export default function InAppNotificationsBanner() {
  const [notifications, setNotifications] = useState<InAppNotification[]>([]);
  const [dismissedIds, setDismissedIds] = useState<string[]>([]);
  const [isOpenModal, setIsOpenModal] = useState(false);
  const [nowTimestamp, setNowTimestamp] = useState<number>(Date.now());

  // Load current logged in user from localStorage
  const storedUserStr = localStorage.getItem('hirelink_user');
  const loggedInUser = storedUserStr ? JSON.parse(storedUserStr) : null;

  useEffect(() => {
    // Ticker to update remaining time counters
    const interval = setInterval(() => {
      setNowTimestamp(Date.now());
    }, 30000); // every 30 seconds

    // Load dismissed notification IDs from localStorage
    try {
      const saved = localStorage.getItem('hirelink_dismissed_notifications');
      if (saved) {
        setDismissedIds(JSON.parse(saved));
      }
    } catch (e) {
      console.warn("Failed to read dismissed notifications from storage", e);
    }

    // Subscribe to inapp_notifications
    const unsub = onSnapshot(collection(db, 'inapp_notifications'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as InAppNotification));
      
      // Filter active / non-expired items
      const activeList = list.filter(n => {
        if (n.status === 'revoked' || n.status === 'expired') return false;
        if (!n.expiresAt) return true;
        const expTime = new Date(n.expiresAt).getTime();
        return expTime > Date.now();
      });

      // Sort newest first
      activeList.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
      setNotifications(activeList);
    });

    return () => {
      clearInterval(interval);
      unsub();
    };
  }, []);

  // Filter for user
  const userNotifications = notifications.filter(n => {
    if (dismissedIds.includes(n.id)) return false;
    if (!loggedInUser) {
      return n.targetUserType === 'all_users';
    }

    const userRole = (loggedInUser.role || '').toLowerCase();
    const userId = loggedInUser.id || loggedInUser.uid || '';
    const userEmail = (loggedInUser.email || '').toLowerCase();
    const userCompanyId = loggedInUser.companyId || loggedInUser.institutionId || '';

    // If an institution scope is set, check if user belongs to this institution
    if (n.targetInstitutionId && n.targetInstitutionId !== 'all') {
      const matchInst = userCompanyId === n.targetInstitutionId || 
                        (loggedInUser.directorCompanyId && loggedInUser.directorCompanyId === n.targetInstitutionId) ||
                        userRole === 'admin' || userRole === 'coordinator';
      if (!matchInst && userRole !== 'candidate' && userRole !== 'applicant') {
        return false;
      }
    }

    if (n.targetUserType === 'all_users') return true;
    if (n.targetUserType === 'all_directors' && (userRole === 'director' || userRole === 'admin' || userRole === 'coordinator')) return true;

    if (n.targetUserType === 'role_based') {
      const targetRole = (n.targetRole || '').toLowerCase();
      if (targetRole === 'candidate' || targetRole === 'candidates' || targetRole === 'applicant' || targetRole === 'applicants') {
        if (userRole === 'candidate' || userRole === 'applicant') return true;
      } else if (targetRole === 'examiner' || targetRole === 'examiners') {
        if (userRole === 'examiner') return true;
      } else if (targetRole === 'recruiter' || targetRole === 'recruiters' || targetRole === 'recruitment_officer') {
        if (userRole === 'recruiter' || userRole === 'recruitment_officer') return true;
      } else if (targetRole === 'director' || targetRole === 'directors') {
        if (userRole === 'director' || userRole === 'admin' || userRole === 'coordinator') return true;
      } else if (targetRole === userRole) {
        return true;
      }
    }

    if (n.targetUserType === 'specific_director' || n.targetUserType === 'specific_user') {
      if (n.targetUserId && (n.targetUserId === userId || n.targetUserId === loggedInUser.uid)) return true;
      if (n.targetUserEmail && n.targetUserEmail.toLowerCase() === userEmail) return true;
    }
    return false;
  });

  const handleDismiss = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    const updated = [...dismissedIds, id];
    setDismissedIds(updated);
    try {
      localStorage.setItem('hirelink_dismissed_notifications', JSON.stringify(updated));
    } catch (err) {
      console.warn("Could not save dismissed notifications:", err);
    }
  };

  const calculateTimeRemaining = (expiresAt: string) => {
    if (!expiresAt) return 'No TTL';
    const diffMs = new Date(expiresAt).getTime() - nowTimestamp;
    if (diffMs <= 0) return 'Expired';

    const totalMinutes = Math.floor(diffMs / 60000);
    const hours = Math.floor(totalMinutes / 60);
    const mins = totalMinutes % 60;

    if (hours > 24) {
      const days = Math.floor(hours / 24);
      return `${days}d ${hours % 24}h remaining`;
    }
    if (hours > 0) {
      return `${hours}h ${mins}m remaining`;
    }
    return `${mins}m remaining`;
  };

  if (userNotifications.length === 0) {
    return null; // No active notifications to render
  }

  const latestNotif = userNotifications[0];

  return (
    <>
      {/* Sticky Top Banner or Floating Alert Card */}
      <div className="mb-6 bg-gradient-to-r from-slate-900 via-indigo-950 to-slate-900 border-2 border-indigo-500/40 rounded-2xl p-4 sm:p-5 text-white shadow-xl relative overflow-hidden transition-all animate-fadeIn">
        
        {/* Glow Accent */}
        <div className="absolute top-0 right-0 w-32 h-32 bg-indigo-500/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 relative z-10">
          
          <div className="flex items-start gap-3.5 flex-1 pr-6 sm:pr-0">
            <div className="p-2.5 bg-indigo-600/30 border border-indigo-400/40 rounded-xl text-indigo-300 shrink-0 mt-0.5">
              <Bell className="h-5 w-5 animate-bounce" />
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-xs font-black uppercase tracking-wider text-indigo-300 bg-indigo-900/60 border border-indigo-500/40 px-2 py-0.5 rounded-full">
                  System Notification
                </span>
                
                {latestNotif.overwrittenByAdmin && (
                  <span className="text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/40 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <ShieldCheck className="h-3 w-3" />
                    <span>Overwritten by Admin</span>
                  </span>
                )}

                <span className="text-[10px] font-mono text-slate-300 flex items-center gap-1">
                  <Clock className="h-3 w-3 text-indigo-400" />
                  <span>{calculateTimeRemaining(latestNotif.expiresAt)}</span>
                </span>
              </div>

              <h4 className="text-sm font-black text-white leading-tight">
                {latestNotif.title}
              </h4>
              <p className="text-xs text-slate-200 leading-relaxed font-medium">
                {latestNotif.message}
              </p>
              <div className="text-[10px] text-slate-400 pt-1 flex items-center gap-2">
                <span>Issued by: <strong>{latestNotif.createdBy || 'Central Coordinator'}</strong></span>
                <span>•</span>
                <span>Sent: {new Date(latestNotif.createdAt).toLocaleDateString()}</span>
              </div>
            </div>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2 w-full sm:w-auto justify-end border-t sm:border-t-0 border-slate-800 pt-3 sm:pt-0">
            {userNotifications.length > 1 && (
              <button
                onClick={() => setIsOpenModal(true)}
                className="text-xs font-bold bg-indigo-600 hover:bg-indigo-500 text-white px-3 py-1.5 rounded-xl transition-all cursor-pointer shadow-sm flex items-center gap-1"
              >
                <span>View All ({userNotifications.length})</span>
              </button>
            )}

            <button
              onClick={(e) => handleDismiss(latestNotif.id, e)}
              className="text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white px-3 py-1.5 rounded-xl border border-slate-700 transition-all cursor-pointer flex items-center gap-1"
              title="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
              <span>Dismiss</span>
            </button>
          </div>

        </div>
      </div>

      {/* View All Notifications Modal */}
      {isOpenModal && (
        <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-xl p-6 shadow-2xl space-y-5 text-white">
            
            <div className="flex items-center justify-between border-b border-slate-800 pb-4">
              <div className="flex items-center gap-2">
                <Bell className="h-5 w-5 text-indigo-400" />
                <h3 className="font-black text-base">Active In-App System Notifications ({userNotifications.length})</h3>
              </div>
              <button
                onClick={() => setIsOpenModal(false)}
                className="p-1.5 hover:bg-slate-800 text-slate-400 hover:text-white rounded-lg transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="space-y-3.5 max-h-[60vh] overflow-y-auto pr-1 scrollbar-thin">
              {userNotifications.map(n => (
                <div key={n.id} className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2 relative group">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <div className="flex items-center gap-2 mb-1">
                        <span className="text-[10px] font-black uppercase text-indigo-400 bg-indigo-950 px-2 py-0.5 rounded border border-indigo-800">
                          {n.targetUserType.replace('_', ' ')}
                        </span>
                        {n.overwrittenByAdmin && (
                          <span className="text-[10px] font-bold text-amber-400 bg-amber-950/60 px-2 py-0.5 rounded border border-amber-800">
                            Overwritten by Admin
                          </span>
                        )}
                        <span className="text-[10px] text-slate-400 font-mono">
                          Expires: {calculateTimeRemaining(n.expiresAt)}
                        </span>
                      </div>
                      <h4 className="font-bold text-sm text-slate-100">{n.title}</h4>
                    </div>

                    <button
                      onClick={(e) => handleDismiss(n.id, e)}
                      className="p-1 text-slate-500 hover:text-rose-400 rounded transition-colors cursor-pointer"
                      title="Dismiss"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>

                  <p className="text-xs text-slate-300 leading-relaxed font-medium">
                    {n.message}
                  </p>

                  <div className="flex items-center justify-between text-[10px] text-slate-500 pt-1 border-t border-slate-900">
                    <span>Issued by: {n.createdBy || 'Central Coordinator'}</span>
                    <span>Created: {new Date(n.createdAt).toLocaleString()}</span>
                  </div>
                </div>
              ))}
            </div>

            <div className="flex justify-end pt-2 border-t border-slate-800">
              <button
                onClick={() => setIsOpenModal(false)}
                className="bg-slate-800 hover:bg-slate-700 text-white font-bold py-2 px-4 rounded-xl text-xs cursor-pointer"
              >
                Close Window
              </button>
            </div>

          </div>
        </div>
      )}
    </>
  );
}
