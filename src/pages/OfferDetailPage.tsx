import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Edit3,
  FileText,
  Send,
  Sparkles,
  XCircle,
} from 'lucide-react';
import { OfferFormModal } from '../components/forms/OfferFormModal';
import { RejectionModal } from '../components/Modal';
import { OfferLetterModal } from '../components/OfferLetterModal';
import { StagePathBar } from '../components/StagePathBar';
import { StatusBadge } from '../components/StatusBadge';
import { useTalentTrack } from '../store/TalentTrackContext';
import { generateOfferBodyWithAi } from '../utils/aiClient';
import { formatDate, formatDateTime } from '../utils/dates';
import { canApproveOrReject, canManageOffers } from '../utils/permissions';

interface OfferDetailPageProps {
  offerId: string;
}

const OFFER_STAGES = [
  'Draft',
  'Pending Approval',
  'Approved',
  'Sent',
  'Accepted',
];

export const OfferDetailPage: React.FC<OfferDetailPageProps> = ({ offerId }) => {
  const {
    offers,
    applications,
    requisitions,
    activityLog,
    settings,
    currentUser,
    setRoute,
    approveOffer,
    rejectOffer,
    updateOfferStatus,
    updateOfferLetterBody,
    addToast,
  } = useTalentTrack();

  const [activeTab, setActiveTab] = useState<'Details' | 'Related' | 'Activity'>(
    'Details'
  );
  const [editOpen, setEditOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [letterOpen, setLetterOpen] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);

  const offer = offers.find((o) => o.offerId === offerId);
  if (!offer) {
    return (
      <div className="bg-white border border-[#D8DDE6] rounded-lg p-8 text-center">
        <p className="text-sm text-[#5B6575]">Offer {offerId} not found.</p>
        <button
          type="button"
          onClick={() => setRoute({ tab: 'Offers' })}
          className="mt-3 px-4 py-2 text-sm font-medium text-white bg-[#1F3A5F] rounded-md"
        >
          Back to Offers
        </button>
      </div>
    );
  }

  const cand = applications.find((a) => a.candId === offer.candId);
  const req = cand
    ? requisitions.find((r) => r.reqId === cand.reqId)
    : undefined;
  const offerLogs = activityLog.filter(
    (l) => l.entityType === 'Offer' && l.entityId === offer.offerId
  );

  const managePerm = canManageOffers(currentUser);
  const approvePerm = canApproveOrReject(currentUser);

  const canPreviewLetter =
    offer.status === 'Approved' ||
    offer.status === 'Sent' ||
    offer.status === 'Accepted';

  const handleQuickAiAssist = async () => {
    if (!cand) return;
    setAiLoading(true);
    const result = await generateOfferBodyWithAi({
      candidateName: cand.name,
      role: offer.role,
      department: req?.department || 'Operations',
      location: req?.location || 'Bengaluru',
      offeredCtcLpa: offer.offeredCtcLpa,
      joiningDate: offer.joiningDate,
      companyName: settings.companyName,
    });
    updateOfferLetterBody(offer.offerId, result.text);
    setAiLoading(false);
    addToast(
      result.usedFallback ? 'info' : 'success',
      result.usedFallback
        ? 'Offer letter drafted using template fallback.'
        : 'Offer letter body drafted with AI Assist.'
    );
    setLetterOpen(true);
  };

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => setRoute({ tab: 'Offers' })}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F3A5F] hover:underline"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>All Offers</span>
      </button>

      {/* Highlights Panel */}
      <section className="bg-white border border-[#D8DDE6] rounded-lg p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-mono-tabular text-xs font-semibold text-[#5B6575]">
                {offer.offerId}
              </span>
              <StatusBadge status={offer.status} />
            </div>
            <h1 className="mt-1 text-xl font-bold text-slate-900">
              {offer.role} — {cand?.name || offer.candId}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(offer.status === 'Draft' || offer.status === 'Rejected') && (
              <button
                type="button"
                onClick={() => managePerm.allowed && setEditOpen(true)}
                disabled={!managePerm.allowed}
                title={managePerm.reason || 'Edit or send offer for approval'}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1F3A5F] bg-white border border-[#1F3A5F] rounded-md hover:bg-[#1F3A5F]/5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {offer.status === 'Rejected' ? 'Revise & Resubmit' : 'Edit Draft'}
                </span>
              </button>
            )}

            {offer.status === 'Pending Approval' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    approvePerm.allowed && approveOffer(offer.offerId)
                  }
                  disabled={!approvePerm.allowed}
                  title={approvePerm.reason || 'Approve offer'}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#2E7D4F] rounded-md hover:bg-[#256640] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Approve</span>
                </button>
                <button
                  type="button"
                  onClick={() => approvePerm.allowed && setRejectOpen(true)}
                  disabled={!approvePerm.allowed}
                  title={approvePerm.reason || 'Reject offer with comments'}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#B23A48] rounded-md hover:bg-[#992F3B] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reject</span>
                </button>
              </>
            )}

            {offer.status === 'Approved' && (
              <button
                type="button"
                onClick={() =>
                  managePerm.allowed &&
                  updateOfferStatus(offer.offerId, 'Sent')
                }
                disabled={!managePerm.allowed}
                title={managePerm.reason || 'Mark offer as Sent to candidate'}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1B7F7A] rounded-md hover:bg-[#156662] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Send className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Mark Sent</span>
              </button>
            )}

            {offer.status === 'Sent' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    managePerm.allowed &&
                    updateOfferStatus(offer.offerId, 'Accepted')
                  }
                  disabled={!managePerm.allowed}
                  title={
                    managePerm.reason ||
                    'Mark offer Accepted (hires candidate & checks requisition openings)'
                  }
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#2E7D4F] rounded-md hover:bg-[#256640] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Mark Accepted</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    managePerm.allowed &&
                    updateOfferStatus(offer.offerId, 'Declined')
                  }
                  disabled={!managePerm.allowed}
                  title={managePerm.reason || 'Mark offer Declined by candidate'}
                  className="px-3.5 py-2 text-xs font-semibold text-[#B23A48] bg-white border border-[#B23A48]/40 rounded-md hover:bg-[#B23A48]/5 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Mark Declined
                </button>
              </>
            )}

            <button
              type="button"
              onClick={handleQuickAiAssist}
              disabled={aiLoading}
              title="Draft offer letter body with AI Assist"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1F3A5F] bg-[#1F3A5F]/10 border border-[#1F3A5F]/25 rounded-md hover:bg-[#1F3A5F]/15 disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{aiLoading ? 'Drafting...' : 'AI Assist'}</span>
            </button>

            <button
              type="button"
              onClick={() => setLetterOpen(true)}
              disabled={!canPreviewLetter}
              title={
                canPreviewLetter
                  ? 'Preview and print official offer letter'
                  : 'Offer letter preview is unlocked once the offer is Approved'
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1F3A5F] rounded-md hover:bg-[#172C49] disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <FileText className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Offer Letter Preview</span>
            </button>
          </div>
        </div>

        <div className="mt-5 pt-4 border-t border-[#D8DDE6] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 text-xs">
          <div>
            <p className="text-[#5B6575]">Candidate</p>
            <button
              type="button"
              onClick={() =>
                setRoute({ tab: 'Candidates', candId: offer.candId })
              }
              className="mt-0.5 font-semibold text-[#1F3A5F] hover:underline text-left"
            >
              {cand?.name || offer.candId}
            </button>
          </div>
          <div>
            <p className="text-[#5B6575]">Offered CTC</p>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              INR {offer.offeredCtcLpa} LPA
            </p>
          </div>
          <div>
            <p className="text-[#5B6575]">Expected CTC</p>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {cand ? `INR ${cand.expectedCtcLpa} LPA` : '—'}
            </p>
          </div>
          <div>
            <p className="text-[#5B6575]">Joining Date</p>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {formatDate(offer.joiningDate)}
            </p>
          </div>
          <div>
            <p className="text-[#5B6575]">Approver</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {offer.approver}
            </p>
          </div>
        </div>

        {(offer.justification || offer.approverComments) && (
          <div className="mt-4 space-y-2">
            {offer.justification && (
              <div className="rounded-md bg-[#C97A12]/10 border border-[#C97A12]/30 px-3.5 py-2.5 text-xs">
                <span className="font-semibold text-[#9A5B09]">
                  CTC Variance Justification:{' '}
                </span>
                <span className="text-slate-800">{offer.justification}</span>
              </div>
            )}
            {offer.approverComments && (
              <div className="rounded-md bg-[#F4F6F9] border border-[#D8DDE6] px-3.5 py-2.5 text-xs">
                <span className="font-semibold text-slate-900">
                  Approver Comments:{' '}
                </span>
                <span className="text-slate-700">{offer.approverComments}</span>
              </div>
            )}
          </div>
        )}
      </section>

      <StagePathBar
        stages={OFFER_STAGES}
        currentStage={offer.status}
        terminalNegativeStage={
          offer.status === 'Rejected'
            ? 'Rejected'
            : offer.status === 'Declined'
            ? 'Declined'
            : undefined
        }
      />

      {/* Tabs */}
      <div className="bg-white border border-[#D8DDE6] rounded-lg overflow-hidden">
        <div
          className="border-b border-[#D8DDE6] px-4 flex items-center gap-4"
          role="tablist"
        >
          {(['Details', 'Related', 'Activity'] as const).map((tab) => (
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
              {tab === 'Activity' && ` (${offerLogs.length})`}
            </button>
          ))}
        </div>

        {activeTab === 'Details' && (
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-[#5B6575]">Offer ID</p>
              <p className="mt-0.5 font-mono-tabular font-medium">
                {offer.offerId}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5B6575]">Created On</p>
              <p className="mt-0.5 tabular-nums">
                {formatDate(offer.createdOn)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5B6575]">Requisition</p>
              <p className="mt-0.5">
                {req ? `${req.reqId} · ${req.jobTitle}` : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5B6575]">Department & Location</p>
              <p className="mt-0.5">
                {req ? `${req.department} · ${req.location}` : '—'}
              </p>
            </div>
          </div>
        )}

        {activeTab === 'Related' && (
          <div className="p-5 grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="border border-[#D8DDE6] rounded-md p-4">
              <p className="font-semibold text-slate-900 mb-2">
                Linked Candidate
              </p>
              {cand ? (
                <div className="space-y-1 text-slate-700">
                  <p>
                    <span className="text-[#5B6575]">Name:</span> {cand.name} (
                    {cand.candId})
                  </p>
                  <p>
                    <span className="text-[#5B6575]">Email:</span> {cand.email}
                  </p>
                  <p>
                    <span className="text-[#5B6575]">Stage:</span>{' '}
                    <StatusBadge status={cand.status} />
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setRoute({ tab: 'Candidates', candId: cand.candId })
                    }
                    className="mt-2 font-semibold text-[#1F3A5F] hover:underline"
                  >
                    Open Candidate Record →
                  </button>
                </div>
              ) : (
                <p className="text-[#5B6575]">Candidate record unavailable.</p>
              )}
            </div>

            <div className="border border-[#D8DDE6] rounded-md p-4">
              <p className="font-semibold text-slate-900 mb-2">
                Linked Requisition
              </p>
              {req ? (
                <div className="space-y-1 text-slate-700">
                  <p>
                    <span className="text-[#5B6575]">Role:</span> {req.jobTitle}{' '}
                    ({req.reqId})
                  </p>
                  <p>
                    <span className="text-[#5B6575]">Hiring Manager:</span>{' '}
                    {req.hiringManager}
                  </p>
                  <p>
                    <span className="text-[#5B6575]">Status:</span>{' '}
                    <StatusBadge status={req.status} />
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      setRoute({ tab: 'Requisitions', reqId: req.reqId })
                    }
                    className="mt-2 font-semibold text-[#1F3A5F] hover:underline"
                  >
                    Open Requisition Record →
                  </button>
                </div>
              ) : (
                <p className="text-[#5B6575]">Requisition unavailable.</p>
              )}
            </div>
          </div>
        )}

        {activeTab === 'Activity' && (
          <div className="p-5">
            {offerLogs.length === 0 ? (
              <p className="text-xs text-[#5B6575]">
                No activity logs recorded for {offer.offerId}.
              </p>
            ) : (
              <ul className="divide-y divide-[#D8DDE6]">
                {offerLogs.map((l) => (
                  <li key={l.id} className="py-2.5 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900">
                        {l.action}
                      </span>
                      <span className="text-[#5B6575] tabular-nums">
                        {formatDateTime(l.timestamp)}
                      </span>
                    </div>
                    <p className="mt-0.5 text-slate-700">{l.details}</p>
                    <p className="mt-0.5 text-[#5B6575]">
                      By {l.actor} ({l.actorRole})
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </div>

      <OfferFormModal
        open={editOpen}
        editingOffer={offer}
        onClose={() => setEditOpen(false)}
      />

      <RejectionModal
        open={rejectOpen}
        title={`Reject Offer ${offer.offerId}`}
        entityLabel={`${offer.offerId} (${cand?.name || offer.candId})`}
        onCancel={() => setRejectOpen(false)}
        onSubmit={(comments) => {
          rejectOffer(offer.offerId, comments);
          setRejectOpen(false);
        }}
      />

      <OfferLetterModal
        open={letterOpen}
        offer={offer}
        onClose={() => setLetterOpen(false)}
      />
    </div>
  );
};
