import React from 'react';
import { WRITING_SKILLS_LIST } from '../shared/systemPrompt.ts';
import type {
  LearningRecords,
  VocabularyItem,
  WritingSession,
} from '../shared/types.ts';

interface ProgressTrackerProps {
  sessions: WritingSession[];
  vocabularyBank: VocabularyItem[];
  learningRecords: LearningRecords;
}

export const ProgressTracker: React.FC<ProgressTrackerProps> = ({
  sessions,
  vocabularyBank,
  learningRecords,
}) => {
  const savedCount = vocabularyBank.length;
  const learnedCount = vocabularyBank.filter((v) => v.status === 'learned').length;
  const needPracticeCount = vocabularyBank.filter(
    (v) => v.status === 'needs_practice'
  ).length;
  const reusedCount = vocabularyBank.filter((v) => v.reusedInDraft).length;

  const topics = Array.from(
    new Set(sessions.map((s) => s.topic.trim()).filter(Boolean))
  );

  const repeatedBasicEntries = Object.entries(
    learningRecords.repeatedBasicWords || {}
  ).sort((a, b) => b[1] - a[1]);

  return (
    <div className="space-y-5">
      <div className="rounded-xl border border-slate-200 bg-[#F6FAFA] p-3.5 text-xs text-slate-600 dark:border-slate-800 dark:bg-slate-900/50 dark:text-slate-400">
        All progress indicators below come strictly from your actual saved sessions, submitted drafts, and vocabulary records stored locally on this device. No scores are invented.
      </div>

      {/* Actual Learning Activity Summary */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111C22]">
        <h3 className="font-display mb-3 text-base font-semibold text-slate-900 dark:text-slate-100">
          Activity
        </h3>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          {[
            ['Writing Sessions', sessions.length],
            ['Completed Sessions', learningRecords.completedSessionsCount],
            ['Submitted Drafts', learningRecords.totalDraftsSubmitted],
            ['Revised Drafts', learningRecords.totalRevisionsSubmitted],
            ['Saved Vocabulary', savedCount],
            ['Vocab Practices', learningRecords.completedVocabPractices],
          ].map(([label, val], idx) => {
            const tileTone =
              idx % 3 === 0
                ? {
                    box: 'border-cyan-200/80 bg-cyan-50/55 dark:border-cyan-900/50 dark:bg-cyan-950/25',
                    num: 'text-cyan-800 dark:text-cyan-300',
                  }
                : idx % 3 === 1
                ? {
                    box: 'border-indigo-200/80 bg-indigo-50/55 dark:border-indigo-900/50 dark:bg-indigo-950/25',
                    num: 'text-indigo-800 dark:text-indigo-300',
                  }
                : {
                    box: 'border-amber-200/80 bg-amber-50/55 dark:border-amber-900/50 dark:bg-amber-950/25',
                    num: 'text-amber-800 dark:text-amber-300',
                  };
            return (
              <div
                key={String(label)}
                className={`rounded-xl border p-3 ${tileTone.box}`}
              >
                <div className={`font-mono-num text-xl font-bold ${tileTone.num}`}>
                  {val}
                </div>
                <div className="mt-0.5 text-xs text-slate-700 dark:text-slate-300">
                  {label}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
            <div className="mb-1.5 font-semibold text-slate-800 dark:text-slate-200">
              Writing Topics Explored
            </div>
            {topics.length > 0 ? (
              <ul className="list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-400">
                {topics.map((t, i) => (
                  <li key={i}>{t}</li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-500 dark:text-slate-400">
                Not enough evidence yet
              </p>
            )}
          </div>

          <div className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
            <div className="mb-1.5 font-semibold text-slate-800 dark:text-slate-200">
              Recurring Learning Difficulties
            </div>
            {learningRecords.recurringDifficulties.length > 0 ? (
              <ul className="list-disc space-y-1 pl-4 text-slate-600 dark:text-slate-400">
                {learningRecords.recurringDifficulties.slice(-6).map((d, i) => (
                  <li key={i}>{d}</li>
                ))}
              </ul>
            ) : (
              <p className="text-slate-500 dark:text-slate-400">
                Not enough evidence yet
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Writing Skills Evidence */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111C22]">
        <h3 className="font-display mb-3 text-base font-semibold text-slate-900 dark:text-slate-100">
          Writing Skills
        </h3>
        <div className="space-y-2.5">
          {WRITING_SKILLS_LIST.map((skill) => {
            const notes = learningRecords.skillsEvidence[skill] || [];
            const hasEvidence = notes.length > 0;
            const barWidth = hasEvidence ? Math.min(100, notes.length * 25) : 0;

            return (
              <div
                key={skill}
                className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-slate-800 dark:text-slate-200">
                    {skill}
                  </span>
                  <span className="font-mono-num text-[11px] text-slate-500 dark:text-slate-400">
                    {hasEvidence
                      ? `${notes.length} observed ${notes.length === 1 ? 'record' : 'records'}`
                      : 'Not enough evidence yet'}
                  </span>
                </div>
                {hasEvidence && (
                  <>
                    <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        className="h-full rounded-full bg-cyan-700 dark:bg-cyan-400"
                        style={{ width: `${barWidth}%` }}
                      />
                    </div>
                    <p className="mt-1.5 text-slate-600 dark:text-slate-400">
                      Latest observation: {notes[notes.length - 1]}
                    </p>
                  </>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Vocabulary Development */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111C22]">
        <h3 className="font-display mb-3 text-base font-semibold text-slate-900 dark:text-slate-100">
          Vocabulary
        </h3>
        <div className="grid gap-3 text-xs sm:grid-cols-2">
          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <div className="font-semibold text-slate-800 dark:text-slate-200">
              Bank Breakdown
            </div>
            <ul className="mt-1.5 space-y-1 text-slate-600 dark:text-slate-400">
              <li>
                Saved vocabulary:{' '}
                <span className="font-mono-num font-semibold text-slate-900 dark:text-slate-100">
                  {savedCount}
                </span>
              </li>
              <li>
                Learned vocabulary:{' '}
                <span className="font-mono-num font-semibold text-emerald-700 dark:text-emerald-400">
                  {learnedCount}
                </span>
              </li>
              <li>
                Need practice:{' '}
                <span className="font-mono-num font-semibold text-amber-700 dark:text-amber-300">
                  {needPracticeCount}
                </span>
              </li>
              <li>
                Reused independently in drafts:{' '}
                <span className="font-mono-num font-semibold text-cyan-800 dark:text-cyan-300">
                  {reusedCount}
                </span>
              </li>
            </ul>
          </div>

          <div className="rounded-xl border border-slate-200 p-3 dark:border-slate-800">
            <div className="font-semibold text-slate-800 dark:text-slate-200">
              Repeated Basic Words Spotted
            </div>
            {repeatedBasicEntries.length > 0 ? (
              <div className="mt-1.5 flex flex-wrap gap-2 text-slate-600 dark:text-slate-400">
                {repeatedBasicEntries.map(([w, count]) => (
                  <span key={w} className="font-mono-num">
                    {w} ({count}x)
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-1.5 text-slate-500 dark:text-slate-400">
                Not enough evidence yet
              </p>
            )}

            <div className="mt-3 font-semibold text-slate-800 dark:text-slate-200">
              Collocations to Practise
            </div>
            {learningRecords.collocationsToPractice.length > 0 ? (
              <p className="mt-1 text-slate-600 dark:text-slate-400">
                {learningRecords.collocationsToPractice.slice(0, 8).join(', ')}
              </p>
            ) : (
              <p className="mt-1 text-slate-500 dark:text-slate-400">
                Not enough evidence yet
              </p>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
