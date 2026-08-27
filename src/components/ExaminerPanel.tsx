import React, { useState, useEffect, useRef } from 'react';
import FormattedQuestionText from './FormattedQuestionText';
import InAppNotificationsBanner from './InAppNotificationsBanner';
import { 
  collection, 
  getDocs, 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc,
  onSnapshot,
  query, 
  where 
} from 'firebase/firestore';
import { db } from '../firebase';
import { Job, Exam, ExamQuestion, GlobalQuestion } from '../types';
import { PSYCHOMETRIC_CATEGORIES, normalizeCategory } from '../utils/categoryUtils';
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
  AlertCircle,
  Loader2
} from 'lucide-react';

const BUILT_IN_PRESET_BANK = [
  // Abstract Reasoning
  { id: 'preset_ar_2_1', category: 'Abstract Reasoning', marks: 2, question: 'Which shape completes the sequence: Circle, Square, Triangle, Circle, Square, ___?', options: ['Hexagon', 'Triangle', 'Rectangle', 'Oval'], correctAnswer: 1 },
  { id: 'preset_ar_3_1', category: 'Abstract Reasoning', marks: 3, question: 'In a 3x3 pattern matrix where each row rotates shapes by 90° clockwise, what orientation will a right-pointing arrow assume in the 3rd cell?', options: ['Upward', 'Downward', 'Left-pointing', 'Right-pointing'], correctAnswer: 1 },
  { id: 'preset_ar_4_1', category: 'Abstract Reasoning', marks: 4, question: 'Identify the odd visual rule: Shape A adds 1 side, Shape B increases shading density by 25%, Shape C rotates 45°, Shape D reverses spatial orientation.', options: ['Rule A & B', 'Rule D', 'Shape C only', 'Rule B & D'], correctAnswer: 1 },

  // Numerical Reasoning
  { id: 'preset_nr_2_1', category: 'Numerical Reasoning', marks: 2, question: 'A company increases quarter-on-quarter revenue from $400,000 to $500,000. What is the percentage increase?', options: ['20%', '25%', '30%', '15%'], correctAnswer: 1 },
  { id: 'preset_nr_3_1', category: 'Numerical Reasoning', marks: 3, question: 'If 6 analysts audit 120 accounts in 4 working days, how many accounts can 9 analysts audit in 6 working days at equal capacity?', options: ['180 accounts', '270 accounts', '240 accounts', '300 accounts'], correctAnswer: 1 },
  { id: 'preset_nr_4_1', category: 'Numerical Reasoning', marks: 4, question: 'Calculate the compound annual growth rate (CAGR) required for an initial fund of $10,000 to double in 2 years.', options: ['41.4%', '50.0%', '25.0%', '33.3%'], correctAnswer: 0 },

  // Verbal Logic
  { id: 'preset_vl_2_1', category: 'Verbal Logic', marks: 2, question: 'Choose the antonym for "EMPIRICAL":', options: ['Theoretical', 'Experimental', 'Factual', 'Practical'], correctAnswer: 0 },
  { id: 'preset_vl_3_1', category: 'Verbal Logic', marks: 3, question: 'Premise 1: All compliance officers undergo security clearance. Premise 2: Sarah is a compliance officer. Which conclusion is valid?', options: ['Sarah has security clearance.', 'Sarah does not need clearance.', 'Clearance is optional for Sarah.', 'No valid conclusion can be drawn.'], correctAnswer: 0 },
  { id: 'preset_vl_4_1', category: 'Verbal Logic', marks: 4, question: '[Passage]: "Operational efficiency improved by 35% after integrating unified audit workflows across multi-regional divisions." What directly caused the performance gain?', options: ['Increasing staff count', 'Integrating unified audit workflows', 'Budget expansion', 'Extending project deadlines'], correctAnswer: 1 },

  // Situational Judgement
  { id: 'preset_sj_2_1', category: 'Situational Judgement', marks: 2, question: 'A team member misses a critical deadline due to conflicting department priorities. What is the most constructive immediate response?', options: ['Escalate to HR immediately', 'Re-align tasks collaboratively and clarify priorities', 'Ignore the delay', 'Re-assign all their responsibilities'], correctAnswer: 1 },
  { id: 'preset_sj_3_1', category: 'Situational Judgement', marks: 3, question: 'During a live system rollout, an unexpected minor validation discrepancy arises. How should you proceed?', options: ['Halt entire system rollout indefinitely', 'Log the bug, assess risk severity, and notify the tech lead', 'Bypass validation check silently', 'Blame external developers'], correctAnswer: 1 },
  { id: 'preset_sj_4_1', category: 'Situational Judgement', marks: 4, question: 'You notice two key stakeholders disagreeing on core project requirements during a sprint planning meeting. What is your optimal action?', options: ['Side with the higher-ranking stakeholder', 'Facilitate a structured requirement review to map business impact and consensus', 'Cancel the project', 'Let them resolve it outside without project documentation'], correctAnswer: 1 },

  // Cognitive Speed
  { id: 'preset_cs_2_1', category: 'Cognitive Speed', marks: 2, question: 'Which pair of codes is EXACTLY identical? Pair A: TX-9042-88 vs TX-9042-88 | Pair B: TX-9042-88 vs TX-9024-88', options: ['Pair A only', 'Pair B only', 'Both Pairs', 'Neither Pair'], correctAnswer: 0 },
  { id: 'preset_cs_3_1', category: 'Cognitive Speed', marks: 3, question: 'Rapidly check string alignment: "KY-88219-B" vs "KY-88219-B". Are they identical?', options: ['Yes, exactly identical', 'No, different character', 'No, missing hyphen', 'No, case mismatch'], correctAnswer: 0 },
  { id: 'preset_cs_4_1', category: 'Cognitive Speed', marks: 4, question: 'Identify the total count of letter "E" in: "EFFICIENT AUDIT PROCESS ENHANCEMENT SYSTEM"', options: ['5', '6', '7', '8'], correctAnswer: 2 },

  // General Technical
  { id: 'preset_gt_2_1', category: 'General Technical', marks: 2, question: 'What is the primary function of an API in modern software architecture?', options: ['To format PDF files', 'To enable communication between disparate software systems', 'To store user passwords in plain text', 'To generate graphics'], correctAnswer: 1 },
  { id: 'preset_gt_3_1', category: 'General Technical', marks: 3, question: 'In database management, what does the ACID acronym stand for?', options: ['Atomicity, Consistency, Isolation, Durability', 'Access, Control, Index, Data', 'Algorithm, Code, Input, Output', 'Array, Collection, Instance, Domain'], correctAnswer: 0 },
  { id: 'preset_gt_4_1', category: 'General Technical', marks: 4, question: 'Which data structure operates on a First-In, First-Out (FIFO) basis?', options: ['Stack', 'Queue', 'Binary Tree', 'Hash Map'], correctAnswer: 1 },

  // Work Ethic & Conscientiousness
  { id: 'preset_we_2_1', category: 'Work Ethic & Conscientiousness', marks: 2, question: 'When reviewing routine documentation before final submission, how do you handle minor formatting irregularities?', options: ['Ignore if minor', 'Thoroughly correct all details to ensure institutional quality', 'Delegate to another peer', 'Leave for auditor to find'], correctAnswer: 1 },
  { id: 'preset_we_3_1', category: 'Work Ethic & Conscientiousness', marks: 3, question: 'How do you approach assigned responsibilities when working independently under tight deadlines?', options: ['Wait for manager prompts', 'Prioritize systematically and maintain continuous focus', 'Take frequent unscheduled breaks', 'Rush without checking accuracy'], correctAnswer: 1 },
  { id: 'preset_we_4_1', category: 'Work Ethic & Conscientiousness', marks: 4, question: 'If you discover an error in a report you submitted earlier today, what is your standard procedure?', options: ['Conceal error if unnoticed', 'Immediately rectify the error, update records, and notify affected lead', 'Blame technical tools', 'Wait until next annual review'], correctAnswer: 1 },

  // Emotional Stability & Stress Tolerance
  { id: 'preset_es_2_1', category: 'Emotional Stability & Stress Tolerance', marks: 2, question: 'How do you react when unexpected urgent tasks interrupt your planned daily schedule?', options: ['Become frustrated and freeze', 'Remain calm, re-prioritize tasks, and adapt', 'Complain to colleagues', 'Abandon all previous tasks permanently'], correctAnswer: 1 },
  { id: 'preset_es_3_1', category: 'Emotional Stability & Stress Tolerance', marks: 3, question: 'When receiving critical feedback on your work during a peer review, how do you handle it?', options: ['Take it personally and get defensive', 'Analyze feedback objectively to extract actionable improvements', 'Ignore reviewer comments', 'Refuse to work with the reviewer'], correctAnswer: 1 },
  { id: 'preset_es_4_1', category: 'Emotional Stability & Stress Tolerance', marks: 4, question: 'During high-stakes institutional presentations or audits under intense pressure, what mindset do you maintain?', options: ['Extreme anxiety', 'Steady composure, focus on facts and clear communication', 'Avoid questions', 'Delegate presentation midway'], correctAnswer: 1 },

  // Agreeableness & Team Fit
  { id: 'preset_at_2_1', category: 'Agreeableness & Team Fit', marks: 2, question: 'How do you contribute to cross-functional team discussions?', options: ['Dominate all dialogue', 'Listen actively, value diverse perspectives, and support group goals', 'Stay silent throughout', 'Reject non-technical ideas'], correctAnswer: 1 },
  { id: 'preset_at_3_1', category: 'Agreeableness & Team Fit', marks: 3, question: 'When a teammate is struggling to complete their workload due to illness, what do you do?', options: ['Focus solely on your own tasks', 'Offer assistance or share workload to ensure team success', 'Report them for slowness', 'Complain about team performance'], correctAnswer: 1 },
  { id: 'preset_at_4_1', category: 'Agreeableness & Team Fit', marks: 4, question: 'How do you foster a collaborative workplace environment?', options: ['Encourage open communication, mutual respect, and shared accountability', 'Create competitive siloes', 'Withhold information', 'Discourage team social interactions'], correctAnswer: 0 },

  // Integrity & Compliance
  { id: 'preset_ic_2_1', category: 'Integrity & Compliance', marks: 2, question: 'What is the appropriate action if presented with sensitive candidate data on an unsecured network?', options: ['Share via personal email', 'Immediately secure data according to privacy compliance protocols', 'Post on public channel', 'Ignore security guidelines'], correctAnswer: 1 },
  { id: 'preset_ic_3_1', category: 'Integrity & Compliance', marks: 3, question: 'If asked to modify exam scores without formal institutional approval, how should you respond?', options: ['Comply silently', 'Politely decline, cite institutional policy, and report improper request', 'Negotiate a compromise', 'Delegate request to someone else'], correctAnswer: 1 },
  { id: 'preset_ic_4_1', category: 'Integrity & Compliance', marks: 4, question: 'What principles guide ethical candidate assessment and examination management?', options: ['Objectivity, transparency, anti-cheating rigor, and strict confidentiality', 'Favoritism and speed', 'Arbitrary scoring', 'Minimizing verification checks'], correctAnswer: 0 }
];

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
  const [subjectCategory, setSubjectCategory] = useState<string>(PSYCHOMETRIC_CATEGORIES[0].id);

  // Toolbar & Symbol Palette States
  const [activeSymbolTab, setActiveSymbolTab] = useState<'math' | 'physics' | 'chemistry' | 'biology' | 'language'>('language');
  const [targetField, setTargetField] = useState<'question' | 'opt1' | 'opt2' | 'opt3' | 'opt4'>('question');
  const [showToolbarGuide, setShowToolbarGuide] = useState<boolean>(true);

  // Preset Question Generator States
  const [dbPresetQuestions, setDbPresetQuestions] = useState<GlobalQuestion[]>([]);
  const [selectedPresetCategory, setSelectedPresetCategory] = useState<string>(PSYCHOMETRIC_CATEGORIES[0].id);
  const [selectedPresetMarks, setSelectedPresetMarks] = useState<number>(3);
  const [selectedPresetCount, setSelectedPresetCount] = useState<number>(3);
  const [presetGenLoading, setPresetGenLoading] = useState<boolean>(false);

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

  // Subscribe to global preset questions catalog
  useEffect(() => {
    const unsubPresets = onSnapshot(collection(db, 'globalQuestions'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as GlobalQuestion));
      setDbPresetQuestions(list);
    }, (err) => {
      console.warn("Global questions snapshot warning:", err);
    });
    return () => unsubPresets();
  }, []);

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

  // 4b. Auto-select and assign preset questions from the question bank
  const handleGenerateFromPresetBank = async () => {
    if (!exam || !selectedJob) return;

    if (exam.status === 'submitted_for_review' || exam.status === 'approved') {
      setMessage({ type: 'error', text: 'Exam suite is locked while under review or approved state. Modifying questions is disabled.' });
      return;
    }

    setPresetGenLoading(true);
    setMessage(null);

    try {
      const existingTexts = new Set(exam.questions.map(q => q.question.trim().toLowerCase()));

      const combinedBank: {
        id: string;
        question: string;
        options: string[];
        correctAnswer: number;
        category: string;
        marks?: number;
      }[] = [
        ...dbPresetQuestions.map(q => ({
          id: q.id,
          question: q.question,
          options: q.options,
          correctAnswer: q.correctAnswer,
          category: q.category,
          marks: q.marks
        })),
        ...BUILT_IN_PRESET_BANK
      ];

      // Filter by psychometric category and exclude questions already present in the exam
      let matchingPool = combinedBank.filter(q => {
        const textLower = q.question.trim().toLowerCase();
        if (existingTexts.has(textLower)) return false;

        const normQ = normalizeCategory(q.category);
        const normSel = normalizeCategory(selectedPresetCategory);

        return normQ === normSel || (q.category || '').toLowerCase().includes(selectedPresetCategory.toLowerCase());
      });

      if (matchingPool.length === 0) {
        // Fallback to general pool if specific subcategory has no unused items
        matchingPool = combinedBank.filter(q => !existingTexts.has(q.question.trim().toLowerCase()));
      }

      if (matchingPool.length === 0) {
        setMessage({ type: 'error', text: `All available preset questions in the catalog have already been added to this exam suite.` });
        return;
      }

      // Prioritize exact matching marks if available in pool
      const exactMarksPool = matchingPool.filter(q => q.marks === selectedPresetMarks);
      const poolToUse = exactMarksPool.length >= selectedPresetCount ? exactMarksPool : matchingPool;

      // Randomly shuffle candidate questions
      const shuffled = [...poolToUse].sort(() => Math.random() - 0.5);

      // Select requested count
      const chosenItems = shuffled.slice(0, selectedPresetCount);

      const newExamQuestions: ExamQuestion[] = chosenItems.map((item, idx) => ({
        id: `q_preset_${item.id}_${Date.now()}_${idx}`,
        question: item.question,
        options: item.options,
        correctAnswer: item.correctAnswer,
        marks: selectedPresetMarks, // Set to examiner's chosen marks (2, 3, or 4)
        subjectCategory: (selectedPresetCategory as any) || 'General'
      }));

      const updatedExam: Exam = {
        ...exam,
        questions: [...exam.questions, ...newExamQuestions],
        status: 'draft'
      };

      await setDoc(doc(db, 'exams', exam.id), updatedExam);
      setExam(updatedExam);

      setMessage({
        type: 'success',
        text: `Successfully auto-selected and assigned ${newExamQuestions.length} preset question(s) from category '${selectedPresetCategory}' at ${selectedPresetMarks} marks each.`
      });
    } catch (err: any) {
      console.error(err);
      setMessage({ type: 'error', text: `Failed to generate preset questions: ${err?.message || String(err)}` });
    } finally {
      setPresetGenLoading(false);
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
      
      {/* IN-APP NOTIFICATIONS BANNER */}
      <InAppNotificationsBanner />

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

              {/* PRESET QUESTION BANK AUTO-SELECTOR CARD */}
              <div className="bg-gradient-to-br from-indigo-950 via-slate-900 to-slate-950 text-white rounded-2xl border border-indigo-800/80 p-6 space-y-4 shadow-xl">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-indigo-800/60 pb-3">
                  <div className="flex items-center gap-2.5">
                    <div className="h-9 w-9 rounded-xl bg-indigo-600/30 border border-indigo-400/40 flex items-center justify-center text-indigo-300">
                      <Sparkles className="h-5 w-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-extrabold text-white flex items-center gap-2">
                        <span>Auto-Select Preset Questions from Bank</span>
                        <span className="bg-indigo-500/20 text-indigo-300 border border-indigo-400/30 text-[9px] uppercase tracking-wider px-2 py-0.5 rounded-full font-bold">
                          Standard Catalog
                        </span>
                      </h3>
                      <p className="text-[11px] text-slate-300 mt-0.5">
                        Select category, number of questions, and required mark value (2, 3, or 4 marks). The system will automatically pull non-duplicate questions from the question bank.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                  {/* Category Selector */}
                  <div className="space-y-1.5">
                    <label className="block font-bold text-slate-300">Target Category / Discipline</label>
                    <select
                      value={selectedPresetCategory}
                      onChange={(e) => setSelectedPresetCategory(e.target.value)}
                      className="w-full bg-slate-800/90 text-white border border-slate-700 rounded-xl p-2.5 font-bold focus:outline-none focus:ring-1 focus:ring-indigo-400"
                    >
                      {PSYCHOMETRIC_CATEGORIES.map(cat => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name} — {cat.subLabel}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Marks per Question (2, 3, or 4) */}
                  <div className="space-y-1.5">
                    <label className="block font-bold text-slate-300">Marks Per Question</label>
                    <select
                      value={selectedPresetMarks}
                      onChange={(e) => setSelectedPresetMarks(Number(e.target.value))}
                      className="w-full bg-slate-800/90 text-indigo-300 border border-slate-700 rounded-xl p-2.5 font-bold focus:outline-none focus:ring-1 focus:ring-indigo-400"
                    >
                      <option value={2}>2 Marks per question</option>
                      <option value={3}>3 Marks per question</option>
                      <option value={4}>4 Marks per question</option>
                    </select>
                  </div>

                  {/* Quantity of Questions */}
                  <div className="space-y-1.5">
                    <label className="block font-bold text-slate-300">Number of Questions to Add</label>
                    <select
                      value={selectedPresetCount}
                      onChange={(e) => setSelectedPresetCount(Number(e.target.value))}
                      className="w-full bg-slate-800/90 text-white border border-slate-700 rounded-xl p-2.5 font-bold focus:outline-none focus:ring-1 focus:ring-indigo-400"
                    >
                      <option value={1}>1 Question</option>
                      <option value={2}>2 Questions</option>
                      <option value={3}>3 Questions</option>
                      <option value={4}>4 Questions</option>
                      <option value={5}>5 Questions</option>
                      <option value={6}>6 Questions</option>
                      <option value={8}>8 Questions</option>
                      <option value={10}>10 Questions</option>
                    </select>
                  </div>
                </div>

                <div className="pt-1 flex flex-col sm:flex-row items-center justify-between gap-3">
                  <div className="text-[11px] text-slate-400 italic">
                    Note: System automatically verifies questions in '{selectedPresetCategory}' matching {selectedPresetMarks} marks and assigns random non-repeats.
                  </div>
                  <button
                    type="button"
                    onClick={handleGenerateFromPresetBank}
                    disabled={presetGenLoading || exam.status === 'submitted_for_review' || exam.status === 'approved'}
                    className="w-full sm:w-auto bg-gradient-to-r from-indigo-500 to-indigo-600 hover:from-indigo-600 hover:to-indigo-700 text-white font-extrabold py-2.5 px-5 rounded-xl transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer text-xs uppercase tracking-wider disabled:opacity-50"
                  >
                    {presetGenLoading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin" />
                        <span>Selecting Questions...</span>
                      </>
                    ) : (
                      <>
                        <Sparkles className="h-4 w-4 text-amber-300" />
                        <span>Auto-Select & Add Questions</span>
                      </>
                    )}
                  </button>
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
                      onChange={(e) => setSubjectCategory(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl p-2.5 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500 font-bold"
                    >
                      {PSYCHOMETRIC_CATEGORIES.map(cat => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name} ({cat.subLabel})
                        </option>
                      ))}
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
