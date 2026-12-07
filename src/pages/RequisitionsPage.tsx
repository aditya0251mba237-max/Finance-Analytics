import React, { useMemo, useState } from 'react';
import { ArrowUpDown, Briefcase, Plus, Search } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { RequisitionFormModal } from '../components/forms/RequisitionFormModal';
import { StatusBadge } from '../components/StatusBadge';
import { useTalentTrack } from '../store/TalentTrackContext';
import { Department, RequisitionStatus } from '../types';
import { formatDate } from '../utils/dates';
import { canCreateRequisition, canViewRequisition } from '../utils/permissions';

type SortKey =
  | 'reqId'
  | 'jobTitle'
  | 'department'
  | 'openings'
  | 'status'
  | 'createdOn';

const STATUS_CHIPS: Array<'All' | RequisitionStatus> = [
  'All',
  'Open',
  'Pending Approval',
  'Draft',
  'Rejected',
  'Filled',
  'Closed',
];

const DEPARTMENTS: Array<'All' | Department> = [
  'All',
  'Consulting',
  'Finance',
  'HR Operations',
  'Sales',
];

export const RequisitionsPage: React.FC = () => {
  const { requisitions, applications, currentUser, setRoute } =
    useTalentTrack();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | RequisitionStatus>(
    'All'
  );
  const [deptFilter, setDeptFilter] = useState<'All' | Department>('All');
  const [sortKey, setSortKey] = useState<SortKey>('reqId');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [formOpen, setFormOpen] = useState(false);

  const createPerm = canCreateRequisition(currentUser);

  const visibleReqs = useMemo(() => {
    const q = search.trim().toLowerCase();
    return requisitions
      .filter((r) => canViewRequisition(currentUser, r))
      .filter((r) => statusFilter === 'All' || r.status === statusFilter)
      .filter((r) => deptFilter === 'All' || r.department === deptFilter)
      .filter((r) => {
        if (!q) return true;
        return (
          r.reqId.toLowerCase().includes(q) ||
          r.jobTitle.toLowerCase().includes(q) ||
          r.location.toLowerCase().includes(q) ||
          r.hiringManager.toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        const av = a[sortKey];
        const bv = b[sortKey];
        if (typeof av === 'number' && typeof bv === 'number') {
          return sortDir === 'asc' ? av - bv : bv - av;
        }
        return sortDir === 'asc'
          ? String(av).localeCompare(String(bv))
          : String(bv).localeCompare(String(av));
      });
  }, [requisitions, currentUser, statusFilter, deptFilter, search, sortKey, sortDir]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortDir((d) => (d === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortKey(key);
      setSortDir('asc');
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">Job Requisitions</h1>
          <p className="text-sm text-[#5B6575]">
            Create, submit, and track open and historical headcount requisitions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => createPerm.allowed && setFormOpen(true)}
          disabled={!createPerm.allowed}
          title={createPerm.reason || 'Create new job requisition'}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#1F3A5F] rounded-md hover:bg-[#172C49] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Requisition</span>
        </button>
      </div>

      {/* Filters Toolbar */}
      <div className="bg-white border border-[#D8DDE6] rounded-lg p-4 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative w-full sm:w-80">
            <label htmlFor="req-search" className="sr-only">
              Search requisitions
            </label>
            <Search
              className="w-4 h-4 text-[#5B6575] absolute left-3 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              id="req-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, title, location, manager..."
              className="w-full h-9 pl-9 pr-3 rounded-md border border-[#D8DDE6] text-sm text-slate-900 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
          </div>

          <div className="flex items-center gap-2">
            <label
              htmlFor="req-dept-filter"
              className="text-xs font-medium text-[#5B6575]"
            >
              Department:
            </label>
            <select
              id="req-dept-filter"
              value={deptFilter}
              onChange={(e) =>
                setDeptFilter(e.target.value as 'All' | Department)
              }
              className="h-9 rounded-md border border-[#D8DDE6] px-2.5 text-sm text-slate-900 bg-white focus:border-[#1F3A5F] focus:outline-none"
            >
              {DEPARTMENTS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter requisitions by status"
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
      </div>

      {/* Table or Empty State */}
      {visibleReqs.length === 0 ? (
        <EmptyState
          icon={Briefcase}
          title="No requisitions match your filters"
          description="Try clearing the search query or status filter, or create a new job requisition."
          actionLabel="New Requisition"
          onAction={() => setFormOpen(true)}
          actionDisabledReason={createPerm.reason}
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
                      onClick={() => toggleSort('reqId')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Req ID</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('jobTitle')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Job Title</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('department')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Department</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4">Location</th>
                  <th className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('openings')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Openings</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4 text-right">Applicants</th>
                  <th className="py-2.5 px-4">Hiring Manager</th>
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
                      onClick={() => toggleSort('createdOn')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Created</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8DDE6] text-sm">
                {visibleReqs.map((req) => {
                  const applicantCount = applications.filter(
                    (a) => a.reqId === req.reqId
                  ).length;
                  const hiredCount = applications.filter(
                    (a) => a.reqId === req.reqId && a.status === 'Hired'
                  ).length;
                  return (
                    <tr
                      key={req.reqId}
                      onClick={() =>
                        setRoute({ tab: 'Requisitions', reqId: req.reqId })
                      }
                      className="hover:bg-[#F4F6F9]/80 cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono-tabular text-xs font-semibold text-[#1F3A5F]">
                        {req.reqId}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {req.jobTitle}
                      </td>
                      <td className="py-2.5 px-4 text-[#5B6575]">
                        {req.department}
                      </td>
                      <td className="py-2.5 px-4 text-[#5B6575]">
                        {req.location}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums text-slate-800">
                        {hiredCount}/{req.openings}
                      </td>
                      <td className="py-2.5 px-4 text-right tabular-nums text-slate-800">
                        {applicantCount}
                      </td>
                      <td className="py-2.5 px-4 text-[#5B6575]">
                        {req.hiringManager}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusBadge status={req.status} />
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#5B6575] tabular-nums">
                        {formatDate(req.createdOn)}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <RequisitionFormModal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        onSaved={(reqId) => setRoute({ tab: 'Requisitions', reqId })}
      />
    </div>
  );
};
