import React from 'react';

const STATUS_STYLES: Record<string, string> = {
  // Slate #5B6575
  Draft: 'bg-[#5B6575]/10 text-[#5B6575] border-[#5B6575]/25',
  Applied: 'bg-[#5B6575]/10 text-[#5B6575] border-[#5B6575]/25',
  Closed: 'bg-[#5B6575]/15 text-[#5B6575] border-[#5B6575]/30',
  Hold: 'bg-[#5B6575]/10 text-[#5B6575] border-[#5B6575]/25',

  // Navy #1F3A5F
  Shortlisted: 'bg-[#1F3A5F]/10 text-[#1F3A5F] border-[#1F3A5F]/25',
  Open: 'bg-[#1F3A5F]/10 text-[#1F3A5F] border-[#1F3A5F]/25',
  Approved: 'bg-[#1F3A5F]/10 text-[#1F3A5F] border-[#1F3A5F]/25',

  // Teal #1B7F7A
  Interview: 'bg-[#1B7F7A]/12 text-[#1B7F7A] border-[#1B7F7A]/30',
  Sent: 'bg-[#1B7F7A]/12 text-[#1B7F7A] border-[#1B7F7A]/30',

  // Amber #C97A12
  'Pending Approval': 'bg-[#C97A12]/12 text-[#9A5B09] border-[#C97A12]/30',
  Offer: 'bg-[#C97A12]/12 text-[#9A5B09] border-[#C97A12]/30',

  // Green #2E7D4F
  Filled: 'bg-[#2E7D4F]/12 text-[#2E7D4F] border-[#2E7D4F]/30',
  Hired: 'bg-[#2E7D4F]/12 text-[#2E7D4F] border-[#2E7D4F]/30',
  Accepted: 'bg-[#2E7D4F]/12 text-[#2E7D4F] border-[#2E7D4F]/30',
  'Move to offer': 'bg-[#2E7D4F]/12 text-[#2E7D4F] border-[#2E7D4F]/30',

  // Red #B23A48
  Rejected: 'bg-[#B23A48]/12 text-[#B23A48] border-[#B23A48]/30',
  Declined: 'bg-[#B23A48]/12 text-[#B23A48] border-[#B23A48]/30',
  Reject: 'bg-[#B23A48]/12 text-[#B23A48] border-[#B23A48]/30',
};

interface StatusBadgeProps {
  status: string;
  className?: string;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({
  status,
  className = '',
}) => {
  const style =
    STATUS_STYLES[status] ||
    'bg-slate-100 text-slate-700 border-slate-200';
  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-semibold border whitespace-nowrap shrink-0 ${style} ${className}`}
    >
      {status}
    </span>
  );
};
