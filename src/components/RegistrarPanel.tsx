import React, { useState, useEffect, useRef } from 'react';
import { 
  collection, 
  doc, 
  setDoc, 
  deleteDoc,
  onSnapshot,
  query,
  where,
  getDocs
} from 'firebase/firestore';
import { db, calculateSimpleHash, getSimilarity } from '../firebase';
import { Candidate, AllowedCertificate, GlobalQuestion } from '../types';
import PsychometricQuestionToolbar from './PsychometricQuestionToolbar';
import FormattedQuestionText from './FormattedQuestionText';
import { 
  Plus, 
  Award, 
  CheckCircle, 
  XCircle, 
  Search,
  BookOpen,
  UserCheck,
  Check,
  X,
  FileText,
  Clock,
  ShieldCheck,
  ExternalLink,
  Layers,
  Sparkles,
  ListPlus,
  BrainCircuit,
  HelpCircle,
  Trash2,
  Sliders,
  AlertTriangle,
  Zap,
  Tag
} from 'lucide-react';

export default function RegistrarPanel() {
  const [activeMainTab, setActiveMainTab] = useState<'questions' | 'certificates'>('questions');
  const [certificates, setCertificates] = useState<AllowedCertificate[]>([]);
  const [globalQuestions, setGlobalQuestions] = useState<GlobalQuestion[]>([]);
  const [loading, setLoading] = useState(true);

  // Question Form Target Field & Ref tracking
  const [targetField, setTargetField] = useState<'question' | 'optionA' | 'optionB' | 'optionC' | 'optionD'>('question');
  const questionInputRef = useRef<HTMLTextAreaElement>(null);
  const optionARef = useRef<HTMLInputElement>(null);
  const optionBRef = useRef<HTMLInputElement>(null);
  const optionCRef = useRef<HTMLInputElement>(null);
  const optionDRef = useRef<HTMLInputElement>(null);

  // Psychometric Question Registration States
  const [qCategory, setQCategory] = useState('Abstract Reasoning');
  const [qDifficulty, setQDifficulty] = useState<1 | 2 | 3>(2);
  const [qText, setQText] = useState('');
  const [qOptionA, setQOptionA] = useState('');
  const [qOptionB, setQOptionB] = useState('');
  const [qOptionC, setQOptionC] = useState('');
  const [qOptionD, setQOptionD] = useState('');
  const [qCorrectAnswer, setQCorrectAnswer] = useState<number>(0);
  const [qMarks, setQMarks] = useState<number>(2);

  // Duplicate Check Alert State
  const [qDuplicateMatched, setQDuplicateMatched] = useState<GlobalQuestion | null>(null);
  const [qSuccessMessage, setQSuccessMessage] = useState<string | null>(null);

  // Search/Filter for Registered Questions
  const [qSearch, setQSearch] = useState('');
  const [qCategoryFilter, setQCategoryFilter] = useState('all');

  // Search/Filter states
  const [certSearch, setCertSearch] = useState('');
  const [certCategoryFilter, setCertCategoryFilter] = useState('all');

  // Mode: 'single' | 'bulk'
  const [registerMode, setRegisterMode] = useState<'single' | 'bulk'>('single');

  // Single Certificate Form states
  const [certName, setCertName] = useState('');
  const [certCategory, setCertCategory] = useState<'Academic' | 'Professional' | 'Technical' | 'Other'>('Academic');
  const [certIssuer, setCertIssuer] = useState('');
  const [certDescription, setCertDescription] = useState('');
  const [certSuccess, setCertSuccess] = useState<string | null>(null);
  const [editingCert, setEditingCert] = useState<AllowedCertificate | null>(null);

  // Bulk Certificate Form states
  const [bulkIssuer, setBulkIssuer] = useState('');
  const [bulkCategory, setBulkCategory] = useState<'Academic' | 'Professional' | 'Technical' | 'Other'>('Academic');
  const [bulkTitlesRaw, setBulkTitlesRaw] = useState('');

  // Helper function to auto-generate description based on category, title, and issuing body
  const generateAutoDescription = (title: string, issuer: string, category: 'Academic' | 'Professional' | 'Technical' | 'Other'): string => {
    const cleanTitle = title.trim();
    const cleanIssuer = issuer.trim();

    switch (category) {
      case 'Academic':
        return `Standard academic degree and credential program in ${cleanTitle} conferred by ${cleanIssuer}, validating comprehensive higher education coursework, theoretical mastery, and institutional accreditation.`;
      case 'Professional':
        return `Official professional certification for ${cleanTitle} issued by ${cleanIssuer}, demonstrating industry competency, strategic expertise, and verified executive standards.`;
      case 'Technical':
        return `Specialized technical skills badge in ${cleanTitle} certified by ${cleanIssuer}, verifying hands-on technical proficiency, domain aptitude, and applied practical capability.`;
      case 'Other':
      default:
        return `Accredited qualification in ${cleanTitle} awarded by ${cleanIssuer}, confirming verified qualifications and adherence to institutional standards.`;
    }
  };

  useEffect(() => {
    // 1. Listen to allowed certificates
    const unsubCerts = onSnapshot(collection(db, 'allowed_certificates'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as AllowedCertificate));
      if (list.length === 0) {
        // Seed default certificates if empty
        seedDefaultCertificates();
      } else {
        setCertificates(list);
      }
    });

    // 2. Listen to global questions
    const unsubQuestions = onSnapshot(collection(db, 'globalQuestions'), (snapshot) => {
      const list = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as GlobalQuestion));
      setGlobalQuestions(list);
    });

    setLoading(false);

    return () => {
      unsubCerts();
      unsubQuestions();
    };
  }, []);

  // Handle Toolbar Insertion into active field
  const handleInsertSnippet = (snippet: string) => {
    if (targetField === 'question') {
      setQText(prev => prev + (prev ? ' ' : '') + snippet);
    } else if (targetField === 'optionA') {
      setQOptionA(prev => prev + (prev ? ' ' : '') + snippet);
    } else if (targetField === 'optionB') {
      setQOptionB(prev => prev + (prev ? ' ' : '') + snippet);
    } else if (targetField === 'optionC') {
      setQOptionC(prev => prev + (prev ? ' ' : '') + snippet);
    } else if (targetField === 'optionD') {
      setQOptionD(prev => prev + (prev ? ' ' : '') + snippet);
    }
  };

  // Handle Quick Template Auto-Fill
  const handleApplyQuestionTemplate = (template: {
    category: string;
    question: string;
    options: string[];
    correctAnswer: number;
    difficulty: 1 | 2 | 3;
    marks: number;
  }) => {
    setQCategory(template.category);
    setQDifficulty(template.difficulty);
    setQMarks(template.marks);
    setQText(template.question);
    setQOptionA(template.options[0] || '');
    setQOptionB(template.options[1] || '');
    setQOptionC(template.options[2] || '');
    setQOptionD(template.options[3] || '');
    setQCorrectAnswer(template.correctAnswer);
    setQDuplicateMatched(null);
    setQSuccessMessage(`✓ Template applied: ${template.category}`);
  };

  // Handle Question Registration with Hash Duplicate Check
  const handleRegisterQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    setQSuccessMessage(null);
    setQDuplicateMatched(null);

    if (!qText.trim() || !qOptionA.trim() || !qOptionB.trim() || !qOptionC.trim() || !qOptionD.trim()) {
      alert("Please fill in the question statement and all 4 options.");
      return;
    }

    const hash = calculateSimpleHash(qText);
    
    // Check duplicates against existing global questions
    const duplicate = globalQuestions.find(q => {
      const matchHash = q.duplicateCheckHash === hash;
      const sim = getSimilarity(q.question.toLowerCase(), qText.toLowerCase());
      return matchHash || sim > 0.82;
    });

    if (duplicate) {
      setQDuplicateMatched(duplicate);
      alert("⚠️ Duplicate Question Detected! A question with similar wording already exists in the global pool.");
      return;
    }

    try {
      const qId = `gq_${Date.now()}`;
      const newQuestion: GlobalQuestion = {
        id: qId,
        category: qCategory,
        difficulty: qDifficulty,
        question: qText.trim(),
        options: [qOptionA.trim(), qOptionB.trim(), qOptionC.trim(), qOptionD.trim()],
        correctAnswer: qCorrectAnswer,
        marks: qMarks,
        duplicateCheckHash: hash,
        createdAt: new Date().toISOString(),
        createdBy: 'Registrar'
      };

      await setDoc(doc(db, 'globalQuestions', qId), newQuestion);
      setQSuccessMessage(`✓ Question registered successfully by Registrar into ${qCategory}!`);
      
      // Reset form
      setQText('');
      setQOptionA('');
      setQOptionB('');
      setQOptionC('');
      setQOptionD('');
      setQCorrectAnswer(0);
    } catch (err) {
      console.error("Error registering question:", err);
      alert("Failed to register question into database.");
    }
  };

  // Delete Question
  const handleDeleteQuestion = async (qId: string) => {
    if (window.confirm("Are you sure you want to delete this question standard from the master question pool?")) {
      try {
        await deleteDoc(doc(db, 'globalQuestions', qId));
      } catch (err) {
        console.error("Error deleting question:", err);
      }
    }
  };

  const seedDefaultCertificates = async () => {
    const defaults: AllowedCertificate[] = [
      {
        id: 'cert_cs_ur',
        name: "Bachelor's Degree in Computer Science",
        category: 'Academic',
        issuer: 'University of Rwanda',
        status: 'active',
        description: 'Standard 4-year undergraduate degree program focusing on algorithms, computing systems, and engineering software.',
        createdAt: new Date().toISOString()
      },
      {
        id: 'cert_ba_ur',
        name: "Bachelor's Degree in Business Administration",
        category: 'Academic',
        issuer: 'University of Rwanda',
        status: 'active',
        description: 'Standard 4-year undergraduate degree program focusing on business economics, corporate finance, and administration.',
        createdAt: new Date().toISOString()
      },
      {
        id: 'cert_aws_cp',
        name: "AWS Certified Cloud Practitioner",
        category: 'Professional',
        issuer: 'Amazon Web Services',
        status: 'active',
        description: 'Entry-level professional certification validating overall understanding of the AWS Cloud platform.',
        createdAt: new Date().toISOString()
      },
      {
        id: 'cert_cisco_ccna',
        name: "Cisco Certified Network Associate (CCNA)",
        category: 'Technical',
        issuer: 'Cisco Systems',
        status: 'active',
        description: 'Professional certification demonstrating foundation knowledge of networking technologies, IP addressing, and routing.',
        createdAt: new Date().toISOString()
      }
    ];

    for (const cert of defaults) {
      await setDoc(doc(db, 'allowed_certificates', cert.id), cert);
    }
  };

  // Register a new Certificate or Edit an existing one
  const handleRegisterCertificate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCertSuccess(null);

    if (!certName.trim() || !certIssuer.trim()) {
      alert("Please fill in all required fields.");
      return;
    }

    // Prevent certificate duplicates (case-insensitive check)
    const isDuplicate = certificates.some(c => 
      c.name.toLowerCase().trim() === certName.toLowerCase().trim() && 
      (!editingCert || c.id !== editingCert.id)
    );
    if (isDuplicate) {
      alert("A certificate standard with this name already exists. Duplicates are not allowed.");
      return;
    }

    try {
      if (editingCert) {
        const updatedCert: AllowedCertificate = {
          ...editingCert,
          name: certName.trim(),
          category: certCategory,
          issuer: certIssuer.trim(),
          description: certDescription.trim() || generateAutoDescription(certName, certIssuer, certCategory)
        };
        await setDoc(doc(db, 'allowed_certificates', editingCert.id), updatedCert);
        setEditingCert(null);
        setCertSuccess("✓ Certificate standard successfully updated!");
      } else {
        const certId = `cert_${Date.now()}`;
        const newCert: AllowedCertificate = {
          id: certId,
          name: certName.trim(),
          category: certCategory,
          issuer: certIssuer.trim(),
          status: 'active',
          description: certDescription.trim() || generateAutoDescription(certName, certIssuer, certCategory),
          createdAt: new Date().toISOString()
        };
        await setDoc(doc(db, 'allowed_certificates', certId), newCert);
        setCertSuccess("✓ Certificate standard successfully registered!");
      }
      setCertName('');
      setCertIssuer('');
      setCertDescription('');
    } catch (err) {
      console.error("Error saving certificate:", err);
    }
  };

  // Register Bulk Certificates from single issuing body & category
  const handleRegisterBulkCertificates = async (e: React.FormEvent) => {
    e.preventDefault();
    setCertSuccess(null);

    if (!bulkIssuer.trim()) {
      alert("Please specify the Issuing Body / School.");
      return;
    }

    // Split raw titles by newline or comma
    const rawLines = bulkTitlesRaw
      .split(/[\n,]/)
      .map(line => line.trim())
      .filter(line => line.length > 0);

    // Deduplicate within the input list
    const uniqueInputTitles: string[] = Array.from(new Set<string>(rawLines));

    if (uniqueInputTitles.length === 0) {
      alert("Please enter at least one certificate title.");
      return;
    }

    let addedCount = 0;
    let skippedCount = 0;

    try {
      for (const title of uniqueInputTitles) {
        const titleStr = String(title).trim();
        // Check duplicate in existing pool
        const exists = certificates.some(c => c.name.toLowerCase().trim() === titleStr.toLowerCase());
        if (exists) {
          skippedCount++;
          continue;
        }

        const certId = `cert_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`;
        const autoDesc = generateAutoDescription(titleStr, bulkIssuer, bulkCategory);

        const newCert: AllowedCertificate = {
          id: certId,
          name: titleStr,
          category: bulkCategory,
          issuer: bulkIssuer.trim(),
          status: 'active',
          description: autoDesc,
          createdAt: new Date().toISOString()
        };

        await setDoc(doc(db, 'allowed_certificates', certId), newCert);
        addedCount++;
      }

      setBulkTitlesRaw('');
      if (addedCount > 0) {
        setCertSuccess(`✓ Successfully registered ${addedCount} certificate(s) for ${bulkIssuer.trim()} under ${bulkCategory} category with auto-generated descriptions!${skippedCount > 0 ? ` (${skippedCount} existing duplicate(s) skipped)` : ''}`);
      } else if (skippedCount > 0) {
        alert(`All ${skippedCount} entered certificate(s) already exist in the system standards pool.`);
      }
    } catch (err) {
      console.error("Error bulk registering certificates:", err);
      alert("An error occurred during bulk registration.");
    }
  };

  const startEditingCert = (cert: AllowedCertificate) => {
    setEditingCert(cert);
    setCertName(cert.name);
    setCertCategory(cert.category);
    setCertIssuer(cert.issuer);
    setCertDescription(cert.description);
    setCertSuccess(false);
  };

  const cancelEditingCert = () => {
    setEditingCert(null);
    setCertName('');
    setCertCategory('Academic');
    setCertIssuer('');
    setCertDescription('');
    setCertSuccess(false);
  };

  // Deprecate Certificate
  const handleToggleDeprecateCertificate = async (cert: AllowedCertificate) => {
    try {
      const updatedStatus = cert.status === 'active' ? 'deprecated' : 'active';
      await setDoc(doc(db, 'allowed_certificates', cert.id), {
        status: updatedStatus
      }, { merge: true });
    } catch (err) {
      console.error(err);
    }
  };

  // Delete Certificate
  const handleDeleteCertificate = async (certId: string) => {
    if (window.confirm("Are you sure you want to delete this certificate from system standards?")) {
      try {
        await deleteDoc(doc(db, 'allowed_certificates', certId));
      } catch (err) {
        console.error(err);
      }
    }
  };

  // Filtered Certificates sorted alphabetically
  const filteredCertificates = certificates
    .filter(c => {
      const matchesSearch = c.name.toLowerCase().includes(certSearch.toLowerCase()) || 
                            c.issuer.toLowerCase().includes(certSearch.toLowerCase());
      const matchesCategory = certCategoryFilter === 'all' || c.category === certCategoryFilter;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => a.name.localeCompare(b.name));

  // Filtered Questions
  const filteredQuestions = globalQuestions.filter(q => {
    const matchesSearch = q.question.toLowerCase().includes(qSearch.toLowerCase()) || 
                          q.category.toLowerCase().includes(qSearch.toLowerCase());
    const matchesCategory = qCategoryFilter === 'all' || qCategoryFilter === q.category;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-8" id="registrar_panel_root">
      
      {/* Top Header & Main Task Switcher Tabs */}
      <div className="bg-slate-900 border border-slate-800 p-6 rounded-2xl space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider bg-indigo-500/20 text-indigo-400 border border-indigo-500/30">
                Official Registrar Desk
              </span>
              <span className="text-xs text-slate-400">• Institutional Quality & Standards Enforcement</span>
            </div>
            <h2 className="text-xl font-extrabold text-white mt-1">Registrar Task Management</h2>
            <p className="text-xs text-slate-400">Register psychometric test standards, catalog exam questions with multi-discipline tools, and authorize accredited degree credentials.</p>
          </div>

          <div className="flex items-center gap-2 bg-slate-950 p-1.5 rounded-xl border border-slate-800">
            <button
              onClick={() => setActiveMainTab('questions')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                activeMainTab === 'questions'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <BrainCircuit className="h-4 w-4" />
              <span>Psychometric Question Registry</span>
              <span className="ml-1 px-1.5 py-0.2 bg-indigo-950 text-indigo-300 text-[10px] font-mono rounded-full border border-indigo-800">
                {globalQuestions.length}
              </span>
            </button>

            <button
              onClick={() => setActiveMainTab('certificates')}
              className={`px-4 py-2 rounded-lg text-xs font-bold transition-all flex items-center gap-2 cursor-pointer ${
                activeMainTab === 'certificates'
                  ? 'bg-indigo-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-white hover:bg-slate-900'
              }`}
            >
              <Award className="h-4 w-4" />
              <span>Certificate Standards</span>
              <span className="ml-1 px-1.5 py-0.2 bg-slate-800 text-slate-300 text-[10px] font-mono rounded-full">
                {certificates.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* TAB 1: PSYCHOMETRIC QUESTION REGISTRATION TASK */}
      {activeMainTab === 'questions' && (
        <div className="space-y-6">
          
          {/* Question Setting Toolbar */}
          <PsychometricQuestionToolbar
            onInsert={handleInsertSnippet}
            targetFieldLabel={
              targetField === 'question' ? 'Question Statement' :
              targetField === 'optionA' ? 'Option A' :
              targetField === 'optionB' ? 'Option B' :
              targetField === 'optionC' ? 'Option C' : 'Option D'
            }
            onApplyTemplate={handleApplyQuestionTemplate}
          />

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
            
            {/* Left Column: Register Question Form */}
            <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-800 dark:text-white uppercase tracking-wider flex items-center gap-2">
                    <Plus className="h-4 w-4 text-indigo-600" />
                    Register New Psychometric / Exam Question
                  </h3>
                  <p className="text-[11px] text-slate-400">Registrar task to catalog validated question items into the master pool.</p>
                </div>
                <span className="px-2 py-0.5 rounded text-[10px] font-mono font-bold bg-purple-50 text-purple-700 border border-purple-200">
                  Registrar Authority
                </span>
              </div>

              {qSuccessMessage && (
                <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs font-bold flex items-center justify-between">
                  <span>{qSuccessMessage}</span>
                  <button onClick={() => setQSuccessMessage(null)} className="text-emerald-700 hover:text-emerald-950 font-bold">✕</button>
                </div>
              )}

              {qDuplicateMatched && (
                <div className="p-3.5 bg-amber-50 border border-amber-200 text-amber-950 rounded-xl text-xs space-y-1">
                  <div className="font-bold flex items-center gap-1.5 text-amber-900">
                    <AlertTriangle className="h-4 w-4 text-amber-600" />
                    Duplicate Match Found in Question Bank
                  </div>
                  <p className="text-[11px] text-amber-800">"{qDuplicateMatched.question}"</p>
                </div>
              )}

              <form onSubmit={handleRegisterQuestion} className="space-y-4 text-xs">
                
                {/* Category & Difficulty */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1">
                    <label className="block font-bold text-slate-700 dark:text-slate-300">Psychometric Discipline / Category</label>
                    <select
                      value={qCategory}
                      onChange={(e) => setQCategory(e.target.value)}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2.5 text-xs font-bold focus:ring-1 focus:ring-indigo-500"
                    >
                      <option value="Abstract Reasoning">Abstract Reasoning (Matrix & Spatial)</option>
                      <option value="Numerical Reasoning">Numerical Reasoning (Data & Ratios)</option>
                      <option value="Verbal Logic">Verbal Logic & Syllogism</option>
                      <option value="Situational Judgement">Situational Judgement (SJR)</option>
                      <option value="Cognitive Speed">Cognitive Speed & Attention</option>
                      <option value="General Technical">General Technical / Domain Knowledge</option>
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="block font-bold text-slate-700 dark:text-slate-300">Difficulty Rating</label>
                    <div className="grid grid-cols-3 gap-1.5 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800">
                      {[
                        { level: 1, label: 'Basic' },
                        { level: 2, label: 'Moderate' },
                        { level: 3, label: 'Advanced' }
                      ].map((item) => (
                        <button
                          key={item.level}
                          type="button"
                          onClick={() => setQDifficulty(item.level as any)}
                          className={`py-1.5 rounded-lg text-[11px] font-bold transition-all cursor-pointer ${
                            qDifficulty === item.level 
                              ? 'bg-indigo-600 text-white shadow-sm' 
                              : 'text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-800'
                          }`}
                        >
                          L{item.level} {item.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Question Statement Field */}
                <div className="space-y-1">
                  <div className="flex justify-between items-center">
                    <label className="block font-bold text-slate-700 dark:text-slate-300">
                      Question Statement / Scenario
                    </label>
                    <span className="text-[10px] text-indigo-600 font-mono font-bold">Focus: Statement</span>
                  </div>
                  <textarea
                    ref={questionInputRef}
                    value={qText}
                    onChange={(e) => setQText(e.target.value)}
                    onFocus={() => setTargetField('question')}
                    rows={3}
                    placeholder="Type or use the Psychometric Designer Toolbar above to insert symbols, formatting tags, or formula snippets..."
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 text-xs focus:ring-1 focus:ring-indigo-500 font-mono"
                    required
                  />
                </div>

                {/* Live Formatted Question Preview */}
                {qText.trim() && (
                  <div className="p-3 bg-indigo-50/60 dark:bg-slate-950 rounded-xl border border-indigo-200 dark:border-indigo-900 space-y-1">
                    <div className="flex justify-between items-center text-[10px] font-bold text-indigo-700 dark:text-indigo-300 uppercase tracking-wider">
                      <span className="flex items-center gap-1">
                        <Sparkles className="h-3 w-3" />
                        Live Formatted Preview
                      </span>
                      <span className="font-mono text-slate-400 font-normal">Candidate view</span>
                    </div>
                    <div className="p-2.5 bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-800 text-xs text-slate-800 dark:text-slate-200">
                      <FormattedQuestionText text={qText} />
                    </div>
                  </div>
                )}

                {/* Options Input Stack */}
                <div className="space-y-3 pt-2">
                  <label className="block font-bold text-slate-700 dark:text-slate-300">
                    Option Choices (Select radio button for Correct Answer)
                  </label>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {[
                      { idx: 0, label: 'Option A', val: qOptionA, setVal: setQOptionA, fieldName: 'optionA' as const, ref: optionARef },
                      { idx: 1, label: 'Option B', val: qOptionB, setVal: setQOptionB, fieldName: 'optionB' as const, ref: optionBRef },
                      { idx: 2, label: 'Option C', val: qOptionC, setVal: setQOptionC, fieldName: 'optionC' as const, ref: optionCRef },
                      { idx: 3, label: 'Option D', val: qOptionD, setVal: setQOptionD, fieldName: 'optionD' as const, ref: optionDRef },
                    ].map((opt) => (
                      <div 
                        key={opt.idx} 
                        className={`p-2.5 rounded-xl border transition-all flex items-center gap-2 ${
                          qCorrectAnswer === opt.idx 
                            ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-300 dark:border-emerald-800' 
                            : 'bg-slate-50 dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                        }`}
                      >
                        <input
                          type="radio"
                          name="registrar_correct_answer"
                          checked={qCorrectAnswer === opt.idx}
                          onChange={() => setQCorrectAnswer(opt.idx)}
                          className="h-4 w-4 text-emerald-600 focus:ring-emerald-500 cursor-pointer"
                        />
                        <div className="flex-1 space-y-0.5">
                          <div className="flex justify-between text-[10px] font-bold text-slate-500">
                            <span>{opt.label}</span>
                            {qCorrectAnswer === opt.idx && <span className="text-emerald-600 font-bold">✓ Correct Answer</span>}
                          </div>
                          <input
                            ref={opt.ref}
                            type="text"
                            value={opt.val}
                            onChange={(e) => opt.setVal(e.target.value)}
                            onFocus={() => setTargetField(opt.fieldName)}
                            placeholder={`Enter choice ${opt.idx + 1}...`}
                            className="w-full bg-transparent border-0 p-0 text-xs text-slate-800 dark:text-slate-100 font-medium focus:outline-none focus:ring-0"
                            required
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Marks & Submit Button */}
                <div className="pt-3 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <label className="font-bold text-slate-600 dark:text-slate-400">Awarded Marks:</label>
                    <input
                      type="number"
                      min={1}
                      max={10}
                      value={qMarks}
                      onChange={(e) => setQMarks(parseInt(e.target.value) || 2)}
                      className="w-16 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg p-1.5 text-center font-bold text-xs"
                    />
                  </div>

                  <button
                    type="submit"
                    className="px-6 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold transition-all shadow-md cursor-pointer flex items-center gap-2"
                  >
                    <Plus className="h-4 w-4" />
                    <span>Register Question Standard</span>
                  </button>
                </div>

              </form>
            </div>

            {/* Right Column: Registered Master Question Bank Table */}
            <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-800 dark:text-white uppercase tracking-wider flex items-center gap-2">
                    <BrainCircuit className="h-4 w-4 text-indigo-600" />
                    Master Question Pool
                  </h3>
                  <p className="text-[11px] text-slate-400">Total {globalQuestions.length} registered question items in standard catalog.</p>
                </div>

                {/* Search Input */}
                <div className="relative w-full sm:w-48">
                  <Search className="h-3.5 w-3.5 text-slate-400 absolute left-2.5 top-2.5" />
                  <input
                    type="text"
                    placeholder="Search question pool..."
                    value={qSearch}
                    onChange={(e) => setQSearch(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl pl-8 pr-3 py-1.5 text-xs text-slate-800 dark:text-slate-100 focus:outline-none"
                  />
                </div>
              </div>

              {/* Category Filter Pills */}
              <div className="flex flex-wrap gap-1.5">
                {[
                  'all',
                  'Abstract Reasoning',
                  'Numerical Reasoning',
                  'Verbal Logic',
                  'Situational Judgement',
                  'Cognitive Speed',
                  'General Technical'
                ].map((cat) => (
                  <button
                    key={cat}
                    onClick={() => setQCategoryFilter(cat)}
                    className={`px-2.5 py-1 rounded-lg text-[10px] font-bold transition-all cursor-pointer ${
                      qCategoryFilter === cat 
                        ? 'bg-slate-900 dark:bg-slate-100 text-white dark:text-slate-900 shadow-sm' 
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200'
                    }`}
                  >
                    {cat === 'all' ? 'All Disciplines' : cat}
                  </button>
                ))}
              </div>

              {/* Question List Grid */}
              <div className="space-y-3 max-h-[600px] overflow-y-auto pr-1">
                {filteredQuestions.length === 0 ? (
                  <div className="p-8 text-center text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
                    <p className="font-bold text-xs">No registered questions found</p>
                    <p className="text-[10px]">Use the Registrar form on the left to register new psychometric standards.</p>
                  </div>
                ) : (
                  filteredQuestions.map((q) => (
                    <div 
                      key={q.id} 
                      className="p-4 bg-slate-50/70 dark:bg-slate-950 rounded-xl border border-slate-200/80 dark:border-slate-850 space-y-2.5 text-xs relative group"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-indigo-100 text-indigo-900 dark:bg-indigo-950 dark:text-indigo-300">
                            {q.category}
                          </span>
                          <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 dark:bg-amber-950 dark:text-amber-300">
                            L{q.difficulty} • {q.marks} Marks
                          </span>
                          {q.createdBy && (
                            <span className="text-[10px] text-slate-400 font-mono">
                              By: {q.createdBy}
                            </span>
                          )}
                        </div>

                        <button
                          onClick={() => handleDeleteQuestion(q.id)}
                          className="text-rose-500 hover:text-rose-700 font-bold text-[11px] p-1 rounded hover:bg-rose-50 dark:hover:bg-rose-950/40 cursor-pointer"
                          title="Delete from Master Pool"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>

                      <div className="font-bold text-slate-900 dark:text-slate-100 text-xs">
                        <FormattedQuestionText text={q.question} />
                      </div>

                      {/* Options Grid */}
                      <div className="grid grid-cols-2 gap-1.5 text-[11px]">
                        {q.options.map((opt, oIdx) => (
                          <div 
                            key={oIdx}
                            className={`p-1.5 rounded-lg border font-mono ${
                              q.correctAnswer === oIdx 
                                ? 'bg-emerald-100/70 dark:bg-emerald-950/50 border-emerald-300 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 font-bold' 
                                : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-600 dark:text-slate-400'
                            }`}
                          >
                            <span className="font-bold mr-1">{String.fromCharCode(65 + oIdx)}:</span> {opt}
                          </div>
                        ))}
                      </div>
                    </div>
                  ))
                )}
              </div>

            </div>

          </div>

        </div>
      )}

      {/* TAB 2: CERTIFICATE STANDARDS TASK */}
      {activeMainTab === 'certificates' && (
        <div className="space-y-8">
          
          {/* Metrics Header */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-slate-900 border border-slate-800 text-slate-100 p-5 rounded-2xl flex items-center justify-between shadow-sm">
              <div>
                <p className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Registered System Standards</p>
                <p className="text-2xl font-black text-indigo-400 mt-1">{certificates.length}</p>
              </div>
              <Award className="h-8 w-8 text-indigo-500 bg-slate-850 p-1.5 rounded-xl" />
            </div>
            <div className="bg-slate-900 border border-slate-800 text-slate-100 p-5 rounded-2xl flex items-center justify-between shadow-sm">
              <div>
                <p className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Active Standards</p>
                <p className="text-2xl font-black text-emerald-400 mt-1">
                  {certificates.filter(c => c.status === 'active').length}
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-emerald-500 bg-slate-850 p-1.5 rounded-xl" />
            </div>
            <div className="bg-slate-900 border border-slate-800 text-slate-100 p-5 rounded-2xl flex items-center justify-between shadow-sm">
              <div>
                <p className="text-xs text-slate-400 font-semibold tracking-wider uppercase">Deprecated Standards</p>
                <p className="text-2xl font-black text-slate-400 mt-1">
                  {certificates.filter(c => c.status === 'deprecated').length}
                </p>
              </div>
              <XCircle className="h-8 w-8 text-slate-400 bg-slate-850 p-1.5 rounded-xl" />
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            
            {/* Left column: Manage allowed system certificates */}
            <div className="space-y-6 lg:col-span-1">
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm space-y-5">
                <div>
                  <h3 className="text-sm font-black text-slate-800 dark:text-white uppercase tracking-wider">
                    {editingCert ? "Edit System Standard" : "Register System Standards"}
                  </h3>
                  <p className="text-[11px] text-slate-400 mt-1">
                    {editingCert 
                      ? "Modifying an established certified academic credential or certification standard."
                      : "Establish single or bulk validated academic credentials and certifications."}
                  </p>
                </div>

            {/* Mode Switcher Switch (when not editing an existing cert) */}
            {!editingCert && (
              <div className="grid grid-cols-2 bg-slate-100 dark:bg-slate-950 p-1 rounded-xl border border-slate-200 dark:border-slate-800 text-xs">
                <button
                  type="button"
                  onClick={() => { setRegisterMode('single'); setCertSuccess(null); }}
                  className={`py-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    registerMode === 'single'
                      ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Award className="h-3.5 w-3.5" />
                  <span>Single Entry</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setRegisterMode('bulk'); setCertSuccess(null); }}
                  className={`py-2 rounded-lg font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    registerMode === 'bulk'
                      ? 'bg-white dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 shadow-sm'
                      : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                  }`}
                >
                  <Layers className="h-3.5 w-3.5 text-indigo-500" />
                  <span>Bulk Batch Entry</span>
                </button>
              </div>
            )}

            {certSuccess && (
              <div className="p-3 bg-emerald-50 border border-emerald-200 text-emerald-900 rounded-xl text-xs font-semibold leading-relaxed">
                {certSuccess}
              </div>
            )}

            {/* SINGLE REGISTRATION OR EDIT FORM */}
            {(registerMode === 'single' || editingCert) && (
              <form onSubmit={handleRegisterCertificate} className="space-y-4 text-xs">
                {editingCert && (
                  <div className="p-2.5 bg-amber-50 dark:bg-amber-950/25 border border-amber-200 dark:border-amber-900/40 rounded-xl text-amber-800 dark:text-amber-400 flex items-center justify-between font-medium">
                    <span>Currently Editing Standard</span>
                    <button 
                      type="button" 
                      onClick={cancelEditingCert} 
                      className="text-xs underline hover:text-amber-600 font-bold cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                )}
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Certificate Standard Name *</label>
                  <input 
                    type="text" 
                    value={certName}
                    onChange={(e) => setCertName(e.target.value)}
                    placeholder="AWS Certified Solutions Architect"
                    className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Issuing Body / School *</label>
                  <input 
                    type="text" 
                    value={certIssuer}
                    onChange={(e) => setCertIssuer(e.target.value)}
                    placeholder="Amazon Web Services"
                    className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Standard Category *</label>
                  <select
                    value={certCategory}
                    onChange={(e) => setCertCategory(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                  >
                    <option value="Academic">Academic (University/School)</option>
                    <option value="Professional">Professional (Corporate/Org)</option>
                    <option value="Technical">Technical Skills Badge</option>
                    <option value="Other">Other / Vocational</option>
                  </select>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">Description</label>
                    <span className="text-[10px] text-indigo-500 font-semibold">Leave empty to auto-generate</span>
                  </div>
                  <textarea 
                    value={certDescription}
                    onChange={(e) => setCertDescription(e.target.value)}
                    rows={3}
                    placeholder="Details regarding course duration, syllabus focus, and validation methodologies..."
                    className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                  />
                </div>

                <div className="flex gap-2">
                  {editingCert && (
                    <button
                      type="button"
                      onClick={cancelEditingCert}
                      className="flex-1 bg-slate-150 hover:bg-slate-200 text-slate-700 font-bold py-2.5 rounded-xl text-xs transition-all cursor-pointer text-center"
                    >
                      Cancel
                    </button>
                  )}
                  <button
                    type="submit"
                    className="flex-1 bg-slate-900 hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-700 text-white font-bold py-2.5 rounded-xl text-xs transition-all cursor-pointer"
                  >
                    {editingCert ? "Update Standard" : "Register Standard"}
                  </button>
                </div>
              </form>
            )}

            {/* BULK REGISTRATION FORM */}
            {registerMode === 'bulk' && !editingCert && (
              <form onSubmit={handleRegisterBulkCertificates} className="space-y-4 text-xs">
                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Issuing Body / School (Common) *</label>
                  <input 
                    type="text" 
                    value={bulkIssuer}
                    onChange={(e) => setBulkIssuer(e.target.value)}
                    placeholder="University of Rwanda / Cisco Systems / Harvard"
                    className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                    required
                  />
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-600 dark:text-slate-300 mb-1">Standard Category (Common) *</label>
                  <select
                    value={bulkCategory}
                    onChange={(e) => setBulkCategory(e.target.value as any)}
                    className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100"
                  >
                    <option value="Academic">Academic (University/School)</option>
                    <option value="Professional">Professional (Corporate/Org)</option>
                    <option value="Technical">Technical Skills Badge</option>
                    <option value="Other">Other / Vocational</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block text-xs font-bold text-slate-600 dark:text-slate-300">
                      Certificate Standard Titles *
                    </label>
                    <span className="text-[10px] text-slate-400 font-mono">One per line or comma-separated</span>
                  </div>
                  <textarea 
                    value={bulkTitlesRaw}
                    onChange={(e) => setBulkTitlesRaw(e.target.value)}
                    rows={4}
                    placeholder={"Bachelor's Degree in Civil Engineering\nBachelor's Degree in Mechanical Engineering\nBachelor's Degree in Electrical Engineering"}
                    className="w-full text-xs px-3 py-2 border border-slate-200 dark:border-slate-700 rounded-xl bg-white dark:bg-slate-800 text-slate-800 dark:text-slate-100 font-mono"
                    required
                  />
                </div>

                {/* Auto Description Engine Badge */}
                <div className="bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900/50 p-3 rounded-xl space-y-1.5">
                  <div className="flex items-center gap-1.5 text-indigo-700 dark:text-indigo-300 font-bold text-[11px]">
                    <Sparkles className="h-3.5 w-3.5 text-indigo-500" />
                    <span>Automatic Description Generation</span>
                  </div>
                  <p className="text-[10px] text-indigo-900/80 dark:text-indigo-300/80 leading-relaxed">
                    The system will automatically craft accredited, standardized descriptions for every registered certificate using its category, title, and issuing body.
                  </p>
                </div>

                {/* Live Preview List if user entered titles */}
                {bulkTitlesRaw.trim() && bulkIssuer.trim() && (
                  <div className="space-y-2">
                    <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400 flex items-center justify-between">
                      <span>Auto-Description Live Preview</span>
                      <span className="text-indigo-600 font-mono">
                        {bulkTitlesRaw.split(/[\n,]/).map(t => t.trim()).filter(Boolean).length} Certificate(s)
                      </span>
                    </p>
                    <div className="max-h-36 overflow-y-auto space-y-1.5 pr-1 text-[10px]">
                      {bulkTitlesRaw.split(/[\n,]/).map(t => t.trim()).filter(Boolean).slice(0, 3).map((title, idx) => (
                        <div key={idx} className="bg-slate-50 dark:bg-slate-950 p-2 rounded-lg border border-slate-200 dark:border-slate-800">
                          <span className="font-bold text-slate-800 dark:text-slate-200">{title}</span>
                          <p className="text-[9px] text-slate-500 italic mt-0.5 line-clamp-2">
                            "{generateAutoDescription(title, bulkIssuer, bulkCategory)}"
                          </p>
                        </div>
                      ))}
                      {bulkTitlesRaw.split(/[\n,]/).map(t => t.trim()).filter(Boolean).length > 3 && (
                        <p className="text-[9px] text-slate-400 italic text-center">
                          + {bulkTitlesRaw.split(/[\n,]/).map(t => t.trim()).filter(Boolean).length - 3} more items...
                        </p>
                      )}
                    </div>
                  </div>
                )}

                <button
                  type="submit"
                  className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-2.5 rounded-xl text-xs transition-all cursor-pointer flex items-center justify-center gap-2 shadow-sm"
                >
                  <ListPlus className="h-4 w-4" />
                  <span>
                    Register {bulkTitlesRaw.trim() ? bulkTitlesRaw.split(/[\n,]/).map(t => t.trim()).filter(Boolean).length : ''} Certificates in Bulk
                  </span>
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Right 2 columns: Standard lists alphabetically */}
        <div className="lg:col-span-2 space-y-6">
          {/* List of Registered System Certificates */}
          <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 p-6 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="font-bold text-xs text-slate-700 dark:text-slate-300 uppercase tracking-wider">System Allowed Certificates Pool</h4>
                <p className="text-[10px] text-slate-400">Standard references allowed in system recruitment filters.</p>
              </div>

              {/* Filter */}
              <div className="flex gap-2">
                <input 
                  type="text"
                  value={certSearch}
                  onChange={(e) => setCertSearch(e.target.value)}
                  placeholder="Search standard..."
                  className="px-2.5 py-1 text-[11px] border border-slate-200 dark:border-slate-750 rounded-lg dark:bg-slate-800 text-slate-100"
                />
                <select
                  value={certCategoryFilter}
                  onChange={(e) => setCertCategoryFilter(e.target.value)}
                  className="px-1.5 py-1 text-[11px] border border-slate-200 dark:border-slate-750 rounded-lg bg-white dark:bg-slate-800 text-slate-100"
                >
                  <option value="all">All types</option>
                  <option value="Academic">Academic</option>
                  <option value="Professional">Professional</option>
                  <option value="Technical">Technical</option>
                  <option value="Other">Other</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 max-h-[500px] overflow-y-auto pr-1">
              {filteredCertificates.map((c) => (
                <div key={c.id} className="p-3 bg-slate-50 dark:bg-slate-950 border border-slate-150 dark:border-slate-850 rounded-xl space-y-2 text-xs relative group flex flex-col justify-between">
                  <div className="space-y-1.5">
                    <div className="flex justify-between items-start gap-2">
                      <span className={`text-[9px] font-black px-1.5 py-0.2 rounded uppercase ${
                        c.status === 'active' ? 'bg-indigo-100 text-indigo-800' : 'bg-slate-200 text-slate-600 dark:bg-slate-800 dark:text-slate-400'
                      }`}>
                        {c.category} • {c.status}
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => startEditingCert(c)}
                          className="text-[9px] hover:underline font-bold text-indigo-600 dark:text-indigo-400 cursor-pointer"
                        >
                          Edit
                        </button>
                        <span className="text-slate-300">•</span>
                        <button
                          onClick={() => handleToggleDeprecateCertificate(c)}
                          className="text-[9px] hover:underline font-bold text-slate-500 cursor-pointer"
                          title="Toggle deprecate status"
                        >
                          {c.status === 'active' ? 'Deprecate' : 'Activate'}
                        </button>
                        <span className="text-slate-300">•</span>
                        <button
                          onClick={() => handleDeleteCertificate(c.id)}
                          className="text-[9px] font-bold text-rose-500 hover:underline cursor-pointer"
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                    <div>
                      <p className="font-extrabold text-slate-800 dark:text-white leading-tight break-words whitespace-normal">{c.name}</p>
                      <p className="text-[10px] text-indigo-600 font-bold pt-0.5">Issuer: {c.issuer}</p>
                    </div>
                    <p className="text-[10px] text-slate-400 leading-relaxed italic">"{c.description}"</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

      </div>
      </div>
      )}

    </div>
  );
}
