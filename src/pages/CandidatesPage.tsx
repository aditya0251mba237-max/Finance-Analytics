import React, { useMemo, useState } from 'react';
import {
  ArrowUpDown,
  Columns3,
  Plus,
  Search,
  Star,
  Table2,
  Users,
} from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { ApplicationFormModal } from '../components/forms/ApplicationFormModal';
import { KanbanBoard } from '../components/KanbanBoard';
import { StatusBadge } from '../components/StatusBadge';
import { useTalentTrack } from '../store/TalentTrackContext';
import { ApplicationStatus } from '../types';
import { formatDate } from '../utils/dates';
import { canManageCandidates, canViewRequisition } from '../utils/permissions';

type SortKey = 'candId' | 'name' | 'reqId' | 'status' | 'appliedOn';

const STATUS_CHIPS: Array<'All' | ApplicationStatus> = [
  'All',
  'Applied',
  'Shortlisted',
  'Interview',
  'Offer',
  'Hired',
  'Rejected',
];

export const CandidatesPage: React.FC = () => {
  const { requisitions, applications, interviews, currentUser, setRoute } =
    useTalentTrack();

  const [viewMode, setViewMode] = useState<'Table' | 'Kanban'>('Table');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ApplicationStatus>(
    'All'
  );
  const [reqFilter, setReqFilter] = useState<string>('All');
  const [sortKey, setSortKey] = useState<SortKey>('candId');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [addOpen, setAddOpen] = useState(false);

  const managePerm = canManageCandidates(currentUser);

  const visibleReqs = useMemo(
    () => requisitions.filter((r) => canViewRequisition(currentUser, r)),
    [requisitions, currentUser]
  );
  const visibleReqIds = useMemo(
    () => new Set(visibleReqs.map((r) => r.reqId)),
    [visibleReqs]
  );
  const reqMap = useMemo(
    () => new Map(requisitions.map((r) => [r.reqId, r])),
    [requisitions]
  );

  const filteredApps = useMemo(() => {
    const q = search.trim().toLowerCase();
    return applications
      .filter((a) => visibleReqIds.has(a.reqId))
      .filter((a) => reqFilter === 'All' || a.reqId === reqFilter)
      .filter((a) =>
        viewMode === 'Kanban'
          ? true
          : statusFilter === 'All' || a.status === statusFilter
      )
      .filter((a) => {
        if (!q) return true;
        const reqTitle = reqMap.get(a.reqId)?.jobTitle.toLowerCase() || '';
        return (
          a.candId.toLowerCase().includes(q) ||
          a.name.toLowerCase().includes(q) ||
          a.email.toLowerCase().includes(q) ||
          a.reqId.toLowerCase().includes(q) ||
          reqTitle.includes(q)
        );
      })
      .sort((a, b) => {
        const av = a[sortKey];
        const bv = b[sortKey];
        return sortDir === 'asc'
          ? String(av).localeCompare(String(bv))
          : String(bv).localeCompare(String(av));
      });
  }, [
    applications,
    visibleReqIds,
    reqFilter,
    statusFilter,
    viewMode,
    search,
    sortKey,
    sortDir,
    reqMap,
  ]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  const getAvgRating = (candId: string): string | null => {
    const ratings = interviews
      .filter((i) => i.candId === candId && typeof i.rating === 'number')
      .map((i) => i.rating as number);
    if (ratings.length === 0) return null;
    return (ratings.reduce((a, b) => a + b, 0) / ratings.length).toFixed(1);
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Candidates & Applications
          </h1>
          <p className="text-sm text-[#5B6575]">
            Track applicants across the hiring pipeline or drag cards between
            Kanban stages.
          </p>
        </div>

        <div className="flex items-center gap-2.5">
          {/* Table / Kanban Toggle */}
          <div
            className="inline-flex rounded-md border border-[#D8DDE6] bg-white p-0.5"
            role="group"
            aria-label="View mode"
          >
            <button
              type="button"
              onClick={() => setViewMode('Table')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                viewMode === 'Table'
                  ? 'bg-[#1F3A5F] text-white'
                  : 'text-[#5B6575] hover:text-slate-900'
              }`}
            >
              <Table2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Table</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode('Kanban')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded text-xs font-semibold transition-colors ${
                viewMode === 'Kanban'
                  ? 'bg-[#1F3A5F] text-white'
                  : 'text-[#5B6575] hover:text-slate-900'
              }`}
            >
              <Columns3 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Kanban</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => managePerm.allowed && setAddOpen(true)}
            disabled={!managePerm.allowed}
            title={managePerm.reason || 'Add candidate application'}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#1F3A5F] rounded-md hover:bg-[#172C49] disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>New Application</span>
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#D8DDE6] rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <label htmlFor="cand-search" className="sr-only">
              Search applications
            </label>
            <Search
              className="w-4 h-4 text-[#5B6575] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="cand-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search name, email, CAND-014, REQ..."
              className="w-full h-9 pl-9 pr-3 rounded-md border border-[#D8DDE6] text-sm text-slate-900 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="cand-req-filter"
              className="text-xs font-medium text-[#5B6575]"
            >
              Requisition:
            </label>
            <select
              id="cand-req-filter"
              value={reqFilter}
              onChange={(e) => setReqFilter(e.target.value)}
              className="h-9 rounded-md border border-[#D8DDE6] px-2.5 text-sm text-slate-900 bg-white max-w-xs focus:border-[#1F3A5F] focus:outline-none"
            >
              <option value="All">All Requisitions</option>
              {visibleReqs.map((r) => (
                <option key={r.reqId} value={r.reqId}>
                  {r.reqId} · {r.jobTitle} ({r.status})
                </option>
              ))}
            </select>
          </div>
        </div>

        {viewMode === 'Table' && (
          <div
            className="flex flex-wrap items-center gap-1.5"
            role="group"
            aria-label="Filter applications by stage"
          >
            {STATUS_CHIPS.map((st) => {
              const active = statusFilter === st;
              return (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-3 py-1 rounded-md text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-[#1F3A5F] text-white border-[#1F3A5F]'
                      : 'bg-[#F4F6F9] text-[#5B6575] border-[#D8DDE6] hover:text-slate-900'
                  }`}
                >
                  {st}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* View Content */}
      {filteredApps.length === 0 ? (
        <EmptyState
          icon={Users}
          title="No candidate applications found"
          description="Adjust your search or requisition filter, or add a new candidate to an Open requisition."
          actionLabel="New Application"
          onAction={() => setAddOpen(true)}
          actionDisabledReason={managePerm.reason}
        />
      ) : viewMode === 'Kanban' ? (
        <KanbanBoard applications={filteredApps} />
      ) : (
        <div className="bg-white border border-[#D8DDE6] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#F4F6F9] border-b border-[#D8DDE6] text-xs font-semibold text-[#5B6575]">
                  <th className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('candId')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>ID</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('name')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Candidate</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('reqId')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Requisition</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4">Source</th>
                  <th className="py-2.5 px-4 text-right">Exp</th>
                  <th className="py-2.5 px-4 text-right">Expected CTC</th>
                  <th className="py-2.5 px-4 text-right">Avg Rating</th>
                  <th className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('status')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Status</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('appliedOn')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Applied</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8DDE6] text-sm">
                {filteredApps.map((app) => {
                  const req = reqMap.get(app.reqId);
                  const avg = getAvgRating(app.candId);
                  return (
                    <tr
                      key={app.candId}
                      onClick={() =>
                        setRoute({ tab: 'Candidates', candId: app.candId })
                      }
                      className="hover:bg-[#F4F6F9]/80 cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono-tabular text-xs font-semibold text-[#1F3A5F]">
                        {app.candId}
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="font-medium text-slate-900">
                          {app.name}
                        </div>
                        <div className="text-xs text-[#5B6575]">
                          {app.email}
                        </div>
                      </td>
                      <td className="py-2.5 px-4">
                        <div className="text-xs font-semibold text-slate-900">
                          {req?.jobTitle || app.reqId}
                        </div>
                        <div className="font-mono-tabular text-[11px] text-[#5B6575]">
                          {app.reqId} · {req?.department}
                        </div>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#5B6575]">
                        {app.source}
                      </td>
                      <td className="py-2.5 px-4 text-right text-xs tabular-nums">
                        {app.experienceYears}y
                      </td>
                      <td className="py-2.5 px-4 text-right text-xs tabular-nums">
                        {app.expectedCtcLpa} LPA
                      </td>
                      <td className="py-2.5 px-4 text-right text-xs tabular-nums">
                        {avg ? (
                          <span className="inline-flex items-center gap-1 font-semibold text-slate-800">
                            <Star
                              className="w-3 h-3 text-[#C97A12] fill-[#C97A12]"
                              aria-hidden="true"
                            />
                            {avg}
                          </span>
                        ) : (
                          <span className="text-[#5B6575]">—</span>
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusBadge status={app.status} />
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#5B6575] tabular-nums">
                        {formatDate(app.appliedOn)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <ApplicationFormModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onCreated={(candId) => setRoute({ tab: 'Candidates', candId })}
      />
    </div>
  );
};
