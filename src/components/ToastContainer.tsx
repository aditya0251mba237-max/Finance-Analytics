import React from 'react';
import { AlertCircle, CheckCircle2, Info, X, AlertTriangle } from 'lucide-react';
import { useTalentTrack } from '../store/TalentTrackContext';

export const ToastContainer: React.FC = () => {
  const { toasts, dismissToast } = useTalentTrack();

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print"
      aria-live="polite"
      aria-label="Notifications"
    >
      {toasts.map((toast) => {
        let style = 'bg-[#1F3A5F] text-white border-[#1F3A5F]';
        let Icon = Info;
        if (toast.type === 'success') {
          style = 'bg-[#2E7D4F] text-white border-[#2E7D4F]';
          Icon = CheckCircle2;
        } else if (toast.type === 'error') {
          style = 'bg-[#B23A48] text-white border-[#B23A48]';
          Icon = AlertCircle;
        } else if (toast.type === 'warning') {
          style = 'bg-[#C97A12] text-white border-[#C97A12]';
          Icon = AlertTriangle;
        }

        return (
          <div
            key={toast.id}
            role="status"
            className={`pointer-events-auto flex items-start gap-2.5 px-4 py-3 rounded-lg border shadow-lg text-sm font-medium ${style}`}
          >
            <Icon className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
            <span className="flex-1 leading-snug">{toast.message}</span>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="p-0.5 rounded hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-white"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
};
