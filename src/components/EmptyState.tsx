import React from 'react';
import { LucideIcon } from 'lucide-react';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  actionDisabledReason?: string;
}

export const EmptyState: React.FC<EmptyStateProps> = ({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  actionDisabledReason,
}) => {
  return (
    <div className="bg-white border border-[#D8DDE6] rounded-lg p-10 text-center flex flex-col items-center justify-center">
      <div className="w-11 h-11 rounded-lg bg-[#F4F6F9] border border-[#D8DDE6] flex items-center justify-center text-[#5B6575] mb-3">
        <Icon className="w-5 h-5" aria-hidden="true" />
      </div>
      <h3 className="text-sm font-semibold text-slate-900">{title}</h3>
      <p className="mt-1 text-sm text-[#5B6575] max-w-md">{description}</p>
      {actionLabel && onAction && (
        <button
          type="button"
          onClick={onAction}
          disabled={Boolean(actionDisabledReason)}
          title={actionDisabledReason || actionLabel}
          className="mt-4 px-4 py-2 text-sm font-medium text-white bg-[#1F3A5F] rounded-md hover:bg-[#172C49] disabled:opacity-50 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-[#1F3A5F]"
        >
          {actionLabel}
        </button>
      )}
    </div>
  );
};
