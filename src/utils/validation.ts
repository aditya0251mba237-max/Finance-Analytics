import {
  Application,
  ApplicationStatus,
  Interview,
  Requisition,
} from '../types';
import { todayIso } from './dates';

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export const PIPELINE_ORDER: ApplicationStatus[] = [
  'Applied',
  'Shortlisted',
  'Interview',
  'Offer',
  'Hired',
];

export function isValidEmail(email: string): boolean {
  return EMAIL_REGEX.test(email.trim());
}

/**
 * Business rule:
 * Forward progression must follow Applied -> Shortlisted -> Interview -> Offer -> Hired
 * without skipping any intermediate stage. Moving to Rejected is allowed from any active stage.
 * Moving to Offer additionally requires at least one interview with recommendation "Move to offer".
 */
export function validateStageTransition(
  currentStatus: ApplicationStatus,
  targetStatus: ApplicationStatus,
  interviewsForCandidate: Interview[],
  hasAcceptedOffer: boolean
): { valid: boolean; reason?: string } {
  if (currentStatus === targetStatus) {
    return { valid: false, reason: 'Candidate is already in this stage.' };
  }

  if (targetStatus === 'Rejected') {
    if (currentStatus === 'Hired') {
      return {
        valid: false,
        reason: 'Hired candidates cannot be moved directly to Rejected.',
      };
    }
    return { valid: true };
  }

  if (currentStatus === 'Rejected') {
    return {
      valid: false,
      reason: 'Rejected applications cannot re-enter the pipeline.',
    };
  }

  const currentIndex = PIPELINE_ORDER.indexOf(currentStatus);
  const targetIndex = PIPELINE_ORDER.indexOf(targetStatus);

  if (targetIndex < currentIndex) {
    return {
      valid: false,
      reason: `Cannot move backwards from ${currentStatus} to ${targetStatus}.`,
    };
  }

  if (targetIndex - currentIndex > 1) {
    const nextExpected = PIPELINE_ORDER[currentIndex + 1];
    return {
      valid: false,
      reason: `Stage skipping is blocked. Candidate must move from ${currentStatus} to ${nextExpected} first.`,
    };
  }

  // Rule: Moving to Offer requires >= 1 interview with recommendation "Move to offer"
  if (targetStatus === 'Offer') {
    const hasMoveToOffer = interviewsForCandidate.some(
      (i) => i.recommendation === 'Move to offer'
    );
    if (!hasMoveToOffer) {
      return {
        valid: false,
        reason:
          'At least one interview with recommendation "Move to offer" is required before moving to Offer.',
      };
    }
  }

  // Rule: Candidate status becomes Hired when an offer is marked Accepted
  if (targetStatus === 'Hired' && !hasAcceptedOffer) {
    return {
      valid: false,
      reason:
        'Candidate moves to Hired automatically when their Offer is marked Accepted.',
    };
  }

  return { valid: true };
}

export interface RequisitionInput {
  jobTitle: string;
  department: string;
  location: string;
  openings: number | string;
  targetCloseDate: string;
  hiringManager: string;
  createdOn: string;
}

export function validateRequisition(
  input: RequisitionInput
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!input.jobTitle.trim()) {
    errors.jobTitle = 'Job title is required.';
  }
  if (!input.department) {
    errors.department = 'Department is required.';
  }
  if (!input.location.trim()) {
    errors.location = 'Location is required.';
  }

  const openingsNum = Number(input.openings);
  if (
    input.openings === '' ||
    Number.isNaN(openingsNum) ||
    !Number.isInteger(openingsNum) ||
    openingsNum < 1
  ) {
    errors.openings = 'Openings must be a whole number of at least 1.';
  }

  if (!input.hiringManager) {
    errors.hiringManager = 'Hiring manager is required.';
  }

  if (input.targetCloseDate && input.createdOn) {
    if (input.targetCloseDate <= input.createdOn) {
      errors.targetCloseDate = `Target close date must be after creation date (${input.createdOn}).`;
    }
  }

  return errors;
}

export interface ApplicationInput {
  name: string;
  email: string;
  reqId: string;
  source: string;
  experienceYears: number | string;
  expectedCtcLpa: number | string;
}

export function validateApplication(
  input: ApplicationInput,
  requisitions: Requisition[],
  existingApplications: Application[],
  editingCandId?: string
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!input.name.trim()) {
    errors.name = 'Candidate name is required.';
  }

  if (!input.email.trim()) {
    errors.email = 'Email address is required.';
  } else if (!isValidEmail(input.email)) {
    errors.email = 'Enter a valid email address (e.g., name@example.com).';
  }

  if (!input.reqId) {
    errors.reqId = 'Requisition is required.';
  } else {
    const req = requisitions.find((r) => r.reqId === input.reqId);
    if (!req) {
      errors.reqId = 'Selected requisition does not exist.';
    } else if (!editingCandId && req.status !== 'Open') {
      errors.reqId = `Only Open requisitions accept applications (${req.reqId} is ${req.status}).`;
    }
  }

  if (input.email.trim() && input.reqId) {
    const normalizedEmail = input.email.trim().toLowerCase();
    const duplicate = existingApplications.find(
      (a) =>
        a.reqId === input.reqId &&
        a.email.toLowerCase() === normalizedEmail &&
        a.candId !== editingCandId
    );
    if (duplicate) {
      errors.email = `Duplicate application blocked: ${input.email.trim()} has already applied to ${input.reqId}.`;
    }
  }

  if (!input.source) {
    errors.source = 'Application source is required.';
  }

  if (input.experienceYears !== '' && Number(input.experienceYears) < 0) {
    errors.experienceYears = 'Experience years cannot be negative.';
  }

  if (input.expectedCtcLpa !== '' && Number(input.expectedCtcLpa) < 0) {
    errors.expectedCtcLpa = 'Expected CTC cannot be negative.';
  }

  return errors;
}

export interface InterviewScheduleInput {
  candId: string;
  round: string;
  dateTime: string;
  interviewer: string;
}

export function validateInterviewSchedule(
  input: InterviewScheduleInput
): Record<string, string> {
  const errors: Record<string, string> = {};
  if (!input.candId) errors.candId = 'Candidate is required.';
  if (!input.round) errors.round = 'Interview round is required.';
  if (!input.dateTime) errors.dateTime = 'Date and time are required.';
  if (!input.interviewer.trim()) {
    errors.interviewer = 'Interviewer name is required.';
  }
  return errors;
}

export interface InterviewFeedbackInput {
  rating: number | string;
  recommendation: string;
  comments: string;
}

export function validateInterviewFeedback(
  input: InterviewFeedbackInput
): Record<string, string> {
  const errors: Record<string, string> = {};
  const ratingNum = Number(input.rating);
  if (
    input.rating === '' ||
    Number.isNaN(ratingNum) ||
    ratingNum < 1 ||
    ratingNum > 5
  ) {
    errors.rating = 'Rating must be between 1 and 5.';
  }
  if (!input.recommendation) {
    errors.recommendation = 'Recommendation is required.';
  }
  if (!input.comments.trim()) {
    errors.comments = 'Feedback comments are required.';
  }
  return errors;
}

export interface OfferInput {
  candId: string;
  role: string;
  offeredCtcLpa: number | string;
  joiningDate: string;
  approver: string;
  justification?: string;
}

export function needsCtcJustification(
  offeredCtcLpa: number | string,
  expectedCtcLpa?: number
): boolean {
  const offered = Number(offeredCtcLpa);
  if (Number.isNaN(offered) || !expectedCtcLpa || expectedCtcLpa <= 0) {
    return false;
  }
  return offered > expectedCtcLpa * 1.2;
}

export function validateOffer(
  input: OfferInput,
  candidateExpectedCtcLpa: number | undefined,
  requireJustificationForApproval: boolean
): Record<string, string> {
  const errors: Record<string, string> = {};

  if (!input.candId) errors.candId = 'Candidate is required.';
  if (!input.role.trim()) errors.role = 'Role title is required.';

  const ctcNum = Number(input.offeredCtcLpa);
  if (input.offeredCtcLpa === '' || Number.isNaN(ctcNum) || ctcNum <= 0) {
    errors.offeredCtcLpa = 'Offered CTC must be a positive number.';
  }

  if (!input.joiningDate) {
    errors.joiningDate = 'Joining date is required.';
  } else if (input.joiningDate <= todayIso()) {
    errors.joiningDate = `Joining date must be after today (${todayIso()}).`;
  }

  if (!input.approver) {
    errors.approver = 'Approver is required.';
  }

  if (
    requireJustificationForApproval &&
    needsCtcJustification(input.offeredCtcLpa, candidateExpectedCtcLpa) &&
    !input.justification?.trim()
  ) {
    errors.justification =
      'Offered CTC is more than 20% above expected CTC. Justification is required before sending for approval.';
  }

  return errors;
}
