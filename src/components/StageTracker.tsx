import React from 'react';
import { Check } from 'lucide-react';
import { LEARNING_STAGES } from '../shared/systemPrompt.ts';
import type { LearningStageId } from '../shared/types.ts';

interface StageTrackerProps {
  currentStage: LearningStageId;
  onSelectStage: (stage: LearningStageId) => void;
  suggestedStage?: LearningStageId | null;
}

export const StageTracker: React.FC<StageTrackerProps> = ({
  currentStage,
  onSelectStage,
  suggestedStage,
}) => {
  const activeStage = LEARNING_STAGES.find((s) => s.id === currentStage) || LEARNING_STAGES[0];

  return (
    <section
      aria-label="Flexible Writing Workflow Stages"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs dark:border-slate-800 dark:bg-[#111C22]"
    >
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Stage {activeStage.id} of 8
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            {activeStage.title} ({activeStage.vietnamese}) — {activeStage.shortDesc}
          </p>
        </div>
        <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
          Flexible pace · You are in control
        </span>
      </div>

      {/* Horizontal scroll on mobile, clean 4-col grid on tablet/desktop */}
      <div className="flex gap-2 overflow-x-auto pb-1 sm:grid sm:grid-cols-4 sm:overflow-visible">
        {LEARNING_STAGES.map((stage) => {
          const isActive = stage.id === currentStage;
          const isCompleted = stage.id < currentStage;
          const isSuggested = suggestedStage === stage.id && !isActive;

          const phaseIdleClass =
            stage.id <= 3
              ? 'border-cyan-200/70 bg-cyan-50/35 text-slate-700 hover:border-cyan-600/60 hover:bg-cyan-50/70 dark:border-cyan-900/40 dark:bg-cyan-950/20 dark:text-slate-300 dark:hover:border-cyan-500/60'
              : stage.id <= 6
              ? 'border-indigo-200/70 bg-indigo-50/35 text-slate-700 hover:border-indigo-500/60 hover:bg-indigo-50/70 dark:border-indigo-900/40 dark:bg-indigo-950/20 dark:text-slate-300 dark:hover:border-indigo-500/60'
              : 'border-amber-200/70 bg-amber-50/35 text-slate-700 hover:border-amber-500/60 hover:bg-amber-50/70 dark:border-amber-900/40 dark:bg-amber-950/20 dark:text-slate-300 dark:hover:border-amber-500/60';

          const phaseNumTone =
            stage.id <= 3
              ? 'text-cyan-700 dark:text-cyan-300'
              : stage.id <= 6
              ? 'text-indigo-700 dark:text-indigo-300'
              : 'text-amber-700 dark:text-amber-300';

          return (
            <button
              key={stage.id}
              type="button"
              onClick={() => onSelectStage(stage.id)}
              className={`group relative flex min-h-[48px] min-w-[148px] shrink-0 flex-col justify-between rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-cyan-700 sm:min-w-0 ${
                isActive
                  ? 'border-cyan-700 bg-cyan-50 text-slate-900 shadow-xs dark:border-cyan-400 dark:bg-cyan-950/65 dark:text-slate-100'
                  : isSuggested
                  ? 'border-amber-600/80 bg-amber-50/80 text-slate-900 hover:border-amber-600 dark:border-amber-500/70 dark:bg-amber-950/40 dark:text-slate-100'
                  : phaseIdleClass
              }`}
              aria-current={isActive ? 'step' : undefined}
            >
              <div className="flex items-center justify-between gap-1.5">
                <span className={`font-mono-num text-[11px] font-semibold ${phaseNumTone}`}>
                  0{stage.id}
                </span>
                {isCompleted ? (
                  <Check className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" aria-hidden="true" />
                ) : isSuggested ? (
                  <span className="text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                    Suggested
                  </span>
                ) : null}
              </div>
              <div className="mt-1">
                <div className="truncate text-xs font-semibold leading-tight">
                  {stage.title}
                </div>
                <div className="truncate text-[11px] text-slate-500 dark:text-slate-400">
                  {stage.vietnamese}
                </div>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
