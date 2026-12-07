import React from 'react';
import { useTalentTrack } from '../store/TalentTrackContext';
import { NavTab } from '../types';
import { canAccessTab } from '../utils/permissions';

const TABS: NavTab[] = [
  'Home',
  'Requisitions',
  'Candidates',
  'Interviews',
  'Offers',
  'Approvals',
  'Reports',
  'Settings',
];

export const NavTabs: React.FC = () => {
  const { route, setRoute, currentUser, pendingApprovalsCount } =
    useTalentTrack();

  return (
    <nav
      aria-label="Primary navigation"
      className="bg-white border-b border-[#D8DDE6] px-4 lg:px-6 overflow-x-auto no-print"
    >
      <div className="flex items-center gap-1 min-w-max">
        {TABS.map((tab) => {
          const allowed = canAccessTab(currentUser, tab);
          const isActive = route.tab === tab;
          const disabledReason = !allowed
            ? 'Management / Analyst role has read-only access to Home and Reports.'
            : undefined;

          return (
            <button
              key={tab}
              type="button"
              disabled={!allowed}
              title={disabledReason}
              onClick={() => {
                if (!allowed) return;
                setRoute({ tab } as Parameters<typeof setRoute>[0]);
              }}
              className={`relative flex items-center gap-1.5 px-3.5 py-3 text-sm font-medium whitespace-nowrap shrink-0 border-b-2 transition-colors focus-visible:outline-2 focus-visible:outline-[#1F3A5F] ${
                isActive
                  ? 'border-[#1F3A5F] text-[#1F3A5F] font-semibold'
                  : allowed
                  ? 'border-transparent text-[#5B6575] hover:text-slate-900 hover:border-slate-300'
                  : 'border-transparent text-slate-300 cursor-not-allowed'
              }`}
            >
              <span>{tab}</span>
              {tab === 'Approvals' && pendingApprovalsCount > 0 && allowed && (
                <span className="px-1.5 py-0.2 rounded bg-[#C97A12]/15 text-[#9A5B09] text-[11px] font-bold tabular-nums">
                  {pendingApprovalsCount}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
