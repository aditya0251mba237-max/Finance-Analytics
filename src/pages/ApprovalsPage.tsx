import React, { useMemo, useState } from 'react';
import { CheckCircle2, ClipboardCheck, XCircle } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { RejectionModal } from '../components/Modal';
import { StatusBadge } from '../components/StatusBadge';
import { useTalentTrack } from '../store/TalentTrackContext';
import { formatDate } from '../utils/dates';
import { canApproveOrReject, canViewRequisition } from '../utils/permissions';

export const ApprovalsPage: React.FC = () => {
  const {
    requisitions,
    offers,
    applications,
    currentUser,
    setRoute,
    approveRequisition,
    rejectRequisition,
    approveOffer,
    rejectOffer,
  } = useTalentTrack();

  const [rejectTarget, setRejectTarget] = useState<{
    kind: 'req' | 'offer';
    id: string;
    label: string;
  } | null>(null);

  const approvePerm = canApproveOrReject(currentUser);

  const visibleReqIds = useMemo(
    () =>
      new Set(
        requisitions
          .filter((r) => canViewRequisition(currentUser, r))
          .map((r) => r.reqId)
      ),
    [requisitions, currentUser]
  );

  const pendingReqs = useMemo(
    () =>
      requisitions.filter(
        (r) => r.status === 'Pending Approval' && visibleReqIds.has(r.reqId)
      ),
    [requisitions, visibleReqIds]
  );

  const pendingOffers = useMemo(
    () =>
      offers.filter((o) => {
        if (o.status !== 'Pending Approval') return false;
        const cand = applications.find((a) => a.candId === o.candId);
        return cand ? visibleReqIds.has(cand.reqId) : true;
      }),
    [offers, applications, visibleReqIds]
  );

  const totalPending = pendingReqs.length + pendingOffers.length;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Approvals Queue</h1>
        <p className="text-sm text-[#5B6575]">
          Review pending job requisitions and compensation offers awaiting HR
          Approver sign-off.
          {!approvePerm.allowed &&
            ' (Read-only view — switch role to HR Approver to approve or reject.)'}
        </p>
      </div>

      {totalPending === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No pending approvals"
          description="All submitted requisitions and offers have been reviewed."
          actionLabel="View Requisitions"
          onAction={() => setRoute({ tab: 'Requisitions' })}
        />
      ) : (
        <div className="space-y-6">
          {/* Pending Requisitions */}
          <section className="bg-white border border-[#D8DDE6] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D8DDE6] bg-[#F4F6F9] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Requisitions Awaiting Approval ({pendingReqs.length})
              </h2>
            </div>

            {pendingReqs.length === 0 ? (
              <div className="p-6 text-xs text-[#5B6575]">
                No requisitions pending approval.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#D8DDE6] text-xs font-semibold text-[#5B6575]">
                      <th className="py-2.5 px-4">Req ID</th>
                      <th className="py-2.5 px-4">Job Title</th>
                      <th className="py-2.5 px-4">Department</th>
                      <th className="py-2.5 px-4">Hiring Manager</th>
                      <th className="py-2.5 px-4 text-right">Openings</th>
                      <th className="py-2.5 px-4">Target Close</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D8DDE6]">
                    {pendingReqs.map((r) => (
                      <tr key={r.reqId} className="hover:bg-[#F4F6F9]/70">
                        <td className="py-2.5 px-4 font-mono-tabular text-xs font-semibold">
                          <button
                            type="button"
                            onClick={() =>
                              setRoute({ tab: 'Requisitions', reqId: r.reqId })
                            }
                            className="text-[#1F3A5F] hover:underline"
                          >
                            {r.reqId}
                          </button>
                        </td>
                        <td className="py-2.5 px-4 font-medium text-slate-900">
                          {r.jobTitle}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-[#5B6575]">
                          {r.department} · {r.location}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-slate-700">
                          {r.hiringManager}
                        </td>
                        <td className="py-2.5 px-4 text-right tabular-nums text-xs">
                          {r.openings}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-[#5B6575] tabular-nums">
                          {formatDate(r.targetCloseDate)}
                        </td>
                        <td className="py-2.5 px-4 text-right">
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                approvePerm.allowed && approveRequisition(r.reqId)
                              }
                              disabled={!approvePerm.allowed}
                              title={
                                approvePerm.reason || 'Approve and open requisition'
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#2E7D4F] rounded hover:bg-[#256640] disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <CheckCircle2
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>Approve</span>
                            </button>
                            <button
                              type="button"
                              onClick={() =>
                                approvePerm.allowed &&
                                setRejectTarget({
                                  kind: 'req',
                                  id: r.reqId,
                                  label: `${r.reqId} (${r.jobTitle})`,
                                })
                              }
                              disabled={!approvePerm.allowed}
                              title={approvePerm.reason || 'Reject with comments'}
                              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#B23A48] rounded hover:bg-[#992F3B] disabled:opacity-50 disabled:cursor-not-allowed"
                            >
                              <XCircle
                                className="w-3.5 h-3.5"
                                aria-hidden="true"
                              />
                              <span>Reject</span>
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* Pending Offers */}
          <section className="bg-white border border-[#D8DDE6] rounded-lg overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D8DDE6] bg-[#F4F6F9] flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-900">
                Offers Awaiting Approval ({pendingOffers.length})
              </h2>
            </div>

            {pendingOffers.length === 0 ? (
              <div className="p-6 text-xs text-[#5B6575]">
                No offers pending approval.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse text-sm">
                  <thead>
                    <tr className="border-b border-[#D8DDE6] text-xs font-semibold text-[#5B6575]">
                      <th className="py-2.5 px-4">Offer ID</th>
                      <th className="py-2.5 px-4">Candidate</th>
                      <th className="py-2.5 px-4">Role</th>
                      <th className="py-2.5 px-4 text-right">Offered vs Exp</th>
                      <th className="py-2.5 px-4">Justification</th>
                      <th className="py-2.5 px-4">Joining Date</th>
                      <th className="py-2.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D8DDE6]">
                    {pendingOffers.map((o) => {
                      const cand = applications.find(
                        (a) => a.candId === o.candId
                      );
                      return (
                        <tr key={o.offerId} className="hover:bg-[#F4F6F9]/70">
                          <td className="py-2.5 px-4 font-mono-tabular text-xs font-semibold">
                            <button
                              type="button"
                              onClick={() =>
                                setRoute({ tab: 'Offers', offerId: o.offerId })
                              }
                              className="text-[#1F3A5F] hover:underline"
                            >
                              {o.offerId}
                            </button>
                          </td>
                          <td className="py-2.5 px-4 font-medium text-slate-900">
                            {cand?.name || o.candId}
                          </td>
                          <td className="py-2.5 px-4 text-xs text-slate-700">
                            {o.role}
                          </td>
                          <td className="py-2.5 px-4 text-right tabular-nums text-xs">
                            <span className="font-semibold text-slate-900">
                              {o.offeredCtcLpa} LPA
                            </span>
                            {cand && (
                              <span className="block text-[11px] text-[#5B6575]">
                                Exp: {cand.expectedCtcLpa} LPA
                              </span>
                            )}
                          </td>
                          <td className="py-2.5 px-4 text-xs text-[#5B6575] max-w-xs">
                            {o.justification || 'Within standard band'}
                          </td>
                          <td className="py-2.5 px-4 text-xs text-[#5B6575] tabular-nums">
                            {formatDate(o.joiningDate)}
                          </td>
                          <td className="py-2.5 px-4 text-right">
                            <div className="inline-flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  approvePerm.allowed && approveOffer(o.offerId)
                                }
                                disabled={!approvePerm.allowed}
                                title={approvePerm.reason || 'Approve offer'}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#2E7D4F] rounded hover:bg-[#256640] disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                <CheckCircle2
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                <span>Approve</span>
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  approvePerm.allowed &&
                                  setRejectTarget({
                                    kind: 'offer',
                                    id: o.offerId,
                                    label: `${o.offerId} (${cand?.name || o.candId})`,
                                  })
                                }
                                disabled={!approvePerm.allowed}
                                title={approvePerm.reason || 'Reject with comments'}
                                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-white bg-[#B23A48] rounded hover:bg-[#992F3B] disabled:opacity-50 disabled:cursor-not-allowed"
                              >
                                <XCircle
                                  className="w-3.5 h-3.5"
                                  aria-hidden="true"
                                />
                                <span>Reject</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Recent Decisions Reference */}
      <section className="bg-white border border-[#D8DDE6] rounded-lg overflow-hidden">
        <div className="px-5 py-3 border-b border-[#D8DDE6] bg-[#F4F6F9]">
          <h2 className="text-xs font-semibold text-slate-900">
            Recently Reviewed Items
          </h2>
        </div>
        <div className="p-4 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {requisitions
            .filter(
              (r) =>
                (r.status === 'Open' || r.status === 'Rejected') &&
                visibleReqIds.has(r.reqId)
            )
            .slice(0, 4)
            .map((r) => (
              <div
                key={r.reqId}
                className="border border-[#D8DDE6] rounded p-3 flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <button
                    type="button"
                    onClick={() =>
                      setRoute({ tab: 'Requisitions', reqId: r.reqId })
                    }
                    className="font-semibold text-[#1F3A5F] hover:underline truncate block"
                  >
                    {r.reqId} · {r.jobTitle}
                  </button>
                  <p className="text-[#5B6575] truncate">
                    {r.approverComments || `Approved on ${formatDate(r.approvedOn)}`}
                  </p>
                </div>
                <StatusBadge status={r.status} />
              </div>
            ))}
        </div>
      </section>

      <RejectionModal
        open={Boolean(rejectTarget)}
        title={`Reject ${rejectTarget?.kind === 'req' ? 'Requisition' : 'Offer'}`}
        entityLabel={rejectTarget?.label || ''}
        onCancel={() => setRejectTarget(null)}
        onSubmit={(comments) => {
          if (!rejectTarget) return;
          if (rejectTarget.kind === 'req') {
            rejectRequisition(rejectTarget.id, comments);
          } else {
            rejectOffer(rejectTarget.id, comments);
          }
          setRejectTarget(null);
        }}
      />
    </div>
  );
};
