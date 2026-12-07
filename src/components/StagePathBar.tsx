import React from 'react';
import { Check } from 'lucide-react';

interface StagePathBarProps {
  stages: string[];
  currentStage: string;
  terminalNegativeStage?: string; // e.g., 'Rejected' or 'Declined'
  onStageClick?: (stage: string) => void;
  disabledReason?: string;
}

/**
 * Salesforce Lightning-inspired horizontal chevron stage path bar.
 */
export const StagePathBar: React.FC<StagePathBarProps> = ({
  stages,
  currentStage,
  terminalNegativeStage,
  onStageClick,
  disabledReason,
}) => {
  const isNegative =
    terminalNegativeStage && currentStage === terminalNegativeStage;
  const activeIdx = stages.indexOf(currentStage);

  return (
    <div
      className="bg-white border border-[#D8DDE6] rounded-lg p-3 overflow-x-auto"
      role="region"
      aria-label="Stage path"
    >
      <div className="flex items-center min-w-max gap-1">
        {stages.map((stage, idx) => {
          const isCompleted = !isNegative && activeIdx > idx;
          const isCurrent = !isNegative && activeIdx === idx;
          const clickable = Boolean(onStageClick) && !disabledReason && !isCurrent;

          let bgClass = 'bg-slate-100 text-[#5B6575] hover:bg-slate-200/80';
          if (isCompleted) {
            bgClass = 'bg-[#2E7D4F] text-white';
          } else if (isCurrent) {
            bgClass = 'bg-[#1F3A5F] text-white ring-2 ring-[#1F3A5F]/20';
          }

          return (
            <button
              key={stage}
              type="button"
              onClick={() => clickable && onStageClick?.(stage)}
              disabled={!clickable && !isCurrent}
              title={
                disabledReason
                  ? disabledReason
                  : isCurrent
                  ? `Current stage: ${stage}`
                  : onStageClick
                  ? `Move to ${stage}`
                  : stage
              }
              style={{
                clipPath:
                  idx === 0
                    ? 'polygon(0% 0%, calc(100% - 10px) 0%, 100% 50%, calc(100% - 10px) 100%, 0% 100%)'
                    : 'polygon(0% 0%, calc(100% - 10px) 0%, 100% 50%, calc(100% - 10px) 100%, 0% 100%, 10px 50%)',
              }}
              className={`relative flex items-center justify-center gap-1.5 h-9 px-5 text-xs font-semibold whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#1F3A5F] ${bgClass} ${
                clickable ? 'cursor-pointer' : 'cursor-default'
              }`}
            >
              {isCompleted && <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
              <span>{stage}</span>
            </button>
          );
        })}

        {terminalNegativeStage && isNegative && (
          <div
            className="ml-2 flex items-center h-9 px-4 rounded bg-[#B23A48] text-white text-xs font-semibold whitespace-nowrap shrink-0"
            aria-current="step"
          >
            {terminalNegativeStage}
          </div>
        )}
      </div>
    </div>
  );
};
