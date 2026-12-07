import React, { useState } from 'react';
import { RotateCcw, Save } from 'lucide-react';
import { ConfirmDialog } from '../components/Modal';
import { useTalentTrack } from '../store/TalentTrackContext';

export const SettingsPage: React.FC = () => {
  const {
    settings,
    requisitions,
    applications,
    interviews,
    offers,
    activityLog,
    updateSettings,
    resetDemoData,
  } = useTalentTrack();

  const [targetDays, setTargetDays] = useState(
    String(settings.targetTimeToFillDays)
  );
  const [companyName, setCompanyName] = useState(settings.companyName);
  const [signatoryName, setSignatoryName] = useState(settings.signatoryName);
  const [signatoryTitle, setSignatoryTitle] = useState(settings.signatoryTitle);
  const [error, setError] = useState('');
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const num = Number(targetDays);
    if (Number.isNaN(num) || !Number.isInteger(num) || num < 1) {
      setError('Target time-to-fill must be a whole number of at least 1 day.');
      return;
    }
    setError('');
    updateSettings({
      targetTimeToFillDays: num,
      companyName: companyName.trim() || 'Demo Company Pvt Ltd',
      signatoryName: signatoryName.trim() || 'Synthetic HR Head',
      signatoryTitle: signatoryTitle.trim() || 'VP, Human Resources',
    });
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-slate-900">Settings</h1>
        <p className="text-sm text-[#5B6575]">
          Configure SLA benchmarks, offer letter defaults, and manage synthetic
          demo data.
        </p>
      </div>

      {/* SLA & Offer Letter Configuration */}
      <form
        onSubmit={handleSave}
        noValidate
        className="bg-white border border-[#D8DDE6] rounded-lg p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold text-slate-900">
          Recruiting Benchmarks & Letter Defaults
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="set-target-days"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Time-to-fill target (days) *
            </label>
            <input
              id="set-target-days"
              type="number"
              min={1}
              step={1}
              value={targetDays}
              onChange={(e) => {
                setTargetDays(e.target.value);
                if (error) setError('');
              }}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 tabular-nums focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
            {error && (
              <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
                {error}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="set-company"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Company name (Offer Letter)
            </label>
            <input
              id="set-company"
              type="text"
              value={companyName}
              onChange={(e) => setCompanyName(e.target.value)}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
          </div>

          <div>
            <label
              htmlFor="set-sig-name"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Offer signatory name
            </label>
            <input
              id="set-sig-name"
              type="text"
              value={signatoryName}
              onChange={(e) => setSignatoryName(e.target.value)}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
          </div>

          <div>
            <label
              htmlFor="set-sig-title"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Offer signatory title
            </label>
            <input
              id="set-sig-title"
              type="text"
              value={signatoryTitle}
              onChange={(e) => setSignatoryTitle(e.target.value)}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
          </div>
        </div>

        <div className="pt-2 flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-white bg-[#1F3A5F] rounded-md hover:bg-[#172C49]"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>Save Settings</span>
          </button>
        </div>
      </form>

      {/* Role Permissions Matrix */}
      <section className="bg-white border border-[#D8DDE6] rounded-lg overflow-hidden">
        <div className="px-5 py-3.5 border-b border-[#D8DDE6] bg-[#F4F6F9]">
          <h2 className="text-sm font-semibold text-slate-900">
            Role Permissions Summary
          </h2>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#D8DDE6] text-[#5B6575]">
                <th className="py-2.5 px-4">Role</th>
                <th className="py-2.5 px-4">Visibility</th>
                <th className="py-2.5 px-4">Permitted Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#D8DDE6]">
              <tr>
                <td className="py-2.5 px-4 font-semibold text-slate-900">
                  Hiring Manager
                </td>
                <td className="py-2.5 px-4 text-[#5B6575]">
                  Own requisitions, their applicants, ratings, and offers
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  Create, edit/resubmit, and close own requisitions
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-semibold text-slate-900">
                  Recruiter
                </td>
                <td className="py-2.5 px-4 text-[#5B6575]">
                  All requisitions, candidates, interviews, offers, and reports
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  Create/move applications, schedule interviews, record
                  feedback, create/send/accept offers, preview letters
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-semibold text-slate-900">
                  HR Approver
                </td>
                <td className="py-2.5 px-4 text-[#5B6575]">
                  All records and Approvals queue
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  Approve or reject pending requisitions and offers (comments
                  mandatory on rejection)
                </td>
              </tr>
              <tr>
                <td className="py-2.5 px-4 font-semibold text-slate-900">
                  Management / Analyst
                </td>
                <td className="py-2.5 px-4 text-[#5B6575]">
                  Home dashboard and Reports
                </td>
                <td className="py-2.5 px-4 text-slate-700">
                  Read-only analytics and CSV exports
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      {/* Demo Data Management */}
      <section className="bg-white border border-[#D8DDE6] rounded-lg p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-sm font-semibold text-slate-900">
            Local Demo Data ({requisitions.length} requisitions ·{' '}
            {applications.length} applications · {interviews.length} interviews ·{' '}
            {offers.length} offers · {activityLog.length} logs)
          </h2>
          <p className="text-xs text-[#5B6575] mt-0.5">
            All state is persisted locally in your browser. Reset anytime to
            restore the original Sep–Dec 2026 synthetic dataset.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setResetConfirmOpen(true)}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-semibold text-[#B23A48] bg-white border border-[#B23A48]/40 rounded-md hover:bg-[#B23A48]/5"
        >
          <RotateCcw className="w-4 h-4" aria-hidden="true" />
          <span>Reset demo data</span>
        </button>
      </section>

      <ConfirmDialog
        open={resetConfirmOpen}
        title="Reset Demo Data"
        message="This will erase any local edits and restore the original synthetic dataset and default 45-day SLA target. Continue?"
        confirmLabel="Reset Demo Data"
        confirmTone="danger"
        onCancel={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          resetDemoData();
          setTargetDays('45');
          setCompanyName('Demo Company Pvt Ltd');
          setSignatoryName('Synthetic HR Head');
          setSignatoryTitle('VP, Human Resources');
          setResetConfirmOpen(false);
        }}
      />
    </div>
  );
};
