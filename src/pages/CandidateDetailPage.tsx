import React, { useState } from 'react';
import {
  ArrowLeft,
  CalendarPlus,
  FilePlus2,
  Sparkles,
  Star,
} from 'lucide-react';
import {
  InterviewFeedbackModal,
  InterviewFormModal,
} from '../components/forms/InterviewFormModal';
import { OfferFormModal } from '../components/forms/OfferFormModal';
import { ConfirmDialog } from '../components/Modal';
import { StagePathBar } from '../components/StagePathBar';
import { StatusBadge } from '../components/StatusBadge';
import { useTalentTrack } from '../store/TalentTrackContext';
import { ApplicationStatus, Interview } from '../types';
import { summarizeInterviewsWithAi } from '../utils/aiClient';
import { formatDate, formatDateTime } from '../utils/dates';
import {
  canManageCandidates,
  canManageOffers,
  canScheduleOrReviewInterview,
} from '../utils/permissions';
import { PIPELINE_ORDER } from '../utils/validation';

interface CandidateDetailPageProps {
  candId: string;
}

export const CandidateDetailPage: React.FC<CandidateDetailPageProps> = ({
  candId,
}) => {
  const {
    applications,
    requisitions,
    interviews,
    offers,
    activityLog,
    currentUser,
    setRoute,
    moveApplicationStage,
    addToast,
  } = useTalentTrack();

  const [activeTab, setActiveTab] = useState<'Related' | 'Details' | 'Activity'>(
    'Related'
  );
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [feedbackTarget, setFeedbackTarget] = useState<Interview | null>(null);
  const [offerModalOpen, setOfferModalOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);

  const [summaryBullets, setSummaryBullets] = useState<string[] | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(false);

  const cand = applications.find((a) => a.candId === candId);
  if (!cand) {
    return (
      <div className="bg-white border border-[#D8DDE6] rounded-lg p-8 text-center">
        <p className="text-sm text-[#5B6575]">Candidate {candId} not found.</p>
        <button
          type="button"
          onClick={() => setRoute({ tab: 'Candidates' })}
          className="mt-3 px-4 py-2 text-sm font-medium text-white bg-[#1F3A5F] rounded-md"
        >
          Back to Candidates
        </button>
      </div>
    );
  }

  const req = requisitions.find((r) => r.reqId === cand.reqId);
  const candInterviews = interviews.filter((i) => i.candId === cand.candId);
  const candOffers = offers.filter((o) => o.candId === cand.candId);
  const candLogs = activityLog.filter(
    (l) => l.entityType === 'Application' && l.entityId === cand.candId
  );

  const rated = candInterviews.filter((i) => typeof i.rating === 'number');
  const avgRating =
    rated.length > 0
      ? (
          rated.reduce((sum, i) => sum + (i.rating || 0), 0) / rated.length
        ).toFixed(1)
      : null;

  const managePerm = canManageCandidates(currentUser);
  const intPerm = canScheduleOrReviewInterview(currentUser);
  const offerPerm = canManageOffers(currentUser);

  const handleAiSummarize = async () => {
    setSummaryLoading(true);
    const res = await summarizeInterviewsWithAi(
      cand.name,
      req?.jobTitle || 'Role',
      candInterviews
    );
    setSummaryBullets(res.bullets);
    setSummaryLoading(false);
    addToast(
      res.usedFallback ? 'info' : 'success',
      res.usedFallback
        ? 'Interview summary generated from template fallback.'
        : 'Interview notes summarized with AI.'
    );
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => setRoute({ tab: 'Candidates' })}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F3A5F] hover:underline"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>All Candidates</span>
      </button>

      {/* Highlights Panel */}
      <section className="bg-white border border-[#D8DDE6] rounded-lg p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-mono-tabular text-xs font-semibold text-[#5B6575]">
                {cand.candId}
              </span>
              <StatusBadge status={cand.status} />
            </div>
            <h1 className="mt-1 text-xl font-bold text-slate-900">
              {cand.name}
            </h1>
            <p className="text-xs text-[#5B6575]">{cand.email}</p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => intPerm.allowed && setScheduleOpen(true)}
              disabled={!intPerm.allowed || cand.status === 'Rejected' || cand.status === 'Hired'}
              title={
                intPerm.reason ||
                (cand.status === 'Rejected' || cand.status === 'Hired'
                  ? `Cannot schedule interviews when status is ${cand.status}`
                  : 'Schedule interview')
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1F3A5F] bg-white border border-[#1F3A5F] rounded-md hover:bg-[#1F3A5F]/5 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <CalendarPlus className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Schedule Interview</span>
            </button>

            <button
              type="button"
              onClick={() => offerPerm.allowed && setOfferModalOpen(true)}
              disabled={!offerPerm.allowed || cand.status === 'Rejected' || cand.status === 'Hired'}
              title={
                offerPerm.reason ||
                (cand.status === 'Rejected' || cand.status === 'Hired'
                  ? `Cannot create offer when status is ${cand.status}`
                  : 'Create offer for candidate')
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1F3A5F] rounded-md hover:bg-[#172C49] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FilePlus2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Create Offer</span>
            </button>

            {cand.status !== 'Rejected' && cand.status !== 'Hired' && (
              <button
                type="button"
                onClick={() => managePerm.allowed && setRejectOpen(true)}
                disabled={!managePerm.allowed}
                title={managePerm.reason || 'Reject candidate'}
                className="px-3.5 py-2 text-xs font-semibold text-[#B23A48] bg-white border border-[#B23A48]/40 rounded-md hover:bg-[#B23A48]/5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Reject
              </button>
            )}
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[#D8DDE6] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
          <div>
            <p className="text-[#5B6575]">Requisition</p>
            <button
              type="button"
              onClick={() => setRoute({ tab: 'Requisitions', reqId: cand.reqId })}
              className="mt-0.5 font-semibold text-[#1F3A5F] hover:underline text-left"
            >
              {cand.reqId} · {req?.jobTitle || ''}
            </button>
          </div>
          <div>
            <p className="text-[#5B6575]">Source</p>
            <p className="mt-0.5 font-semibold text-slate-900">{cand.source}</p>
          </div>
          <div>
            <p className="text-[#5B6575]">Experience</p>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {cand.experienceYears} years
            </p>
          </div>
          <div>
            <p className="text-[#5B6575]">Expected CTC</p>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {cand.expectedCtcLpa} LPA
            </p>
          </div>
          <div>
            <p className="text-[#5B6575]">Average Rating</p>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums inline-flex items-center gap-1">
              {avgRating ? (
                <>
                  <Star
                    className="w-3.5 h-3.5 text-[#C97A12] fill-[#C97A12]"
                    aria-hidden="true"
                  />
                  <span>{avgRating} / 5</span>
                </>
              ) : (
                'Not rated yet'
              )}
            </p>
          </div>
          <div>
            <p className="text-[#5B6575]">Applied On</p>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {formatDate(cand.appliedOn)}
            </p>
          </div>
        </div>
      </section>

      {/* Stage Path Bar */}
      <StagePathBar
        stages={PIPELINE_ORDER}
        currentStage={cand.status}
        terminalNegativeStage={
          cand.status === 'Rejected' ? 'Rejected' : undefined
        }
        onStageClick={(stage) =>
          moveApplicationStage(cand.candId, stage as ApplicationStatus)
        }
        disabledReason={managePerm.reason}
      />

      {/* AI Interview Summary Card */}
      <section className="bg-white border border-[#D8DDE6] rounded-lg p-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Interview Notes Summary
            </h2>
            <p className="text-xs text-[#5B6575]">
              Condense feedback from {candInterviews.length} interview record(s)
              into 3 executive bullet points.
            </p>
          </div>
          <button
            type="button"
            onClick={handleAiSummarize}
            disabled={summaryLoading || candInterviews.length === 0}
            title={
              candInterviews.length === 0
                ? 'Schedule and record an interview first'
                : 'Summarize interview comments'
            }
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-[#1F3A5F] bg-[#1F3A5F]/10 border border-[#1F3A5F]/25 rounded-md hover:bg-[#1F3A5F]/15 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
            <span>
              {summaryLoading ? 'Summarizing...' : 'AI Summarize Interviews'}
            </span>
          </button>
        </div>

        {summaryBullets && (
          <ul className="mt-3 pt-3 border-t border-[#D8DDE6] space-y-1.5 text-xs text-slate-800 list-disc pl-5">
            {summaryBullets.map((line, idx) => (
              <li key={idx}>{line}</li>
            ))}
          </ul>
        )}
      </section>

      {/* Record Tabs */}
      <div className="bg-white border border-[#D8DDE6] rounded-lg overflow-hidden">
        <div
          className="border-b border-[#D8DDE6] px-4 flex items-center gap-4"
          role="tablist"
        >
          {(['Related', 'Details', 'Activity'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => setActiveTab(tab)}
              className={`py-3 text-sm font-medium border-b-2 transition-colors ${
                activeTab === tab
                  ? 'border-[#1F3A5F] text-[#1F3A5F] font-semibold'
                  : 'border-transparent text-[#5B6575] hover:text-slate-900'
              }`}
            >
              {tab}
              {tab === 'Related' &&
                ` (${candInterviews.length + candOffers.length})`}
              {tab === 'Activity' &&
                ` (${cand.statusHistory.length + candLogs.length})`}
            </button>
          ))}
        </div>

        {activeTab === 'Related' && (
          <div className="divide-y divide-[#D8DDE6]">
            {/* Interviews Related List */}
            <div className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  Interviews ({candInterviews.length})
                </h2>
                <button
                  type="button"
                  onClick={() => intPerm.allowed && setScheduleOpen(true)}
                  disabled={!intPerm.allowed}
                  title={intPerm.reason || 'Schedule interview'}
                  className="text-xs font-semibold text-[#1F3A5F] hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  + Schedule Interview
                </button>
              </div>
              {candInterviews.length === 0 ? (
                <p className="text-xs text-[#5B6575]">
                  No interviews scheduled yet.
                </p>
              ) : (
                <div className="overflow-x-auto border border-[#D8DDE6] rounded-md">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#F4F6F9] border-b border-[#D8DDE6] text-[#5B6575]">
                        <th className="py-2 px-3">ID</th>
                        <th className="py-2 px-3">Round</th>
                        <th className="py-2 px-3">Date & Time</th>
                        <th className="py-2 px-3">Interviewer</th>
                        <th className="py-2 px-3 text-right">Rating</th>
                        <th className="py-2 px-3">Recommendation</th>
                        <th className="py-2 px-3">Comments</th>
                        <th className="py-2 px-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D8DDE6]">
                      {candInterviews.map((intv) => (
                        <tr key={intv.interviewId}>
                          <td className="py-2 px-3 font-mono-tabular font-semibold text-[#1F3A5F]">
                            {intv.interviewId}
                          </td>
                          <td className="py-2 px-3 font-medium">{intv.round}</td>
                          <td className="py-2 px-3 tabular-nums">
                            {formatDateTime(intv.dateTime)}
                          </td>
                          <td className="py-2 px-3">{intv.interviewer}</td>
                          <td className="py-2 px-3 text-right tabular-nums font-semibold">
                            {intv.rating ? `${intv.rating}/5` : '—'}
                          </td>
                          <td className="py-2 px-3">
                            {intv.recommendation ? (
                              <StatusBadge status={intv.recommendation} />
                            ) : (
                              <span className="text-[#5B6575]">Pending</span>
                            )}
                          </td>
                          <td className="py-2 px-3 max-w-xs truncate text-[#5B6575]">
                            {intv.comments || '—'}
                          </td>
                          <td className="py-2 px-3 text-right">
                            <button
                              type="button"
                              onClick={() =>
                                intPerm.allowed && setFeedbackTarget(intv)
                              }
                              disabled={!intPerm.allowed}
                              title={intPerm.reason || 'Record interview feedback'}
                              className="text-xs font-semibold text-[#1F3A5F] hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              {intv.rating ? 'Edit Feedback' : 'Record Feedback'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Offers Related List */}
            <div className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  Offers ({candOffers.length})
                </h2>
                <button
                  type="button"
                  onClick={() => offerPerm.allowed && setOfferModalOpen(true)}
                  disabled={!offerPerm.allowed}
                  title={offerPerm.reason || 'Create offer'}
                  className="text-xs font-semibold text-[#1F3A5F] hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  + Create Offer
                </button>
              </div>
              {candOffers.length === 0 ? (
                <p className="text-xs text-[#5B6575]">
                  No offers created for this candidate yet.
                </p>
              ) : (
                <div className="overflow-x-auto border border-[#D8DDE6] rounded-md">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#F4F6F9] border-b border-[#D8DDE6] text-[#5B6575]">
                        <th className="py-2 px-3">Offer ID</th>
                        <th className="py-2 px-3">Role</th>
                        <th className="py-2 px-3 text-right">Offered CTC</th>
                        <th className="py-2 px-3">Joining Date</th>
                        <th className="py-2 px-3">Approver</th>
                        <th className="py-2 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D8DDE6]">
                      {candOffers.map((o) => (
                        <tr
                          key={o.offerId}
                          onClick={() =>
                            setRoute({ tab: 'Offers', offerId: o.offerId })
                          }
                          className="hover:bg-[#F4F6F9] cursor-pointer"
                        >
                          <td className="py-2 px-3 font-mono-tabular font-semibold text-[#1F3A5F]">
                            {o.offerId}
                          </td>
                          <td className="py-2 px-3 font-medium">{o.role}</td>
                          <td className="py-2 px-3 text-right tabular-nums">
                            {o.offeredCtcLpa} LPA
                          </td>
                          <td className="py-2 px-3 tabular-nums">
                            {formatDate(o.joiningDate)}
                          </td>
                          <td className="py-2 px-3">{o.approver}</td>
                          <td className="py-2 px-3">
                            <StatusBadge status={o.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'Details' && (
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-[#5B6575]">Candidate ID</p>
              <p className="mt-0.5 font-mono-tabular font-medium">
                {cand.candId}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5B6575]">Department</p>
              <p className="mt-0.5">{req?.department || '—'}</p>
            </div>
            <div>
              <p className="text-xs text-[#5B6575]">Email</p>
              <p className="mt-0.5">{cand.email}</p>
            </div>
            <div>
              <p className="text-xs text-[#5B6575]">Source</p>
              <p className="mt-0.5">{cand.source}</p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-[#5B6575]">Notes</p>
              <p className="mt-1 text-slate-800">
                {cand.notes || 'No screening notes recorded.'}
              </p>
            </div>
          </div>
        )}

        {activeTab === 'Activity' && (
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h3 className="text-xs font-semibold text-slate-900 mb-2">
                Pipeline Stage History
              </h3>
              <ul className="divide-y divide-[#D8DDE6] border border-[#D8DDE6] rounded-md">
                {cand.statusHistory.map((h, i) => (
                  <li
                    key={`${h.status}-${i}`}
                    className="px-3 py-2.5 flex items-center justify-between text-xs"
                  >
                    <div>
                      <StatusBadge status={h.status} />
                      <p className="mt-1 text-[#5B6575]">By {h.changedBy}</p>
                    </div>
                    <span className="text-[#5B6575] tabular-nums">
                      {formatDateTime(h.timestamp)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold text-slate-900 mb-2">
                Audit Log Events
              </h3>
              {candLogs.length === 0 ? (
                <p className="text-xs text-[#5B6575]">No additional audit logs.</p>
              ) : (
                <ul className="divide-y divide-[#D8DDE6] border border-[#D8DDE6] rounded-md">
                  {candLogs.map((l) => (
                    <li key={l.id} className="px-3 py-2.5 text-xs">
                      <div className="flex items-center justify-between">
                        <span className="font-semibold text-slate-900">
                          {l.action}
                        </span>
                        <span className="text-[#5B6575] tabular-nums">
                          {formatDateTime(l.timestamp)}
                        </span>
                      </div>
                      <p className="mt-0.5 text-slate-700">{l.details}</p>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        )}
      </div>

      <InterviewFormModal
        open={scheduleOpen}
        defaultCandId={cand.candId}
        onClose={() => setScheduleOpen(false)}
      />

      <InterviewFeedbackModal
        open={Boolean(feedbackTarget)}
        interview={feedbackTarget}
        onClose={() => setFeedbackTarget(null)}
      />

      <OfferFormModal
        open={offerModalOpen}
        defaultCandId={cand.candId}
        onClose={() => setOfferModalOpen(false)}
        onSaved={(offerId) => setRoute({ tab: 'Offers', offerId })}
      />

      <ConfirmDialog
        open={rejectOpen}
        title="Reject Candidate"
        message={`Reject ${cand.name} (${cand.candId})? Rejected candidates cannot re-enter the active pipeline.`}
        confirmLabel="Reject Candidate"
        confirmTone="danger"
        onCancel={() => setRejectOpen(false)}
        onConfirm={() => {
          moveApplicationStage(cand.candId, 'Rejected');
          setRejectOpen(false);
        }}
      />
    </div>
  );
};
