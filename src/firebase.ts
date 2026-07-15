import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { 
  getFirestore, 
  collection, 
  getDocs, 
  setDoc, 
  doc, 
  query, 
  where 
} from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "AIzaSyBIj_9MEfeCxt8LCERWJ2SJOclG_LnOVio",
  authDomain: "dub-sunspot-x5xj8.firebaseapp.com",
  projectId: "dub-sunspot-x5xj8",
  storageBucket: "dub-sunspot-x5xj8.firebasestorage.app",
  messagingSenderId: "486249243050",
  appId: "1:486249243050:web:7b371d414b731320f44bd3"
};

export const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app, "ai-studio-hirelink-e3e31d2f-2eae-491b-ba73-4f5ec5562328");

// Helper to hash password securely with fallback for older browsers or restricted iframe settings
export async function hashPassword(password: string): Promise<string> {
  try {
    const msgBuffer = new TextEncoder().encode(password);
    const hashBuffer = await crypto.subtle.digest('SHA-256', msgBuffer);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  } catch (e) {
    let hash = 0;
    for (let i = 0; i < password.length; i++) {
      const char = password.charCodeAt(i);
      hash = (hash << 5) - hash + char;
      hash = hash & hash;
    }
    return 'fallback_' + Math.abs(hash).toString(16);
  }
}

// Helper for generating deterministic hashes for duplicate check
export function calculateSimpleHash(text: string): string {
  let hash = 0;
  const clean = text.toLowerCase().replace(/[^a-z0-9]/g, '');
  for (let i = 0; i < clean.length; i++) {
    const char = clean.charCodeAt(i);
    hash = (hash << 5) - hash + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return Math.abs(hash).toString(16);
}

// Simple Levenshtein distance for duplicate checking (90%+ match)
export function getSimilarity(s1: string, s2: string): number {
  const clean1 = s1.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
  const clean2 = s2.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim();
  
  if (clean1 === clean2) return 1.0;
  if (clean1.length === 0 || clean2.length === 0) return 0.0;
  
  const track = Array(clean2.length + 1).fill(null).map(() =>
    Array(clean1.length + 1).fill(null)
  );
  
  for (let i = 0; i <= clean1.length; i += 1) track[0][i] = i;
  for (let j = 0; j <= clean2.length; j += 1) track[j][0] = j;
  
  for (let j = 1; j <= clean2.length; j += 1) {
    for (let i = 1; i <= clean1.length; i += 1) {
      const indicator = clean1[i - 1] === clean2[j - 1] ? 0 : 1;
      track[j][i] = Math.min(
        track[j][i - 1] + 1, // deletion
        track[j - 1][i] + 1, // insertion
        track[j - 1][i - 1] + indicator // substitution
      );
    }
  }
  
  const distance = track[clean2.length][clean1.length];
  const maxLen = Math.max(clean1.length, clean2.length);
  return (maxLen - distance) / maxLen;
}

// 15 high-quality seed psychometric questions across 6 categories
export const seedQuestions = [
  // Cognitive Ability
  {
    id: "q_cog_1",
    category: "Cognitive Ability",
    difficulty: 1,
    question: "A factory produces 120 widgets in 6 hours. How many widgets can it produce in 15 hours at the same rate?",
    options: ["240 widgets", "300 widgets", "360 widgets", "400 widgets"],
    correctAnswer: 1, // 300 widgets
    marks: 1
  },
  {
    id: "q_cog_2",
    category: "Cognitive Ability",
    difficulty: 2,
    question: "If all Bloops are Razzles and all Razzles are Glimmers, which of the following statements must be true?",
    options: [
      "All Bloops are Glimmers",
      "All Glimmers are Bloops",
      "Some Razzles are not Glimmers",
      "None of the above"
    ],
    correctAnswer: 0, // All Bloops are Glimmers
    marks: 2
  },
  {
    id: "q_cog_3",
    category: "Cognitive Ability",
    difficulty: 3,
    question: "Complete the pattern: 2, 6, 12, 20, 30, ?. What is the next number?",
    options: ["36", "40", "42", "48"],
    correctAnswer: 2, // 42 (diffs: 4, 6, 8, 10, 12)
    marks: 3
  },
  
  // Work Ethic & Conscientiousness
  {
    id: "q_eth_1",
    category: "Work Ethic & Conscientiousness",
    difficulty: 1,
    question: "When faced with an ambiguous project directive, what is your most likely course of action?",
    options: [
      "Wait for further clarification before starting any work",
      "Proceed based on my own assumptions without seeking input",
      "Draft a proposed plan and proactively ask my manager for validation",
      "Delegate the project to someone else to avoid mistakes"
    ],
    correctAnswer: 2,
    marks: 1
  },
  {
    id: "q_eth_2",
    category: "Work Ethic & Conscientiousness",
    difficulty: 2,
    question: "Your team is running behind on a critical deadline because a colleague made a mistake. How do you handle this?",
    options: [
      "Point out the colleague's mistake to the director immediately to clear my name",
      "Quietly work on my own tasks and ignore the team's shared backlog",
      "Help the colleague resolve the block and work overtime together to meet the goal",
      "Suggest extending the deadline without offering any direct help"
    ],
    correctAnswer: 2,
    marks: 2
  },

  // Emotional Stability & Stress Tolerance
  {
    id: "q_emo_1",
    category: "Emotional Stability & Stress Tolerance",
    difficulty: 1,
    question: "How do you typically react when a client or recruiter gives harsh feedback on your performance?",
    options: [
      "Become defensive and explain why their assessment is incorrect",
      "Feel demoralized and avoid communicating with them further",
      "Stay calm, separate the emotion, and extract constructive insights to improve",
      "Accept the criticism passively but do not change my working style"
    ],
    correctAnswer: 2,
    marks: 1
  },
  {
    id: "q_emo_2",
    category: "Emotional Stability & Stress Tolerance",
    difficulty: 2,
    question: "An urgent system outage occurs 10 minutes before you are scheduled to leave for a personal commitment. What do you do?",
    options: [
      "Leave immediately and assume someone else will handle the outage",
      "Ensure the team is aware, initiate basic triage, coordinate handoff, and update stake-holders before leaving",
      "Panic and demand that my manager solve the issue",
      "Turn off my work phone to avoid being pulled into the issue"
    ],
    correctAnswer: 1,
    marks: 2
  },

  // Agreeableness & Team Fit
  {
    id: "q_agr_1",
    category: "Agreeableness & Team Fit",
    difficulty: 1,
    question: "A teammate expresses a design opinion that contradicts your own preferred approach. How do you respond?",
    options: [
      "Ignore their idea and implement mine anyway",
      "Argue passionately until they agree to my solution",
      "Listen actively to their reasoning, evaluate both trade-offs objectively, and seek a consensus",
      "Surrender my ideas instantly to avoid any conflict"
    ],
    correctAnswer: 2,
    marks: 1
  },
  {
    id: "q_agr_2",
    category: "Agreeableness & Team Fit",
    difficulty: 2,
    question: "You notice a team member is unusually quiet and seems overwhelmed by their workload. What do you do?",
    options: [
      "Mind my own business; everyone has their own work",
      "Complain to the director that they are dragging down the team's speed",
      "Check in with them privately, offer a sympathetic ear, and see if I can assist with any simple tasks",
      "Publicly ask them why they aren't finishing their assignments"
    ],
    correctAnswer: 2,
    marks: 2
  },

  // Openness to Experience
  {
    id: "q_ope_1",
    category: "Openness to Experience",
    difficulty: 1,
    question: "Your company introduces a new enterprise software that completely changes your daily workflows. What is your reaction?",
    options: [
      "Resist using it and continue with my old manual methods",
      "Accept the change grudgingly but make no effort to learn advanced features",
      "Embrace the change, review the documentation, and master the software early to help others",
      "Complain about the learning curve to my colleagues"
    ],
    correctAnswer: 2,
    marks: 1
  },
  {
    id: "q_ope_2",
    category: "Openness to Experience",
    difficulty: 2,
    question: "When assigned to solve a technical issue in a field or language you have never used before, what is your strategy?",
    options: [
      "Ask to be reassigned to a project that matches my existing skills",
      "View it as an exciting learning opportunity, research documentation, and build a prototype using best practices",
      "Copy code templates blindly from search engines without understanding them",
      "Work slowly and blame the unfamiliar language for any delays"
    ],
    correctAnswer: 1,
    marks: 2
  },

  // Integrity & Counterproductive Work Behavior
  {
    id: "q_int_1",
    category: "Integrity & Counterproductive Work Behavior",
    difficulty: 1,
    question: "You notice a minor bug in the application that could leak user names, but nobody else knows about it. What do you do?",
    options: [
      "Ignore it; it's too minor to worry about",
      "Report the security flaw immediately and offer to write a patch",
      "Keep it as a secret back-door to show off my debugging skills later",
      "Tell my close friends about the bug for fun"
    ],
    correctAnswer: 1,
    marks: 1
  },
  {
    id: "q_int_2",
    category: "Integrity & Counterproductive Work Behavior",
    difficulty: 2,
    question: "You accidentally delete a production record, but your manager suspects it was an automated system glitch. How do you reply?",
    options: [
      "Let them believe it was a glitch to protect my reputation",
      "Proactively take full ownership, explain how it happened, and outline the steps I've taken to restore it",
      "Blame the junior engineer who was working on a related branch",
      "Say nothing and pretend I am looking into the glitch"
    ],
    correctAnswer: 1,
    marks: 2
  }
];

// Seeding function
export async function seedDatabaseIfEmpty() {
  try {
    const qSnapshot = await getDocs(collection(db, 'globalQuestions'));
    if (qSnapshot.empty) {
      console.log("Seeding globalQuestions database...");
      for (const question of seedQuestions) {
        const hash = calculateSimpleHash(question.question);
        await setDoc(doc(db, 'globalQuestions', question.id), {
          category: question.category,
          difficulty: question.difficulty,
          question: question.question,
          options: question.options,
          correctAnswer: question.correctAnswer,
          marks: question.marks,
          duplicateCheckHash: hash,
          createdAt: new Date().toISOString(),
          createdBy: "system"
        });
      }
    }

    const cSnapshot = await getDocs(collection(db, 'companies'));
    if (cSnapshot.empty) {
      console.log("Seeding initial companies and jobs...");
      const mockCompanyId = "comp_kigali_tech";
      
      // Seed Company
      await setDoc(doc(db, 'companies', mockCompanyId), {
        name: "Kigali Tech Innovations",
        plan: "Growth",
        billingStatus: "Active",
        directorId: "director_kigali"
      });

      // Seed Recruiters & Directors (Users)
      await setDoc(doc(db, 'companies', mockCompanyId, 'users', 'director_kigali'), {
        email: "director@kigalitech.rw",
        role: "director",
        name: "Jean Bosco Kabera"
      });

      await setDoc(doc(db, 'companies', mockCompanyId, 'users', 'recruiter_claudine'), {
        email: "claudine@kigalitech.rw",
        role: "recruiter",
        name: "Claudine Umutoni",
        recruiterId: "rec_001"
      });

      // Seed Job 1
      await setDoc(doc(db, 'companies', mockCompanyId, 'jobs', 'job_software_eng'), {
        title: "Software Engineer",
        description: "We are seeking a talented Software Engineer based in Kigali (or remote globally) to design, develop, and maintain our enterprise job boards and matching engines. The ideal candidate should be proficient in modern React, Node.js, and cloud systems.",
        slug: "software-engineer-kigali-tech",
        status: "published",
        requirements: [
          "Proficient in TypeScript, React, and Node.js",
          "Understanding of Firebase and cloud databases",
          "Excellent communication and teamwork skills"
        ],
        requiredCertificate: "Bachelor's Degree in Computer Science",
        psychometricRequired: true,
        psychometricConfig: {
          distribution: "balanced",
          passScore: 60,
          categories: ["Cognitive Ability", "Work Ethic & Conscientiousness", "Emotional Stability & Stress Tolerance"]
        },
        examSiteUrl: "https://exams.kigalitech.rw/software-eng",
        examDurationMinutes: 60,
        examPassScore: 70,
        seoMeta: {
          title: "Software Engineer Job in Kigali, Rwanda | Kigali Tech Innovations",
          description: "Apply now for the Software Engineer role at Kigali Tech Innovations. Required: Bachelor's Degree in Computer Science.",
          keywords: ["software engineer", "kigali jobs", "rwanda developer", "tech careers"]
        },
        createdAt: new Date().toISOString(),
        createdBy: "recruiter_claudine"
      });

      // Seed Job 2
      await setDoc(doc(db, 'companies', mockCompanyId, 'jobs', 'job_ops_manager'), {
        title: "Operations Manager",
        description: "Seeking an experienced Operations Manager to streamline client recruitment, verify candidate backgrounds, and optimize logistics throughout East Africa. This role is based at our beautiful main office in Kigali, Rwanda.",
        slug: "operations-manager-kigali",
        status: "published",
        requirements: [
          "3+ years experience in business operations or logistics",
          "Fluency in English and Kinyarwanda",
          "Familiarity with HR systems and applicant flows"
        ],
        requiredCertificate: "Bachelor's Degree in Business Administration",
        psychometricRequired: true,
        psychometricConfig: {
          distribution: "intermediate",
          passScore: 60,
          categories: ["Work Ethic & Conscientiousness", "Agreeableness & Team Fit", "Emotional Stability & Stress Tolerance"]
        },
        examSiteUrl: "https://exams.kigalitech.rw/ops-manager",
        examDurationMinutes: 45,
        examPassScore: 65,
        seoMeta: {
          title: "Operations Manager Job in Kigali | Kigali Tech Innovations",
          description: "We are hiring an Operations Manager. Required degree: Bachelor's Degree in Business Administration.",
          keywords: ["operations", "kigali management", "rwanda hiring", "business ops"]
        },
        createdAt: new Date().toISOString(),
        createdBy: "recruiter_claudine"
      });

      // Seed a candidates document to start with
      await setDoc(doc(db, 'candidates', 'candidate_demo_id'), {
        name: "Eric Gakwaya",
        email: "eric@gakwaya.rw",
        phone: "+250 788 123 456",
        idCardUrl: "https://imagekit.io/hirelink/demo_id.jpg",
        certificateUrl: "https://imagekit.io/hirelink/demo_certificate.jpg",
        certificateName: "Bachelor's Degree in Computer Science",
        cvUrl: "https://imagekit.io/hirelink/demo_cv.pdf",
        profileComplete: true,
        createdAt: new Date().toISOString()
      });
    }
  } catch (error) {
    console.error("Error during database seeding:", error);
  }
}
