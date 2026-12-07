import React, { useMemo, useState } from 'react';
import { ArrowUpDown, CalendarClock, Plus, Search, Star } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import {
  InterviewFeedbackModal,
  InterviewFormModal,
} from '../components/forms/InterviewFormModal';
import { StatusBadge } from '../components/StatusBadge';
import { useTalentTrack } from '../store/TalentTrackContext';
import { Interview, InterviewRound } from '../types';
import { formatDateTime } from '../utils/dates';
import {
  canScheduleOrReviewInterview,
  canViewRequisition,
} from '../utils/permissions';

type SortKey = 'interviewId' | 'dateTime' | 'round' | 'rating';

const ROUND_CHIPS: Array<'All' | InterviewRound> = [
  'All',
  'Screening',
  'Technical',
  'HR',
];

export const InterviewsPage: React.FC = () => {
  const { requisitions, applications, interviews, currentUser, setRoute } =
    useTalentTrack();

  const [search, setSearch] = useState('');
  const [roundFilter, setRoundFilter] = useState<'All' | InterviewRound>('All');
  const [feedbackFilter, setFeedbackFilter] = useState<
    'All' | 'Pending' | 'Completed'
  >('All');
  const [sortKey, setSortKey] = useState<SortKey>('dateTime');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [scheduleOpen, setScheduleOpen] = useState(false);
  const [feedbackTarget, setFeedbackTarget] = useState<Interview | null>(null);

  const intPerm = canScheduleOrReviewInterview(currentUser);

  const visibleReqIds = useMemo(
    () =>
      new Set(
        requisitions
          .filter((r) => canViewRequisition(currentUser, r))
          .map((r) => r.reqId)
      ),
    [requisitions, currentUser]
  );

  const appMap = useMemo(
    () => new Map(applications.map((a) => [a.candId, a])),
    [applications]
  );
  const reqMap = useMemo(
    () => new Map(requisitions.map((r) => [r.reqId, r])),
    [requisitions]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return interviews
      .filter((i) => {
        const cand = appMap.get(i.candId);
        return cand ? visibleReqIds.has(cand.reqId) : true;
      })
      .filter((i) => roundFilter === 'All' || i.round === roundFilter)
      .filter((i) => {
        if (feedbackFilter === 'Pending') return i.rating === undefined;
        if (feedbackFilter === 'Completed') return i.rating !== undefined;
        return true;
      })
      .filter((i) => {
        if (!q) return true;
        const cand = appMap.get(i.candId);
        const req = cand ? reqMap.get(cand.reqId) : undefined;
        return (
          i.interviewId.toLowerCase().includes(q) ||
          i.interviewer.toLowerCase().includes(q) ||
          (cand?.name.toLowerCase().includes(q) ?? false) ||
          (req?.jobTitle.toLowerCase().includes(q) ?? false)
        );
      })
      .sort((a, b) => {
        if (sortKey === 'rating') {
          const av = a.rating ?? 0;
          const bv = b.rating ?? 0;
          return sortDir === 'asc' ? av - bv : bv - av;
        }
        return sortDir === 'asc'
          ? String(a[sortKey]).localeCompare(String(b[sortKey]))
          : String(b[sortKey]).localeCompare(String(a[sortKey]));
      });
  }, [
    interviews,
    appMap,
    reqMap,
    visibleReqIds,
    roundFilter,
    feedbackFilter,
    search,
    sortKey,
    sortDir,
  ]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Interviews</h1>
          <p className="text-sm text-[#5B6575]">
            Schedule interview rounds and capture structured panel ratings and
            recommendations.
          </p>
        </div>
        <button
          type="button"
          onClick={() => intPerm.allowed && setScheduleOpen(true)}
          disabled={!intPerm.allowed}
          title={intPerm.reason || 'Schedule a new interview'}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#1F3A5F] rounded-md hover:bg-[#172C49] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>Schedule Interview</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#D8DDE6] rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <label htmlFor="int-search" className="sr-only">
              Search interviews
            </label>
            <Search
              className="w-4 h-4 text-[#5B6575] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="int-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search candidate, interviewer, INT-021..."
              className="w-full h-9 pl-9 pr-3 rounded-md border border-[#D8DDE6] text-sm text-slate-900 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
          </div>

          <div
            className="flex items-center gap-1.5"
            role="group"
            aria-label="Filter by feedback state"
          >
            {(['All', 'Pending', 'Completed'] as const).map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setFeedbackFilter(st)}
                className={`px-3 py-1 rounded-md text-xs font-medium border ${
                  feedbackFilter === st
                    ? 'bg-[#1F3A5F] text-white border-[#1F3A5F]'
                    : 'bg-[#F4F6F9] text-[#5B6575] border-[#D8DDE6] hover:text-slate-900'
                }`}
              >
                {st === 'Pending' ? 'Pending Feedback' : st}
              </button>
            ))}
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter by round"
        >
          {ROUND_CHIPS.map((rnd) => (
            <button
              key={rnd}
              type="button"
              onClick={() => setRoundFilter(rnd)}
              className={`px-3 py-1 rounded-md text-xs font-medium border ${
                roundFilter === rnd
                  ? 'bg-[#1F3A5F] text-white border-[#1F3A5F]'
                  : 'bg-[#F4F6F9] text-[#5B6575] border-[#D8DDE6] hover:text-slate-900'
              }`}
            >
              {rnd}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={CalendarClock}
          title="No interviews found"
          description="Try clearing your filters or schedule a new interview for an active candidate."
          actionLabel="Schedule Interview"
          onAction={() => setScheduleOpen(true)}
          actionDisabledReason={intPerm.reason}
        />
      ) : (
        <div className="bg-white border border-[#D8DDE6] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4F6F9] border-b border-[#D8DDE6] text-xs font-semibold text-[#5B6575]">
                  <th className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('interviewId')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>ID</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4">Candidate</th>
                  <th className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('round')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Round</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('dateTime')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Date & Time</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4">Interviewer</th>
                  <th className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('rating')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Rating</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4">Recommendation</th>
                  <th className="py-2.5 px-4 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8DDE6] text-sm">
                {filtered.map((intv) => {
                  const cand = appMap.get(intv.candId);
                  const req = cand ? reqMap.get(cand.reqId) : undefined;
                  return (
                    <tr key={intv.interviewId} className="hover:bg-[#F4F6F9]/80">
                      <td className="py-2.5 px-4 font-mono-tabular text-xs font-semibold text-[#1F3A5F]">
                        {intv.interviewId}
                      </td>
                      <td className="py-2.5 px-4">
                        <button
                          type="button"
                          onClick={() =>
                            setRoute({
                              tab: 'Candidates',
                              candId: intv.candId,
                            })
                          }
                          className="text-left font-medium text-[#1F3A5F] hover:underline"
                        >
                          {cand?.name || intv.candId}
                        </button>
                        <div className="text-xs text-[#5B6575]">
                          {req?.jobTitle || cand?.reqId}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-xs font-medium text-slate-800">
                        {intv.round}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-slate-700 tabular-nums">
                        {formatDateTime(intv.dateTime)}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#5B6575]">
                        {intv.interviewer}
                      </td>
                      <td className="py-2.5 px-4 text-right text-xs tabular-nums">
                        {intv.rating ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-900">
                            <Star
                              className="w-3 h-3 text-[#C97A12] fill-[#C97A12]"
                              aria-hidden="true"
                            />
                            {intv.rating}/5
                          </span>
                        ) : (
                          <span className="text-[#5B6575]">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        {intv.recommendation ? (
                          <StatusBadge status={intv.recommendation} />
                        ) : (
                          <span className="text-xs text-[#5B6575]">Pending</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4 text-right">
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
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <InterviewFormModal
        open={scheduleOpen}
        onClose={() => setScheduleOpen(false)}
      />

      <InterviewFeedbackModal
        open={Boolean(feedbackTarget)}
        interview={feedbackTarget}
        onClose={() => setFeedbackTarget(null)}
      />
    </div>
  );
};
