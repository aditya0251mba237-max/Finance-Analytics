import React, { useState } from 'react';
import { ArrowLeft, CheckCircle2, Edit3, Plus, XCircle } from 'lucide-react';
import { ApplicationFormModal } from '../components/forms/ApplicationFormModal';
import { RequisitionFormModal } from '../components/forms/RequisitionFormModal';
import { ConfirmDialog, RejectionModal } from '../components/Modal';
import { StagePathBar } from '../components/StagePathBar';
import { StatusBadge } from '../components/StatusBadge';
import { useTalentTrack } from '../store/TalentTrackContext';
import { daysBetween, formatDate, formatDateTime } from '../utils/dates';
import {
  canApproveOrReject,
  canCloseRequisition,
  canEditRequisition,
  canManageCandidates,
} from '../utils/permissions';

interface RequisitionDetailPageProps {
  reqId: string;
}

const REQ_STAGES = ['Draft', 'Pending Approval', 'Open', 'Filled'];

export const RequisitionDetailPage: React.FC<RequisitionDetailPageProps> = ({
  reqId,
}) => {
  const {
    requisitions,
    applications,
    offers,
    activityLog,
    currentUser,
    setRoute,
    approveRequisition,
    rejectRequisition,
    closeRequisition,
  } = useTalentTrack();

  const [activeTab, setActiveTab] = useState<'Details' | 'Related' | 'Activity'>(
    'Related'
  );
  const [editOpen, setEditOpen] = useState(false);
  const [addAppOpen, setAddAppOpen] = useState(false);
  const [rejectOpen, setRejectOpen] = useState(false);
  const [closeOpen, setCloseOpen] = useState(false);

  const req = requisitions.find((r) => r.reqId === reqId);
  if (!req) {
    return (
      <div className="bg-white border border-[#D8DDE6] rounded-lg p-8 text-center">
        <p className="text-sm text-[#5B6575]">Requisition {reqId} not found.</p>
        <button
          type="button"
          onClick={() => setRoute({ tab: 'Requisitions' })}
          className="mt-3 px-4 py-2 text-sm font-medium text-white bg-[#1F3A5F] rounded-md"
        >
          Back to Requisitions
        </button>
      </div>
    );
  }

  const reqApps = applications.filter((a) => a.reqId === req.reqId);
  const hiredCount = reqApps.filter((a) => a.status === 'Hired').length;
  const reqCandIds = new Set(reqApps.map((a) => a.candId));
  const reqOffers = offers.filter((o) => reqCandIds.has(o.candId));
  const reqLogs = activityLog.filter(
    (l) => l.entityType === 'Requisition' && l.entityId === req.reqId
  );

  const editPerm = canEditRequisition(currentUser, req);
  const approvePerm = canApproveOrReject(currentUser);
  const closePerm = canCloseRequisition(currentUser, req);
  const addAppPerm = canManageCandidates(currentUser);

  const timeToFillDays =
    req.approvedOn && req.filledOn
      ? daysBetween(req.approvedOn, req.filledOn)
      : null;

  return (
    <div className="space-y-4">
      <button
        type="button"
        onClick={() => setRoute({ tab: 'Requisitions' })}
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F3A5F] hover:underline"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>All Requisitions</span>
      </button>

      {/* Lightning Highlights Panel */}
      <section className="bg-white border border-[#D8DDE6] rounded-lg p-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="font-mono-tabular text-xs font-semibold text-[#5B6575]">
                {req.reqId}
              </span>
              <StatusBadge status={req.status} />
            </div>
            <h1 className="mt-1 text-xl font-bold text-slate-900">
              {req.jobTitle}
            </h1>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {(req.status === 'Draft' || req.status === 'Rejected') && (
              <button
                type="button"
                onClick={() => editPerm.allowed && setEditOpen(true)}
                disabled={!editPerm.allowed}
                title={editPerm.reason || 'Edit or resubmit requisition'}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-[#1F3A5F] bg-white border border-[#1F3A5F] rounded-md hover:bg-[#1F3A5F]/5 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Edit3 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>
                  {req.status === 'Rejected' ? 'Edit & Resubmit' : 'Edit Draft'}
                </span>
              </button>
            )}

            {req.status === 'Pending Approval' && (
              <>
                <button
                  type="button"
                  onClick={() =>
                    approvePerm.allowed && approveRequisition(req.reqId)
                  }
                  disabled={!approvePerm.allowed}
                  title={approvePerm.reason || 'Approve and open requisition'}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#2E7D4F] rounded-md hover:bg-[#256640] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Approve</span>
                </button>
                <button
                  type="button"
                  onClick={() => approvePerm.allowed && setRejectOpen(true)}
                  disabled={!approvePerm.allowed}
                  title={approvePerm.reason || 'Reject with comments'}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#B23A48] rounded-md hover:bg-[#992F3B] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reject</span>
                </button>
              </>
            )}

            {req.status === 'Open' && (
              <>
                <button
                  type="button"
                  onClick={() => addAppPerm.allowed && setAddAppOpen(true)}
                  disabled={!addAppPerm.allowed}
                  title={addAppPerm.reason || 'Add candidate application'}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1F3A5F] rounded-md hover:bg-[#172C49] disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Add Application</span>
                </button>
                <button
                  type="button"
                  onClick={() => closePerm.allowed && setCloseOpen(true)}
                  disabled={!closePerm.allowed}
                  title={closePerm.reason || 'Close requisition'}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-[#D8DDE6] rounded-md hover:bg-slate-50 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Close Requisition
                </button>
              </>
            )}
          </div>
        </div>

        {/* Key Highlight Fields */}
        <div className="mt-5 pt-4 border-t border-[#D8DDE6] grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-xs">
          <div>
            <p className="text-[#5B6575]">Department</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {req.department}
            </p>
          </div>
          <div>
            <p className="text-[#5B6575]">Location</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {req.location}
            </p>
          </div>
          <div>
            <p className="text-[#5B6575]">Openings Filled</p>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {hiredCount} of {req.openings}
            </p>
          </div>
          <div>
            <p className="text-[#5B6575]">Hiring Manager</p>
            <p className="mt-0.5 font-semibold text-slate-900">
              {req.hiringManager}
            </p>
          </div>
          <div>
            <p className="text-[#5B6575]">Target Close Date</p>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {formatDate(req.targetCloseDate)}
            </p>
          </div>
          <div>
            <p className="text-[#5B6575]">
              {timeToFillDays !== null ? 'Time-to-Fill' : 'Approved On'}
            </p>
            <p className="mt-0.5 font-semibold text-slate-900 tabular-nums">
              {timeToFillDays !== null
                ? `${timeToFillDays} days`
                : formatDate(req.approvedOn)}
            </p>
          </div>
        </div>

        {req.approverComments && (
          <div className="mt-4 rounded-md bg-[#F4F6F9] border border-[#D8DDE6] px-3.5 py-2.5 text-xs">
            <span className="font-semibold text-slate-900">
              Approver Comments:{' '}
            </span>
            <span className="text-slate-700">{req.approverComments}</span>
          </div>
        )}
      </section>

      {/* Stage Path Bar */}
      <StagePathBar
        stages={REQ_STAGES}
        currentStage={req.status === 'Closed' ? 'Open' : req.status}
        terminalNegativeStage={
          req.status === 'Rejected'
            ? 'Rejected'
            : req.status === 'Closed'
            ? 'Closed'
            : undefined
        }
      />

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
              {tab === 'Related' && ` (${reqApps.length})`}
              {tab === 'Activity' && ` (${reqLogs.length})`}
            </button>
          ))}
        </div>

        {activeTab === 'Details' && (
          <div className="p-5 grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
            <div>
              <p className="text-xs text-[#5B6575]">Requisition ID</p>
              <p className="mt-0.5 font-mono-tabular font-medium text-slate-900">
                {req.reqId}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5B6575]">Created On</p>
              <p className="mt-0.5 tabular-nums text-slate-900">
                {formatDate(req.createdOn)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5B6575]">Approved On</p>
              <p className="mt-0.5 tabular-nums text-slate-900">
                {formatDate(req.approvedOn)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[#5B6575]">Filled On</p>
              <p className="mt-0.5 tabular-nums text-slate-900">
                {formatDate(req.filledOn)}
              </p>
            </div>
            <div className="sm:col-span-2">
              <p className="text-xs text-[#5B6575]">Role Summary</p>
              <p className="mt-1 text-slate-800 leading-relaxed">
                {req.description || 'No summary provided.'}
              </p>
            </div>
          </div>
        )}

        {activeTab === 'Related' && (
          <div className="divide-y divide-[#D8DDE6]">
            {/* Related Applications */}
            <div className="p-5">
              <div className="flex items-center justify-between mb-3">
                <h2 className="text-sm font-semibold text-slate-900">
                  Applications ({reqApps.length})
                </h2>
                {req.status === 'Open' && (
                  <button
                    type="button"
                    onClick={() => addAppPerm.allowed && setAddAppOpen(true)}
                    disabled={!addAppPerm.allowed}
                    title={addAppPerm.reason || 'Add candidate application'}
                    className="text-xs font-semibold text-[#1F3A5F] hover:underline disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    + Add Application
                  </button>
                )}
              </div>
              {reqApps.length === 0 ? (
                <p className="text-xs text-[#5B6575]">
                  {req.status === 'Open'
                    ? 'No applications yet for this open requisition.'
                    : `Requisition is ${req.status}; only Open requisitions accept new applications.`}
                </p>
              ) : (
                <div className="overflow-x-auto border border-[#D8DDE6] rounded-md">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#F4F6F9] border-b border-[#D8DDE6] text-[#5B6575]">
                        <th className="py-2 px-3">ID</th>
                        <th className="py-2 px-3">Candidate</th>
                        <th className="py-2 px-3">Source</th>
                        <th className="py-2 px-3 text-right">Exp (yrs)</th>
                        <th className="py-2 px-3 text-right">Expected CTC</th>
                        <th className="py-2 px-3">Status</th>
                        <th className="py-2 px-3">Applied</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D8DDE6]">
                      {reqApps.map((app) => (
                        <tr
                          key={app.candId}
                          onClick={() =>
                            setRoute({ tab: 'Candidates', candId: app.candId })
                          }
                          className="hover:bg-[#F4F6F9] cursor-pointer"
                        >
                          <td className="py-2 px-3 font-mono-tabular font-semibold text-[#1F3A5F]">
                            {app.candId}
                          </td>
                          <td className="py-2 px-3 font-medium text-slate-900">
                            {app.name}
                          </td>
                          <td className="py-2 px-3 text-[#5B6575]">
                            {app.source}
                          </td>
                          <td className="py-2 px-3 text-right tabular-nums">
                            {app.experienceYears}
                          </td>
                          <td className="py-2 px-3 text-right tabular-nums">
                            {app.expectedCtcLpa} LPA
                          </td>
                          <td className="py-2 px-3">
                            <StatusBadge status={app.status} />
                          </td>
                          <td className="py-2 px-3 text-[#5B6575] tabular-nums">
                            {formatDate(app.appliedOn)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            {/* Related Offers */}
            <div className="p-5">
              <h2 className="text-sm font-semibold text-slate-900 mb-3">
                Offers ({reqOffers.length})
              </h2>
              {reqOffers.length === 0 ? (
                <p className="text-xs text-[#5B6575]">
                  No offers created for this requisition yet.
                </p>
              ) : (
                <div className="overflow-x-auto border border-[#D8DDE6] rounded-md">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-[#F4F6F9] border-b border-[#D8DDE6] text-[#5B6575]">
                        <th className="py-2 px-3">Offer ID</th>
                        <th className="py-2 px-3">Candidate</th>
                        <th className="py-2 px-3 text-right">Offered CTC</th>
                        <th className="py-2 px-3">Joining Date</th>
                        <th className="py-2 px-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#D8DDE6]">
                      {reqOffers.map((o) => {
                        const cand = applications.find(
                          (a) => a.candId === o.candId
                        );
                        return (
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
                            <td className="py-2 px-3 font-medium text-slate-900">
                              {cand?.name || o.candId}
                            </td>
                            <td className="py-2 px-3 text-right tabular-nums">
                              {o.offeredCtcLpa} LPA
                            </td>
                            <td className="py-2 px-3 tabular-nums">
                              {formatDate(o.joiningDate)}
                            </td>
                            <td className="py-2 px-3">
                              <StatusBadge status={o.status} />
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'Activity' && (
          <div className="p-5">
            {reqLogs.length === 0 ? (
              <p className="text-xs text-[#5B6575]">
                No activity logs recorded for {req.reqId}.
              </p>
            ) : (
              <ul className="divide-y divide-[#D8DDE6]">
                {reqLogs.map((l) => (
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

      <RequisitionFormModal
        open={editOpen}
        editingReq={req}
        onClose={() => setEditOpen(false)}
      />

      <ApplicationFormModal
        open={addAppOpen}
        defaultReqId={req.reqId}
        onClose={() => setAddAppOpen(false)}
      />

      <RejectionModal
        open={rejectOpen}
        title={`Reject Requisition ${req.reqId}`}
        entityLabel={`${req.reqId} (${req.jobTitle})`}
        onCancel={() => setRejectOpen(false)}
        onSubmit={(comments) => {
          rejectRequisition(req.reqId, comments);
          setRejectOpen(false);
        }}
      />

      <ConfirmDialog
        open={closeOpen}
        title="Close Requisition"
        message={`Close ${req.reqId} (${req.jobTitle})? Closed requisitions no longer accept applications.`}
        confirmLabel="Close Requisition"
        onCancel={() => setCloseOpen(false)}
        onConfirm={() => {
          closeRequisition(req.reqId);
          setCloseOpen(false);
        }}
      />
    </div>
  );
};
