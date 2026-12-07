import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Briefcase, Search, UserCheck } from 'lucide-react';
import { useTalentTrack } from '../store/TalentTrackContext';
import { canViewRequisition } from '../utils/permissions';
import { StatusBadge } from './StatusBadge';

export const TopBar: React.FC = () => {
  const {
    users,
    currentUser,
    setCurrentUserId,
    requisitions,
    applications,
    offers,
    pendingApprovalsCount,
    setRoute,
  } = useTalentTrack();

  const [query, setQuery] = useState('');
  const [searchOpen, setSearchOpen] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);
  const bellRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (searchRef.current && !searchRef.current.contains(e.target as Node)) {
        setSearchOpen(false);
      }
      if (bellRef.current && !bellRef.current.contains(e.target as Node)) {
        setBellOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const visibleReqIds = useMemo(() => {
    return new Set(
      requisitions
        .filter((r) => canViewRequisition(currentUser, r))
        .map((r) => r.reqId)
    );
  }, [requisitions, currentUser]);

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];

    const matches: Array<{
      kind: 'Requisition' | 'Candidate' | 'Offer';
      id: string;
      title: string;
      subtitle: string;
      status: string;
      onSelect: () => void;
    }> = [];

    if (currentUser.role !== 'Management / Analyst') {
      for (const r of requisitions) {
        if (!visibleReqIds.has(r.reqId)) continue;
        if (
          r.reqId.toLowerCase().includes(q) ||
          r.jobTitle.toLowerCase().includes(q) ||
          r.department.toLowerCase().includes(q) ||
          r.location.toLowerCase().includes(q)
        ) {
          matches.push({
            kind: 'Requisition',
            id: r.reqId,
            title: `${r.reqId} · ${r.jobTitle}`,
            subtitle: `${r.department} · ${r.location}`,
            status: r.status,
            onSelect: () => setRoute({ tab: 'Requisitions', reqId: r.reqId }),
          });
        }
      }

      for (const a of applications) {
        if (!visibleReqIds.has(a.reqId)) continue;
        if (
          a.candId.toLowerCase().includes(q) ||
          a.name.toLowerCase().includes(q) ||
          a.email.toLowerCase().includes(q) ||
          a.reqId.toLowerCase().includes(q)
        ) {
          matches.push({
            kind: 'Candidate',
            id: a.candId,
            title: `${a.candId} · ${a.name}`,
            subtitle: `${a.email} · ${a.reqId}`,
            status: a.status,
            onSelect: () => setRoute({ tab: 'Candidates', candId: a.candId }),
          });
        }
      }

      for (const o of offers) {
        const cand = applications.find((a) => a.candId === o.candId);
        if (cand && !visibleReqIds.has(cand.reqId)) continue;
        if (
          o.offerId.toLowerCase().includes(q) ||
          o.role.toLowerCase().includes(q) ||
          (cand && cand.name.toLowerCase().includes(q))
        ) {
          matches.push({
            kind: 'Offer',
            id: o.offerId,
            title: `${o.offerId} · ${o.role}`,
            subtitle: `${cand?.name || o.candId} · ${o.offeredCtcLpa} LPA`,
            status: o.status,
            onSelect: () => setRoute({ tab: 'Offers', offerId: o.offerId }),
          });
        }
      }
    }

    return matches.slice(0, 8);
  }, [query, requisitions, applications, offers, visibleReqIds, currentUser.role, setRoute]);

  const pendingReqs = useMemo(
    () => requisitions.filter((r) => r.status === 'Pending Approval'),
    [requisitions]
  );
  const pendingOffers = useMemo(
    () => offers.filter((o) => o.status === 'Pending Approval'),
    [offers]
  );

  const initials = currentUser.name
    .split(' ')
    .map((p) => p[0])
    .slice(0, 2)
    .join('')
    .toUpperCase();

  return (
    <header className="bg-[#1F3A5F] text-white border-b border-[#162B47] px-4 lg:px-6 h-14 flex items-center justify-between gap-4 no-print">
      {/* Left: Brand + Global Search */}
      <div className="flex items-center gap-4 lg:gap-6 min-w-0 flex-1">
        <button
          type="button"
          onClick={() => setRoute({ tab: 'Home' })}
          className="flex items-center gap-2.5 text-left whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-white rounded px-1 py-0.5"
        >
          <span className="w-7 h-7 rounded bg-[#1B7F7A] flex items-center justify-center shrink-0">
            <Briefcase className="w-4 h-4 text-white" aria-hidden="true" />
          </span>
          <span className="text-base font-bold tracking-tight text-white">
            TalentTrack
          </span>
        </button>

        {/* Global Search */}
        <div ref={searchRef} className="relative w-full max-w-md hidden sm:block">
          <label htmlFor="global-search" className="sr-only">
            Global search across requisitions, candidates, and offers
          </label>
          <div className="relative">
            <Search
              className="w-4 h-4 text-slate-300 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="global-search"
              type="search"
              value={query}
              onFocus={() => setSearchOpen(true)}
              onChange={(e) => {
                setQuery(e.target.value);
                setSearchOpen(true);
              }}
              placeholder="Search REQ-1013, Candidate 014, offers..."
              className="w-full h-9 pl-9 pr-3 rounded-md bg-white/12 border border-white/20 text-sm text-white placeholder:text-slate-300 focus:bg-white focus:text-slate-900 focus:placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-white/40 transition-colors"
            />
          </div>

          {searchOpen && query.trim() !== '' && (
            <div className="absolute left-0 right-0 mt-1.5 bg-white text-slate-900 border border-[#D8DDE6] rounded-lg shadow-xl z-50 overflow-hidden">
              {searchResults.length === 0 ? (
                <div className="px-4 py-3 text-xs text-[#5B6575]">
                  {currentUser.role === 'Management / Analyst'
                    ? 'Global record search is restricted for Management / Analyst role (use Reports & Home).'
                    : `No records matching "${query}".`}
                </div>
              ) : (
                <ul className="divide-y divide-[#D8DDE6] max-h-80 overflow-y-auto">
                  {searchResults.map((item) => (
                    <li key={`${item.kind}-${item.id}`}>
                      <button
                        type="button"
                        onClick={() => {
                          item.onSelect();
                          setSearchOpen(false);
                          setQuery('');
                        }}
                        className="w-full px-3.5 py-2.5 text-left hover:bg-[#F4F6F9] flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0">
                          <p className="text-xs font-semibold text-slate-900 truncate">
                            {item.title}
                          </p>
                          <p className="text-xs text-[#5B6575] truncate">
                            {item.kind} · {item.subtitle}
                          </p>
                        </div>
                        <StatusBadge status={item.status} />
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Right: Role Switcher, Notification Bell, Avatar */}
      <div className="flex items-center gap-3 shrink-0">
        <div className="flex items-center gap-2">
          <label
            htmlFor="role-switcher"
            className="text-xs text-slate-200 hidden md:inline whitespace-nowrap"
          >
            Role:
          </label>
          <select
            id="role-switcher"
            aria-label="Switch user role"
            value={currentUser.userId}
            onChange={(e) => setCurrentUserId(e.target.value)}
            className="h-8 rounded-md bg-white/12 border border-white/25 px-2.5 text-xs font-medium text-white focus:outline-none focus:ring-2 focus:ring-white/40 cursor-pointer"
          >
            {users.map((u) => (
              <option key={u.userId} value={u.userId} className="text-slate-900">
                {u.name} ({u.role})
              </option>
            ))}
          </select>
        </div>

        {/* Pending Approvals Bell */}
        <div ref={bellRef} className="relative">
          <button
            type="button"
            onClick={() => setBellOpen((prev) => !prev)}
            aria-label={`Pending approvals: ${pendingApprovalsCount}`}
            title="Pending approvals"
            className="relative p-2 rounded-md hover:bg-white/15 focus-visible:outline-2 focus-visible:outline-white"
          >
            <Bell className="w-4 h-4 text-white" aria-hidden="true" />
            {pendingApprovalsCount > 0 && (
              <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-[#C97A12] text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                {pendingApprovalsCount}
              </span>
            )}
          </button>

          {bellOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white text-slate-900 border border-[#D8DDE6] rounded-lg shadow-xl z-50 overflow-hidden">
              <div className="px-4 py-2.5 border-b border-[#D8DDE6] flex items-center justify-between bg-[#F4F6F9]">
                <span className="text-xs font-semibold text-slate-900">
                  Pending Approvals ({pendingApprovalsCount})
                </span>
                {currentUser.role !== 'Management / Analyst' && (
                  <button
                    type="button"
                    onClick={() => {
                      setBellOpen(false);
                      setRoute({ tab: 'Approvals' });
                    }}
                    className="text-xs font-semibold text-[#1F3A5F] hover:underline"
                  >
                    Open Queue
                  </button>
                )}
              </div>
              {pendingApprovalsCount === 0 ? (
                <div className="px-4 py-4 text-xs text-[#5B6575]">
                  No requisitions or offers awaiting approval.
                </div>
              ) : (
                <ul className="divide-y divide-[#D8DDE6] max-h-72 overflow-y-auto">
                  {pendingReqs.map((r) => (
                    <li key={r.reqId}>
                      <button
                        type="button"
                        onClick={() => {
                          setBellOpen(false);
                          if (currentUser.role === 'Management / Analyst') {
                            setRoute({ tab: 'Home' });
                          } else {
                            setRoute({ tab: 'Requisitions', reqId: r.reqId });
                          }
                        }}
                        className="w-full px-4 py-2.5 text-left hover:bg-[#F4F6F9]"
                      >
                        <p className="text-xs font-semibold text-slate-900">
                          Requisition {r.reqId} · {r.jobTitle}
                        </p>
                        <p className="text-xs text-[#5B6575]">
                          {r.department} · Requested by {r.hiringManager}
                        </p>
                      </button>
                    </li>
                  ))}
                  {pendingOffers.map((o) => {
                    const cand = applications.find((a) => a.candId === o.candId);
                    return (
                      <li key={o.offerId}>
                        <button
                          type="button"
                          onClick={() => {
                            setBellOpen(false);
                            if (currentUser.role === 'Management / Analyst') {
                              setRoute({ tab: 'Home' });
                            } else {
                              setRoute({ tab: 'Offers', offerId: o.offerId });
                            }
                          }}
                          className="w-full px-4 py-2.5 text-left hover:bg-[#F4F6F9]"
                        >
                          <p className="text-xs font-semibold text-slate-900">
                            Offer {o.offerId} · {o.role}
                          </p>
                          <p className="text-xs text-[#5B6575]">
                            {cand?.name || o.candId} · {o.offeredCtcLpa} LPA
                          </p>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Avatar */}
        <div
          className="flex items-center gap-2 pl-2 border-l border-white/20"
          title={`${currentUser.name} — ${currentUser.role}`}
        >
          <div className="w-8 h-8 rounded-full bg-[#1B7F7A] border border-white/30 flex items-center justify-center text-xs font-bold text-white shrink-0">
            {initials || <UserCheck className="w-4 h-4" />}
          </div>
          <div className="hidden xl:block leading-tight">
            <p className="text-xs font-semibold text-white whitespace-nowrap">
              {currentUser.name}
            </p>
            <p className="text-[11px] text-slate-200 whitespace-nowrap">
              {currentUser.role}
            </p>
          </div>
        </div>
      </div>
    </header>
  );
};
