import React, { useState } from 'react';
import { ArrowRight, Star } from 'lucide-react';
import { useTalentTrack } from '../store/TalentTrackContext';
import { Application, ApplicationStatus } from '../types';
import { canManageCandidates } from '../utils/permissions';
import { PIPELINE_ORDER } from '../utils/validation';
import { ConfirmDialog } from './Modal';
import { StatusBadge } from './StatusBadge';

const KANBAN_COLUMNS: Array<{
  status: ApplicationStatus;
  accentTop: string;
}> = [
  { status: 'Applied', accentTop: 'border-t-[#5B6575]' },
  { status: 'Shortlisted', accentTop: 'border-t-[#1F3A5F]' },
  { status: 'Interview', accentTop: 'border-t-[#1B7F7A]' },
  { status: 'Offer', accentTop: 'border-t-[#C97A12]' },
  { status: 'Hired', accentTop: 'border-t-[#2E7D4F]' },
  { status: 'Rejected', accentTop: 'border-t-[#B23A48]' },
];

interface KanbanBoardProps {
  applications: Application[];
}

export const KanbanBoard: React.FC<KanbanBoardProps> = ({ applications }) => {
  const {
    requisitions,
    interviews,
    currentUser,
    moveApplicationStage,
    setRoute,
  } = useTalentTrack();

  const [draggedCandId, setDraggedCandId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<ApplicationStatus | null>(
    null
  );
  const [rejectCandidate, setRejectCandidate] = useState<Application | null>(
    null
  );

  const perm = canManageCandidates(currentUser);

  const reqTitleMap = new Map(requisitions.map((r) => [r.reqId, r.jobTitle]));

  const getAverageRating = (candId: string): string | null => {
    const ratings = interviews
      .filter((i) => i.candId === candId && typeof i.rating === 'number')
      .map((i) => i.rating as number);
    if (ratings.length === 0) return null;
    const avg = ratings.reduce((a, b) => a + b, 0) / ratings.length;
    return avg.toFixed(1);
  };

  const handleStageRequest = (
    cand: Application,
    targetStatus: ApplicationStatus
  ) => {
    if (cand.status === targetStatus) return;
    if (!perm.allowed) {
      moveApplicationStage(cand.candId, targetStatus); // Triggers permission toast
      return;
    }
    if (targetStatus === 'Rejected') {
      setRejectCandidate(cand);
      return;
    }
    moveApplicationStage(cand.candId, targetStatus);
  };

  return (
    <>
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-6 gap-3 items-start">
        {KANBAN_COLUMNS.map((col) => {
          const cards = applications.filter((a) => a.status === col.status);
          const isDropActive = dragOverCol === col.status;

          return (
            <div
              key={col.status}
              onDragOver={(e) => {
                e.preventDefault();
                if (dragOverCol !== col.status) setDragOverCol(col.status);
              }}
              onDragLeave={() => {
                if (dragOverCol === col.status) setDragOverCol(null);
              }}
              onDrop={(e) => {
                e.preventDefault();
                setDragOverCol(null);
                const candId =
                  e.dataTransfer.getData('text/plain') || draggedCandId;
                setDraggedCandId(null);
                if (!candId) return;
                const cand = applications.find((a) => a.candId === candId);
                if (cand) {
                  handleStageRequest(cand, col.status);
                }
              }}
              className={`bg-[#ECEFF4] border rounded-lg border-t-4 ${
                col.accentTop
              } ${
                isDropActive
                  ? 'border-[#1F3A5F] ring-2 ring-[#1F3A5F]/20'
                  : 'border-[#D8DDE6]'
              } min-h-[340px] flex flex-col`}
            >
              <div className="px-3 py-2.5 border-b border-[#D8DDE6] bg-white rounded-t flex items-center justify-between">
                <StatusBadge status={col.status} />
                <span className="text-xs font-bold text-[#5B6575] tabular-nums">
                  {cards.length}
                </span>
              </div>

              <div className="p-2 flex flex-col gap-2 flex-1">
                {cards.length === 0 ? (
                  <div className="py-8 px-2 text-center text-xs text-[#5B6575]">
                    No candidates
                  </div>
                ) : (
                  cards.map((cand) => {
                    const avgRating = getAverageRating(cand.candId);
                    const reqTitle = reqTitleMap.get(cand.reqId) || cand.reqId;
                    const idx = PIPELINE_ORDER.indexOf(cand.status);
                    const nextStage =
                      idx >= 0 && idx < PIPELINE_ORDER.length - 1
                        ? PIPELINE_ORDER[idx + 1]
                        : null;

                    return (
                      <div
                        key={cand.candId}
                        draggable={perm.allowed}
                        onDragStart={(e) => {
                          setDraggedCandId(cand.candId);
                          e.dataTransfer.setData('text/plain', cand.candId);
                        }}
                        onDragEnd={() => {
                          setDraggedCandId(null);
                          setDragOverCol(null);
                        }}
                        title={
                          perm.allowed
                            ? 'Drag card to another stage column'
                            : perm.reason
                        }
                        className={`bg-white border border-[#D8DDE6] rounded-md p-3 transition-shadow ${
                          perm.allowed
                            ? 'cursor-grab active:cursor-grabbing hover:shadow-sm'
                            : 'cursor-default'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setRoute({ tab: 'Candidates', candId: cand.candId })
                            }
                            className="text-left text-xs font-semibold text-[#1F3A5F] hover:underline focus-visible:outline-2 focus-visible:outline-[#1F3A5F]"
                          >
                            {cand.name}
                          </button>
                          <span className="font-mono-tabular text-[11px] text-[#5B6575]">
                            {cand.candId}
                          </span>
                        </div>

                        <p className="mt-1 text-xs text-slate-700 truncate">
                          {reqTitle}
                        </p>

                        <div className="mt-2 flex items-center justify-between text-[11px] text-[#5B6575]">
                          <span>{cand.source}</span>
                          {avgRating && (
                            <span className="inline-flex items-center gap-0.5 font-semibold text-slate-800 tabular-nums">
                              <Star
                                className="w-3 h-3 text-[#C97A12] fill-[#C97A12]"
                                aria-hidden="true"
                              />
                              {avgRating}
                            </span>
                          )}
                        </div>

                        {perm.allowed && nextStage && nextStage !== 'Hired' && (
                          <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center justify-between gap-1">
                            <button
                              type="button"
                              onClick={() => handleStageRequest(cand, nextStage)}
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1F3A5F] hover:underline"
                            >
                              <span>Move to {nextStage}</span>
                              <ArrowRight className="w-3 h-3" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleStageRequest(cand, 'Rejected')}
                              className="text-[11px] font-medium text-[#B23A48] hover:underline"
                            >
                              Reject
                            </button>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>

      <ConfirmDialog
        open={Boolean(rejectCandidate)}
        title="Reject Candidate"
        message={
          rejectCandidate
            ? `Are you sure you want to reject ${rejectCandidate.name} (${rejectCandidate.candId})? Rejected candidates cannot re-enter the active pipeline.`
            : ''
        }
        confirmLabel="Reject Candidate"
        confirmTone="danger"
        onCancel={() => setRejectCandidate(null)}
        onConfirm={() => {
          if (rejectCandidate) {
            moveApplicationStage(rejectCandidate.candId, 'Rejected');
            setRejectCandidate(null);
          }
        }}
      />
    </>
  );
};
