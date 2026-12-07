import React, { useEffect, useState } from 'react';
import { useTalentTrack } from '../../store/TalentTrackContext';
import { ApplicationSource } from '../../types';
import { validateApplication } from '../../utils/validation';
import { Modal } from '../Modal';

interface ApplicationFormModalProps {
  open: boolean;
  defaultReqId?: string;
  onClose: () => void;
  onCreated?: (candId: string) => void;
}

const SOURCES: ApplicationSource[] = [
  'Career site',
  'Referral',
  'Job board',
  'Agency',
];

export const ApplicationFormModal: React.FC<ApplicationFormModalProps> = ({
  open,
  defaultReqId,
  onClose,
  onCreated,
}) => {
  const { requisitions, applications, createApplication } = useTalentTrack();

  const openReqs = requisitions.filter((r) => r.status === 'Open');

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [reqId, setReqId] = useState('');
  const [source, setSource] = useState<ApplicationSource>('Career site');
  const [experienceYears, setExperienceYears] = useState<string>('3');
  const [expectedCtcLpa, setExpectedCtcLpa] = useState<string>('18');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setName('');
    setEmail('');
    setReqId(defaultReqId || openReqs[0]?.reqId || '');
    setSource('Career site');
    setExperienceYears('3');
    setExpectedCtcLpa('18');
    setNotes('');
  }, [open, defaultReqId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateApplication(
      {
        name,
        email,
        reqId,
        source,
        experienceYears,
        expectedCtcLpa,
      },
      requisitions,
      applications
    );

    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const res = createApplication({
      name: name.trim(),
      email: email.trim(),
      reqId,
      source,
      experienceYears: Number(experienceYears) || 0,
      expectedCtcLpa: Number(expectedCtcLpa) || 0,
      notes: notes.trim() || undefined,
    });
    if (res.ok && res.id) {
      onClose();
      onCreated?.(res.id);
    }
  };

  return (
    <Modal open={open} title="Add Candidate Application" onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="app-name"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Candidate name *
            </label>
            <input
              id="app-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setErrors((prev) => ({ ...prev, name: '' }));
              }}
              placeholder="e.g., Candidate 037"
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
            {errors.name && (
              <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
                {errors.name}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="app-email"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Email *
            </label>
            <input
              id="app-email"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                setErrors((prev) => ({ ...prev, email: '' }));
              }}
              placeholder="candidate.037@example.com"
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
            {errors.email && (
              <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
                {errors.email}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="app-req"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Requisition * (Open requisitions only)
            </label>
            <select
              id="app-req"
              value={reqId}
              onChange={(e) => {
                setReqId(e.target.value);
                setErrors((prev) => ({ ...prev, reqId: '', email: '' }));
              }}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 bg-white focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            >
              <option value="">Select an open requisition</option>
              {requisitions.map((r) => (
                <option key={r.reqId} value={r.reqId}>
                  {r.reqId} · {r.jobTitle} ({r.department}) — {r.status}
                </option>
              ))}
            </select>
            {errors.reqId && (
              <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
                {errors.reqId}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="app-source"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Source *
            </label>
            <select
              id="app-source"
              value={source}
              onChange={(e) => setSource(e.target.value as ApplicationSource)}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 bg-white focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            >
              {SOURCES.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
            {errors.source && (
              <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
                {errors.source}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="app-exp"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Experience (years)
            </label>
            <input
              id="app-exp"
              type="number"
              min={0}
              step={0.5}
              value={experienceYears}
              onChange={(e) => {
                setExperienceYears(e.target.value);
                setErrors((prev) => ({ ...prev, experienceYears: '' }));
              }}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 tabular-nums focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
            {errors.experienceYears && (
              <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
                {errors.experienceYears}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="app-ctc"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Expected CTC (LPA)
            </label>
            <input
              id="app-ctc"
              type="number"
              min={0}
              step={0.5}
              value={expectedCtcLpa}
              onChange={(e) => {
                setExpectedCtcLpa(e.target.value);
                setErrors((prev) => ({ ...prev, expectedCtcLpa: '' }));
              }}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 tabular-nums focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
            {errors.expectedCtcLpa && (
              <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
                {errors.expectedCtcLpa}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="app-notes"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Screening notes
            </label>
            <textarea
              id="app-notes"
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Optional summary of resume highlights..."
              className="w-full rounded-md border border-[#D8DDE6] px-3 py-2 text-sm text-slate-900 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
          </div>
        </div>

        <div className="pt-3 border-t border-[#D8DDE6] flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-[#D8DDE6] rounded-md hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-[#1F3A5F] rounded-md hover:bg-[#172C49]"
          >
            Add Application
          </button>
        </div>
      </form>
    </Modal>
  );
};
