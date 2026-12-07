import React, { useEffect, useState } from 'react';
import { Printer, Sparkles } from 'lucide-react';
import { useTalentTrack } from '../store/TalentTrackContext';
import { Offer } from '../types';
import {
  buildStaticOfferBody,
  generateOfferBodyWithAi,
} from '../utils/aiClient';
import { formatDate, todayIso } from '../utils/dates';
import { Modal } from './Modal';

interface OfferLetterModalProps {
  open: boolean;
  offer: Offer | null;
  onClose: () => void;
}

export const OfferLetterModal: React.FC<OfferLetterModalProps> = ({
  open,
  offer,
  onClose,
}) => {
  const {
    applications,
    requisitions,
    settings,
    updateOfferLetterBody,
    addToast,
  } = useTalentTrack();

  const [draftBody, setDraftBody] = useState('');
  const [aiLoading, setAiLoading] = useState(false);

  const candidate = offer
    ? applications.find((a) => a.candId === offer.candId)
    : undefined;
  const req = candidate
    ? requisitions.find((r) => r.reqId === candidate.reqId)
    : undefined;

  useEffect(() => {
    if (open && offer && candidate) {
      if (offer.letterBody) {
        setDraftBody(offer.letterBody);
      } else {
        setDraftBody(
          buildStaticOfferBody({
            candidateName: candidate.name,
            role: offer.role,
            department: req?.department || 'Operations',
            location: req?.location || 'Bengaluru',
            offeredCtcLpa: offer.offeredCtcLpa,
            joiningDate: offer.joiningDate,
            companyName: settings.companyName,
          })
        );
      }
    }
  }, [open, offer, candidate, req, settings.companyName]);

  if (!offer || !candidate) return null;

  const handleAiAssist = async () => {
    setAiLoading(true);
    const result = await generateOfferBodyWithAi({
      candidateName: candidate.name,
      role: offer.role,
      department: req?.department || 'Operations',
      location: req?.location || 'Bengaluru',
      offeredCtcLpa: offer.offeredCtcLpa,
      joiningDate: offer.joiningDate,
      companyName: settings.companyName,
    });
    setDraftBody(result.text);
    updateOfferLetterBody(offer.offerId, result.text);
    setAiLoading(false);
    addToast(
      result.usedFallback ? 'info' : 'success',
      result.usedFallback
        ? 'Offer letter drafted using standard template fallback.'
        : 'Offer letter body drafted with AI Assist.'
    );
  };

  return (
    <Modal
      open={open}
      title={`Offer Letter Preview — ${offer.offerId}`}
      onClose={onClose}
      maxWidthClass="max-w-3xl"
    >
      <div className="space-y-4">
        {/* Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-[#D8DDE6] no-print">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleAiAssist}
              disabled={aiLoading}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#1F3A5F] bg-[#1F3A5F]/10 border border-[#1F3A5F]/25 rounded-md hover:bg-[#1F3A5F]/15 disabled:opacity-60"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{aiLoading ? 'Drafting...' : 'AI Assist'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                updateOfferLetterBody(offer.offerId, draftBody);
                addToast('success', 'Offer letter text saved.');
              }}
              className="px-3 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-[#D8DDE6] rounded-md hover:bg-slate-50"
            >
              Save Letter Text
            </button>
          </div>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-white bg-[#1F3A5F] rounded-md hover:bg-[#172C49]"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Print / Download as PDF</span>
          </button>
        </div>

        {/* Printable Letter Sheet */}
        <div className="print-only-container bg-white border border-[#D8DDE6] rounded-lg p-8 text-slate-900 space-y-5">
          <div className="flex items-start justify-between border-b border-[#D8DDE6] pb-4">
            <div>
              <h3 className="text-lg font-bold text-[#1F3A5F]">
                {settings.companyName}
              </h3>
              <p className="text-xs text-[#5B6575]">
                Human Resources & Compensation Office
              </p>
            </div>
            <div className="text-right text-xs text-[#5B6575] tabular-nums">
              <p>Date: {formatDate(todayIso())}</p>
              <p>Ref: {offer.offerId}</p>
            </div>
          </div>

          <div className="text-sm space-y-1">
            <p className="font-semibold text-slate-900">To: {candidate.name}</p>
            <p className="text-xs text-[#5B6575]">{candidate.email}</p>
            <p className="pt-2 font-semibold text-slate-900">
              Subject: Offer of Employment — {offer.role}
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 bg-[#F4F6F9] border border-[#D8DDE6] rounded-md p-3 text-xs">
            <div>
              <p className="text-[#5B6575]">Role</p>
              <p className="font-semibold text-slate-900">{offer.role}</p>
            </div>
            <div>
              <p className="text-[#5B6575]">Department</p>
              <p className="font-semibold text-slate-900">
                {req?.department || '—'}
              </p>
            </div>
            <div>
              <p className="text-[#5B6575]">Offered CTC</p>
              <p className="font-semibold text-slate-900 tabular-nums">
                INR {offer.offeredCtcLpa} LPA
              </p>
            </div>
            <div>
              <p className="text-[#5B6575]">Joining Date</p>
              <p className="font-semibold text-slate-900 tabular-nums">
                {formatDate(offer.joiningDate)}
              </p>
            </div>
          </div>

          <div>
            <label htmlFor="offer-letter-body" className="sr-only">
              Offer letter body
            </label>
            <textarea
              id="offer-letter-body"
              rows={8}
              value={draftBody}
              onChange={(e) => setDraftBody(e.target.value)}
              className="w-full rounded-md border border-[#D8DDE6] p-3 text-sm leading-relaxed text-slate-800 focus:border-[#1F3A5F] focus:outline-none print:border-none print:p-0"
            />
          </div>

          <div className="pt-4 border-t border-[#D8DDE6] flex items-end justify-between text-xs">
            <div>
              <p className="font-semibold text-slate-900">
                {settings.signatoryName}
              </p>
              <p className="text-[#5B6575]">{settings.signatoryTitle}</p>
              <p className="text-[#5B6575]">{settings.companyName}</p>
            </div>
            <div className="text-right text-[#5B6575]">
              <p>Candidate Acceptance Signature</p>
              <p className="mt-4 border-t border-slate-300 pt-1">
                {candidate.name} · Date: ____________
              </p>
            </div>
          </div>
        </div>
      </div>
    </Modal>
  );
};
