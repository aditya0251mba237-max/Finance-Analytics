import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { createSeedData, TalentTrackData } from '../data/seed';
import {
  ActivityEntityType,
  ActivityLog,
  Application,
  ApplicationStatus,
  AppSettings,
  Interview,
  InterviewRecommendation,
  Offer,
  OfferStatus,
  Requisition,
  RequisitionStatus,
  RouteState,
  ToastMessage,
  User,
} from '../types';
import { nowIso, todayIso } from '../utils/dates';
import {
  canApproveOrReject,
  canCloseRequisition,
  canCreateRequisition,
  canEditRequisition,
  canManageCandidates,
  canManageOffers,
  canScheduleOrReviewInterview,
} from '../utils/permissions';
import {
  validateApplication,
  validateInterviewFeedback,
  validateInterviewSchedule,
  validateOffer,
  validateRequisition,
  validateStageTransition,
} from '../utils/validation';

const STORAGE_KEY = 'talenttrack_state_v1';

interface PersistedState extends TalentTrackData {
  currentUserId: string;
}

function loadInitialState(): PersistedState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as PersistedState;
      if (
        parsed &&
        Array.isArray(parsed.users) &&
        Array.isArray(parsed.requisitions) &&
        Array.isArray(parsed.applications)
      ) {
        return parsed;
      }
    }
  } catch {
    // Fallback to clean seed if localStorage is unreadable or corrupt
  }
  const seed = createSeedData();
  return {
    ...seed,
    currentUserId: 'USR-03', // Recruiter is the primary user
  };
}

function nextId(prefix: string, existingIds: string[], padLength: number): string {
  let maxNum = prefix === 'REQ' ? 1000 : 0;
  for (const id of existingIds) {
    const parts = id.split('-');
    const num = Number(parts[1]);
    if (!Number.isNaN(num) && num > maxNum) {
      maxNum = num;
    }
  }
  const next = maxNum + 1;
  return `${prefix}-${String(next).padStart(padLength, '0')}`;
}

interface ActionResult {
  ok: boolean;
  id?: string;
  error?: string;
}

interface TalentTrackContextValue {
  users: User[];
  currentUser: User;
  setCurrentUserId: (userId: string) => void;
  requisitions: Requisition[];
  applications: Application[];
  interviews: Interview[];
  offers: Offer[];
  activityLog: ActivityLog[];
  settings: AppSettings;
  route: RouteState;
  setRoute: (route: RouteState) => void;
  toasts: ToastMessage[];
  addToast: (type: ToastMessage['type'], message: string) => void;
  dismissToast: (id: string) => void;
  pendingApprovalsCount: number;

  // Actions
  saveRequisition: (
    payload: Omit<Requisition, 'reqId' | 'createdOn' | 'status'> & {
      reqId?: string;
      createdOn?: string;
    },
    targetStatus: 'Draft' | 'Pending Approval'
  ) => ActionResult;
  approveRequisition: (reqId: string, comments?: string) => ActionResult;
  rejectRequisition: (reqId: string, comments: string) => ActionResult;
  closeRequisition: (reqId: string) => ActionResult;

  createApplication: (
    payload: Omit<
      Application,
      'candId' | 'status' | 'appliedOn' | 'statusHistory'
    >
  ) => ActionResult;
  moveApplicationStage: (
    candId: string,
    targetStatus: ApplicationStatus
  ) => ActionResult;

  scheduleInterview: (
    payload: Omit<Interview, 'interviewId'>
  ) => ActionResult;
  recordInterviewFeedback: (
    interviewId: string,
    feedback: {
      rating: number;
      recommendation: InterviewRecommendation;
      comments: string;
    }
  ) => ActionResult;

  saveOffer: (
    payload: Omit<Offer, 'offerId' | 'status' | 'createdOn'> & {
      offerId?: string;
      createdOn?: string;
    },
    targetStatus: 'Draft' | 'Pending Approval'
  ) => ActionResult;
  approveOffer: (offerId: string, comments?: string) => ActionResult;
  rejectOffer: (offerId: string, comments: string) => ActionResult;
  updateOfferStatus: (offerId: string, nextStatus: OfferStatus) => ActionResult;
  updateOfferLetterBody: (offerId: string, letterBody: string) => void;

  updateSettings: (next: Partial<AppSettings>) => void;
  resetDemoData: () => void;
}

const TalentTrackContext = createContext<TalentTrackContextValue | null>(null);

export const TalentTrackProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [state, setState] = useState<PersistedState>(() => loadInitialState());
  const [route, setRoute] = useState<RouteState>({ tab: 'Home' });
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore quota errors in restricted storage environments
    }
  }, [state]);

  const currentUser = useMemo(() => {
    return (
      state.users.find((u) => u.userId === state.currentUserId) || state.users[2]
    );
  }, [state.users, state.currentUserId]);

  const addToast = (type: ToastMessage['type'], message: string) => {
    const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4200);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const makeLogEntry = (
    entityType: ActivityEntityType,
    entityId: string,
    action: string,
    details: string,
    user: User = currentUser
  ): ActivityLog => ({
    id: `ACT-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    entityType,
    entityId,
    actor: user.name,
    actorRole: user.role,
    action,
    details,
    timestamp: nowIso(),
  });

  const setCurrentUserId = (userId: string) => {
    const nextUser = state.users.find((u) => u.userId === userId);
    if (!nextUser) return;
    setState((prev) => ({ ...prev, currentUserId: userId }));
    // Redirect Management / Analyst away from restricted tabs
    if (
      nextUser.role === 'Management / Analyst' &&
      route.tab !== 'Home' &&
      route.tab !== 'Reports' &&
      route.tab !== 'Settings'
    ) {
      setRoute({ tab: 'Home' });
    }
    addToast('info', `Switched role to ${nextUser.name} (${nextUser.role})`);
  };

  const saveRequisition: TalentTrackContextValue['saveRequisition'] = (
    payload,
    targetStatus
  ) => {
    const existing = payload.reqId
      ? state.requisitions.find((r) => r.reqId === payload.reqId)
      : undefined;

    if (existing) {
      const perm = canEditRequisition(currentUser, existing);
      if (!perm.allowed) {
        addToast('error', perm.reason || 'Permission denied.');
        return { ok: false, error: perm.reason };
      }
    } else {
      const perm = canCreateRequisition(currentUser);
      if (!perm.allowed) {
        addToast('error', perm.reason || 'Permission denied.');
        return { ok: false, error: perm.reason };
      }
    }

    const createdOn = existing?.createdOn || payload.createdOn || todayIso();
    const errors = validateRequisition({
      ...payload,
      createdOn,
    });
    const firstError = Object.values(errors)[0];
    if (firstError) {
      addToast('error', firstError);
      return { ok: false, error: firstError };
    }

    const reqId =
      existing?.reqId ||
      nextId(
        'REQ',
        state.requisitions.map((r) => r.reqId),
        4
      );

    const updatedReq: Requisition = {
      ...existing,
      ...payload,
      reqId,
      openings: Number(payload.openings),
      createdOn,
      status: targetStatus as RequisitionStatus,
      approverComments:
        targetStatus === 'Pending Approval'
          ? undefined
          : existing?.approverComments,
    };

    const actionLabel = existing
      ? targetStatus === 'Pending Approval'
        ? 'Resubmitted for Approval'
        : 'Updated Draft'
      : targetStatus === 'Pending Approval'
      ? 'Submitted for Approval'
      : 'Saved Draft';

    const logEntry = makeLogEntry(
      'Requisition',
      reqId,
      actionLabel,
      `${updatedReq.jobTitle} (${updatedReq.department}, ${updatedReq.openings} openings) set to ${targetStatus}.`
    );

    setState((prev) => ({
      ...prev,
      requisitions: existing
        ? prev.requisitions.map((r) => (r.reqId === reqId ? updatedReq : r))
        : [updatedReq, ...prev.requisitions],
      activityLog: [logEntry, ...prev.activityLog],
    }));

    addToast(
      'success',
      `${reqId} ${targetStatus === 'Pending Approval' ? 'submitted for approval' : 'saved as draft'}.`
    );
    return { ok: true, id: reqId };
  };

  const approveRequisition: TalentTrackContextValue['approveRequisition'] = (
    reqId,
    comments
  ) => {
    const perm = canApproveOrReject(currentUser);
    if (!perm.allowed) {
      addToast('error', perm.reason || 'Permission denied.');
      return { ok: false, error: perm.reason };
    }
    const req = state.requisitions.find((r) => r.reqId === reqId);
    if (!req || req.status !== 'Pending Approval') {
      const msg = 'Only Pending Approval requisitions can be approved.';
      addToast('error', msg);
      return { ok: false, error: msg };
    }

    const approvedOn = todayIso();
    const logEntry = makeLogEntry(
      'Requisition',
      reqId,
      'Approved Requisition',
      `${req.jobTitle} approved and opened.${comments?.trim() ? ` Note: ${comments.trim()}` : ''}`
    );

    setState((prev) => ({
      ...prev,
      requisitions: prev.requisitions.map((r) =>
        r.reqId === reqId
          ? {
              ...r,
              status: 'Open',
              approvedOn,
              approverComments: comments?.trim() || r.approverComments,
            }
          : r
      ),
      activityLog: [logEntry, ...prev.activityLog],
    }));
    addToast('success', `Requisition ${reqId} approved and opened.`);
    return { ok: true, id: reqId };
  };

  const rejectRequisition: TalentTrackContextValue['rejectRequisition'] = (
    reqId,
    comments
  ) => {
    const perm = canApproveOrReject(currentUser);
    if (!perm.allowed) {
      addToast('error', perm.reason || 'Permission denied.');
      return { ok: false, error: perm.reason };
    }
    if (!comments.trim()) {
      const msg = 'Rejection comments are mandatory.';
      addToast('error', msg);
      return { ok: false, error: msg };
    }
    const req = state.requisitions.find((r) => r.reqId === reqId);
    if (!req || req.status !== 'Pending Approval') {
      const msg = 'Only Pending Approval requisitions can be rejected.';
      addToast('error', msg);
      return { ok: false, error: msg };
    }

    const logEntry = makeLogEntry(
      'Requisition',
      reqId,
      'Rejected Requisition',
      `${req.jobTitle} rejected: ${comments.trim()}`
    );

    setState((prev) => ({
      ...prev,
      requisitions: prev.requisitions.map((r) =>
        r.reqId === reqId
          ? {
              ...r,
              status: 'Rejected',
              approverComments: comments.trim(),
            }
          : r
      ),
      activityLog: [logEntry, ...prev.activityLog],
    }));
    addToast('warning', `Requisition ${reqId} rejected and returned to manager.`);
    return { ok: true, id: reqId };
  };

  const closeRequisition: TalentTrackContextValue['closeRequisition'] = (reqId) => {
    const req = state.requisitions.find((r) => r.reqId === reqId);
    if (!req) return { ok: false, error: 'Requisition not found.' };
    const perm = canCloseRequisition(currentUser, req);
    if (!perm.allowed) {
      addToast('error', perm.reason || 'Permission denied.');
      return { ok: false, error: perm.reason };
    }
    const logEntry = makeLogEntry(
      'Requisition',
      reqId,
      'Closed Requisition',
      `${req.jobTitle} manually closed.`
    );
    setState((prev) => ({
      ...prev,
      requisitions: prev.requisitions.map((r) =>
        r.reqId === reqId ? { ...r, status: 'Closed' } : r
      ),
      activityLog: [logEntry, ...prev.activityLog],
    }));
    addToast('info', `Requisition ${reqId} closed.`);
    return { ok: true, id: reqId };
  };

  const createApplication: TalentTrackContextValue['createApplication'] = (
    payload
  ) => {
    const perm = canManageCandidates(currentUser);
    if (!perm.allowed) {
      addToast('error', perm.reason || 'Permission denied.');
      return { ok: false, error: perm.reason };
    }

    const errors = validateApplication(
      payload,
      state.requisitions,
      state.applications
    );
    const firstError = Object.values(errors)[0];
    if (firstError) {
      addToast('error', firstError);
      return { ok: false, error: firstError };
    }

    const candId = nextId(
      'CAND',
      state.applications.map((a) => a.candId),
      3
    );
    const appliedOn = todayIso();
    const newApp: Application = {
      ...payload,
      candId,
      experienceYears: Number(payload.experienceYears) || 0,
      expectedCtcLpa: Number(payload.expectedCtcLpa) || 0,
      status: 'Applied',
      appliedOn,
      statusHistory: [
        {
          status: 'Applied',
          timestamp: nowIso(),
          changedBy: currentUser.name,
        },
      ],
    };

    const logEntry = makeLogEntry(
      'Application',
      candId,
      'Added Application',
      `${newApp.name} applied to ${newApp.reqId} via ${newApp.source}.`
    );

    setState((prev) => ({
      ...prev,
      applications: [newApp, ...prev.applications],
      activityLog: [logEntry, ...prev.activityLog],
    }));
    addToast('success', `Application ${candId} (${newApp.name}) added.`);
    return { ok: true, id: candId };
  };

  const moveApplicationStage: TalentTrackContextValue['moveApplicationStage'] = (
    candId,
    targetStatus
  ) => {
    const perm = canManageCandidates(currentUser);
    if (!perm.allowed) {
      addToast('error', perm.reason || 'Permission denied.');
      return { ok: false, error: perm.reason };
    }
    const app = state.applications.find((a) => a.candId === candId);
    if (!app) {
      addToast('error', 'Candidate not found.');
      return { ok: false, error: 'Candidate not found.' };
    }

    const candInterviews = state.interviews.filter((i) => i.candId === candId);
    const hasAcceptedOffer = state.offers.some(
      (o) => o.candId === candId && o.status === 'Accepted'
    );

    const transition = validateStageTransition(
      app.status,
      targetStatus,
      candInterviews,
      hasAcceptedOffer
    );
    if (!transition.valid) {
      addToast('error', transition.reason || 'Invalid transition.');
      return { ok: false, error: transition.reason };
    }

    const logEntry = makeLogEntry(
      'Application',
      candId,
      'Stage Changed',
      `${app.name} moved from ${app.status} to ${targetStatus}.`
    );

    setState((prev) => ({
      ...prev,
      applications: prev.applications.map((a) =>
        a.candId === candId
          ? {
              ...a,
              status: targetStatus,
              statusHistory: [
                ...a.statusHistory,
                {
                  status: targetStatus,
                  timestamp: nowIso(),
                  changedBy: currentUser.name,
                },
              ],
            }
          : a
      ),
      activityLog: [logEntry, ...prev.activityLog],
    }));

    addToast('success', `${app.name} moved to ${targetStatus}.`);
    return { ok: true, id: candId };
  };

  const scheduleInterview: TalentTrackContextValue['scheduleInterview'] = (
    payload
  ) => {
    const perm = canScheduleOrReviewInterview(currentUser);
    if (!perm.allowed) {
      addToast('error', perm.reason || 'Permission denied.');
      return { ok: false, error: perm.reason };
    }
    const errors = validateInterviewSchedule(payload);
    const firstError = Object.values(errors)[0];
    if (firstError) {
      addToast('error', firstError);
      return { ok: false, error: firstError };
    }

    const interviewId = nextId(
      'INT',
      state.interviews.map((i) => i.interviewId),
      3
    );
    const newInterview: Interview = {
      ...payload,
      interviewId,
    };

    const cand = state.applications.find((a) => a.candId === payload.candId);
    const logEntry = makeLogEntry(
      'Interview',
      interviewId,
      'Scheduled Interview',
      `${payload.round} round scheduled for ${cand?.name || payload.candId} with ${payload.interviewer}.`
    );

    setState((prev) => ({
      ...prev,
      interviews: [newInterview, ...prev.interviews],
      activityLog: [logEntry, ...prev.activityLog],
    }));
    addToast('success', `Interview ${interviewId} scheduled.`);
    return { ok: true, id: interviewId };
  };

  const recordInterviewFeedback: TalentTrackContextValue['recordInterviewFeedback'] =
    (interviewId, feedback) => {
      const perm = canScheduleOrReviewInterview(currentUser);
      if (!perm.allowed) {
        addToast('error', perm.reason || 'Permission denied.');
        return { ok: false, error: perm.reason };
      }
      const errors = validateInterviewFeedback(feedback);
      const firstError = Object.values(errors)[0];
      if (firstError) {
        addToast('error', firstError);
        return { ok: false, error: firstError };
      }
      const existing = state.interviews.find((i) => i.interviewId === interviewId);
      if (!existing) {
        addToast('error', 'Interview not found.');
        return { ok: false, error: 'Interview not found.' };
      }
      const cand = state.applications.find((a) => a.candId === existing.candId);
      const logEntry = makeLogEntry(
        'Interview',
        interviewId,
        'Recorded Feedback',
        `${existing.round} feedback for ${cand?.name || existing.candId}: ${feedback.rating}/5 (${feedback.recommendation}).`
      );

      setState((prev) => ({
        ...prev,
        interviews: prev.interviews.map((i) =>
          i.interviewId === interviewId
            ? {
                ...i,
                rating: Number(feedback.rating),
                recommendation: feedback.recommendation,
                comments: feedback.comments.trim(),
              }
            : i
        ),
        activityLog: [logEntry, ...prev.activityLog],
      }));
      addToast('success', `Feedback saved for ${interviewId}.`);
      return { ok: true, id: interviewId };
    };

  const saveOffer: TalentTrackContextValue['saveOffer'] = (
    payload,
    targetStatus
  ) => {
    const perm = canManageOffers(currentUser);
    if (!perm.allowed) {
      addToast('error', perm.reason || 'Permission denied.');
      return { ok: false, error: perm.reason };
    }
    const cand = state.applications.find((a) => a.candId === payload.candId);
    const errors = validateOffer(
      payload,
      cand?.expectedCtcLpa,
      targetStatus === 'Pending Approval'
    );
    const firstError = Object.values(errors)[0];
    if (firstError) {
      addToast('error', firstError);
      return { ok: false, error: firstError };
    }

    const existing = payload.offerId
      ? state.offers.find((o) => o.offerId === payload.offerId)
      : undefined;
    const offerId =
      existing?.offerId ||
      nextId(
        'OFF',
        state.offers.map((o) => o.offerId),
        3
      );

    const savedOffer: Offer = {
      ...existing,
      ...payload,
      offerId,
      offeredCtcLpa: Number(payload.offeredCtcLpa),
      status: targetStatus,
      createdOn: existing?.createdOn || payload.createdOn || todayIso(),
    };

    const logEntry = makeLogEntry(
      'Offer',
      offerId,
      targetStatus === 'Pending Approval' ? 'Sent Offer for Approval' : 'Saved Offer Draft',
      `Offer ${offerId} for ${cand?.name || payload.candId} (${savedOffer.role}, ${savedOffer.offeredCtcLpa} LPA) set to ${targetStatus}.`
    );

    setState((prev) => ({
      ...prev,
      offers: existing
        ? prev.offers.map((o) => (o.offerId === offerId ? savedOffer : o))
        : [savedOffer, ...prev.offers],
      activityLog: [logEntry, ...prev.activityLog],
    }));

    addToast(
      'success',
      targetStatus === 'Pending Approval'
        ? `Offer ${offerId} sent for approval.`
        : `Offer ${offerId} saved as draft.`
    );
    return { ok: true, id: offerId };
  };

  const approveOffer: TalentTrackContextValue['approveOffer'] = (
    offerId,
    comments
  ) => {
    const perm = canApproveOrReject(currentUser);
    if (!perm.allowed) {
      addToast('error', perm.reason || 'Permission denied.');
      return { ok: false, error: perm.reason };
    }
    const offer = state.offers.find((o) => o.offerId === offerId);
    if (!offer || offer.status !== 'Pending Approval') {
      const msg = 'Only Pending Approval offers can be approved.';
      addToast('error', msg);
      return { ok: false, error: msg };
    }
    const cand = state.applications.find((a) => a.candId === offer.candId);
    const logEntry = makeLogEntry(
      'Offer',
      offerId,
      'Approved Offer',
      `Offer ${offerId} for ${cand?.name || offer.candId} approved.${comments?.trim() ? ` Note: ${comments.trim()}` : ''}`
    );

    setState((prev) => ({
      ...prev,
      offers: prev.offers.map((o) =>
        o.offerId === offerId
          ? {
              ...o,
              status: 'Approved',
              approverComments: comments?.trim() || o.approverComments,
            }
          : o
      ),
      activityLog: [logEntry, ...prev.activityLog],
    }));
    addToast('success', `Offer ${offerId} approved.`);
    return { ok: true, id: offerId };
  };

  const rejectOffer: TalentTrackContextValue['rejectOffer'] = (
    offerId,
    comments
  ) => {
    const perm = canApproveOrReject(currentUser);
    if (!perm.allowed) {
      addToast('error', perm.reason || 'Permission denied.');
      return { ok: false, error: perm.reason };
    }
    if (!comments.trim()) {
      const msg = 'Rejection comments are mandatory.';
      addToast('error', msg);
      return { ok: false, error: msg };
    }
    const offer = state.offers.find((o) => o.offerId === offerId);
    if (!offer || offer.status !== 'Pending Approval') {
      const msg = 'Only Pending Approval offers can be rejected.';
      addToast('error', msg);
      return { ok: false, error: msg };
    }
    const cand = state.applications.find((a) => a.candId === offer.candId);
    const logEntry = makeLogEntry(
      'Offer',
      offerId,
      'Rejected Offer',
      `Offer ${offerId} for ${cand?.name || offer.candId} rejected: ${comments.trim()}`
    );

    setState((prev) => ({
      ...prev,
      offers: prev.offers.map((o) =>
        o.offerId === offerId
          ? {
              ...o,
              status: 'Rejected',
              approverComments: comments.trim(),
            }
          : o
      ),
      activityLog: [logEntry, ...prev.activityLog],
    }));
    addToast('warning', `Offer ${offerId} rejected.`);
    return { ok: true, id: offerId };
  };

  const updateOfferStatus: TalentTrackContextValue['updateOfferStatus'] = (
    offerId,
    nextStatus
  ) => {
    const perm = canManageOffers(currentUser);
    if (!perm.allowed) {
      addToast('error', perm.reason || 'Permission denied.');
      return { ok: false, error: perm.reason };
    }
    const offer = state.offers.find((o) => o.offerId === offerId);
    if (!offer) return { ok: false, error: 'Offer not found.' };

    const cand = state.applications.find((a) => a.candId === offer.candId);
    const logs: ActivityLog[] = [
      makeLogEntry(
        'Offer',
        offerId,
        `Offer ${nextStatus}`,
        `Offer ${offerId} for ${cand?.name || offer.candId} marked as ${nextStatus}.`
      ),
    ];

    setState((prev) => {
      let updatedApps = prev.applications;
      let updatedReqs = prev.requisitions;

      // Business rule: When offer is marked Accepted, candidate becomes Hired.
      // If count of Hired candidates equals requisition openings, requisition becomes Filled (filledOn = today).
      if (nextStatus === 'Accepted' && cand && cand.status !== 'Hired') {
        updatedApps = prev.applications.map((a) =>
          a.candId === cand.candId
            ? {
                ...a,
                status: 'Hired',
                statusHistory: [
                  ...a.statusHistory,
                  {
                    status: 'Hired',
                    timestamp: nowIso(),
                    changedBy: currentUser.name,
                  },
                ],
              }
            : a
        );
        logs.unshift(
          makeLogEntry(
            'Application',
            cand.candId,
            'Stage Changed',
            `${cand.name} automatically moved to Hired upon accepting ${offerId}.`
          )
        );

        const req = prev.requisitions.find((r) => r.reqId === cand.reqId);
        if (req && req.status === 'Open') {
          const hiredCount = updatedApps.filter(
            (a) => a.reqId === req.reqId && a.status === 'Hired'
          ).length;
          if (hiredCount >= req.openings) {
            const filledOn = todayIso();
            updatedReqs = prev.requisitions.map((r) =>
              r.reqId === req.reqId
                ? { ...r, status: 'Filled', filledOn }
                : r
            );
            logs.unshift(
              makeLogEntry(
                'Requisition',
                req.reqId,
                'Requisition Filled',
                `${req.jobTitle} reached ${hiredCount}/${req.openings} hired openings and became Filled.`
              )
            );
          }
        }
      }

      return {
        ...prev,
        offers: prev.offers.map((o) =>
          o.offerId === offerId ? { ...o, status: nextStatus } : o
        ),
        applications: updatedApps,
        requisitions: updatedReqs,
        activityLog: [...logs, ...prev.activityLog],
      };
    });

    addToast('success', `Offer ${offerId} marked ${nextStatus}.`);
    return { ok: true, id: offerId };
  };

  const updateOfferLetterBody = (offerId: string, letterBody: string) => {
    setState((prev) => ({
      ...prev,
      offers: prev.offers.map((o) =>
        o.offerId === offerId ? { ...o, letterBody } : o
      ),
    }));
  };

  const updateSettings = (next: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...next },
      activityLog: [
        makeLogEntry(
          'Settings',
          'SETTINGS',
          'Updated Settings',
          `Updated configuration (${Object.keys(next).join(', ')}).`
        ),
        ...prev.activityLog,
      ],
    }));
    addToast('success', 'Settings saved.');
  };

  const resetDemoData = () => {
    const fresh = createSeedData();
    setState({
      ...fresh,
      currentUserId: state.currentUserId,
    });
    setRoute({ tab: 'Home' });
    addToast('info', 'Demo data reset to initial synthetic seed.');
  };

  const pendingApprovalsCount = useMemo(() => {
    const reqPending = state.requisitions.filter(
      (r) => r.status === 'Pending Approval'
    ).length;
    const offerPending = state.offers.filter(
      (o) => o.status === 'Pending Approval'
    ).length;
    return reqPending + offerPending;
  }, [state.requisitions, state.offers]);

  return (
    <TalentTrackContext.Provider
      value={{
        users: state.users,
        currentUser,
        setCurrentUserId,
        requisitions: state.requisitions,
        applications: state.applications,
        interviews: state.interviews,
        offers: state.offers,
        activityLog: state.activityLog,
        settings: state.settings,
        route,
        setRoute,
        toasts,
        addToast,
        dismissToast,
        pendingApprovalsCount,
        saveRequisition,
        approveRequisition,
        rejectRequisition,
        closeRequisition,
        createApplication,
        moveApplicationStage,
        scheduleInterview,
        recordInterviewFeedback,
        saveOffer,
        approveOffer,
        rejectOffer,
        updateOfferStatus,
        updateOfferLetterBody,
        updateSettings,
        resetDemoData,
      }}
    >
      {children}
    </TalentTrackContext.Provider>
  );
};

export function useTalentTrack(): TalentTrackContextValue {
  const ctx = useContext(TalentTrackContext);
  if (!ctx) {
    throw new Error('useTalentTrack must be used within a TalentTrackProvider');
  }
  return ctx;
}
