import { Requisition, User } from '../types';

export interface PermissionResult {
  allowed: boolean;
  reason?: string;
}

/**
 * Role-Based Access Control (RBAC) rules:
 * - Hiring Manager: create requisitions; view & edit only own requisitions, their applicants, ratings, and offers.
 * - Recruiter (primary): full access to requisitions (create/edit/submit/close), applications, interviews, offers.
 * - HR Approver: approve/reject pending requisitions & offers; read-only elsewhere.
 * - Management / Analyst: read-only access to Home dashboard and Reports.
 */
export function canAccessTab(user: User, tab: string): boolean {
  if (user.role === 'Management / Analyst') {
    return tab === 'Home' || tab === 'Reports' || tab === 'Settings';
  }
  return true;
}

export function canViewRequisition(user: User, req: Requisition): boolean {
  if (user.role === 'Hiring Manager') {
    return req.hiringManager === user.name;
  }
  return true;
}

export function canCreateRequisition(user: User): PermissionResult {
  if (user.role === 'Hiring Manager' || user.role === 'Recruiter') {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason: 'Only Hiring Managers and Recruiters can create requisitions.',
  };
}

export function canEditRequisition(
  user: User,
  req: Requisition
): PermissionResult {
  if (req.status !== 'Draft' && req.status !== 'Rejected') {
    return {
      allowed: false,
      reason: `Only Draft or Rejected requisitions can be edited (currently ${req.status}).`,
    };
  }
  if (user.role === 'Recruiter') return { allowed: true };
  if (user.role === 'Hiring Manager') {
    if (req.hiringManager === user.name) return { allowed: true };
    return {
      allowed: false,
      reason: 'Hiring Managers can only edit their own requisitions.',
    };
  }
  return {
    allowed: false,
    reason: 'Your role does not allow editing requisitions.',
  };
}

export function canCloseRequisition(
  user: User,
  req: Requisition
): PermissionResult {
  if (req.status !== 'Open') {
    return {
      allowed: false,
      reason: 'Only Open requisitions can be closed.',
    };
  }
  if (user.role === 'Recruiter') return { allowed: true };
  if (user.role === 'Hiring Manager' && req.hiringManager === user.name) {
    return { allowed: true };
  }
  return {
    allowed: false,
    reason: 'Only Recruiters or the owning Hiring Manager can close a requisition.',
  };
}

export function canApproveOrReject(user: User): PermissionResult {
  if (user.role === 'HR Approver') return { allowed: true };
  return {
    allowed: false,
    reason: 'Only HR Approvers can approve or reject pending items.',
  };
}

export function canManageCandidates(user: User): PermissionResult {
  if (user.role === 'Recruiter') return { allowed: true };
  return {
    allowed: false,
    reason: 'Only Recruiters can add or move candidate applications.',
  };
}

export function canScheduleOrReviewInterview(user: User): PermissionResult {
  if (user.role === 'Recruiter') return { allowed: true };
  return {
    allowed: false,
    reason: 'Only Recruiters can schedule interviews and record feedback.',
  };
}

export function canManageOffers(user: User): PermissionResult {
  if (user.role === 'Recruiter') return { allowed: true };
  return {
    allowed: false,
    reason: 'Only Recruiters can create, send, or update candidate offers.',
  };
}
