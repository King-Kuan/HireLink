import React, { useState, useEffect, useRef } from 'react';
import FormattedQuestionText from './FormattedQuestionText';
import { 
  collection, 
  getDocs, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc,
  query, 
  where 
} from 'firebase/firestore';
import { db } from '../firebase';
import { Job, Exam, ExamQuestion } from '../types';
import { 
  FileText, 
  Plus, 
  Trash2, 
  Check, 
  Sparkles, 
  AlertTriangle, 
  Clock, 
  HelpCircle,
  GraduationCap,
  Save,
  BookOpen,
  Send,
  Atom,
  Binary,
  FlaskConical,
  Dna,
  Languages,
  XCircle,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';

export default function ExaminerPanel() {
  const [jobs, setJobs] = useState<Job[]>([]);
  const [selectedJob, setSelectedJob] = useState<Job | null>(null);
  const [exam, setExam] = useState<Exam | null>(null);
  
  // Question Form States
  const [questionText, setQuestionText] = useState('');
  const [option1, setOption1] = useState('');
  const [option2, setOption2] = useState('');
  const [option3, setOption3] = useState('');
  const [option4, setOption4] = useState('');
  const [correctOption, setCorrectOption] = useState<number>(0);
  const [marks, setMarks] = useState<number>(5);
  const [subjectCategory, setSubjectCategory] = useState<'Physics' | 'Mathematics' | 'Chemistry' | 'Biology' | 'Language' | 'General'>('General');

  // Toolbar & Symbol Palette States
  const [activeSymbolTab, setActiveSymbolTab] = useState<'math' | 'physics' | 'chemistry' | 'biology' | 'language'>('language');
  const [targetField, setTargetField] = useState<'question' | 'opt1' | 'opt2' | 'opt3' | 'opt4'>('question');
  const [showToolbarGuide, setShowToolbarGuide] = useState<boolean>(true);

  // Field Refs for Cursor & Selection Management
  const questionRef = useRef<HTMLTextAreaElement | null>(null);
  const opt1Ref = useRef<HTMLInputElement | null>(null);
  const opt2Ref = useRef<HTMLInputElement | null>(null);
  const opt3Ref = useRef<HTMLInputElement | null>(null);
  const opt4Ref = useRef<HTMLInputElement | null>(null);

  // Exam Schedule Closing States
  const [examEndDate, setExamEndDate] = useState('');
  const [examEndTime, setExamEndTime] = useState('');

  const [loading, setLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  const storedUserStr = localStorage.getItem('hirelink_user');
  const loggedInUser = storedUserStr ? JSON.parse(storedUserStr) : null;

  // 1. Fetch jobs assigned to this examiner
  useEffect(() => {
    const fetchAssignedJobs = async () => {
      if (!loggedInUser) return;
      setLoading(true);
      try {
        const companiesSnap = await getDocs(collection(db, 'companies'));
        const assigned: Job[] = [];
        
        for (const compDoc of companiesSnap.docs) {
          const compData = compDoc.data();
          if (compData.status === 'disabled' || compData.status === 'cancelled' || compData.billingStatus === 'Cancelled') {
            continue;
          }
          const jobsSnap = await getDocs(collection(db, 'companies', compDoc.id, 'jobs'));
          jobsSnap.docs.forEach(jDoc => {
            const jData = jDoc.data() as Job;
            jData.id = jDoc.id;
            jData.companyId = compDoc.id;
            
            // Check if this examiner is assigned by email or ID
            if (
              jData.examinerEmail?.trim().toLowerCase() === loggedInUser.email?.trim().toLowerCase() ||
              jData.examinerId === loggedInUser.uid
            ) {
              assigned.push(jData);
            }
          });
        }
        setJobs(assigned);
      } catch (err) {
        console.error("Error fetching examiner jobs:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchAssignedJobs();
  }, [loggedInUser?.email, loggedInUser?.uid]);

  // 2. Fetch exam questions when a job is selected
  const handleSelectJob = async (job: Job) => {
    setSelectedJob(job);
    setExamEndDate(job.proposedExamEndDate || job.examEndDate || '');
    setExamEndTime(job.proposedExamEndTime || job.examEndTime || '');
    setMessage(null);
    setLoading(true);
    try {
      const examRef = doc(db, 'exams', `exam_${job.id}`);
      const examSnap = await getDoc(examRef);
      
      if (examSnap.exists()) {
        setExam(examSnap.data() as Exam);
      } else {
        // Initialize empty exam
        const newExam: Exam = {
          id: `exam_${job.id}`,
          jobId: job.id,
          questions: [],
          createdAt: new Date().toISOString(),
          createdBy: loggedInUser?.uid || 'examiner',
          status: 'draft'
        };
        setExam(newExam);
      }
    } catch (err) {
      console.error("Error fetching exam:", err);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveExamSchedule = async () => {
    if (!selectedJob) return;
    setActionLoading(true);
    setMessage(null);
    try {
      const jobRef = doc(db, 'companies', selectedJob.companyId, 'jobs', selectedJob.id);
      await updateDoc(jobRef, {
        proposedExamEndDate: examEndDate.trim() || null,
        proposedExamEndTime: examEndTime.trim() || null,
        examScheduleConfirmed: false
      });
      setSelectedJob(prev => prev ? { 
        ...prev, 
        proposedExamEndDate: examEndDate.trim(), 
        proposedExamEndTime: examEndTime.trim(),
        examScheduleConfirmed: false 
      } : null);
      setMessage({ type: 'success', text: 'Exam closing schedule proposal successfully submitted for Recruiter approval!' });
    } catch (err) {
      console.error("Error saving exam schedule:", err);
      setMessage({ type: 'error', text: 'Failed to submit exam closing schedule proposal.' });
    } finally {
      setActionLoading(false);
    }
  };

  // Helper to insert symbol or format tag into active target field with cursor selection wrapping
  const handleInsertSymbol = (symbol: string) => {
    let targetRef: HTMLTextAreaElement | HTMLInputElement | null = null;
    let text = '';
    let setText: (val: string) => void = () => {};

    if (targetField === 'question') {
      targetRef = questionRef.current;
      text = questionText;
      setText = setQuestionText;
    } else if (targetField === 'opt1') {
      targetRef = opt1Ref.current;
      text = option1;
      setText = setOption1;
    } else if (targetField === 'opt2') {
      targetRef = opt2Ref.current;
      text = option2;
      setText = setOption2;
    } else if (targetField === 'opt3') {
      targetRef = opt3Ref.current;
      text = option3;
      setText = setOption3;
    } else if (targetField === 'opt4') {
      targetRef = opt4Ref.current;
      text = option4;
      setText = setOption4;
    }

    if (targetRef) {
      const start = targetRef.selectionStart ?? text.length;
      const end = targetRef.selectionEnd ?? text.length;
      const selectedText = text.substring(start, end);

      let newInserted = symbol;
      if (symbol === '**Bold**') {
        newInserted = selectedText ? `**${selectedText}**` : '**bold text**';
      } else if (symbol === '*Italic*') {
        newInserted = selectedText ? `*${selectedText}*` : '*italic text*';
      } else if (symbol === '<u>Underline</u>') {
        newInserted = selectedText ? `<u>${selectedText}</u>` : '<u>underlined text</u>';
      } else if (symbol === '<mark>Highlight</mark>') {
        newInserted = selectedText ? `<mark>${selectedText}</mark>` : '<mark>highlighted text</mark>';
      } else if (symbol === '[Passage]') {
        newInserted = selectedText ? `\n[Passage]: ${selectedText}\n` : '\n[Passage]: Type reading passage text here...\n';
      } else if (symbol === '“Quote”') {
        newInserted = selectedText ? `“${selectedText}”` : '“quoted text”';
      } else if (symbol === '— Dash') {
        newInserted = '—';
      }

      const newText = text.substring(0, start) + newInserted + text.substring(end);
      setText(newText);

      setTimeout(() => {
        if (targetRef) {
          targetRef.focus();
          const newCursorPos = start + newInserted.length;
          targetRef.setSelectionRange(newCursorPos, newCursorPos);
        }
      }, 10);
    } else {
      setText(text + symbol);
    }
  };

  // 3. Add a new question to active exam state
  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exam || !selectedJob) return;

    if (exam.status === 'submitted_for_review' || exam.status === 'approved') {
      setMessage({ type: 'error', text: 'Exam suite is locked for review/approved state. Modifications are disabled until reviewer feedback is given.' });
      return;
    }

    if (!questionText.trim() || !option1.trim() || !option2.trim()) {
      setMessage({ type: 'error', text: 'Questions must have a statement and at least two options.' });
      return;
    }

    const options = [option1.trim(), option2.trim()];
    if (option3.trim()) options.push(option3.trim());
    if (option4.trim()) options.push(option4.trim());

    if (correctOption >= options.length) {
      setMessage({ type: 'error', text: 'Selected correct answer index is invalid for the provided options.' });
      return;
    }

    setActionLoading(true);
    setMessage(null);

    const newQuestion: ExamQuestion = {
      id: `q_${Date.now()}`,
      question: questionText.trim(),
      options,
      correctAnswer: correctOption,
      marks: Number(marks) || 5,
      subjectCategory
    };

    const updatedExam: Exam = {
      ...exam,
      questions: [...exam.questions, newQuestion],
      status: 'draft'
    };

    try {
      await setDoc(doc(db, 'exams', exam.id), updatedExam);
      setExam(updatedExam);
      
      // Clear form
      setQuestionText('');
      setOption1('');
      setOption2('');
      setOption3('');
      setOption4('');
      setCorrectOption(0);
      setMarks(5);
      setMessage({ type: 'success', text: 'Question added and saved successfully!' });
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Failed to save question. Please try again.' });
    } finally {
      setActionLoading(false);
    }
  };

  // 4. Delete a question from active exam
  const handleDeleteQuestion = async (qId: string) => {
    if (!exam) return;

    if (exam.status === 'submitted_for_review' || exam.status === 'approved') {
      setMessage({ type: 'error', text: 'Exam suite is locked while under review or approved. Questions cannot be removed.' });
      return;
    }

    setActionLoading(true);
    setMessage(null);

    const updatedQuestions = exam.questions.filter(q => q.id !== qId);
    const updatedExam: Exam = {
      ...exam,
      questions: updatedQuestions,
      status: 'draft'
    };

    try {
      await setDoc(doc(db, 'exams', exam.id), updatedExam);
      setExam(updatedExam);
      setMessage({ type: 'success', text: 'Question removed successfully!' });
    } catch (err) {
      console.error(err);
      setMessage({ type: 'error', text: 'Failed to remove question.' });
    } finally {
      setActionLoading(false);
    }
  };

  // 5. Submit Exam Suite for Dual Review & Approval (Recruiter & Director)
  const handleSubmitExamForReview = async () => {
    if (!exam || !selectedJob) return;

    if (exam.status === 'submitted_for_review') {
      setMessage({ type: 'info', text: 'Exam suite is already submitted and currently under review by Recruiter and Director.' });
      return;
    }

    if (exam.status === 'approved') {
      setMessage({ type: 'info', text: 'Exam suite is already fully approved by Recruiter and Director.' });
      return;
    }

    if (exam.questions.length === 0) {
      setMessage({ type: 'error', text: 'Cannot submit an empty exam. Please add at least 1 question first.' });
      return;
    }

    setActionLoading(true);
    setMessage(null);

    const updatedExam: Exam = {
      ...exam,
      status: 'submitted_for_review',
      submittedAt: new Date().toISOString(),
      submittedBy: loggedInUser?.email || loggedInUser?.uid || 'examiner',
      recruiterApproved: false,
      directorApproved: false,
      recruiterRejectionReason: '',
      directorRejectionReason: ''
    };

    try {
      await setDoc(doc(db, 'exams', exam.id), updatedExam);
      setExam(updatedExam);
      setMessage({ 
        type: 'success', 
        text: 'Exam suite successfully submitted for Dual Approval! Both the Recruiter and Director will review it.' 
      });
    } catch (err) {
      console.error("Error submitting exam for review:", err);
      setMessage({ type: 'error', text: 'Failed to submit exam suite for approval. Please try again.' });
    } finally {
      setActionLoading(false);
    }
  };

  // Palette Symbol Sets
  const symbolSets = {
    math: ['π', '√x', '∫', '∑', 'α', 'β', 'θ', '∞', '±', '≤', '≥', '≠', '≈', '×', '÷', 'Δ', '∂', 'f(x)', 'x²', 'x₁', '½', '¼', '¾', '∈', '∉', '∩', '∪', '⊂', 'θ°', 'lim'],
    physics: ['ΔE = mc²', 'v = v₀ + at', 'F = ma', 'λ', 'Ω', 'µ', 'ρ', 'τ', 'ε', 'm/s²', 'N', 'J', 'W', 'Pa', 'Hz', 'v⃗', 'a⃗', 'p⃗', 'γ', 'E = hf', 'P = IV'],
    chemistry: ['H₂O', 'CO₂', 'Fe³⁺', 'SO₄²⁻', 'CH₄', '→', '⇌', '↑', '↓', 'ΔH', 'pH', 'mol/L', '(aq)', '(g)', '(s)', '(l)', 'O₂', 'N₂', 'NaCl', 'C₆H₁₂O₆'],
    biology: ['DNA', 'RNA', 'ATP', 'NADPH', '♂', '♀', 'A-T', 'G-C', 'F₁', 'F₂', 'p² + 2pq + q²', 'Homo sapiens', 'E. coli', 'Mitosis', 'Meiosis', 'Chloroplast'],
    language: [
      '**Bold**', '*Italic*', '<u>Underline</u>', '<mark>Highlight</mark>', '[Passage]', '“Quote”', '— Dash',
      'é', 'è', 'ê', 'ë', 'à', 'â', 'ç', 'ñ', 'Ñ', 'ä', 'ö', 'ü', 'ß', '¿', '¡', '«', '»', 'ô', 'î', 'ù', 'œ', 'æ'
    ]
  };

  if (!loggedInUser) {
    return (
      <div className="p-8 bg-rose-500/10 border border-rose-500/20 rounded-2xl text-center space-y-4" id="examiner_panel_unauth">
        <AlertTriangle className="h-12 w-12 text-rose-500 mx-auto animate-bounce" />
        <h3 className="text-lg font-black text-rose-400">Examiner Authentication Required</h3>
        <p className="text-xs text-slate-400 max-w-md mx-auto">
          Please sign in with your authorized Examiner credentials to proceed.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6" id="examiner_panel_root">
      
      {/* LOADING OVERLAY */}
      {(loading || actionLoading) && (
        <div className="fixed inset-0 bg-slate-950/40 backdrop-blur-sm z-50 flex flex-col items-center justify-center space-y-4">
          <div className="h-12 w-12 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-bold text-white uppercase tracking-wider font-mono">
            {loading ? "Loading assigned vacancies... Please wait..." : "Saving exam criteria & status... Please wait..."}
          </p>
        </div>
      )}

      {/* Main Title Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Side: Jobs List */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-150 dark:border-slate-800 p-5 shadow-sm space-y-4">
            <div>
              <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                <BookOpen className="h-5 w-5 text-indigo-600" />
                Assigned Vacancies
              </h3>
              <p className="text-[11px] text-slate-400 mt-1">Select an active vacancy to design proctored exam questions.</p>
            </div>

            {jobs.length === 0 ? (
              <div className="text-center py-8">
                <FileText className="h-8 w-8 text-slate-300 mx-auto mb-2" />
                <p className="text-xs text-slate-500 italic">No vacancies assigned to your profile yet.</p>
              </div>
            ) : (
              <div className="space-y-2.5">
                {jobs.map((job) => {
                  const isActive = selectedJob?.id === job.id;
                  return (
                    <button
                      key={job.id}
                      onClick={() => handleSelectJob(job)}
                      className={`w-full text-left p-4 rounded-xl border transition-all flex flex-col gap-1 cursor-pointer ${
                        isActive 
                          ? 'bg-indigo-50/50 dark:bg-indigo-950/20 border-indigo-500 ring-1 ring-indigo-400' 
                          : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-850 hover:bg-slate-100 dark:hover:bg-slate-800'
                      }`}
                    >
                      <div className="flex justify-between items-center w-full">
                        <span className="text-[10px] uppercase font-bold text-indigo-500 dark:text-indigo-400 font-mono">
                          {job.companyName}
                        </span>
                        <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-indigo-50/85 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300">
                          {job.employmentType || 'Under-Contract'}
                        </span>
                      </div>
                      <h4 className="text-xs font-extrabold text-slate-800 dark:text-slate-100 truncate">{job.title}</h4>
                      <p className="text-[10px] text-slate-400 mt-1">Requires: {job.requiredCertificate}</p>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        {/* Right Side: Questions Editor */}
        <div className="lg:col-span-8">
          {selectedJob && exam ? (
            <div className="space-y-6">
              
              {/* Header Info Banner */}
              <div className="bg-indigo-900/10 border border-indigo-500/20 rounded-2xl p-5 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div className="space-y-1">
                  <h3 className="text-sm font-extrabold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider">
                    {selectedJob.title} - Job Exam Suite
                  </h3>
                  <p className="text-xs text-slate-500">
                    Pass criteria: <span className="font-bold text-slate-700 dark:text-slate-300">{selectedJob.examPassScore}%</span> • Duration: <span className="font-bold text-slate-700 dark:text-slate-300">{selectedJob.examDurationMinutes} Mins</span>
                  </p>
                </div>
                <div className="bg-indigo-500/10 text-indigo-600 dark:text-indigo-400 border border-indigo-500/20 px-3.5 py-1.5 rounded-xl font-mono text-xs font-bold shrink-0">
                  Total Questions: {exam.questions.length}
                </div>
              </div>

              {/* Status Message */}
              {message && (
                <div className={`p-4 border rounded-xl text-xs flex items-center gap-2 ${
                  message.type === 'success' 
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-950/20 dark:text-emerald-400' 
                    : 'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-950/20 dark:text-rose-400'
                }`}>
                  {message.type === 'success' ? <Check className="h-4.5 w-4.5 shrink-0" /> : <AlertTriangle className="h-4.5 w-4.5 shrink-0" />}
                  <span>{message.text}</span>
                </div>
              )}

              {/* DUAL REVIEW & APPROVAL STATUS CARD */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 space-y-4 shadow-sm">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <div>
                    <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                      <Send className="h-4.5 w-4.5 text-indigo-600" />
                      Exam Eligibility & Dual Approval Workflow
                    </h3>
                    <p className="text-[11px] text-slate-400 mt-0.5">
                      Attending codes can only be generated after the exam is confirmed as eligible by BOTH the Recruiter AND Director.
                    </p>
                  </div>

                  {/* Submission Button */}
                  <button
                    onClick={handleSubmitExamForReview}
                    disabled={actionLoading || exam.questions.length === 0 || exam.status === 'submitted_for_review' || exam.status === 'approved'}
                    className={`font-extrabold text-xs px-4 py-2.5 rounded-xl transition-all shadow-sm flex items-center gap-2 shrink-0 ${
                      exam.status === 'submitted_for_review' || exam.status === 'approved'
                        ? 'bg-slate-200 text-slate-500 cursor-not-allowed dark:bg-slate-800 dark:text-slate-400'
                        : 'bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer shadow-md'
                    }`}
                  >
                    <Send className="h-4 w-4" />
                    <span>
                      {exam.status === 'submitted_for_review' 
                        ? 'Submitted & Pending Review ⏳' 
                        : exam.status === 'approved' 
                        ? 'Exam Suite Dual Approved ✓' 
                        : exam.status === 'rejected'
                        ? 'Resubmit Exam Suite for Review 🚀'
                        : 'Submit Exam Suite for Approval'}
                    </span>
                  </button>
                </div>

                {/* Status Badges & Details */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  
                  {/* Recruiter Review Status */}
                  <div className={`p-4 rounded-xl border flex flex-col justify-between space-y-2 ${
                    exam.recruiterApproved 
                      ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 text-emerald-900 dark:text-emerald-300' 
                      : exam.recruiterRejectionReason 
                      ? 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 text-rose-900 dark:text-rose-300' 
                      : 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 text-amber-900 dark:text-amber-300'
                  }`}>
                    <div className="flex justify-between items-center">
                      <span className="font-extrabold text-[11px] uppercase tracking-wider">1. Recruiter Approval</span>
                      {exam.recruiterApproved ? (
                        <span className="bg-emerald-600 text-white font-bold text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Approved
                        </span>
                      ) : exam.recruiterRejectionReason ? (
                        <span className="bg-rose-600 text-white font-bold text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1">
                          <XCircle className="h-3 w-3" /> Rejected
                        </span>
                      ) : (
                        <span className="bg-amber-500 text-white font-bold text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1">
                          <Clock className="h-3 w-3" /> Pending
                        </span>
                      )}
                    </div>
                    {exam.recruiterApprovalComment && (
                      <div className="bg-white/80 dark:bg-slate-900/80 p-2.5 rounded-lg border border-emerald-200 text-[11px] space-y-0.5 mt-1">
                        <strong className="text-emerald-700 block font-bold">Recruiter Approval Note:</strong>
                        <p className="italic text-slate-700 dark:text-slate-300">"{exam.recruiterApprovalComment}"</p>
                      </div>
                    )}
                    {exam.recruiterRejectionReason && (
                      <div className="bg-white/80 dark:bg-slate-900/80 p-2.5 rounded-lg border border-rose-200 text-[11px] space-y-0.5 mt-1">
                        <strong className="text-rose-700 block font-bold">Recruiter Rejection Feedback:</strong>
                        <p className="italic text-slate-700 dark:text-slate-300">"{exam.recruiterRejectionReason}"</p>
                      </div>
                    )}
                  </div>

                  {/* Director Review Status */}
                  <div className={`p-4 rounded-xl border flex flex-col justify-between space-y-2 ${
                    exam.directorApproved 
                      ? 'bg-emerald-50/60 dark:bg-emerald-950/20 border-emerald-200 text-emerald-900 dark:text-emerald-300' 
                      : exam.directorRejectionReason 
                      ? 'bg-rose-50/60 dark:bg-rose-950/20 border-rose-200 text-rose-900 dark:text-rose-300' 
                      : 'bg-amber-50/60 dark:bg-amber-950/20 border-amber-200 text-amber-900 dark:text-amber-300'
                  }`}>
                    <div className="flex justify-between items-center">
                      <span className="font-extrabold text-[11px] uppercase tracking-wider">2. Director Approval</span>
                      {exam.directorApproved ? (
                        <span className="bg-emerald-600 text-white font-bold text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1">
                          <CheckCircle2 className="h-3 w-3" /> Approved
                        </span>
                      ) : exam.directorRejectionReason ? (
                        <span className="bg-rose-600 text-white font-bold text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1">
                          <XCircle className="h-3 w-3" /> Rejected
                        </span>
                      ) : (
                        <span className="bg-amber-500 text-white font-bold text-[10px] px-2 py-0.5 rounded-full flex items-center gap-1">
                          <Clock className="h-3 w-3" /> Pending
                        </span>
                      )}
                    </div>
                    {exam.directorApprovalComment && (
                      <div className="bg-white/80 dark:bg-slate-900/80 p-2.5 rounded-lg border border-emerald-200 text-[11px] space-y-0.5 mt-1">
                        <strong className="text-emerald-700 block font-bold">Director Approval Note:</strong>
                        <p className="italic text-slate-700 dark:text-slate-300">"{exam.directorApprovalComment}"</p>
                      </div>
                    )}
                    {exam.directorRejectionReason && (
                      <div className="bg-white/80 dark:bg-slate-900/80 p-2.5 rounded-lg border border-rose-200 text-[11px] space-y-0.5 mt-1">
                        <strong className="text-rose-700 block font-bold">Director Rejection Feedback:</strong>
                        <p className="italic text-slate-700 dark:text-slate-300">"{exam.directorRejectionReason}"</p>
                      </div>
                    )}
                  </div>

                </div>

                {/* Global Status Banner */}
                <div className={`p-3 rounded-xl border text-xs font-bold flex items-center gap-2 ${
                  exam.recruiterApproved && exam.directorApproved
                    ? 'bg-emerald-100 text-emerald-800 border-emerald-300'
                    : (exam.recruiterRejectionReason || exam.directorRejectionReason)
                    ? 'bg-rose-100 text-rose-800 border-rose-300'
                    : exam.status === 'submitted_for_review'
                    ? 'bg-blue-100 text-blue-800 border-blue-300'
                    : 'bg-slate-100 text-slate-700 border-slate-300'
                }`}>
                  {exam.recruiterApproved && exam.directorApproved ? (
                    <>
                      <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                      <span>Exam fully approved by both Recruiter and Director. Attending code generation is unlocked.</span>
                    </>
                  ) : (exam.recruiterRejectionReason || exam.directorRejectionReason) ? (
                    <>
                      <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                      <span>Exam was rejected. Please review the reasons above, modify/re-set the questions, and resubmit for review.</span>
                    </>
                  ) : exam.status === 'submitted_for_review' ? (
                    <>
                      <Clock className="h-4 w-4 text-blue-600 shrink-0" />
                      <span>Exam submitted for review. Waiting for both Recruiter and Director to approve.</span>
                    </>
                  ) : (
                    <>
                      <AlertTriangle className="h-4 w-4 text-slate-500 shrink-0" />
                      <span>Draft status. Add all required questions and click "Submit Exam Suite for Approval".</span>
                    </>
                  )}
                </div>

              </div>

              {/* Exam Availability & Schedule Card */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-150 dark:border-slate-800 p-6 space-y-4">
                <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <Clock className="h-4.5 w-4.5 text-indigo-600" />
                  <span>Set Exam Closing Schedule & Deadline</span>
                </h3>
                <p className="text-[11px] text-slate-400">
                  Configure the exact date and time when the exam will automatically close. Once this limit has been reached, no candidate will be allowed to start or attend the exam.
                </p>

                {selectedJob && (
                  <div className="text-[11px] p-3 rounded-xl bg-slate-50 dark:bg-slate-950/40 border border-slate-150 dark:border-slate-850 space-y-1.5">
                    <div>
                      <span className="font-bold text-slate-700 dark:text-slate-300">Live Status:</span>{' '}
                      {selectedJob.examEndDate ? (
                        <span className="text-emerald-600 dark:text-emerald-400 font-extrabold bg-emerald-50 dark:bg-emerald-950/20 px-2 py-0.5 rounded">
                          ✓ Active closing scheduled for {selectedJob.examEndDate} at {selectedJob.examEndTime || '23:59'}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic">No live closing schedule set yet.</span>
                      )}
                    </div>
                    {selectedJob.proposedExamEndDate && !selectedJob.examScheduleConfirmed && (
                      <div className="mt-1 p-2 rounded-lg bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/30 text-amber-800 dark:text-amber-400 font-bold">
                        ⏳ Proposal pending confirmation: {selectedJob.proposedExamEndDate} at {selectedJob.proposedExamEndTime || '23:59'}
                      </div>
                    )}
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                  <div className="space-y-1">
                    <label className="block font-bold text-slate-600 dark:text-slate-400">Exam Closing Date</label>
                    <input
                      type="date"
                      value={examEndDate}
                      onChange={(e) => setExamEndDate(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl p-2.5 text-xs focus:outline-none"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="block font-bold text-slate-600 dark:text-slate-400">Exam Closing Time</label>
                    <input
                      type="time"
                      value={examEndTime}
                      onChange={(e) => setExamEndTime(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl p-2.5 text-xs focus:outline-none"
                    />
                  </div>
                </div>

                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={handleSaveExamSchedule}
                    className="bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 cursor-pointer shadow-sm transition-all"
                  >
                    <Save className="h-3.5 w-3.5" />
                    <span>Save Availability Schedule</span>
                  </button>
                </div>
              </div>

              {/* EXPLAINER GUIDE BANNER FOR TOOLBAR & CHARACTERS */}
              <div className="bg-indigo-950/90 text-indigo-100 rounded-2xl border border-indigo-800/80 p-4 space-y-2.5 shadow-lg">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 font-bold text-xs text-indigo-300">
                    <HelpCircle className="h-4.5 w-4.5 text-indigo-400 shrink-0" />
                    <span className="text-sm font-extrabold text-white">How to Use Language & Formula Characters</span>
                  </div>
                  <button 
                    type="button"
                    onClick={() => setShowToolbarGuide(!showToolbarGuide)}
                    className="text-[11px] font-bold text-indigo-300 hover:text-white underline cursor-pointer"
                  >
                    {showToolbarGuide ? 'Hide Guide ▲' : 'Show Guide ▼'}
                  </button>
                </div>

                {showToolbarGuide && (
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2 text-[11px] text-indigo-200/90 border-t border-indigo-800/60 font-sans">
                    <div className="bg-indigo-900/60 p-3 rounded-xl border border-indigo-800 space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-white uppercase text-[10px] tracking-wider text-indigo-300">
                        <span className="h-4 w-4 bg-indigo-600 text-white rounded-full flex items-center justify-center text-[9px]">1</span>
                        <span>Set Target Input</span>
                      </div>
                      <p className="text-slate-300 leading-relaxed">
                        Select <strong>Insert Into</strong> (Question Statement or Options A-D) or click directly inside any text field to set your active cursor.
                      </p>
                    </div>
                    <div className="bg-indigo-900/60 p-3 rounded-xl border border-indigo-800 space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-white uppercase text-[10px] tracking-wider text-indigo-300">
                        <span className="h-4 w-4 bg-indigo-600 text-white rounded-full flex items-center justify-center text-[9px]">2</span>
                        <span>Highlight & Format</span>
                      </div>
                      <p className="text-slate-300 leading-relaxed">
                        Highlight text and click <strong>Bold</strong>, <em>Italic</em>, <u>Underline</u>, or <mark>Highlight</mark> to format, or click language accents (<code>é</code>, <code>ñ</code>, <code>ç</code>, <code>¿</code>) to insert at cursor.
                      </p>
                    </div>
                    <div className="bg-indigo-900/60 p-3 rounded-xl border border-indigo-800 space-y-1">
                      <div className="flex items-center gap-1.5 font-bold text-white uppercase text-[10px] tracking-wider text-indigo-300">
                        <span className="h-4 w-4 bg-indigo-600 text-white rounded-full flex items-center justify-center text-[9px]">3</span>
                        <span>Live Formatted Effects</span>
                      </div>
                      <p className="text-slate-300 leading-relaxed">
                        Formatting tags, passages, and special characters render with real visual effects in the <strong>Live Question Preview</strong> below and on candidate exam screens.
                      </p>
                    </div>
                  </div>
                )}
              </div>

              {/* UNIVERSAL MULTI-DISCIPLINARY QUESTION SETTING TOOLBAR */}
              <div className="bg-slate-900 text-white rounded-2xl border border-slate-800 p-5 space-y-4 shadow-xl">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <Sparkles className="h-5 w-5 text-indigo-400" />
                    <div>
                      <h3 className="text-sm font-extrabold text-white">Universal Scientific & Language Exam Toolbar</h3>
                      <p className="text-[10px] text-slate-400">Insert special signs, formulas, accents, and formatting for Physics, Math, Chemistry, Biology, and Languages.</p>
                    </div>
                  </div>

                  {/* Target Field Selector */}
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-slate-400 font-bold uppercase">Insert Into:</span>
                    <select
                      value={targetField}
                      onChange={(e) => setTargetField(e.target.value as any)}
                      className="bg-slate-800 text-indigo-300 border border-slate-700 text-xs rounded-xl px-2.5 py-1 font-bold cursor-pointer focus:outline-none"
                    >
                      <option value="question">Question Statement</option>
                      <option value="opt1">Option A</option>
                      <option value="opt2">Option B</option>
                      <option value="opt3">Option C</option>
                      <option value="opt4">Option D</option>
                    </select>
                  </div>
                </div>

                {/* Discipline Category Tabs */}
                <div className="flex flex-wrap gap-1.5 border-b border-slate-800 pb-2">
                  {[
                    { id: 'language', label: 'Languages & Formatting', icon: <Languages className="h-3.5 w-3.5" /> },
                    { id: 'math', label: 'Mathematics', icon: <Binary className="h-3.5 w-3.5" /> },
                    { id: 'physics', label: 'Physics', icon: <Atom className="h-3.5 w-3.5" /> },
                    { id: 'chemistry', label: 'Chemistry', icon: <FlaskConical className="h-3.5 w-3.5" /> },
                    { id: 'biology', label: 'Biology', icon: <Dna className="h-3.5 w-3.5" /> }
                  ].map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setActiveSymbolTab(tab.id as any)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
                        activeSymbolTab === tab.id 
                          ? 'bg-indigo-600 text-white shadow-md' 
                          : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                      }`}
                    >
                      {tab.icon}
                      <span>{tab.label}</span>
                    </button>
                  ))}
                </div>

                {/* Symbol / Formula Chips Grid */}
                <div className="flex flex-wrap gap-2 max-h-36 overflow-y-auto pr-1 scrollbar-thin">
                  {symbolSets[activeSymbolTab].map((sym, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => handleInsertSymbol(sym)}
                      className="bg-slate-800 hover:bg-indigo-600 text-slate-100 hover:text-white border border-slate-700 hover:border-indigo-500 px-2.5 py-1 rounded-lg text-xs font-mono font-bold transition-all cursor-pointer shadow-sm active:scale-95"
                      title={`Click to insert "${sym}" into ${targetField}`}
                    >
                      {sym}
                    </button>
                  ))}
                </div>
              </div>

              {/* Add Question Card */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-150 dark:border-slate-800 p-6 space-y-4 shadow-sm">
                <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                  <span className="flex items-center gap-1.5">
                    <Plus className="h-4.5 w-4.5 text-indigo-600" />
                    Create Question Sheet
                  </span>
                  <span className="text-[11px] text-slate-400 font-normal">
                    Insert symbols and formatting using the toolbar above
                  </span>
                </h3>

                <form onSubmit={handleAddQuestion} className="space-y-4 text-xs text-slate-700 dark:text-slate-300">
                  
                  {/* Subject Category Selector */}
                  <div className="space-y-1">
                    <label className="block font-bold text-slate-600 dark:text-slate-400">Question Discipline / Category</label>
                    <select
                      value={subjectCategory}
                      onChange={(e) => setSubjectCategory(e.target.value as any)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl p-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-bold"
                    >
                      <option value="General">General / Cognitive Logic</option>
                      <option value="Language">Language & Comprehension (Grammar, Passages, Vocabulary)</option>
                      <option value="Physics">Physics (Mechanics, Electricity, Thermodynamics)</option>
                      <option value="Mathematics">Mathematics (Calculus, Algebra, Geometry, Statistics)</option>
                      <option value="Chemistry">Chemistry (Organic, Inorganic, Stoichiometry)</option>
                      <option value="Biology">Biology (Genetics, Microbiology, Anatomy)</option>
                    </select>
                  </div>

                  {/* Question Statement */}
                  <div className="space-y-1">
                    <div className="flex justify-between items-center">
                      <label className="block font-bold text-slate-600 dark:text-slate-400">Question Statement</label>
                      <span className="text-[10px] text-indigo-600 font-mono">Target: Question</span>
                    </div>
                    <textarea
                      ref={questionRef}
                      value={questionText}
                      onChange={(e) => setQuestionText(e.target.value)}
                      onFocus={() => setTargetField('question')}
                      rows={3}
                      placeholder="Enter the technical, scientific or language question here..."
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl p-3 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                      required
                    />
                  </div>

                  {/* Live Formatted Question Preview */}
                  {questionText.trim() && (
                    <div className="p-3.5 bg-indigo-50/50 dark:bg-slate-950 rounded-xl border border-indigo-200 dark:border-indigo-950 space-y-1.5">
                      <div className="flex justify-between items-center text-[10px] font-bold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider">
                        <span className="flex items-center gap-1">
                          <Sparkles className="h-3 w-3" />
                          Live Formatted Question Preview
                        </span>
                        <span className="font-mono text-slate-400 font-normal">Candidate view</span>
                      </div>
                      <div className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200">
                        <FormattedQuestionText text={questionText} />
                      </div>
                    </div>
                  )}

                  {/* Options Stack */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block font-bold text-slate-600 dark:text-slate-400">Option A (Index 0)</label>
                      <input
                        ref={opt1Ref}
                        type="text"
                        value={option1}
                        onChange={(e) => setOption1(e.target.value)}
                        onFocus={() => setTargetField('opt1')}
                        placeholder="Option A statement"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl p-2.5 text-xs focus:outline-none font-mono"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-bold text-slate-600 dark:text-slate-400">Option B (Index 1)</label>
                      <input
                        ref={opt2Ref}
                        type="text"
                        value={option2}
                        onChange={(e) => setOption2(e.target.value)}
                        onFocus={() => setTargetField('opt2')}
                        placeholder="Option B statement"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl p-2.5 text-xs focus:outline-none font-mono"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-bold text-slate-600 dark:text-slate-400">Option C (Index 2 - Optional)</label>
                      <input
                        ref={opt3Ref}
                        type="text"
                        value={option3}
                        onChange={(e) => setOption3(e.target.value)}
                        onFocus={() => setTargetField('opt3')}
                        placeholder="Option C statement"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl p-2.5 text-xs focus:outline-none font-mono"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-bold text-slate-600 dark:text-slate-400">Option D (Index 3 - Optional)</label>
                      <input
                        ref={opt4Ref}
                        type="text"
                        value={option4}
                        onChange={(e) => setOption4(e.target.value)}
                        onFocus={() => setTargetField('opt4')}
                        placeholder="Option D statement"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl p-2.5 text-xs focus:outline-none font-mono"
                      />
                    </div>
                  </div>

                  {/* Correct Option Selector & Marks */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block font-bold text-slate-600 dark:text-slate-400">Which option is correct?</label>
                      <select
                        value={correctOption}
                        onChange={(e) => setCorrectOption(Number(e.target.value))}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl p-2.5 text-xs cursor-pointer focus:outline-none font-bold"
                      >
                        <option value={0}>Option A</option>
                        <option value={1}>Option B</option>
                        {option3 && <option value={2}>Option C</option>}
                        {option4 && <option value={3}>Option D</option>}
                      </select>
                    </div>
                    <div className="space-y-1">
                      <label className="block font-bold text-slate-600 dark:text-slate-400">Award Marks / Points</label>
                      <input
                        type="number"
                        min={1}
                        max={100}
                        value={marks}
                        onChange={(e) => setMarks(Number(e.target.value))}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl p-2.5 text-xs focus:outline-none font-bold"
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-3 px-4 rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer text-xs uppercase tracking-wider"
                  >
                    <Plus className="h-4.5 w-4.5" />
                    <span>Save Question to Pool</span>
                  </button>

                </form>
              </div>

              {/* Existing Questions List */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-150 dark:border-slate-800 p-6 space-y-4 shadow-sm">
                <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-3 flex justify-between items-center">
                  <span>Current Question Pool ({exam.questions.length})</span>
                  <span className="text-[10px] bg-indigo-50 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300 font-mono px-2 py-0.5 rounded">
                    Total Marks: {exam.questions.reduce((sum, q) => sum + (q.marks || 0), 0)}
                  </span>
                </h3>

                {exam.questions.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-4 text-center">No questions created yet for this exam pool.</p>
                ) : (
                  <div className="space-y-4">
                    {exam.questions.map((q, idx) => (
                      <div key={q.id} className="border border-slate-100 dark:border-slate-800 rounded-xl p-4 space-y-3 hover:border-slate-200 dark:hover:border-slate-700 transition-all text-xs">
                        <div className="flex justify-between items-start gap-4">
                          <div className="space-y-1 flex-1">
                            <span className="text-[9px] uppercase font-bold text-indigo-600 bg-indigo-50 dark:bg-indigo-950 px-2 py-0.5 rounded">
                              {q.subjectCategory || 'General'}
                            </span>
                            <div className="flex items-start gap-2 text-slate-800 dark:text-slate-100 mt-1">
                              <span className="font-extrabold font-mono text-xs shrink-0">Q{idx + 1}.</span>
                              <FormattedQuestionText text={q.question} className="flex-1 text-xs" />
                            </div>
                          </div>
                          <span className="font-mono text-indigo-600 dark:text-indigo-400 font-bold bg-indigo-50 dark:bg-indigo-950/35 border border-indigo-100 dark:border-indigo-900 px-2.5 py-0.5 rounded-full shrink-0">
                            {q.marks} Marks
                          </span>
                        </div>

                        {/* Options */}
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pl-2">
                          {q.options.map((opt, oIdx) => {
                            const isCorrect = q.correctAnswer === oIdx;
                            return (
                              <div 
                                key={oIdx} 
                                className={`p-2.5 rounded-xl border flex items-center justify-between ${
                                  isCorrect 
                                    ? 'bg-emerald-50 dark:bg-emerald-950/20 border-emerald-300 text-emerald-800 dark:text-emerald-300' 
                                    : 'bg-slate-50 dark:bg-slate-950 border-slate-150 dark:border-slate-850 text-slate-600 dark:text-slate-400'
                                }`}
                              >
                                <div className="flex items-center gap-1.5">
                                  <span className="font-mono font-bold">{String.fromCharCode(65 + oIdx)}.</span>
                                  <FormattedQuestionText text={opt} className="inline-block" />
                                </div>
                                {isCorrect && <Check className="h-4.5 w-4.5 text-emerald-600 dark:text-emerald-400 shrink-0" />}
                              </div>
                            );
                          })}
                        </div>

                        <div className="flex justify-end pt-2 border-t border-slate-50 dark:border-slate-850">
                          <button
                            onClick={() => handleDeleteQuestion(q.id)}
                            className="text-rose-500 hover:text-rose-600 flex items-center gap-1 font-bold cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                            <span>Remove Question</span>
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

            </div>
          ) : (
            <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-150 dark:border-slate-800 p-12 text-center space-y-4">
              <BookOpen className="h-12 w-12 text-indigo-400 mx-auto" />
              <h3 className="text-base font-black text-slate-800 dark:text-slate-100">Select an Assigned Vacancy</h3>
              <p className="text-xs text-slate-400 max-w-sm mx-auto">
                Once chosen, you will be able to construct specialized question sheets inside the HireLink secure proctor suite.
              </p>
            </div>
          )}
        </div>

      </div>

    </div>
  );
}
