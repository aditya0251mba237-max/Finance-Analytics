import React, { useMemo, useState } from 'react';
import { Download } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  LabelList,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { StatusBadge } from '../components/StatusBadge';
import { useTalentTrack } from '../store/TalentTrackContext';
import { Department } from '../types';
import { downloadCsv } from '../utils/csv';
import { daysBetween, formatDate } from '../utils/dates';
import { canViewRequisition } from '../utils/permissions';

const FUNNEL_STAGES = [
  { status: 'Applied', color: '#5B6575' },
  { status: 'Shortlisted', color: '#1F3A5F' },
  { status: 'Interview', color: '#1B7F7A' },
  { status: 'Offer', color: '#C97A12' },
  { status: 'Hired', color: '#2E7D4F' },
] as const;

const DEPARTMENTS: Department[] = [
  'Consulting',
  'Finance',
  'HR Operations',
  'Sales',
];

export const ReportsPage: React.FC = () => {
  const { requisitions, applications, settings, currentUser, setRoute, addToast } =
    useTalentTrack();

  const [selectedReqId, setSelectedReqId] = useState<string>('ALL_OPEN');

  const visibleReqs = useMemo(
    () => requisitions.filter((r) => canViewRequisition(currentUser, r)),
    [requisitions, currentUser]
  );

  const openReqs = useMemo(
    () => visibleReqs.filter((r) => r.status === 'Open'),
    [visibleReqs]
  );

  // Report 1: Candidate Pipeline Funnel across open requisitions
  const funnelData = useMemo(() => {
    const targetReqIds =
      selectedReqId === 'ALL_OPEN'
        ? new Set(openReqs.map((r) => r.reqId))
        : new Set([selectedReqId]);

    const matchingApps = applications.filter((a) => targetReqIds.has(a.reqId));
    const totalActive = matchingApps.filter((a) => a.status !== 'Rejected').length;

    return FUNNEL_STAGES.map((stage) => {
      const count = matchingApps.filter((a) => a.status === stage.status).length;
      const pct =
        totalActive > 0 ? Math.round((count / totalActive) * 100) : 0;
      return {
        stage: stage.status,
        count,
        pct,
        color: stage.color,
      };
    });
  }, [openReqs, applications, selectedReqId]);

  const funnelInsight = useMemo(() => {
    const total = funnelData.reduce((sum, d) => sum + d.count, 0);
    if (total === 0) {
      return 'No active pipeline applications found for the selected open requisition filter.';
    }
    const biggest = [...funnelData].sort((a, b) => b.count - a.count)[0];
    const offerAndHired =
      (funnelData.find((d) => d.stage === 'Offer')?.count || 0) +
      (funnelData.find((d) => d.stage === 'Hired')?.count || 0);
    return `${biggest.stage} holds the largest share (${biggest.count} of ${total} candidates), with ${offerAndHired} candidate(s) at Offer or Hired.`;
  }, [funnelData]);

  // Report 2: Average Time-to-Fill by Department (approvedOn -> filledOn)
  const filledReqsWithDays = useMemo(() => {
    return visibleReqs
      .filter((r) => r.status === 'Filled' && r.approvedOn && r.filledOn)
      .map((r) => ({
        ...r,
        daysToFill: Math.max(0, daysBetween(r.approvedOn!, r.filledOn!)),
      }))
      .sort((a, b) => b.daysToFill - a.daysToFill);
  }, [visibleReqs]);

  const deptTtfData = useMemo(() => {
    return DEPARTMENTS.map((dept) => {
      const items = filledReqsWithDays.filter((r) => r.department === dept);
      const avgDays =
        items.length > 0
          ? Number(
              (
                items.reduce((sum, r) => sum + r.daysToFill, 0) / items.length
              ).toFixed(1)
            )
          : 0;
      return {
        department: dept,
        avgDays,
        filledCount: items.length,
        variance: Number((avgDays - settings.targetTimeToFillDays).toFixed(1)),
        withinTarget: avgDays <= settings.targetTimeToFillDays,
      };
    });
  }, [filledReqsWithDays, settings.targetTimeToFillDays]);

  const ttfInsight = useMemo(() => {
    const populated = deptTtfData.filter((d) => d.filledCount > 0);
    if (populated.length === 0) {
      return 'No filled requisitions with approval and fill dates recorded yet.';
    }
    const slowest = [...populated].sort((a, b) => b.avgDays - a.avgDays)[0];
    const diff = Math.round(slowest.avgDays - settings.targetTimeToFillDays);
    if (diff > 0) {
      return `${slowest.department} averages ${slowest.avgDays} days — ${diff} day(s) above the ${settings.targetTimeToFillDays}-day target.`;
    }
    return `All departments are within target; ${slowest.department} averages ${slowest.avgDays} days (${Math.abs(diff)} days below target).`;
  }, [deptTtfData, settings.targetTimeToFillDays]);

  const handleExportFunnelCsv = () => {
    downloadCsv(
      'talenttrack_pipeline_funnel.csv',
      ['Stage', 'Candidate Count', 'Share (%)', 'Scope'],
      funnelData.map((d) => [
        d.stage,
        d.count,
        `${d.pct}%`,
        selectedReqId === 'ALL_OPEN' ? 'All Open Requisitions' : selectedReqId,
      ])
    );
    addToast('success', 'Exported Pipeline Funnel CSV.');
  };

  const handleExportTtfCsv = () => {
    downloadCsv(
      'talenttrack_time_to_fill.csv',
      [
        'Req ID',
        'Job Title',
        'Department',
        'Approved On',
        'Filled On',
        'Days to Fill',
        'Target Days',
      ],
      filledReqsWithDays.map((r) => [
        r.reqId,
        r.jobTitle,
        r.department,
        r.approvedOn,
        r.filledOn,
        r.daysToFill,
        settings.targetTimeToFillDays,
      ])
    );
    addToast('success', 'Exported Time-to-Fill CSV.');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            Recruiting Analytics & Reports
          </h1>
          <p className="text-sm text-[#5B6575]">
            Live metrics recalculated automatically from stored requisitions and
            applications.
          </p>
        </div>
        <span className="text-xs font-medium text-[#5B6575] bg-white border border-[#D8DDE6] rounded-md px-3 py-1.5">
          Synthetic data for demonstration.
        </span>
      </div>

      {/* Report 1: Candidate Pipeline Funnel */}
      <section className="bg-white border border-[#D8DDE6] rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Report 1: Candidate Pipeline Funnel
            </h2>
            <p className="text-xs text-[#5B6575]">
              Active applicant counts by stage across open requisitions ·{' '}
              <span className="font-medium">Synthetic data for demonstration.</span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="report-req-filter" className="sr-only">
              Filter funnel by open requisition
            </label>
            <select
              id="report-req-filter"
              value={selectedReqId}
              onChange={(e) => setSelectedReqId(e.target.value)}
              className="h-8 rounded-md border border-[#D8DDE6] px-2.5 text-xs text-slate-900 bg-white focus:border-[#1F3A5F] focus:outline-none"
            >
              <option value="ALL_OPEN">
                All Open Requisitions ({openReqs.length})
              </option>
              {openReqs.map((r) => (
                <option key={r.reqId} value={r.reqId}>
                  {r.reqId} · {r.jobTitle}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={handleExportFunnelCsv}
              className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#1F3A5F] bg-white border border-[#D8DDE6] rounded-md hover:bg-[#F4F6F9]"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="rounded-md bg-[#F4F6F9] border border-[#D8DDE6] px-3.5 py-2 text-xs text-slate-800">
          <span className="font-semibold text-[#1F3A5F]">Insight: </span>
          {funnelInsight}
        </div>

        <div className="h-64 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={funnelData}
              layout="vertical"
              margin={{ top: 8, right: 40, left: 20, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" horizontal={false} />
              <XAxis type="number" allowDecimals={false} tick={{ fontSize: 12, fill: '#5B6575' }} />
              <YAxis
                type="category"
                dataKey="stage"
                width={90}
                tick={{ fontSize: 12, fill: '#0F172A', fontWeight: 500 }}
              />
              <Tooltip
                formatter={(value) => [`${value ?? 0} candidates`, 'Count']}
                contentStyle={{
                  borderRadius: 8,
                  borderColor: '#D8DDE6',
                  fontSize: 12,
                }}
              />
              <Bar dataKey="count" radius={[0, 4, 4, 0]} barSize={26}>
                {funnelData.map((entry) => (
                  <Cell key={entry.stage} fill={entry.color} />
                ))}
                <LabelList
                  dataKey="count"
                  position="right"
                  style={{ fontSize: 12, fontWeight: 600, fill: '#0F172A' }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="overflow-x-auto border border-[#D8DDE6] rounded-md">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F4F6F9] border-b border-[#D8DDE6] text-[#5B6575]">
                <th className="py-2 px-3">Pipeline Stage</th>
                <th className="py-2 px-3 text-right">Candidates</th>
                <th className="py-2 px-3 text-right">Share of Active Pipeline</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8DDE6]">
              {funnelData.map((row) => (
                <tr key={row.stage}>
                  <td className="py-2 px-3">
                    <StatusBadge status={row.stage} />
                  </td>
                  <td className="py-2 px-3 text-right font-semibold tabular-nums">
                    {row.count}
                  </td>
                  <td className="py-2 px-3 text-right tabular-nums text-[#5B6575]">
                    {row.pct}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Report 2: Average Time-to-Fill by Department */}
      <section className="bg-white border border-[#D8DDE6] rounded-lg p-5 space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Report 2: Average Time-to-Fill by Department
            </h2>
            <p className="text-xs text-[#5B6575]">
              Average days from approval to fill vs{' '}
              <span className="font-semibold tabular-nums">
                {settings.targetTimeToFillDays}-day
              </span>{' '}
              target ·{' '}
              <span className="font-medium">Synthetic data for demonstration.</span>
            </p>
          </div>

          <button
            type="button"
            onClick={handleExportTtfCsv}
            className="inline-flex items-center gap-1.5 h-8 px-3 text-xs font-semibold text-[#1F3A5F] bg-white border border-[#D8DDE6] rounded-md hover:bg-[#F4F6F9]"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </button>
        </div>

        <div className="rounded-md bg-[#F4F6F9] border border-[#D8DDE6] px-3.5 py-2 text-xs text-slate-800">
          <span className="font-semibold text-[#1F3A5F]">Insight: </span>
          {ttfInsight}
        </div>

        <div className="h-72 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={deptTtfData}
              margin={{ top: 20, right: 24, left: 4, bottom: 8 }}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
              <XAxis
                dataKey="department"
                tick={{ fontSize: 12, fill: '#0F172A', fontWeight: 500 }}
              />
              <YAxis
                tick={{ fontSize: 12, fill: '#5B6575' }}
                label={{
                  value: 'Days',
                  angle: -90,
                  position: 'insideLeft',
                  style: { fontSize: 11, fill: '#5B6575' },
                }}
              />
              <Tooltip
                formatter={(value) => [`${value ?? 0} days`, 'Avg Time-to-Fill']}
                contentStyle={{
                  borderRadius: 8,
                  borderColor: '#D8DDE6',
                  fontSize: 12,
                }}
              />
              <ReferenceLine
                y={settings.targetTimeToFillDays}
                stroke="#1F3A5F"
                strokeDasharray="6 4"
                strokeWidth={2}
                label={{
                  value: `Target (${settings.targetTimeToFillDays}d)`,
                  position: 'insideTopRight',
                  fill: '#1F3A5F',
                  fontSize: 11,
                  fontWeight: 600,
                }}
              />
              <Bar dataKey="avgDays" radius={[4, 4, 0, 0]} barSize={48}>
                {deptTtfData.map((entry) => (
                  <Cell
                    key={entry.department}
                    fill={entry.withinTarget ? '#2E7D4F' : '#B23A48'}
                  />
                ))}
                <LabelList
                  dataKey="avgDays"
                  position="top"
                  style={{ fontSize: 12, fontWeight: 600, fill: '#0F172A' }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        {/* Department Summary Table */}
        <div className="overflow-x-auto border border-[#D8DDE6] rounded-md">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#F4F6F9] border-b border-[#D8DDE6] text-[#5B6575]">
                <th className="py-2 px-3">Department</th>
                <th className="py-2 px-3 text-right">Filled Requisitions</th>
                <th className="py-2 px-3 text-right">Avg Days to Fill</th>
                <th className="py-2 px-3 text-right">Target</th>
                <th className="py-2 px-3 text-right">Variance</th>
                <th className="py-2 px-3">SLA Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8DDE6]">
              {deptTtfData.map((d) => (
                <tr key={d.department}>
                  <td className="py-2 px-3 font-semibold text-slate-900">
                    {d.department}
                  </td>
                  <td className="py-2 px-3 text-right tabular-nums">
                    {d.filledCount}
                  </td>
                  <td className="py-2 px-3 text-right tabular-nums font-semibold">
                    {d.avgDays} d
                  </td>
                  <td className="py-2 px-3 text-right tabular-nums text-[#5B6575]">
                    {settings.targetTimeToFillDays} d
                  </td>
                  <td
                    className={`py-2 px-3 text-right tabular-nums font-semibold ${
                      d.withinTarget ? 'text-[#2E7D4F]' : 'text-[#B23A48]'
                    }`}
                  >
                    {d.variance > 0 ? `+${d.variance}` : d.variance} d
                  </td>
                  <td className="py-2 px-3">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded text-[11px] font-semibold border ${
                        d.withinTarget
                          ? 'bg-[#2E7D4F]/10 text-[#2E7D4F] border-[#2E7D4F]/30'
                          : 'bg-[#B23A48]/10 text-[#B23A48] border-[#B23A48]/30'
                      }`}
                    >
                      {d.withinTarget ? 'On Target' : 'Above Target'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Drill-down Table of Underlying Filled Requisitions */}
        <div>
          <h3 className="text-xs font-semibold text-slate-900 mb-2">
            Underlying Filled Requisitions ({filledReqsWithDays.length})
          </h3>
          <div className="overflow-x-auto border border-[#D8DDE6] rounded-md max-h-72 overflow-y-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-[#F4F6F9] border-b border-[#D8DDE6] text-[#5B6575] sticky top-0">
                  <th className="py-2 px-3">Req ID</th>
                  <th className="py-2 px-3">Job Title</th>
                  <th className="py-2 px-3">Department</th>
                  <th className="py-2 px-3">Approved On</th>
                  <th className="py-2 px-3">Filled On</th>
                  <th className="py-2 px-3 text-right">Days to Fill</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#D8DDE6]">
                {filledReqsWithDays.map((r) => (
                  <tr
                    key={r.reqId}
                    onClick={() =>
                      currentUser.role !== 'Management / Analyst' &&
                      setRoute({ tab: 'Requisitions', reqId: r.reqId })
                    }
                    className={
                      currentUser.role !== 'Management / Analyst'
                        ? 'hover:bg-[#F4F6F9] cursor-pointer'
                        : ''
                    }
                  >
                    <td className="py-2 px-3 font-mono-tabular font-semibold text-[#1F3A5F]">
                      {r.reqId}
                    </td>
                    <td className="py-2 px-3 font-medium text-slate-900">
                      {r.jobTitle}
                    </td>
                    <td className="py-2 px-3 text-[#5B6575]">{r.department}</td>
                    <td className="py-2 px-3 tabular-nums">
                      {formatDate(r.approvedOn)}
                    </td>
                    <td className="py-2 px-3 tabular-nums">
                      {formatDate(r.filledOn)}
                    </td>
                    <td
                      className={`py-2 px-3 text-right tabular-nums font-semibold ${
                        r.daysToFill <= settings.targetTimeToFillDays
                          ? 'text-[#2E7D4F]'
                          : 'text-[#B23A48]'
                      }`}
                    >
                      {r.daysToFill} days
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>
    </div>
  );
};
