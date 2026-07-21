import React, { useState, useEffect } from 'react';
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
  BookOpen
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
          const jobsSnap = await getDocs(collection(db, 'companies', compDoc.id, 'jobs'));
          jobsSnap.docs.forEach(jDoc => {
            const jData = jDoc.data() as Job;
            jData.id = jDoc.id;
            jData.companyId = compDoc.id;
            
            // Check if this examiner is assigned by email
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
          createdBy: loggedInUser?.uid || 'examiner'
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

  // 3. Add a new question to active exam state
  const handleAddQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!exam || !selectedJob) return;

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
      marks: Number(marks) || 5
    };

    const updatedExam: Exam = {
      ...exam,
      questions: [...exam.questions, newQuestion]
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
    setActionLoading(true);
    setMessage(null);

    const updatedQuestions = exam.questions.filter(q => q.id !== qId);
    const updatedExam: Exam = {
      ...exam,
      questions: updatedQuestions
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
            {loading ? "Loading assigned vacancies... Please wait..." : "Saving exam criteria... Please wait..."}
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

              {/* Add Question Card */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-150 dark:border-slate-800 p-6 space-y-4">
                <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 flex items-center gap-1.5 border-b border-slate-100 dark:border-slate-800 pb-3">
                  <Plus className="h-4.5 w-4.5 text-indigo-600" />
                  Create Multiple Choice Question
                </h3>

                <form onSubmit={handleAddQuestion} className="space-y-4 text-xs text-slate-700 dark:text-slate-300">
                  
                  {/* Question Statement */}
                  <div className="space-y-1">
                    <label className="block font-bold text-slate-600 dark:text-slate-400">Question Statement</label>
                    <textarea
                      value={questionText}
                      onChange={(e) => setQuestionText(e.target.value)}
                      rows={3}
                      placeholder="Enter the technical or academic question here..."
                      className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl p-3 text-xs focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      required
                    />
                  </div>

                  {/* Options Stack */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="block font-bold text-slate-600 dark:text-slate-400">Option A (Index 0)</label>
                      <input
                        type="text"
                        value={option1}
                        onChange={(e) => setOption1(e.target.value)}
                        placeholder="Option A statement"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl p-2.5 text-xs focus:outline-none"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-bold text-slate-600 dark:text-slate-400">Option B (Index 1)</label>
                      <input
                        type="text"
                        value={option2}
                        onChange={(e) => setOption2(e.target.value)}
                        placeholder="Option B statement"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl p-2.5 text-xs focus:outline-none"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-bold text-slate-600 dark:text-slate-400">Option C (Index 2 - Optional)</label>
                      <input
                        type="text"
                        value={option3}
                        onChange={(e) => setOption3(e.target.value)}
                        placeholder="Option C statement"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl p-2.5 text-xs focus:outline-none"
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="block font-bold text-slate-600 dark:text-slate-400">Option D (Index 3 - Optional)</label>
                      <input
                        type="text"
                        value={option4}
                        onChange={(e) => setOption4(e.target.value)}
                        placeholder="Option D statement"
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl p-2.5 text-xs focus:outline-none"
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
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl p-2.5 text-xs cursor-pointer focus:outline-none"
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
                        className="w-full bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-850 rounded-xl p-2.5 text-xs focus:outline-none"
                        required
                      />
                    </div>
                  </div>

                  <button
                    type="submit"
                    className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-extrabold py-3 px-4 rounded-xl transition-all shadow-sm flex items-center justify-center gap-1.5 cursor-pointer text-xs uppercase"
                  >
                    <Plus className="h-4.5 w-4.5" />
                    <span>Save Question to Pool</span>
                  </button>

                </form>
              </div>

              {/* Existing Questions List */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-150 dark:border-slate-800 p-6 space-y-4">
                <h3 className="text-sm font-extrabold text-slate-800 dark:text-slate-100 border-b border-slate-100 dark:border-slate-800 pb-3">
                  Design Audit Tracker: Current Questions ({exam.questions.length})
                </h3>

                {exam.questions.length === 0 ? (
                  <p className="text-xs text-slate-400 italic py-4 text-center">No questions created yet for this exam pool.</p>
                ) : (
                  <div className="space-y-4">
                    {exam.questions.map((q, idx) => (
                      <div key={q.id} className="border border-slate-100 dark:border-slate-800 rounded-xl p-4 space-y-3 hover:border-slate-200 dark:hover:border-slate-700 transition-all text-xs">
                        <div className="flex justify-between items-start gap-4">
                          <h4 className="font-extrabold text-slate-800 dark:text-slate-100 flex-1">
                            Q{idx + 1}. {q.question}
                          </h4>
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
                                <span>{String.fromCharCode(65 + oIdx)}. {opt}</span>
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
