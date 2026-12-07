import React, { useEffect, useState } from 'react';
import { useTalentTrack } from '../../store/TalentTrackContext';
import { Offer } from '../../types';
import { needsCtcJustification, validateOffer } from '../../utils/validation';
import { Modal } from '../Modal';

interface OfferFormModalProps {
  open: boolean;
  editingOffer?: Offer | null;
  defaultCandId?: string;
  onClose: () => void;
  onSaved?: (offerId: string) => void;
}

export const OfferFormModal: React.FC<OfferFormModalProps> = ({
  open,
  editingOffer,
  defaultCandId,
  onClose,
  onSaved,
}) => {
  const { applications, requisitions, users, saveOffer } = useTalentTrack();

  const eligibleCandidates = applications.filter(
    (a) =>
      a.status === 'Interview' ||
      a.status === 'Offer' ||
      a.candId === editingOffer?.candId ||
      a.candId === defaultCandId
  );
  const approvers = users.filter((u) => u.role === 'HR Approver');

  const [candId, setCandId] = useState('');
  const [role, setRole] = useState('');
  const [offeredCtcLpa, setOfferedCtcLpa] = useState('');
  const [joiningDate, setJoiningDate] = useState('');
  const [approver, setApprover] = useState('');
  const [justification, setJustification] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    if (editingOffer) {
      setCandId(editingOffer.candId);
      setRole(editingOffer.role);
      setOfferedCtcLpa(String(editingOffer.offeredCtcLpa));
      setJoiningDate(editingOffer.joiningDate);
      setApprover(editingOffer.approver);
      setJustification(editingOffer.justification || '');
    } else {
      const firstCandId = defaultCandId || eligibleCandidates[0]?.candId || '';
      const cand = applications.find((a) => a.candId === firstCandId);
      const req = cand
        ? requisitions.find((r) => r.reqId === cand.reqId)
        : undefined;
      setCandId(firstCandId);
      setRole(req?.jobTitle || '');
      setOfferedCtcLpa(cand ? String(cand.expectedCtcLpa) : '');
      setJoiningDate('2027-02-01');
      setApprover(approvers[0]?.name || 'Synthetic HR Head');
      setJustification('');
    }
  }, [open, editingOffer, defaultCandId]);

  const selectedCandidate = applications.find((a) => a.candId === candId);
  const requiresJustification = needsCtcJustification(
    offeredCtcLpa,
    selectedCandidate?.expectedCtcLpa
  );

  const handleCandidateChange = (nextCandId: string) => {
    setCandId(nextCandId);
    const cand = applications.find((a) => a.candId === nextCandId);
    if (cand) {
      const req = requisitions.find((r) => r.reqId === cand.reqId);
      if (req && !editingOffer) setRole(req.jobTitle);
      if (!editingOffer) setOfferedCtcLpa(String(cand.expectedCtcLpa));
    }
    setErrors((prev) => ({ ...prev, candId: '' }));
  };

  const handleSubmit = (targetStatus: 'Draft' | 'Pending Approval') => {
    const validationErrors = validateOffer(
      {
        candId,
        role,
        offeredCtcLpa,
        joiningDate,
        approver,
        justification,
      },
      selectedCandidate?.expectedCtcLpa,
      targetStatus === 'Pending Approval'
    );
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const res = saveOffer(
      {
        offerId: editingOffer?.offerId,
        candId,
        role: role.trim(),
        offeredCtcLpa: Number(offeredCtcLpa),
        joiningDate,
        approver,
        justification: justification.trim() || undefined,
      },
      targetStatus
    );
    if (res.ok && res.id) {
      onClose();
      onSaved?.(res.id);
    }
  };

  return (
    <Modal
      open={open}
      title={
        editingOffer ? `Edit Offer — ${editingOffer.offerId}` : 'Create Offer'
      }
      onClose={onClose}
    >
      <div className="space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="sm:col-span-2">
            <label
              htmlFor="offer-cand"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Candidate *
            </label>
            <select
              id="offer-cand"
              value={candId}
              disabled={Boolean(editingOffer)}
              onChange={(e) => handleCandidateChange(e.target.value)}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 bg-white disabled:bg-slate-100 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            >
              <option value="">Select candidate</option>
              {eligibleCandidates.map((c) => (
                <option key={c.candId} value={c.candId}>
                  {c.candId} · {c.name} (Expected: {c.expectedCtcLpa} LPA ·{' '}
                  {c.status})
                </option>
              ))}
            </select>
            {errors.candId && (
              <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
                {errors.candId}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="offer-role"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Offered role *
            </label>
            <input
              id="offer-role"
              type="text"
              value={role}
              onChange={(e) => {
                setRole(e.target.value);
                setErrors((prev) => ({ ...prev, role: '' }));
              }}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
            {errors.role && (
              <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
                {errors.role}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="offer-ctc"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Offered CTC (LPA) *
            </label>
            <input
              id="offer-ctc"
              type="number"
              min={1}
              step={0.5}
              value={offeredCtcLpa}
              onChange={(e) => {
                setOfferedCtcLpa(e.target.value);
                setErrors((prev) => ({
                  ...prev,
                  offeredCtcLpa: '',
                  justification: '',
                }));
              }}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 tabular-nums focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
            {selectedCandidate && (
              <p className="mt-1 text-[11px] text-[#5B6575] tabular-nums">
                Candidate expected CTC: {selectedCandidate.expectedCtcLpa} LPA (20%
                threshold: {(selectedCandidate.expectedCtcLpa * 1.2).toFixed(1)}{' '}
                LPA)
              </p>
            )}
            {errors.offeredCtcLpa && (
              <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
                {errors.offeredCtcLpa}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="offer-joining"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Joining date *
            </label>
            <input
              id="offer-joining"
              type="date"
              value={joiningDate}
              onChange={(e) => {
                setJoiningDate(e.target.value);
                setErrors((prev) => ({ ...prev, joiningDate: '' }));
              }}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 tabular-nums focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
            {errors.joiningDate && (
              <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
                {errors.joiningDate}
              </p>
            )}
          </div>

          <div className="sm:col-span-2">
            <label
              htmlFor="offer-approver"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              HR Approver *
            </label>
            <select
              id="offer-approver"
              value={approver}
              onChange={(e) => setApprover(e.target.value)}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 bg-white focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            >
              {approvers.map((a) => (
                <option key={a.userId} value={a.name}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          {requiresJustification && (
            <div className="sm:col-span-2 bg-[#C97A12]/10 border border-[#C97A12]/30 rounded-md p-3">
              <label
                htmlFor="offer-justification"
                className="block text-xs font-semibold text-[#9A5B09] mb-1"
              >
                Compensation justification * (Offered CTC exceeds expected by
                &gt;20%)
              </label>
              <textarea
                id="offer-justification"
                rows={3}
                value={justification}
                onChange={(e) => {
                  setJustification(e.target.value);
                  setErrors((prev) => ({ ...prev, justification: '' }));
                }}
                placeholder="Provide business rationale for exceeding the 20% CTC threshold..."
                className="w-full rounded-md border border-[#D8DDE6] bg-white px-3 py-2 text-sm text-slate-900 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
              />
              {errors.justification && (
                <p
                  className="mt-1 text-xs font-medium text-[#B23A48]"
                  role="alert"
                >
                  {errors.justification}
                </p>
              )}
            </div>
          )}
        </div>

        <div className="pt-3 border-t border-[#D8DDE6] flex flex-wrap justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-[#D8DDE6] rounded-md hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => handleSubmit('Draft')}
            className="px-4 py-2 text-sm font-medium text-[#1F3A5F] bg-white border border-[#1F3A5F] rounded-md hover:bg-[#1F3A5F]/5"
          >
            Save Draft
          </button>
          <button
            type="button"
            onClick={() => handleSubmit('Pending Approval')}
            className="px-4 py-2 text-sm font-medium text-white bg-[#1F3A5F] rounded-md hover:bg-[#172C49]"
          >
            Send for Approval
          </button>
        </div>
      </div>
    </Modal>
  );
};
