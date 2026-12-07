import React, { useEffect, useState } from 'react';
import { X } from 'lucide-react';

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: React.ReactNode;
  maxWidthClass?: string;
}

export const Modal: React.FC<ModalProps> = ({
  open,
  title,
  onClose,
  children,
  maxWidthClass = 'max-w-xl',
}) => {
  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/45 p-4 no-print"
      role="dialog"
      aria-modal="true"
      aria-labelledby="modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className={`w-full ${maxWidthClass} bg-white border border-[#D8DDE6] rounded-lg shadow-xl max-h-[90vh] flex flex-col`}
      >
        <div className="flex items-center justify-between px-5 py-3.5 border-b border-[#D8DDE6]">
          <h2 id="modal-title" className="text-base font-semibold text-slate-900">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close dialog"
            className="p-1.5 rounded text-[#5B6575] hover:text-slate-900 hover:bg-slate-100 focus-visible:outline-2 focus-visible:outline-[#1F3A5F]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
};

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  message: string;
  confirmLabel?: string;
  confirmTone?: 'primary' | 'danger';
  onConfirm: () => void;
  onCancel: () => void;
}

export const ConfirmDialog: React.FC<ConfirmDialogProps> = ({
  open,
  title,
  message,
  confirmLabel = 'Confirm',
  confirmTone = 'primary',
  onConfirm,
  onCancel,
}) => {
  return (
    <Modal open={open} title={title} onClose={onCancel} maxWidthClass="max-w-md">
      <p className="text-sm text-slate-700 leading-relaxed">{message}</p>
      <div className="mt-5 flex items-center justify-end gap-2.5">
        <button
          type="button"
          onClick={onCancel}
          className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-[#D8DDE6] rounded-md hover:bg-slate-50 focus-visible:outline-2 focus-visible:outline-[#1F3A5F]"
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={onConfirm}
          className={`px-4 py-2 text-sm font-medium text-white rounded-md focus-visible:outline-2 focus-visible:outline-[#1F3A5F] ${
            confirmTone === 'danger'
              ? 'bg-[#B23A48] hover:bg-[#992F3B]'
              : 'bg-[#1F3A5F] hover:bg-[#172C49]'
          }`}
        >
          {confirmLabel}
        </button>
      </div>
    </Modal>
  );
};

interface RejectionModalProps {
  open: boolean;
  title: string;
  entityLabel: string;
  onSubmit: (comments: string) => void;
  onCancel: () => void;
}

export const RejectionModal: React.FC<RejectionModalProps> = ({
  open,
  title,
  entityLabel,
  onSubmit,
  onCancel,
}) => {
  const [comments, setComments] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setComments('');
      setError('');
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!comments.trim()) {
      setError('Comments are mandatory when rejecting.');
      return;
    }
    onSubmit(comments.trim());
  };

  return (
    <Modal open={open} title={title} onClose={onCancel} maxWidthClass="max-w-md">
      <form onSubmit={handleSubmit} noValidate>
        <p className="text-sm text-slate-600 mb-3">
          Provide mandatory feedback for rejecting <strong>{entityLabel}</strong>.
        </p>
        <div>
          <label
            htmlFor="rejection-comments"
            className="block text-xs font-semibold text-slate-700 mb-1"
          >
            Rejection comments *
          </label>
          <textarea
            id="rejection-comments"
            rows={4}
            value={comments}
            onChange={(e) => {
              setComments(e.target.value);
              if (error) setError('');
            }}
            placeholder="Explain why this item is rejected and any next steps..."
            className="w-full rounded-md border border-[#D8DDE6] px-3 py-2 text-sm text-slate-900 focus:border-[#1F3A5F] focus:outline-none focus:ring-2 focus:ring-[#1F3A5F]/20"
          />
          {error && (
            <p className="mt-1 text-xs font-medium text-[#B23A48]" role="alert">
              {error}
            </p>
          )}
        </div>
        <div className="mt-4 flex justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-[#D8DDE6] rounded-md hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            className="px-4 py-2 text-sm font-medium text-white bg-[#B23A48] rounded-md hover:bg-[#992F3B]"
          >
            Confirm Reject
          </button>
        </div>
      </form>
    </Modal>
  );
};
