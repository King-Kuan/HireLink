import { Candidate, Application } from '../types';

export interface ProfileValidationDetail {
  isComplete: boolean;
  missingFields: string[];
  missingCount: number;
  totalChecks: number;
  completionPercentage: number;
  checks: {
    hasName: boolean;
    hasPhone: boolean;
    hasIdCardNumber: boolean;
    hasIdCardApproval: boolean;
    hasGender: boolean;
    hasDob: boolean;
    hasMaritalStatus: boolean;
    hasHobbies: boolean;
    hasBio: boolean;
    hasLanguages: boolean;
    hasFamilyOrParents: boolean;
    hasReferences: boolean;
    hasCertificates: boolean;
    hasCv: boolean;
    hasIdCardDoc: boolean;
    hasPassportPhoto: boolean;
    hasEducation: boolean;
    hasExperience: boolean;
    notBanned: boolean;
  };
}

/**
 * Validates whether a candidate profile meets all mandatory institutional requirements.
 * Used across HomePanel, CandidatePanel, RecruiterPanel, and DirectorPanel to guarantee
 * consistent standards throughout the platform.
 */
export function validateCandidateProfile(candidate: Candidate | null | undefined): ProfileValidationDetail {
  if (!candidate) {
    return {
      isComplete: false,
      missingFields: ['Candidate profile record not found. Please log in and set up your profile.'],
      missingCount: 18,
      totalChecks: 18,
      completionPercentage: 0,
      checks: {
        hasName: false,
        hasPhone: false,
        hasIdCardNumber: false,
        hasIdCardApproval: false,
        hasGender: false,
        hasDob: false,
        hasMaritalStatus: false,
        hasHobbies: false,
        hasBio: false,
        hasLanguages: false,
        hasFamilyOrParents: false,
        hasReferences: false,
        hasCertificates: false,
        hasCv: false,
        hasIdCardDoc: false,
        hasPassportPhoto: false,
        hasEducation: false,
        hasExperience: false,
        notBanned: true
      }
    };
  }

  const hasName = Boolean(candidate.name && candidate.name.trim().length > 0);
  const hasPhone = Boolean(candidate.phone && candidate.phone.trim().length > 0);
  const hasIdCardNumber = Boolean(candidate.idCardNumber && candidate.idCardNumber.trim().length > 0);
  const hasIdCardApproval = Boolean(candidate.idCardApproved);
  const hasGender = Boolean(candidate.gender && candidate.gender.trim().length > 0);
  const hasDob = Boolean(candidate.dob && candidate.dob.trim().length > 0);
  const hasMaritalStatus = Boolean(candidate.maritalStatus && candidate.maritalStatus.trim().length > 0);
  const hasHobbies = Boolean(candidate.hobbies && candidate.hobbies.trim().length > 0);
  const hasBio = Boolean(candidate.bio && candidate.bio.trim().length > 0);
  const hasLanguages = Array.isArray(candidate.languages) && candidate.languages.length > 0;
  const hasFamilyOrParents = (Array.isArray(candidate.familyMembers) && candidate.familyMembers.length > 0) || 
                             Boolean(candidate.parentsInfo && candidate.parentsInfo.trim().length > 0);
  const hasReferences = Array.isArray(candidate.references) && candidate.references.length >= 3;
  const hasCertificates = (Array.isArray(candidate.certificates) && candidate.certificates.length > 0 && candidate.certificates.some(c => c.name && c.url)) ||
                          (Boolean(candidate.certificateName && candidate.certificateName.trim()) && Boolean(candidate.certificateUrl && candidate.certificateUrl.trim()));
  const hasCv = Boolean(candidate.cvUrl && candidate.cvUrl.trim().length > 0);
  const hasIdCardDoc = Boolean(candidate.idCardUrl && candidate.idCardUrl.trim().length > 0);
  const hasPassportPhoto = Boolean(candidate.passportPhotoUrl && candidate.passportPhotoUrl.trim().length > 0);
  const hasEducation = Array.isArray(candidate.educations) && candidate.educations.length > 0;
  const hasExperience = Array.isArray(candidate.experiences) && candidate.experiences.length > 0;
  const notBanned = !candidate.banned;

  const missingFields: string[] = [];

  if (!notBanned) missingFields.push('Account Status: Account is flagged or banned');
  if (!hasName) missingFields.push('Full Legal Name');
  if (!hasPhone) missingFields.push('Primary Contact Phone Number');
  if (!hasIdCardNumber) missingFields.push('National ID Card Number');
  if (!hasIdCardApproval) missingFields.push('National ID Confirmation & Approval (Confirm your ID in profile)');
  if (!hasGender) missingFields.push('Gender Specification');
  if (!hasDob) missingFields.push('Date of Birth');
  if (!hasMaritalStatus) missingFields.push('Marital Status');
  if (!hasBio) missingFields.push('Professional Summary / Bio');
  if (!hasHobbies) missingFields.push('Hobbies / Personal Interests');
  if (!hasLanguages) missingFields.push('Spoken & Written Languages (at least 1 language)');
  if (!hasFamilyOrParents) missingFields.push('Parent / Guardian or Family Contact Details');
  if (!hasReferences) missingFields.push('Character References (minimum 3 required)');
  if (!hasCertificates) missingFields.push('Academic / Professional Certificate (upload at least 1 verified certificate)');
  if (!hasCv) missingFields.push('CV / Resume Document Upload');
  if (!hasIdCardDoc) missingFields.push('National ID Card Document Scan Upload');
  if (!hasPassportPhoto) missingFields.push('Passport-Sized Photograph Upload');
  if (!hasEducation) missingFields.push('Educational Background (at least 1 academic degree or diploma)');
  if (!hasExperience) missingFields.push('Work Experience (at least 1 employment record)');

  const totalChecks = 18;
  const passedChecks = totalChecks - missingFields.filter(f => !f.startsWith('Account Status')).length;
  const completionPercentage = Math.round((Math.max(0, passedChecks) / totalChecks) * 100);

  const isComplete = missingFields.length === 0;

  return {
    isComplete,
    missingFields,
    missingCount: missingFields.length,
    totalChecks,
    completionPercentage,
    checks: {
      hasName,
      hasPhone,
      hasIdCardNumber,
      hasIdCardApproval,
      hasGender,
      hasDob,
      hasMaritalStatus,
      hasHobbies,
      hasBio,
      hasLanguages,
      hasFamilyOrParents,
      hasReferences,
      hasCertificates,
      hasCv,
      hasIdCardDoc,
      hasPassportPhoto,
      hasEducation,
      hasExperience,
      notBanned
    }
  };
}

/**
 * Checks if a candidate's profile is complete.
 */
export function isCandidateProfileComplete(candidate: Candidate | null | undefined): boolean {
  return validateCandidateProfile(candidate).isComplete;
}

/**
 * Checks whether an application is eligible to be received and reviewed by the Recruiter and Director.
 * Rules:
 * 1. The candidate profile MUST be complete (no uncompleted profiles can be received).
 * 2. The candidate MUST have completed the psychometric test (no applications pending psychometric assessment).
 * 3. The application must not be in an uncompleted pre-test stage ('applied' or 'psychometric' without completion).
 */
export function isApplicationEligibleForRecruiterAndDirector(
  app: Application,
  candidate?: Candidate | null
): boolean {
  if (!app) return false;

  // 1. Candidate profile check: if candidate record is provided, verify it is complete
  if (candidate) {
    const profileValidation = validateCandidateProfile(candidate);
    if (!profileValidation.isComplete) {
      return false;
    }
  } else {
    // If candidate object is not passed, check application snapshot fields
    const hasCoreDocs = Boolean(app.cvUrl && app.idCardUrl && app.passportPhotoUrl);
    const hasIdNum = Boolean(app.idCardNumber || app.candidateIdCardNumber);
    const hasEdu = Boolean(Array.isArray(app.educations) && app.educations.length > 0);
    const hasExp = Boolean(Array.isArray(app.experiences) && app.experiences.length > 0);
    const hasRefs = Boolean(Array.isArray(app.references) && app.references.length >= 3);
    if (!hasCoreDocs || !hasIdNum || !hasEdu || !hasExp || !hasRefs) {
      return false;
    }
  }

  // 2. Psychometric Test Completion check:
  // An application in 'psychometric' stage has NOT finished the psychometric test yet.
  if (app.stage === 'psychometric') {
    return false;
  }

  // An application in initial 'applied' stage has NOT been processed through psychometrics.
  if (app.stage === 'applied') {
    return false;
  }

  // If psychometric test was taken, it must either be passed or scored
  const hasPsychometricRecord = Boolean(
    app.psychometricCompletedAt || 
    app.psychometricPassed !== undefined || 
    app.psychometricScore !== undefined
  );

  // If application is in screening, shortlisted, exam, waiting_list, interview, or offer,
  // it must have completed psychometrics
  if (!hasPsychometricRecord && app.stage !== 'screening' && app.stage !== 'shortlisted' && app.stage !== 'exam' && app.stage !== 'waiting_list' && app.stage !== 'interview' && app.stage !== 'offer') {
    return false;
  }

  // Must not be banned
  if (app.banned) {
    return false;
  }

  return true;
}
