import React, { useMemo } from 'react';
import {
  ArrowRight,
  Briefcase,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Users,
} from 'lucide-react';
import { StatusBadge } from '../components/StatusBadge';
import { useTalentTrack } from '../store/TalentTrackContext';
import { formatDateTime, isThisWeek } from '../utils/dates';
import { canViewRequisition } from '../utils/permissions';

export const HomePage: React.FC = () => {
  const {
    currentUser,
    requisitions,
    applications,
    interviews,
    offers,
    activityLog,
    setRoute,
  } = useTalentTrack();

  const visibleReqs = useMemo(
    () => requisitions.filter((r) => canViewRequisition(currentUser, r)),
    [requisitions, currentUser]
  );

  const visibleReqIds = useMemo(
    () => new Set(visibleReqs.map((r) => r.reqId)),
    [visibleReqs]
  );

  const visibleApps = useMemo(
    () => applications.filter((a) => visibleReqIds.has(a.reqId)),
    [applications, visibleReqIds]
  );

  const visibleCandIds = useMemo(
    () => new Set(visibleApps.map((a) => a.candId)),
    [visibleApps]
  );

  const visibleInterviews = useMemo(
    () => interviews.filter((i) => visibleCandIds.has(i.candId)),
    [interviews, visibleCandIds]
  );

  const visibleOffers = useMemo(
    () => offers.filter((o) => visibleCandIds.has(o.candId)),
    [offers, visibleCandIds]
  );

  // Computed KPIs (zero hard-coded numbers)
  const openReqCount = visibleReqs.filter((r) => r.status === 'Open').length;
  const activeCandCount = visibleApps.filter(
    (a) => a.status !== 'Hired' && a.status !== 'Rejected'
  ).length;
  const interviewsThisWeekCount = visibleInterviews.filter((i) =>
    isThisWeek(i.dateTime)
  ).length;
  const pendingApprovalsCount =
    visibleReqs.filter((r) => r.status === 'Pending Approval').length +
    visibleOffers.filter((o) => o.status === 'Pending Approval').length;
  const offersAcceptedCount = visibleOffers.filter(
    (o) => o.status === 'Accepted'
  ).length;

  const kpis = [
    {
      label: 'Open requisitions',
      value: openReqCount,
      icon: Briefcase,
      tone: 'text-[#1F3A5F]',
      onClick:
        currentUser.role === 'Management / Analyst'
          ? () => setRoute({ tab: 'Reports' })
          : () => setRoute({ tab: 'Requisitions' }),
    },
    {
      label: 'Active candidates',
      value: activeCandCount,
      icon: Users,
      tone: 'text-[#1B7F7A]',
      onClick:
        currentUser.role === 'Management / Analyst'
          ? () => setRoute({ tab: 'Reports' })
          : () => setRoute({ tab: 'Candidates' }),
    },
    {
      label: 'Interviews this week',
      value: interviewsThisWeekCount,
      icon: CalendarClock,
      tone: 'text-[#1F3A5F]',
      onClick:
        currentUser.role === 'Management / Analyst'
          ? () => setRoute({ tab: 'Reports' })
          : () => setRoute({ tab: 'Interviews' }),
    },
    {
      label: 'Pending approvals',
      value: pendingApprovalsCount,
      icon: ClipboardCheck,
      tone: 'text-[#C97A12]',
      onClick:
        currentUser.role === 'Management / Analyst'
          ? () => setRoute({ tab: 'Reports' })
          : () => setRoute({ tab: 'Approvals' }),
    },
    {
      label: 'Offers accepted',
      value: offersAcceptedCount,
      icon: CheckCircle2,
      tone: 'text-[#2E7D4F]',
      onClick:
        currentUser.role === 'Management / Analyst'
          ? () => setRoute({ tab: 'Reports' })
          : () => setRoute({ tab: 'Offers' }),
    },
  ];

  // Role-specific "My tasks" computed dynamically
  const myTasks = useMemo(() => {
    const tasks: Array<{
      id: string;
      title: string;
      subtitle: string;
      status: string;
      onOpen: () => void;
    }> = [];

    if (currentUser.role === 'HR Approver') {
      visibleReqs
        .filter((r) => r.status === 'Pending Approval')
        .forEach((r) => {
          tasks.push({
            id: r.reqId,
            title: `Review requisition ${r.reqId}: ${r.jobTitle}`,
            subtitle: `${r.department} · Requested by ${r.hiringManager}`,
            status: r.status,
            onOpen: () => setRoute({ tab: 'Approvals' }),
          });
        });
      visibleOffers
        .filter((o) => o.status === 'Pending Approval')
        .forEach((o) => {
          const cand = applications.find((a) => a.candId === o.candId);
          tasks.push({
            id: o.offerId,
            title: `Approve/reject offer ${o.offerId} for ${cand?.name || o.candId}`,
            subtitle: `${o.role} · ${o.offeredCtcLpa} LPA`,
            status: o.status,
            onOpen: () => setRoute({ tab: 'Approvals' }),
          });
        });
    } else if (currentUser.role === 'Hiring Manager') {
      visibleReqs
        .filter((r) => r.status === 'Rejected' || r.status === 'Draft')
        .forEach((r) => {
          tasks.push({
            id: r.reqId,
            title:
              r.status === 'Rejected'
                ? `Revise & resubmit ${r.reqId}: ${r.jobTitle}`
                : `Submit draft requisition ${r.reqId}: ${r.jobTitle}`,
            subtitle: r.approverComments || `${r.department} · ${r.location}`,
            status: r.status,
            onOpen: () => setRoute({ tab: 'Requisitions', reqId: r.reqId }),
          });
        });
      visibleInterviews
        .filter((i) => !i.rating && i.interviewer === currentUser.name)
        .forEach((i) => {
          const cand = applications.find((a) => a.candId === i.candId);
          tasks.push({
            id: i.interviewId,
            title: `Upcoming ${i.round} interview with ${cand?.name || i.candId}`,
            subtitle: `${formatDateTime(i.dateTime)}`,
            status: 'Interview',
            onOpen: () => setRoute({ tab: 'Candidates', candId: i.candId }),
          });
        });
    } else if (currentUser.role === 'Recruiter') {
      visibleInterviews
        .filter((i) => i.rating === undefined)
        .forEach((i) => {
          const cand = applications.find((a) => a.candId === i.candId);
          tasks.push({
            id: i.interviewId,
            title: `Capture interview feedback for ${cand?.name || i.candId}`,
            subtitle: `${i.round} round · ${i.interviewer} · ${formatDateTime(i.dateTime)}`,
            status: 'Interview',
            onOpen: () => setRoute({ tab: 'Interviews' }),
          });
        });
      visibleOffers
        .filter((o) => o.status === 'Approved' || o.status === 'Sent')
        .forEach((o) => {
          const cand = applications.find((a) => a.candId === o.candId);
          tasks.push({
            id: o.offerId,
            title:
              o.status === 'Approved'
                ? `Send approved offer ${o.offerId} to ${cand?.name || o.candId}`
                : `Track candidate decision on ${o.offerId} (${cand?.name || o.candId})`,
            subtitle: `${o.role} · ${o.offeredCtcLpa} LPA`,
            status: o.status,
            onOpen: () => setRoute({ tab: 'Offers', offerId: o.offerId }),
          });
        });
    } else {
      // Management / Analyst
      tasks.push(
        {
          id: 'RPT-1',
          title: 'Review Candidate Pipeline Funnel across open requisitions',
          subtitle: `${activeCandCount} active candidates across ${openReqCount} open roles`,
          status: 'Open',
          onOpen: () => setRoute({ tab: 'Reports' }),
        },
        {
          id: 'RPT-2',
          title: 'Inspect Department Time-to-Fill vs target SLA',
          subtitle: `${visibleReqs.filter((r) => r.status === 'Filled').length} filled requisitions analyzed`,
          status: 'Filled',
          onOpen: () => setRoute({ tab: 'Reports' }),
        }
      );
    }

    return tasks.slice(0, 7);
  }, [
    currentUser,
    visibleReqs,
    visibleOffers,
    visibleInterviews,
    applications,
    activeCandCount,
    openReqCount,
    setRoute,
  ]);

  const recentFeed = useMemo(() => {
    if (currentUser.role === 'Hiring Manager') {
      return activityLog
        .filter((entry) => {
          if (entry.entityType === 'Requisition') {
            return visibleReqIds.has(entry.entityId);
          }
          if (entry.entityType === 'Application') {
            return visibleCandIds.has(entry.entityId);
          }
          return true;
        })
        .slice(0, 8);
    }
    return activityLog.slice(0, 8);
  }, [activityLog, currentUser.role, visibleReqIds, visibleCandIds]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Recruiting Workspace
          </h1>
          <p className="text-sm text-[#5B6575]">
            Signed in as <span className="font-medium text-slate-800">{currentUser.name}</span> ({currentUser.role})
            {currentUser.role === 'Hiring Manager' &&
              ' · Filtered to your own requisitions and pipeline'}
          </p>
        </div>
        {currentUser.role === 'Management / Analyst' && (
          <button
            type="button"
            onClick={() => setRoute({ tab: 'Reports' })}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#1F3A5F] rounded-md hover:bg-[#172C49]"
          >
            <span>Open Recruiting Reports</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* KPI Strip */}
      <section aria-label="Key metrics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <button
              key={kpi.label}
              type="button"
              onClick={kpi.onClick}
              className="bg-white border border-[#D8DDE6] rounded-lg p-4 text-left hover:border-[#1F3A5F]/50 transition-colors focus-visible:outline-2 focus-visible:outline-[#1F3A5F]"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-[#5B6575]">
                  {kpi.label}
                </span>
                <Icon className={`w-4 h-4 ${kpi.tone}`} aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold text-slate-900 tabular-nums">
                {kpi.value}
              </p>
            </button>
          );
        })}
      </section>

      {/* Two-Column Workspace: My Tasks & Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-[#D8DDE6] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#D8DDE6] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              My tasks ({myTasks.length})
            </h2>
            <span className="text-xs text-[#5B6575]">
              Role: {currentUser.role}
            </span>
          </div>
          {myTasks.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5B6575]">
              You have no pending action items in your current queue.
            </div>
          ) : (
            <ul className="divide-y divide-[#D8DDE6]">
              {myTasks.map((task) => (
                <li key={task.id}>
                  <button
                    type="button"
                    onClick={task.onOpen}
                    className="w-full px-5 py-3.5 text-left hover:bg-[#F4F6F9] flex items-center justify-between gap-3 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {task.title}
                      </p>
                      <p className="text-xs text-[#5B6575] truncate mt-0.5">
                        {task.subtitle}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <StatusBadge status={task.status} />
                      <ArrowRight
                        className="w-4 h-4 text-[#5B6575]"
                        aria-hidden="true"
                      />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="lg:col-span-5 bg-white border border-[#D8DDE6] rounded-lg overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#D8DDE6] flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-900">
              Recent activity
            </h2>
            <span className="text-xs text-[#5B6575]">Live audit trail</span>
          </div>
          {recentFeed.length === 0 ? (
            <div className="p-8 text-center text-sm text-[#5B6575]">
              No activity recorded yet.
            </div>
          ) : (
            <ul className="divide-y divide-[#D8DDE6]">
              {recentFeed.map((item) => (
                <li key={item.id} className="px-5 py-3">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-slate-900">
                      {item.action}
                    </span>
                    <span className="font-mono-tabular text-[11px] text-[#5B6575]">
                      {item.entityId}
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-700 leading-snug">
                    {item.details}
                  </p>
                  <p className="mt-1 text-[11px] text-[#5B6575] tabular-nums">
                    {item.actor} · {formatDateTime(item.timestamp)}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
};
