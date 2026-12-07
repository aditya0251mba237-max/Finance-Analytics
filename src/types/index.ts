export type Department = 'Consulting' | 'Finance' | 'HR Operations' | 'Sales';

export type RequisitionStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Open'
  | 'Rejected'
  | 'Filled'
  | 'Closed';

export type ApplicationStatus =
  | 'Applied'
  | 'Shortlisted'
  | 'Interview'
  | 'Offer'
  | 'Hired'
  | 'Rejected';

export type ApplicationSource =
  | 'Career site'
  | 'Referral'
  | 'Job board'
  | 'Agency';

export type InterviewRound = 'Screening' | 'Technical' | 'HR';

export type InterviewRecommendation = 'Move to offer' | 'Hold' | 'Reject';

export type OfferStatus =
  | 'Draft'
  | 'Pending Approval'
  | 'Approved'
  | 'Rejected'
  | 'Sent'
  | 'Accepted'
  | 'Declined';

export type UserRole =
  | 'Hiring Manager'
  | 'Recruiter'
  | 'HR Approver'
  | 'Management / Analyst';

export interface User {
  userId: string;
  name: string;
  role: UserRole;
  email: string;
  title: string;
}

export interface Requisition {
  reqId: string;
  jobTitle: string;
  department: Department;
  location: string;
  openings: number;
  targetCloseDate: string; // YYYY-MM-DD
  hiringManager: string;
  status: RequisitionStatus;
  approvedOn?: string;
  filledOn?: string;
  approverComments?: string;
  createdOn: string;
  description?: string;
}

export interface StatusHistoryItem {
  status: ApplicationStatus;
  timestamp: string; // ISO string
  changedBy: string;
}

export interface Application {
  candId: string;
  name: string;
  email: string;
  reqId: string;
  source: ApplicationSource;
  experienceYears: number;
  expectedCtcLpa: number;
  status: ApplicationStatus;
  appliedOn: string; // YYYY-MM-DD
  statusHistory: StatusHistoryItem[];
  notes?: string;
}

export interface Interview {
  interviewId: string;
  candId: string;
  round: InterviewRound;
  dateTime: string; // ISO datetime local YYYY-MM-DDTHH:mm
  interviewer: string;
  rating?: number; // 1 to 5
  recommendation?: InterviewRecommendation;
  comments?: string;
}

export interface Offer {
  offerId: string;
  candId: string;
  role: string;
  offeredCtcLpa: number;
  joiningDate: string; // YYYY-MM-DD
  approver: string;
  status: OfferStatus;
  approverComments?: string;
  justification?: string;
  letterBody?: string;
  createdOn: string;
}

export type ActivityEntityType =
  | 'Requisition'
  | 'Application'
  | 'Interview'
  | 'Offer'
  | 'Settings';

export interface ActivityLog {
  id: string;
  entityType: ActivityEntityType;
  entityId: string;
  actor: string;
  actorRole: UserRole;
  action: string;
  details: string;
  timestamp: string; // ISO timestamp
}

export interface AppSettings {
  targetTimeToFillDays: number;
  companyName: string;
  signatoryName: string;
  signatoryTitle: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info' | 'warning';
  message: string;
}

export type NavTab =
  | 'Home'
  | 'Requisitions'
  | 'Candidates'
  | 'Interviews'
  | 'Offers'
  | 'Approvals'
  | 'Reports'
  | 'Settings';

export type RouteState =
  | { tab: 'Home' }
  | { tab: 'Requisitions'; reqId?: string }
  | { tab: 'Candidates'; candId?: string }
  | { tab: 'Interviews' }
  | { tab: 'Offers'; offerId?: string }
  | { tab: 'Approvals' }
  | { tab: 'Reports' }
  | { tab: 'Settings' };
