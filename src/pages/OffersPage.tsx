import React, { useMemo, useState } from 'react';
import { ArrowUpDown, FileText, Plus, Search } from 'lucide-react';
import { EmptyState } from '../components/EmptyState';
import { OfferFormModal } from '../components/forms/OfferFormModal';
import { StatusBadge } from '../components/StatusBadge';
import { useTalentTrack } from '../store/TalentTrackContext';
import { OfferStatus } from '../types';
import { formatDate } from '../utils/dates';
import { canManageOffers, canViewRequisition } from '../utils/permissions';

type SortKey = 'offerId' | 'role' | 'offeredCtcLpa' | 'joiningDate' | 'status';

const STATUS_CHIPS: Array<'All' | OfferStatus> = [
  'All',
  'Draft',
  'Pending Approval',
  'Approved',
  'Sent',
  'Accepted',
  'Rejected',
  'Declined',
];

export const OffersPage: React.FC = () => {
  const { requisitions, applications, offers, currentUser, setRoute } =
    useTalentTrack();

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | OfferStatus>('All');
  const [sortKey, setSortKey] = useState<SortKey>('offerId');
  const [sortDir, setSortDir] = useState<'asc' | 'desc'>('desc');
  const [createOpen, setCreateOpen] = useState(false);

  const offerPerm = canManageOffers(currentUser);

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

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return offers
      .filter((o) => {
        const cand = appMap.get(o.candId);
        return cand ? visibleReqIds.has(cand.reqId) : true;
      })
      .filter((o) => statusFilter === 'All' || o.status === statusFilter)
      .filter((o) => {
        if (!q) return true;
        const cand = appMap.get(o.candId);
        return (
          o.offerId.toLowerCase().includes(q) ||
          o.role.toLowerCase().includes(q) ||
          (cand?.name.toLowerCase().includes(q) ?? false)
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
  }, [offers, appMap, visibleReqIds, statusFilter, search, sortKey, sortDir]);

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
          <h1 className="text-xl font-bold text-slate-900">Offers</h1>
          <p className="text-sm text-[#5B6575]">
            Prepare compensation offers, route for HR approval, and generate
            offer letters.
          </p>
        </div>
        <button
          type="button"
          onClick={() => offerPerm.allowed && setCreateOpen(true)}
          disabled={!offerPerm.allowed}
          title={offerPerm.reason || 'Create a new offer'}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#1F3A5F] rounded-md hover:bg-[#172C49] disabled:opacity-50 disabled:cursor-not-allowed"
        >
          <Plus className="w-4 h-4" aria-hidden="true" />
          <span>New Offer</span>
        </button>
      </div>

      {/* Filters */}
      <div className="bg-white border border-[#D8DDE6] rounded-lg p-4 space-y-3">
        <div className="relative w-full sm:w-80">
          <label htmlFor="offer-search" className="sr-only">
            Search offers
          </label>
          <Search
            className="w-4 h-4 text-[#5B6575] absolute left-3 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            id="offer-search"
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search OFF-005, role, candidate..."
            className="w-full h-9 pl-9 pr-3 rounded-md border border-[#D8DDE6] text-sm text-slate-900 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
          />
        </div>

        <div
          className="flex flex-wrap items-center gap-1.5"
          role="group"
          aria-label="Filter offers by status"
        >
          {STATUS_CHIPS.map((st) => (
            <button
              key={st}
              type="button"
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1 rounded-md text-xs font-medium border ${
                statusFilter === st
                  ? 'bg-[#1F3A5F] text-white border-[#1F3A5F]'
                  : 'bg-[#F4F6F9] text-[#5B6575] border-[#D8DDE6] hover:text-slate-900'
              }`}
            >
              {st}
            </button>
          ))}
        </div>
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={FileText}
          title="No offers match your filters"
          description="Adjust your search or status filter, or create a new offer for an interviewing candidate."
          actionLabel="New Offer"
          onAction={() => setCreateOpen(true)}
          actionDisabledReason={offerPerm.reason}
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
                      onClick={() => toggleSort('offerId')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Offer ID</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4">Candidate</th>
                  <th className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('role')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Role</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => toggleSort('offeredCtcLpa')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Offered CTC</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('joiningDate')}
                      className="inline-flex items-center gap-1 hover:text-slate-900"
                    >
                      <span>Joining Date</span>
                      <ArrowUpDown className="w-3 h-3" aria-hidden="true" />
                    </button>
                  </th>
                  <th className="py-2.5 px-4">Approver</th>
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
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8DDE6] text-sm">
                {filtered.map((o) => {
                  const cand = appMap.get(o.candId);
                  return (
                    <tr
                      key={o.offerId}
                      onClick={() =>
                        setRoute({ tab: 'Offers', offerId: o.offerId })
                      }
                      className="hover:bg-[#F4F6F9]/80 cursor-pointer transition-colors"
                    >
                      <td className="py-2.5 px-4 font-mono-tabular text-xs font-semibold text-[#1F3A5F]">
                        {o.offerId}
                      </td>
                      <td className="py-2.5 px-4 font-medium text-slate-900">
                        {cand?.name || o.candId}
                      </td>
                      <td className="py-2.5 px-4 text-slate-700">{o.role}</td>
                      <td className="py-2.5 px-4 text-right tabular-nums font-medium">
                        {o.offeredCtcLpa} LPA
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#5B6575] tabular-nums">
                        {formatDate(o.joiningDate)}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#5B6575]">
                        {o.approver}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusBadge status={o.status} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <OfferFormModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onSaved={(offerId) => setRoute({ tab: 'Offers', offerId })}
      />
    </div>
  );
};
