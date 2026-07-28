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
  Tag,
  Upload,
  Download,
  AlertCircle,
  CheckCircle2,
  FileCode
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

  // Question Entry Mode: 'single' | 'bulk'
  const [qRegisterMode, setQRegisterMode] = useState<'single' | 'bulk'>('single');

  // Bulk Question Upload States
  const [bulkQRawText, setBulkQRawText] = useState('');
  const [bulkQDefaultCategory, setBulkQDefaultCategory] = useState('Abstract Reasoning');
  const [bulkQDefaultDifficulty, setBulkQDefaultDifficulty] = useState<1 | 2 | 3>(2);
  const [bulkQDefaultMarks, setBulkQDefaultMarks] = useState<number>(2);
  const [parsedBulkQuestions, setParsedBulkQuestions] = useState<{
    id: string;
    category: string;
    difficulty: 1 | 2 | 3;
    marks: number;
    question: string;
    options: string[];
    correctAnswer: number;
    isValid: boolean;
    error?: string;
    isDuplicate?: boolean;
  }[]>([]);
  const [bulkQIsUploading, setBulkQIsUploading] = useState(false);
  const [bulkQSuccessMsg, setBulkQSuccessMsg] = useState<string | null>(null);
  const [bulkQErrorMsg, setBulkQErrorMsg] = useState<string | null>(null);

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

  // Handle Toolbar Insertion into active field (with smart text selection wrapping)
  const handleInsertSnippet = (snippet: string) => {
    let targetEl: HTMLInputElement | HTMLTextAreaElement | null = null;
    let currentVal = '';
    let setVal: (val: string) => void = () => {};

    if (targetField === 'question') {
      targetEl = questionInputRef.current;
      currentVal = qText;
      setVal = (v) => setQText(v);
    } else if (targetField === 'optionA') {
      targetEl = optionARef.current;
      currentVal = qOptionA;
      setVal = (v) => setQOptionA(v);
    } else if (targetField === 'optionB') {
      targetEl = optionBRef.current;
      currentVal = qOptionB;
      setVal = (v) => setQOptionB(v);
    } else if (targetField === 'optionC') {
      targetEl = optionCRef.current;
      currentVal = qOptionC;
      setVal = (v) => setQOptionC(v);
    } else if (targetField === 'optionD') {
      targetEl = optionDRef.current;
      currentVal = qOptionD;
      setVal = (v) => setQOptionD(v);
    }

    if (targetEl && targetEl.selectionStart !== null && targetEl.selectionEnd !== null) {
      const start = targetEl.selectionStart;
      const end = targetEl.selectionEnd;
      const selectedText = currentVal.substring(start, end);

      if (selectedText) {
        let wrappedSnippet = snippet;
        if (snippet.includes('bold text')) wrappedSnippet = snippet.replace('bold text', selectedText);
        else if (snippet.includes('italic text')) wrappedSnippet = snippet.replace('italic text', selectedText);
        else if (snippet.includes('underlined text')) wrappedSnippet = snippet.replace('underlined text', selectedText);
        else if (snippet.includes('code_snippet()')) wrappedSnippet = snippet.replace('code_snippet()', selectedText);
        else if (snippet.includes('important detail')) wrappedSnippet = snippet.replace('important detail', selectedText);

        const newVal = currentVal.substring(0, start) + wrappedSnippet + currentVal.substring(end);
        setVal(newVal);
        setTimeout(() => {
          targetEl?.focus();
          targetEl?.setSelectionRange(start, start + wrappedSnippet.length);
        }, 50);
        return;
      }
    }

    setVal(currentVal + (currentVal && !currentVal.endsWith(' ') ? ' ' : '') + snippet);
  };

  // Helper Parser for Bulk Question Upload
  const parseBulkQuestions = (
    rawText: string,
    defaultCategory: string,
    defaultDifficulty: 1 | 2 | 3,
    defaultMarks: number
  ) => {
    if (!rawText.trim()) return [];

    const results: {
      id: string;
      category: string;
      difficulty: 1 | 2 | 3;
      marks: number;
      question: string;
      options: string[];
      correctAnswer: number;
      isValid: boolean;
      error?: string;
      isDuplicate?: boolean;
    }[] = [];

    const trimmed = rawText.trim();

    // 1. Try JSON Array parsing
    if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
      try {
        const parsedArray = JSON.parse(trimmed);
        if (Array.isArray(parsedArray)) {
          parsedArray.forEach((item, idx) => {
            const qText = item.question || item.q || item.Question || '';
            let opts: string[] = [];
            if (Array.isArray(item.options)) {
              opts = item.options.map((o: any) => String(o).trim());
            } else if (item.optionA || item.OptionA) {
              opts = [
                String(item.optionA || item.OptionA || '').trim(),
                String(item.optionB || item.OptionB || '').trim(),
                String(item.optionC || item.OptionC || '').trim(),
                String(item.optionD || item.OptionD || '').trim(),
              ];
            }

            let correctIdx = 0;
            if (typeof item.correctAnswer === 'number') {
              correctIdx = item.correctAnswer;
            } else if (typeof item.correctAnswer === 'string') {
              const ca = item.correctAnswer.trim().toUpperCase();
              if (ca === 'A' || ca === '0') correctIdx = 0;
              else if (ca === 'B' || ca === '1') correctIdx = 1;
              else if (ca === 'C' || ca === '2') correctIdx = 2;
              else if (ca === 'D' || ca === '3') correctIdx = 3;
            }

            const category = item.category || defaultCategory;
            const difficulty = (item.difficulty === 1 || item.difficulty === 2 || item.difficulty === 3) ? item.difficulty : defaultDifficulty;
            const marks = typeof item.marks === 'number' ? item.marks : defaultMarks;

            const isValid = qText.length > 3 && opts.length >= 4 && opts.every(o => o.length > 0);
            results.push({
              id: `parse_json_${idx}_${Date.now()}`,
              category,
              difficulty,
              marks,
              question: qText.trim(),
              options: opts.slice(0, 4),
              correctAnswer: Math.min(Math.max(correctIdx, 0), 3),
              isValid,
              error: isValid ? undefined : 'Requires question statement and 4 non-empty option choices.'
            });
          });

          return results;
        }
      } catch (e) {
        // Fallback to CSV / Plaintext
      }
    }

    // 2. CSV / Line-by-Line parsing
    const lines = trimmed.split(/\r?\n/).map(l => l.trim()).filter(Boolean);

    // Check header
    const isCSVHeader = lines[0] && (lines[0].toLowerCase().includes('question') || lines[0].toLowerCase().includes('option'));
    const dataLines = isCSVHeader ? lines.slice(1) : lines;

    const parseCSVLine = (line: string): string[] => {
      const result: string[] = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const char = line[i];
        if (char === '"' || char === "'") {
          inQuotes = !inQuotes;
        } else if (char === ',' && !inQuotes) {
          result.push(current.trim().replace(/^["']|["']$/g, ''));
          current = '';
        } else {
          current += char;
        }
      }
      result.push(current.trim().replace(/^["']|["']$/g, ''));
      return result;
    };

    dataLines.forEach((line, idx) => {
      if (!line) return;
      const cols = parseCSVLine(line);

      if (cols.length >= 6) {
        let cat = cols[0];
        let qStr = cols[1];
        let optA = cols[2];
        let optB = cols[3];
        let optC = cols[4];
        let optD = cols[5];
        let correctRaw = cols[6];
        let diffRaw = cols[7];
        let marksRaw = cols[8];

        // Shift if no category column was provided
        if (cols.length < 9 && !['Abstract Reasoning', 'Numerical Reasoning', 'Verbal Logic', 'Situational Judgement', 'Cognitive Speed', 'General Technical'].includes(cols[0])) {
          cat = defaultCategory;
          qStr = cols[0];
          optA = cols[1];
          optB = cols[2];
          optC = cols[3];
          optD = cols[4];
          correctRaw = cols[5];
          diffRaw = cols[6];
        }

        let correctIdx = 0;
        if (correctRaw) {
          const ca = correctRaw.trim().toUpperCase();
          if (ca === 'A' || ca === '0') correctIdx = 0;
          else if (ca === 'B' || ca === '1') correctIdx = 1;
          else if (ca === 'C' || ca === '2') correctIdx = 2;
          else if (ca === 'D' || ca === '3') correctIdx = 3;
        }

        const difficulty = diffRaw ? (parseInt(diffRaw) as 1 | 2 | 3) || defaultDifficulty : defaultDifficulty;
        const marks = marksRaw ? parseInt(marksRaw) || defaultMarks : defaultMarks;

        const opts = [optA || '', optB || '', optC || '', optD || ''];
        const isValid = qStr.length > 2 && opts.every(o => o.trim().length > 0);

        results.push({
          id: `csv_${idx}_${Date.now()}`,
          category: cat || defaultCategory,
          difficulty: (difficulty >= 1 && difficulty <= 3) ? difficulty : defaultDifficulty,
          marks,
          question: qStr.trim(),
          options: opts,
          correctAnswer: correctIdx,
          isValid,
          error: isValid ? undefined : 'Missing question text or one of 4 options.'
        });
      }
    });

    return results;
  };

  const handleDownloadSampleCSV = () => {
    const csvHeader = "Category,Question,OptionA,OptionB,OptionC,OptionD,CorrectAnswer,Difficulty,Marks\n";
    const sampleRows = [
      `"Numerical Reasoning","Complete the sequence: 4, 9, 19, 39, [bold]79[/bold], __. What is the next number?","159","158","160","149","A",2,3`,
      `"Verbal Logic","Premise 1: All cybersecurity auditors hold CISA certifications. Premise 2: Some software engineers are auditors. What conclusion [underline]must[/underline] be valid?","All software engineers hold CISA certifications","Some software engineers hold CISA certifications","No software engineer holds a CISA certification","CISA certifications are restricted to auditors","B",2,2`,
      `"Abstract Reasoning","Given matrix Row 1 [⬡ → ⬢ → ▲], Row 2 [◆ → ◈ → ▼], Row 3 [◼ → ◻ → __]. Which geometric shape completes the pattern?","◯","△","⬤","⬕","B",3,4`,
      `"Situational Judgement","[Scenario]: A database migration fails in production. What is your immediate action?","Trigger rollback and notify team","Ignore failure","Blame junior developer","Delete log files","A",2,5`
    ].join("\n");

    const blob = new Blob([csvHeader + sampleRows], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'HireLink_Psychometric_Questions_Template.csv');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleDownloadSampleJSON = () => {
    const sampleData = [
      {
        category: "Numerical Reasoning",
        difficulty: 2,
        marks: 3,
        question: "Complete the sequence: 4, 9, 19, 39, [bold]79[/bold], __. What is the next number?",
        options: ["159", "158", "160", "149"],
        correctAnswer: 0
      },
      {
        category: "Verbal Logic",
        difficulty: 1,
        marks: 2,
        question: "Premise 1: All cybersecurity auditors hold CISA certifications. Premise 2: Some software engineers are auditors. What conclusion [underline]must[/underline] be valid?",
        options: ["All software engineers hold CISA certifications", "Some software engineers hold CISA certifications", "No software engineer holds a CISA certification", "CISA certifications are restricted to auditors"],
        correctAnswer: 1
      },
      {
        category: "Abstract Reasoning",
        difficulty: 3,
        marks: 4,
        question: "Given matrix Row 1 [⬡ → ⬢ → ▲], Row 2 [◆ → ◈ → ▼], Row 3 [◼ → ◻ → __]. Which geometric shape completes the pattern?",
        options: ["◯", "△", "⬤", "⬕"],
        correctAnswer: 1
      }
    ];

    const blob = new Blob([JSON.stringify(sampleData, null, 2)], { type: "application/json;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', 'HireLink_Psychometric_Questions_Template.json');
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleParseBulkQuestions = () => {
    if (!bulkQRawText.trim()) {
      setBulkQErrorMsg("Please paste CSV/JSON question text or upload a file first.");
      return;
    }

    setBulkQErrorMsg(null);
    setBulkQSuccessMsg(null);

    const parsed = parseBulkQuestions(bulkQRawText, bulkQDefaultCategory, bulkQDefaultDifficulty, bulkQDefaultMarks);
    
    // Duplicate check against existing globalQuestions
    const checked = parsed.map(p => {
      const isDup = globalQuestions.some(existing => 
        getSimilarity(existing.question.toLowerCase(), p.question.toLowerCase()) > 0.80
      );
      return { ...p, isDuplicate: isDup };
    });

    setParsedBulkQuestions(checked);

    if (checked.length === 0) {
      setBulkQErrorMsg("Unable to parse any question records from input. Please check the CSV/JSON format.");
    } else {
      setBulkQSuccessMsg(`Parsed ${checked.length} questions. ${checked.filter(q => q.isValid).length} valid, ${checked.filter(q => q.isDuplicate).length} duplicates detected.`);
    }
  };

  const handleFileUploadForBulkQuestions = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        setBulkQRawText(content);
        const parsed = parseBulkQuestions(content, bulkQDefaultCategory, bulkQDefaultDifficulty, bulkQDefaultMarks);
        const checked = parsed.map(p => {
          const isDup = globalQuestions.some(existing => 
            getSimilarity(existing.question.toLowerCase(), p.question.toLowerCase()) > 0.80
          );
          return { ...p, isDuplicate: isDup };
        });
        setParsedBulkQuestions(checked);
        setBulkQSuccessMsg(`✓ File loaded: "${file.name}". Parsed ${checked.length} questions.`);
      }
    };
    reader.readAsText(file);
  };

  const handleRemoveParsedQuestion = (id: string) => {
    setParsedBulkQuestions(prev => prev.filter(q => q.id !== id));
  };

  const handleConfirmUploadBulkQuestions = async () => {
    const validQuestions = parsedBulkQuestions.filter(q => q.isValid && !q.isDuplicate);
    if (validQuestions.length === 0) {
      alert("No valid, non-duplicate questions available to upload. Please review parsed items.");
      return;
    }

    setBulkQIsUploading(true);
    setBulkQErrorMsg(null);
    setBulkQSuccessMsg(null);

    try {
      let uploadedCount = 0;
      for (const q of validQuestions) {
        const hash = calculateSimpleHash(q.question);
        const qId = `gq_bulk_${Date.now()}_${Math.random().toString(36).substr(2, 5)}`;
        const newQuestion: GlobalQuestion = {
          id: qId,
          category: q.category,
          difficulty: q.difficulty,
          question: q.question.trim(),
          options: q.options.map(o => o.trim()),
          correctAnswer: q.correctAnswer,
          marks: q.marks,
          duplicateCheckHash: hash,
          createdAt: new Date().toISOString(),
          createdBy: 'Registrar (Bulk Upload)'
        };

        await setDoc(doc(db, 'globalQuestions', qId), newQuestion);
        uploadedCount++;
      }

      setBulkQSuccessMsg(`🎉 Successfully batch registered ${uploadedCount} psychometric question items into the Master Question Pool!`);
      setParsedBulkQuestions([]);
      setBulkQRawText('');
    } catch (err) {
      console.error("Error bulk uploading questions:", err);
      setBulkQErrorMsg("Failed to upload questions to database. Please try again.");
    } finally {
      setBulkQIsUploading(false);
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
            
            {/* Left Column: Register Question Form or Bulk Upload */}
            <div className="lg:col-span-6 bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
                <div>
                  <h3 className="text-sm font-extrabold text-slate-800 dark:text-white uppercase tracking-wider flex items-center gap-2">
                    <BrainCircuit className="h-4 w-4 text-indigo-600" />
                    Psychometric Question Registration
                  </h3>
                  <p className="text-[11px] text-slate-400">Registrar task to catalog validated question items into the master pool.</p>
                </div>

                {/* Entry Mode Switcher */}
                <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 shrink-0">
                  <button
                    type="button"
                    onClick={() => setQRegisterMode('single')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                      qRegisterMode === 'single'
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Single</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setQRegisterMode('bulk')}
                    className={`px-2.5 py-1 rounded-lg text-[11px] font-bold transition-all cursor-pointer flex items-center gap-1 ${
                      qRegisterMode === 'bulk'
                        ? 'bg-indigo-600 text-white shadow-2xs'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    <Upload className="h-3.5 w-3.5" />
                    <span>Bulk Upload</span>
                  </button>
                </div>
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

              {/* SINGLE QUESTION REGISTRATION FORM */}
              {qRegisterMode === 'single' && (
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
              )}

              {/* BULK UPLOAD QUESTIONS & ANSWERS MODE */}
              {qRegisterMode === 'bulk' && (
                <div className="space-y-5 text-xs">
                  {/* Top Banner & Sample Downloads */}
                  <div className="bg-slate-50 dark:bg-slate-950 p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-3">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                      <div>
                        <h4 className="font-bold text-slate-800 dark:text-white text-xs flex items-center gap-1.5">
                          <Upload className="h-4 w-4 text-indigo-600" />
                          Upload Questions & Answers in Bulk
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Upload CSV file, JSON file, or paste multi-line question data directly below.
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={handleDownloadSampleCSV}
                          className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-indigo-600 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer shadow-2xs"
                        >
                          <Download className="h-3.5 w-3.5 text-emerald-600" />
                          <span>Sample CSV</span>
                        </button>
                        <button
                          type="button"
                          onClick={handleDownloadSampleJSON}
                          className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:text-indigo-600 rounded-lg text-[11px] font-bold transition-all flex items-center gap-1 cursor-pointer shadow-2xs"
                        >
                          <Download className="h-3.5 w-3.5 text-amber-600" />
                          <span>Sample JSON</span>
                        </button>
                      </div>
                    </div>

                    {/* File Drag & Drop / Input Picker */}
                    <div className="border-2 border-dashed border-slate-300 dark:border-slate-800 hover:border-indigo-500 rounded-xl p-4 text-center bg-white dark:bg-slate-900 transition-all">
                      <input
                        type="file"
                        accept=".csv,.json,.txt"
                        onChange={handleFileUploadForBulkQuestions}
                        className="hidden"
                        id="bulk_q_file_input"
                      />
                      <label htmlFor="bulk_q_file_input" className="cursor-pointer space-y-1 block">
                        <div className="mx-auto w-10 h-10 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
                          <Upload className="h-5 w-5" />
                        </div>
                        <p className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                          Click to select or drag & drop .CSV or .JSON file
                        </p>
                        <p className="text-[10px] text-slate-400">
                          Supports CSV with headers (Category, Question, OptionA, OptionB, OptionC, OptionD, CorrectAnswer, Difficulty, Marks) or JSON array.
                        </p>
                      </label>
                    </div>
                  </div>

                  {/* Default Parameters for items missing category/difficulty/marks */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div className="space-y-1">
                      <label className="block font-bold text-slate-700 dark:text-slate-300 text-[11px]">Default Discipline</label>
                      <select
                        value={bulkQDefaultCategory}
                        onChange={(e) => setBulkQDefaultCategory(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2 text-xs font-bold"
                      >
                        <option value="Abstract Reasoning">Abstract Reasoning</option>
                        <option value="Numerical Reasoning">Numerical Reasoning</option>
                        <option value="Verbal Logic">Verbal Logic</option>
                        <option value="Situational Judgement">Situational Judgement</option>
                        <option value="Cognitive Speed">Cognitive Speed</option>
                        <option value="General Technical">General Technical</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block font-bold text-slate-700 dark:text-slate-300 text-[11px]">Default Difficulty</label>
                      <select
                        value={bulkQDefaultDifficulty}
                        onChange={(e) => setBulkQDefaultDifficulty(parseInt(e.target.value) as 1 | 2 | 3)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2 text-xs font-bold"
                      >
                        <option value={1}>L1 Basic</option>
                        <option value={2}>L2 Moderate</option>
                        <option value={3}>L3 Advanced</option>
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="block font-bold text-slate-700 dark:text-slate-300 text-[11px]">Default Marks</label>
                      <input
                        type="number"
                        min={1}
                        max={10}
                        value={bulkQDefaultMarks}
                        onChange={(e) => setBulkQDefaultMarks(parseInt(e.target.value) || 2)}
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-2 text-xs font-bold"
                      />
                    </div>
                  </div>

                  {/* Raw Text Input / Paste Box */}
                  <div className="space-y-1">
                    <label className="block font-bold text-slate-700 dark:text-slate-300 text-[11px]">
                      Direct CSV or JSON Raw Text
                    </label>
                    <textarea
                      value={bulkQRawText}
                      onChange={(e) => setBulkQRawText(e.target.value)}
                      rows={5}
                      placeholder={`Paste CSV or JSON questions here...\n\nExample CSV:\nCategory,Question,OptionA,OptionB,OptionC,OptionD,CorrectAnswer,Difficulty,Marks\n"Numerical Reasoning","What is 15% of 200?","20","30","40","50","B",2,3`}
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl p-3 font-mono text-[11px] leading-relaxed focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="flex items-center justify-between pt-1">
                    <span className="text-[10px] text-slate-400 font-mono">
                      Click below to parse and validate items before storing.
                    </span>
                    <button
                      type="button"
                      onClick={handleParseBulkQuestions}
                      className="px-5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl font-bold text-xs shadow-sm transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <Sparkles className="h-4 w-4" />
                      <span>Parse & Validate Input</span>
                    </button>
                  </div>

                  {/* Error / Success Notifications */}
                  {bulkQSuccessMsg && (
                    <div className="p-3 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 rounded-xl text-xs font-bold flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        {bulkQSuccessMsg}
                      </span>
                      <button onClick={() => setBulkQSuccessMsg(null)} className="text-emerald-700 hover:text-emerald-950 font-bold">✕</button>
                    </div>
                  )}

                  {bulkQErrorMsg && (
                    <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 text-red-900 dark:text-red-200 rounded-xl text-xs font-bold flex items-center justify-between">
                      <span className="flex items-center gap-1.5">
                        <AlertCircle className="h-4 w-4 text-red-600 shrink-0" />
                        {bulkQErrorMsg}
                      </span>
                      <button onClick={() => setBulkQErrorMsg(null)} className="text-red-700 hover:text-red-950 font-bold">✕</button>
                    </div>
                  )}

                  {/* Parsed Preview Table */}
                  {parsedBulkQuestions.length > 0 && (
                    <div className="space-y-3 pt-3 border-t border-slate-200 dark:border-slate-800">
                      <div className="flex items-center justify-between">
                        <h5 className="font-extrabold text-slate-800 dark:text-white uppercase tracking-wider text-[11px] flex items-center gap-1.5">
                          <FileCode className="h-4 w-4 text-indigo-600" />
                          Parsed Question Queue ({parsedBulkQuestions.length} Items)
                        </h5>

                        <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
                          Ready to Upload: {parsedBulkQuestions.filter(q => q.isValid && !q.isDuplicate).length}
                        </span>
                      </div>

                      <div className="max-h-64 overflow-y-auto space-y-2 pr-1">
                        {parsedBulkQuestions.map((pq, pIdx) => (
                          <div 
                            key={pq.id || pIdx} 
                            className={`p-3 rounded-xl border text-xs space-y-1.5 transition-all ${
                              !pq.isValid 
                                ? 'bg-red-50/60 dark:bg-red-950/30 border-red-200 dark:border-red-800'
                                : pq.isDuplicate 
                                ? 'bg-amber-50/60 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
                                : 'bg-white dark:bg-slate-950 border-slate-200 dark:border-slate-800'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex items-center gap-1.5">
                                <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
                                  {pq.category}
                                </span>
                                <span className="text-[10px] font-mono font-bold text-slate-500">
                                  L{pq.difficulty} • {pq.marks} Marks
                                </span>
                              </div>

                              <div className="flex items-center gap-2">
                                {!pq.isValid && (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-red-100 text-red-800 border border-red-200">
                                    Invalid Format
                                  </span>
                                )}
                                {pq.isDuplicate && (
                                  <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-900 border border-amber-300 flex items-center gap-1">
                                    <AlertTriangle className="h-3 w-3" /> Duplicate
                                  </span>
                                )}
                                <button
                                  type="button"
                                  onClick={() => handleRemoveParsedQuestion(pq.id)}
                                  className="text-slate-400 hover:text-red-600 transition-colors cursor-pointer p-0.5"
                                  title="Remove from batch"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </div>
                            </div>

                            <div className="font-bold text-slate-800 dark:text-slate-200 text-xs">
                              <FormattedQuestionText text={pq.question} />
                            </div>

                            <div className="grid grid-cols-2 gap-1 text-[11px] text-slate-600 dark:text-slate-400 font-mono">
                              {pq.options.map((opt, oIdx) => (
                                <div 
                                  key={oIdx} 
                                  className={`px-2 py-1 rounded border truncate ${
                                    pq.correctAnswer === oIdx 
                                      ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-300 dark:border-emerald-800 font-bold text-emerald-900 dark:text-emerald-200' 
                                      : 'bg-slate-50 dark:bg-slate-900 border-slate-200 dark:border-slate-800'
                                  }`}
                                >
                                  <span>{String.fromCharCode(65 + oIdx)}. {opt}</span>
                                  {pq.correctAnswer === oIdx && <span className="ml-1 text-emerald-600">✓</span>}
                                </div>
                              ))}
                            </div>
                          </div>
                        ))}
                      </div>

                      <div className="pt-2 flex items-center justify-between">
                        <span className="text-[11px] font-mono text-slate-400">
                          Only valid, non-duplicate questions will be saved.
                        </span>
                        <button
                          type="button"
                          onClick={handleConfirmUploadBulkQuestions}
                          disabled={bulkQIsUploading || parsedBulkQuestions.filter(q => q.isValid && !q.isDuplicate).length === 0}
                          className={`px-6 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md flex items-center gap-2 cursor-pointer ${
                            bulkQIsUploading || parsedBulkQuestions.filter(q => q.isValid && !q.isDuplicate).length === 0
                              ? 'bg-slate-300 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
                              : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                          }`}
                        >
                          {bulkQIsUploading ? (
                            <span>Registering Batch...</span>
                          ) : (
                            <>
                              <CheckCircle className="h-4 w-4" />
                              <span>
                                Upload {parsedBulkQuestions.filter(q => q.isValid && !q.isDuplicate).length} Questions to Master Pool
                              </span>
                            </>
                          )}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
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
