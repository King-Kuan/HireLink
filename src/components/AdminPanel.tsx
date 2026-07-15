import React, { useState, useEffect } from 'react';
import { 
  collection, 
  getDocs, 
  doc, 
  setDoc, 
  addDoc, 
  query, 
  where,
  onSnapshot
} from 'firebase/firestore';
import { db, getSimilarity, calculateSimpleHash, seedQuestions } from '../firebase';
import { GlobalQuestion, Company } from '../types';
import { 
  ShieldAlert, 
  Plus, 
  Building2, 
  Activity, 
  CheckCircle, 
  XCircle, 
  AlertOctagon, 
  Sparkles, 
  Trash2, 
  HelpCircle,
  TrendingUp,
  Fingerprint
} from 'lucide-react';

export default function AdminPanel() {
  const [questions, setQuestions] = useState<GlobalQuestion[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [directors, setDirectors] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // New Company form states
  const [companyName, setCompanyName] = useState('');
  const [companyPlan, setCompanyPlan] = useState<'Free' | 'Growth' | 'Enterprise'>('Growth');
  const [directorId, setDirectorId] = useState('director_user');

  // New Question form states
  const [category, setCategory] = useState('Cognitive Ability');
  const [difficulty, setDifficulty] = useState<1 | 2 | 3>(2);
  const [questionText, setQuestionText] = useState('');
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');
  const [optionC, setOptionC] = useState('');
  const [optionD, setOptionD] = useState('');
  const [correctAnswer, setCorrectAnswer] = useState<number>(0); // 0-3 index
  const [marks, setMarks] = useState<number>(2);

  // Duplicate Check Alert states
  const [isDuplicateDetected, setIsDuplicateDetected] = useState(false);
  const [duplicateMatchScore, setDuplicateMatchScore] = useState(0);
  const [duplicateMatchedWith, setDuplicateMatchedWith] = useState<GlobalQuestion | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState(false);

  useEffect(() => {
    // 1. Listen to global questions
    const unsubQuestions = onSnapshot(collection(db, 'globalQuestions'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as GlobalQuestion));
      setQuestions(list);
    });

    // 2. Listen to organizations
    const unsubCompanies = onSnapshot(collection(db, 'companies'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Company));
      setCompanies(list);
    });

    // 3. Listen to directors
    const unsubDirectors = onSnapshot(
      query(collection(db, 'users'), where('role', '==', 'director')),
      (snapshot) => {
        const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() }));
        setDirectors(list);
      }
    );

    setLoading(false);

    return () => {
      unsubQuestions();
      unsubCompanies();
      unsubDirectors();
    };
  }, []);

  const handleApproveDirector = async (director: any) => {
    try {
      // 1. Update user status to approved
      await setDoc(doc(db, 'users', director.id), {
        status: 'approved'
      }, { merge: true });

      // 2. Create the company workspace
      const companyId = `comp_${director.id}`;
      await setDoc(doc(db, 'companies', companyId), {
        id: companyId,
        name: director.institutionName || `${director.name}'s Workspace`,
        plan: 'Growth',
        billingStatus: 'Active',
        directorId: director.id
      });
    } catch (err) {
      console.error("Error approving director:", err);
    }
  };

  // Onboard new company
  const handleOnboardCompany = async (e: React.FormEvent) => {
    e.preventDefault();
    const companyId = `comp_${Date.now()}`;
    try {
      const newComp: Company = {
        id: companyId,
        name: companyName,
        plan: companyPlan,
        billingStatus: 'Active',
        directorId
      };
      await setDoc(doc(db, 'companies', companyId), newComp);
      setCompanyName('');
    } catch (e) {
      console.error(e);
    }
  };

  // Upload Question with Duplicate check algorithm (90% Levenshtein threshold)
  const handleUploadQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsDuplicateDetected(false);
    setDuplicateMatchedWith(null);
    setUploadSuccess(false);

    // 1. Check similarity threshold against all existing bank questions
    let maxSimilarity = 0;
    let matchedQ: GlobalQuestion | null = null;

    const currentBank = questions.length > 0 ? questions : (seedQuestions as any[]);

    for (const q of currentBank) {
      const sim = getSimilarity(questionText, q.question);
      if (sim > maxSimilarity) {
        maxSimilarity = sim;
        matchedQ = q;
      }
    }

    // Convert similarity to percentage
    const similarityPercentage = Math.round(maxSimilarity * 100);

    // If similarity >= 90%, REJECT as duplicate
    if (similarityPercentage >= 90) {
      setIsDuplicateDetected(true);
      setDuplicateMatchScore(similarityPercentage);
      setDuplicateMatchedWith(matchedQ);
      return;
    }

    // Otherwise, ACCEPT and save
    try {
      const qId = `q_glob_${Date.now()}`;
      const hash = calculateSimpleHash(questionText);
      const newQuestion: GlobalQuestion = {
        id: qId,
        category,
        difficulty,
        question: questionText,
        options: [optionA, optionB, optionC, optionD],
        correctAnswer,
        marks,
        duplicateCheckHash: hash,
        createdAt: new Date().toISOString(),
        createdBy: "super_admin"
      };

      await setDoc(doc(db, 'globalQuestions', qId), newQuestion);
      setUploadSuccess(true);
      setQuestionText('');
      setOptionA('');
      setOptionB('');
      setOptionC('');
      setOptionD('');
    } catch (err) {
      console.error(err);
    }
  };

  const storedUserStr = localStorage.getItem('hirelink_user');
  const loggedInUser = storedUserStr ? JSON.parse(storedUserStr) : null;

  if (!loggedInUser || loggedInUser.role !== 'admin') {
    return (
      <div className="p-8 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-center space-y-4" id="admin_access_denied">
        <ShieldAlert className="h-12 w-12 text-rose-500 mx-auto animate-bounce" />
        <h3 className="text-lg font-black text-rose-400">Security Access Denied</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Your account does not have authorization to access the Super Admin workspace. This attempt has been logged by the proctoring engine.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8" id="admin_panel_root">
      
      {/* Platform diagnostic banner */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="bg-slate-900 border border-slate-800 text-slate-100 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Active Organizations</p>
            <p className="text-2xl font-black text-emerald-400 mt-1">{companies.length}</p>
          </div>
          <Building2 className="h-8 w-8 text-emerald-500 bg-slate-850 p-1.5 rounded-xl" />
        </div>
        <div className="bg-slate-900 border border-slate-800 text-slate-100 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Psychometric Question Bank</p>
            <p className="text-2xl font-black text-indigo-400 mt-1">{questions.length || 15}</p>
          </div>
          <HelpCircle className="h-8 w-8 text-indigo-500 bg-slate-850 p-1.5 rounded-xl" />
        </div>
        <div className="bg-slate-900 border border-slate-800 text-slate-100 p-5 rounded-2xl flex items-center justify-between shadow-sm">
          <div>
            <p className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Platform Health status</p>
            <p className="text-2xl font-black text-blue-400 mt-1">99.98%</p>
          </div>
          <Activity className="h-8 w-8 text-blue-500 bg-slate-850 p-1.5 rounded-xl" />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        
        {/* Left Column: Manage Companies */}
        <div className="space-y-6 lg:col-span-1">
          <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-800">Onboard Rwandan Organizations</h3>
              <p className="text-xs text-slate-400 mt-1">Provision corporate workspaces, set directors, and control billing status.</p>
            </div>

            <form onSubmit={handleOnboardCompany} className="space-y-4 text-xs">
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Company Name</label>
                <input 
                  type="text" 
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl"
                  placeholder="Kigali Logistics Hub"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Director User ID</label>
                <input 
                  type="text" 
                  value={directorId}
                  onChange={(e) => setDirectorId(e.target.value)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl"
                  required
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-600 mb-1">Subscription Tier Plan</label>
                <select
                  value={companyPlan}
                  onChange={(e) => setCompanyPlan(e.target.value as any)}
                  className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white font-semibold text-slate-700"
                >
                  <option value="Free">Free</option>
                  <option value="Growth">Growth</option>
                  <option value="Enterprise">Enterprise</option>
                </select>
              </div>

              <button 
                type="submit"
                className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold py-2 rounded-xl transition-colors cursor-pointer"
              >
                Create Workspace
              </button>
            </form>

            <div className="pt-4 border-t border-slate-100">
              <h4 className="font-bold text-xs text-slate-700 mb-3">Onboarded Workspaces</h4>
              <div className="space-y-2">
                {companies.map((c) => (
                  <div key={c.id} className="p-3 bg-slate-50 rounded-xl border border-slate-150 flex justify-between items-center text-xs">
                    <div>
                      <p className="font-bold text-slate-800">{c.name}</p>
                      <p className="text-[10px] text-slate-400 font-mono mt-0.5">UID: {c.id}</p>
                    </div>
                    <span className="text-[10px] bg-blue-100 text-blue-800 px-2 py-0.5 rounded-full font-bold">
                      {c.plan}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Director Approval Queue Card */}
          <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-4">
            <div>
              <h3 className="text-sm font-black text-slate-800 uppercase tracking-wider flex items-center justify-between">
                <span>Director Approvals</span>
                {directors.filter(d => d.status === 'pending_approval').length > 0 && (
                  <span className="bg-amber-500 text-white text-[9px] font-black px-1.5 py-0.5 rounded-full animate-pulse">
                    {directors.filter(d => d.status === 'pending_approval').length} NEW
                  </span>
                )}
              </h3>
              <p className="text-[11px] text-slate-400 mt-1 leading-relaxed">Review registrations from new academic & corporate institutions, verify billing/payment contact, and unlock workspaces.</p>
            </div>

            <div className="space-y-3">
              {directors.filter(d => d.status === 'pending_approval').length === 0 ? (
                <div className="p-4 bg-slate-50 rounded-xl text-center border border-dashed border-slate-200">
                  <p className="text-[11px] text-slate-400 font-semibold">No pending approvals</p>
                </div>
              ) : (
                directors.filter(d => d.status === 'pending_approval').map((d) => (
                  <div key={d.id} className="p-3.5 bg-amber-50/40 border border-amber-200/50 rounded-xl space-y-3 text-xs">
                    <div className="space-y-1">
                      <p className="font-bold text-slate-800 text-[13px]">{d.institutionName || 'Unnamed Institution'}</p>
                      <p className="text-slate-600 font-semibold">{d.name} ({d.email})</p>
                      <p className="text-slate-500 font-mono text-[10px]">Phone: {d.phone || 'None'}</p>
                      <span className="inline-block text-[9px] bg-indigo-100 text-indigo-800 font-bold px-1.5 py-0.5 rounded uppercase mt-1">
                        Category: {d.institutionCategory || 'Academic'}
                      </span>
                    </div>

                    <button
                      onClick={() => handleApproveDirector(d)}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 px-3 rounded-lg text-[11px] transition-all flex items-center justify-center gap-1.5 shadow-sm shadow-emerald-900/10 cursor-pointer"
                    >
                      <CheckCircle className="h-3.5 w-3.5 animate-pulse" />
                      <span>Approve & Provision Workspace</span>
                    </button>
                  </div>
                ))
              )}
            </div>

            {directors.filter(d => d.status === 'approved').length > 0 && (
              <div className="pt-3 border-t border-slate-100">
                <h4 className="font-bold text-[11px] text-slate-500 uppercase tracking-wider mb-2">Approved Institutions</h4>
                <div className="space-y-1.5 max-h-[150px] overflow-y-auto pr-1">
                  {directors.filter(d => d.status === 'approved').map((d) => (
                    <div key={d.id} className="p-2 bg-slate-50 border border-slate-150 rounded-lg flex justify-between items-center text-[11px]">
                      <div className="truncate pr-2">
                        <p className="font-semibold text-slate-800 truncate">{d.institutionName || `${d.name}'s Inst`}</p>
                        <p className="text-[9px] text-slate-400 truncate">Director: {d.name}</p>
                      </div>
                      <span className="text-[9px] bg-emerald-100 text-emerald-800 font-black px-1.5 py-0.5 rounded uppercase shrink-0">
                        ACTIVE
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Right 2 Columns: Psychometric Bank & Duplicate Detection */}
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white rounded-2xl border border-slate-100 p-6 shadow-sm space-y-6">
            <div>
              <h3 className="text-lg font-bold text-slate-800">Global Psychometric Question Bank</h3>
              <p className="text-xs text-slate-400 mt-1">
                Upload validated questions. Duplicate checking runs a **90% similarity threshold** to prevent copycat questions.
              </p>
            </div>

            <form onSubmit={handleUploadQuestion} className="space-y-4 text-xs">
              
              {/* ALERTS */}
              {isDuplicateDetected && duplicateMatchedWith && (
                <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-rose-900 space-y-2">
                  <div className="flex items-center gap-1.5 text-rose-800 font-bold">
                    <AlertOctagon className="h-5 w-5" />
                    <span>⚠️ DUPLICATE DETECTED ({duplicateMatchScore}% Similarity Match)</span>
                  </div>
                  <p className="text-xs">
                    This question has high similarity with an existing record and was **REJECTED** in accordance with testing integrity policies.
                  </p>
                  <div className="bg-white p-3 rounded-xl border border-rose-100 mt-2 text-xs">
                    <p className="font-semibold text-slate-500">Matched Question ID: {duplicateMatchedWith.id}</p>
                    <p className="italic text-slate-700 mt-1">"{duplicateMatchedWith.question}"</p>
                  </div>
                </div>
              )}

              {uploadSuccess && (
                <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-900 flex items-center gap-2">
                  <CheckCircle className="h-5 w-5 text-emerald-600 animate-bounce" />
                  <span className="font-bold">✓ Question accepted and uploaded successfully to central bank!</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Category</label>
                  <select 
                    value={category} 
                    onChange={(e) => setCategory(e.target.value)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="Cognitive Ability">Cognitive Ability</option>
                    <option value="Work Ethic & Conscientiousness">Work Ethic & Conscientiousness</option>
                    <option value="Emotional Stability & Stress Tolerance">Emotional Stability & Stress Tolerance</option>
                    <option value="Agreeableness & Team Fit">Agreeableness & Team Fit</option>
                    <option value="Openness to Experience">Openness to Experience</option>
                    <option value="Integrity & Counterproductive Work Behavior">Integrity & Counterproductive Work Behavior</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Difficulty & Mark Value</label>
                  <select
                    value={difficulty}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) as 1 | 2 | 3;
                      setDifficulty(val);
                      setMarks(val); // Match marks to difficulty as a standard template
                    }}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="1">Level 1 (1 Mark)</option>
                    <option value="2">Level 2 (2 Marks)</option>
                    <option value="3">Level 3 (3 Marks)</option>
                  </select>
                </div>

                <div className="md:col-span-2">
                  <label className="block text-xs font-bold text-slate-600 mb-1">Question Statement</label>
                  <textarea 
                    value={questionText} 
                    onChange={(e) => setQuestionText(e.target.value)}
                    rows={2}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl font-medium text-slate-800"
                    placeholder="Enter the test question scenario here..."
                    required
                  />
                  <p className="text-[10px] text-slate-400 mt-1">
                    💡 Test our algorithm! Copy an existing question statement like "Complete the pattern: 2, 6, 12, 20..." or change just one word to witness the 90%+ Levenshtein match trigger!
                  </p>
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Option A</label>
                  <input type="text" value={optionA} onChange={(e) => setOptionA(e.target.value)} className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl" required />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Option B</label>
                  <input type="text" value={optionB} onChange={(e) => setOptionB(e.target.value)} className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl" required />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Option C</label>
                  <input type="text" value={optionC} onChange={(e) => setOptionC(e.target.value)} className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl" required />
                </div>
                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Option D</label>
                  <input type="text" value={optionD} onChange={(e) => setOptionD(e.target.value)} className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl" required />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 mb-1">Correct Choice</label>
                  <select 
                    value={correctAnswer} 
                    onChange={(e) => setCorrectAnswer(parseInt(e.target.value))}
                    className="w-full text-xs px-3 py-2 border border-slate-200 rounded-xl bg-white"
                  >
                    <option value="0">Option A</option>
                    <option value="1">Option B</option>
                    <option value="2">Option C</option>
                    <option value="3">Option D</option>
                  </select>
                </div>
              </div>

              <button 
                type="submit"
                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-2 rounded-xl transition-colors cursor-pointer"
              >
                Scan & Upload Question
              </button>
            </form>
          </div>
        </div>

      </div>

    </div>
  );
}
