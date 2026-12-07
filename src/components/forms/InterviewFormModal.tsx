import React, { useEffect, useState } from 'react';
import { useTalentTrack } from '../../store/TalentTrackContext';
import {
  Interview,
  InterviewRecommendation,
  InterviewRound,
} from '../../types';
import { todayIso } from '../../utils/dates';
import {
  validateInterviewFeedback,
  validateInterviewSchedule,
} from '../../utils/validation';
import { Modal } from '../Modal';

interface InterviewFormModalProps {
  open: boolean;
  defaultCandId?: string;
  onClose: () => void;
}

const ROUNDS: InterviewRound[] = ['Screening', 'Technical', 'HR'];
const RECOMMENDATIONS: InterviewRecommendation[] = [
  'Move to offer',
  'Hold',
  'Reject',
];

export const InterviewFormModal: React.FC<InterviewFormModalProps> = ({
  open,
  defaultCandId,
  onClose,
}) => {
  const { applications, users, scheduleInterview } = useTalentTrack();

  const activeCandidates = applications.filter(
    (a) => a.status !== 'Rejected' && a.status !== 'Hired'
  );

  const [candId, setCandId] = useState('');
  const [round, setRound] = useState<InterviewRound>('Technical');
  const [dateTime, setDateTime] = useState('');
  const [interviewer, setInterviewer] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setCandId(defaultCandId || activeCandidates[0]?.candId || '');
    setRound('Technical');
    setDateTime(`${todayIso()}T11:00`);
    setInterviewer(users[0]?.name || 'Synthetic Manager 01');
  }, [open, defaultCandId]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateInterviewSchedule({
      candId,
      round,
      dateTime,
      interviewer,
    });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }
    const res = scheduleInterview({
      candId,
      round,
      dateTime,
      interviewer: interviewer.trim(),
    });
    if (res.ok) onClose();
  };

  return (
    <Modal open={open} title="Schedule Interview" onClose={onClose}>
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label
            htmlFor="int-cand"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Candidate *
          </label>
          <select
            id="int-cand"
            value={candId}
            onChange={(e) => {
              setCandId(e.target.value);
              setErrors((prev) => ({ ...prev, candId: '' }));
            }}
            className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 bg-white focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
          >
            <option value="">Select candidate</option>
            {activeCandidates.map((c) => (
              <option key={c.candId} value={c.candId}>
                {c.candId} · {c.name} ({c.status})
              </option>
            ))}
          </select>
          {errors.candId && (
            <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
              {errors.candId}
            </p>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="int-round"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Round *
            </label>
            <select
              id="int-round"
              value={round}
              onChange={(e) => setRound(e.target.value as InterviewRound)}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 bg-white focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            >
              {ROUNDS.map((r) => (
                <option key={r} value={r}>
                  {r}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="int-datetime"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Date & time *
            </label>
            <input
              id="int-datetime"
              type="datetime-local"
              value={dateTime}
              onChange={(e) => {
                setDateTime(e.target.value);
                setErrors((prev) => ({ ...prev, dateTime: '' }));
              }}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 tabular-nums focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
            {errors.dateTime && (
              <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
                {errors.dateTime}
              </p>
            )}
          </div>
        </div>

        <div>
          <label
            htmlFor="int-interviewer"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Interviewer *
          </label>
          <input
            id="int-interviewer"
            type="text"
            list="interviewer-suggestions"
            value={interviewer}
            onChange={(e) => {
              setInterviewer(e.target.value);
              setErrors((prev) => ({ ...prev, interviewer: '' }));
            }}
            className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
          />
          <datalist id="interviewer-suggestions">
            {users.map((u) => (
              <option key={u.userId} value={u.name} />
            ))}
          </datalist>
          {errors.interviewer && (
            <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
              {errors.interviewer}
            </p>
          )}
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
            Schedule Interview
          </button>
        </div>
      </form>
    </Modal>
  );
};

interface InterviewFeedbackModalProps {
  open: boolean;
  interview: Interview | null;
  onClose: () => void;
}

export const InterviewFeedbackModal: React.FC<InterviewFeedbackModalProps> = ({
  open,
  interview,
  onClose,
}) => {
  const { applications, recordInterviewFeedback } = useTalentTrack();
  const [rating, setRating] = useState<string>('4');
  const [recommendation, setRecommendation] =
    useState<InterviewRecommendation>('Move to offer');
  const [comments, setComments] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!open || !interview) return;
    setErrors({});
    setRating(interview.rating ? String(interview.rating) : '4');
    setRecommendation(interview.recommendation || 'Move to offer');
    setComments(interview.comments || '');
  }, [open, interview]);

  if (!interview) return null;
  const cand = applications.find((a) => a.candId === interview.candId);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const validationErrors = validateInterviewFeedback({
      rating,
      recommendation,
      comments,
    });
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    const res = recordInterviewFeedback(interview.interviewId, {
      rating: Number(rating),
      recommendation,
      comments,
    });
    if (res.ok) onClose();
  };

  return (
    <Modal
      open={open}
      title={`Record Feedback — ${interview.interviewId}`}
      onClose={onClose}
    >
      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div className="bg-[#F4F6F9] border border-[#D8DDE6] rounded-md p-3 text-xs text-slate-700">
          <span className="font-semibold text-slate-900">
            {cand?.name || interview.candId}
          </span>{' '}
          · {interview.round} round · Interviewer: {interview.interviewer}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label
              htmlFor="fb-rating"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Rating (1 to 5) *
            </label>
            <input
              id="fb-rating"
              type="number"
              min={1}
              max={5}
              step={1}
              value={rating}
              onChange={(e) => {
                setRating(e.target.value);
                setErrors((prev) => ({ ...prev, rating: '' }));
              }}
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 tabular-nums focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            />
            {errors.rating && (
              <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
                {errors.rating}
              </p>
            )}
          </div>

          <div>
            <label
              htmlFor="fb-rec"
              className="block text-xs font-semibold text-slate-700 mb-1"
            >
              Recommendation *
            </label>
            <select
              id="fb-rec"
              value={recommendation}
              onChange={(e) =>
                setRecommendation(e.target.value as InterviewRecommendation)
              }
              className="w-full h-9 rounded-md border border-[#D8DDE6] px-3 text-sm text-slate-900 bg-white focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
            >
              {RECOMMENDATIONS.map((rec) => (
                <option key={rec} value={rec}>
                  {rec}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label
            htmlFor="fb-comments"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Evaluation comments *
          </label>
          <textarea
            id="fb-comments"
            rows={4}
            value={comments}
            onChange={(e) => {
              setComments(e.target.value);
              setErrors((prev) => ({ ...prev, comments: '' }));
            }}
            placeholder="Summarize technical strengths, risks, and decision rationale..."
            className="w-full rounded-md border border-[#D8DDE6] px-3 py-2 text-sm text-slate-900 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
          />
          {errors.comments && (
            <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
              {errors.comments}
            </p>
          )}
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
            Save Feedback
          </button>
        </div>
      </form>
    </Modal>
  );
};
