import React, { useState } from 'react';
import {
  CheckCircle2,
  Download,
  Dumbbell,
  LayoutGrid,
  Plus,
  RotateCcw,
  Table2,
  Trash2,
} from 'lucide-react';
import type { VocabStatus, VocabularyItem } from '../shared/types.ts';
import { exportVocabularyAsCsv, triggerFileDownload } from '../utils/storage.ts';

interface VocabularyBankProps {
  items: VocabularyItem[];
  isCoachLoading: boolean;
  onUpdateStatus: (id: string, status: VocabStatus) => void;
  onRemoveWord: (id: string) => void;
  onAddCustomWord: (
    item: Omit<VocabularyItem, 'id' | 'status' | 'addedAt' | 'practicedCount'>,
    status?: VocabStatus
  ) => void;
  onPracticeWord: (
    item: VocabularyItem,
    exerciseType: 'meaning' | 'collocation' | 'gap_fill' | 'sentence'
  ) => void;
}

export const VocabularyBank: React.FC<VocabularyBankProps> = ({
  items,
  isCoachLoading,
  onUpdateStatus,
  onRemoveWord,
  onAddCustomWord,
  onPracticeWord,
}) => {
  const [filter, setFilter] = useState<'all' | VocabStatus>('all');
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [exerciseType, setExerciseType] = useState<
    'meaning' | 'collocation' | 'gap_fill' | 'sentence'
  >('sentence');
  const [showAddForm, setShowAddForm] = useState(false);

  const [word, setWord] = useState('');
  const [vietnameseMeaning, setVietnameseMeaning] = useState('');
  const [partOfSpeech, setPartOfSpeech] = useState('noun');
  const [collocation, setCollocation] = useState('');
  const [usageExplanation, setUsageExplanation] = useState('');
  const [exampleSentence, setExampleSentence] = useState('');

  const filtered = items.filter((i) => (filter === 'all' ? true : i.status === filter));

  const counts = {
    all: items.length,
    saved: items.filter((i) => i.status === 'saved').length,
    learned: items.filter((i) => i.status === 'learned').length,
    needs_practice: items.filter((i) => i.status === 'needs_practice').length,
  };

  const handleAddSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!word.trim()) return;
    onAddCustomWord(
      {
        word: word.trim(),
        vietnameseMeaning: vietnameseMeaning.trim() || 'Self-added note',
        partOfSpeech: partOfSpeech.trim() || 'phrase',
        collocation: collocation.trim(),
        usageExplanation: usageExplanation.trim(),
        exampleSentence: exampleSentence.trim(),
      },
      'saved'
    );
    setWord('');
    setVietnameseMeaning('');
    setCollocation('');
    setUsageExplanation('');
    setExampleSentence('');
    setShowAddForm(false);
  };

  const handleExportCsv = () => {
    const csv = exportVocabularyAsCsv(items);
    triggerFileDownload('study-with-ai-vocabulary.csv', csv, 'text/csv;charset=utf-8');
  };

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
          {(
            [
              ['all', `All (${counts.all})`],
              ['saved', `Saved (${counts.saved})`],
              ['learned', `Learned (${counts.learned})`],
              ['needs_practice', `Practice (${counts.needs_practice})`],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`min-h-[36px] rounded-lg px-2.5 py-1 text-xs font-medium whitespace-nowrap transition-colors ${
                filter === key
                  ? 'bg-white text-slate-900 shadow-xs dark:bg-[#16242B] dark:text-slate-100'
                  : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => setViewMode(viewMode === 'cards' ? 'table' : 'cards')}
            aria-label="Toggle cards or table view"
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111C22] dark:text-slate-200"
          >
            {viewMode === 'cards' ? (
              <>
                <Table2 className="h-3.5 w-3.5" aria-hidden="true" />
                Table
              </>
            ) : (
              <>
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                Cards
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => setShowAddForm((prev) => !prev)}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl bg-cyan-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-cyan-800"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add Word
          </button>
          <button
            type="button"
            disabled={items.length === 0}
            onClick={handleExportCsv}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-[#111C22] dark:text-slate-200"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            CSV
          </button>
        </div>
      </div>

      {/* Practice Mode Selector */}
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-[#F6FAFA] px-3 py-2 text-xs dark:border-slate-800 dark:bg-slate-900/50">
        <span className="font-medium text-slate-700 dark:text-slate-300">
          Practice Task Mode:
        </span>
        <select
          aria-label="Select vocabulary practice task type"
          value={exerciseType}
          onChange={(e) =>
            setExerciseType(
              e.target.value as 'meaning' | 'collocation' | 'gap_fill' | 'sentence'
            )
          }
          className="min-h-[36px] rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs text-slate-800 dark:border-slate-700 dark:bg-[#111C22] dark:text-slate-200"
        >
          <option value="sentence">Independent Sentence Creation</option>
          <option value="meaning">Meaning Recognition</option>
          <option value="collocation">Collocation Practice</option>
          <option value="gap_fill">Gap Filling</option>
        </select>
      </div>

      {/* Add Custom Word Form */}
      {showAddForm && (
        <form
          onSubmit={handleAddSubmit}
          className="space-y-2.5 rounded-xl border border-cyan-200 bg-cyan-50/40 p-3.5 text-xs dark:border-cyan-900/60 dark:bg-cyan-950/20"
        >
          <div className="font-semibold text-slate-900 dark:text-slate-100">
            Add Personal Vocabulary Item
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <input
              type="text"
              required
              value={word}
              onChange={(e) => setWord(e.target.value)}
              placeholder="English word or phrase *"
              className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              value={vietnameseMeaning}
              onChange={(e) => setVietnameseMeaning(e.target.value)}
              placeholder="Vietnamese meaning"
              className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              value={partOfSpeech}
              onChange={(e) => setPartOfSpeech(e.target.value)}
              placeholder="Part of speech (e.g., verb, noun)"
              className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
            <input
              type="text"
              value={collocation}
              onChange={(e) => setCollocation(e.target.value)}
              placeholder="Common collocation"
              className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
            />
          </div>
          <input
            type="text"
            value={usageExplanation}
            onChange={(e) => setUsageExplanation(e.target.value)}
            placeholder="Simple usage note"
            className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          <input
            type="text"
            value={exampleSentence}
            onChange={(e) => setExampleSentence(e.target.value)}
            placeholder="Example sentence"
            className="min-h-[38px] w-full rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-slate-900 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
          />
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowAddForm(false)}
              className="min-h-[36px] rounded-lg border border-slate-200 bg-white px-3 py-1 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="min-h-[36px] rounded-lg bg-cyan-700 px-3 py-1 font-semibold text-white hover:bg-cyan-800"
            >
              Save to Bank
            </button>
          </div>
        </form>
      )}

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-300 p-6 text-center text-xs text-slate-500 dark:border-slate-700 dark:text-slate-400">
          {items.length === 0
            ? 'No vocabulary saved yet. Click "Vocabulary Help" in the Coaching Studio or add your own words above.'
            : 'No words match this filter.'}
        </div>
      ) : viewMode === 'table' ? (
        <div className="overflow-x-auto rounded-xl border border-slate-200 dark:border-slate-800">
          <table className="w-full min-w-[540px] border-collapse text-left text-xs">
            <thead className="bg-slate-50 text-slate-700 dark:bg-slate-900 dark:text-slate-300">
              <tr>
                <th className="border-b border-slate-200 px-3 py-2 font-semibold dark:border-slate-800">
                  Word &amp; POS
                </th>
                <th className="border-b border-slate-200 px-3 py-2 font-semibold dark:border-slate-800">
                  Vietnamese
                </th>
                <th className="border-b border-slate-200 px-3 py-2 font-semibold dark:border-slate-800">
                  Collocation &amp; Usage
                </th>
                <th className="border-b border-slate-200 px-3 py-2 font-semibold dark:border-slate-800">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 bg-white dark:divide-slate-800 dark:bg-[#111C22]">
              {filtered.map((item) => (
                <tr key={item.id}>
                  <td className="px-3 py-2.5 align-top">
                    <div className="font-semibold text-slate-900 dark:text-slate-100">
                      {item.word}
                    </div>
                    <div className="italic text-slate-500 dark:text-slate-400">
                      {item.partOfSpeech} · {item.status.replace('_', ' ')}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 align-top text-cyan-800 dark:text-cyan-300">
                    {item.vietnameseMeaning}
                  </td>
                  <td className="px-3 py-2.5 align-top text-slate-600 dark:text-slate-400">
                    {item.collocation && <div className="font-medium">{item.collocation}</div>}
                    {item.usageExplanation && <div>{item.usageExplanation}</div>}
                    {item.exampleSentence && (
                      <div className="mt-1 italic">“{item.exampleSentence}”</div>
                    )}
                  </td>
                  <td className="px-3 py-2.5 align-top">
                    <div className="flex flex-wrap gap-1">
                      <button
                        type="button"
                        disabled={isCoachLoading}
                        onClick={() => onPracticeWord(item, exerciseType)}
                        className="rounded-md bg-cyan-700 px-2 py-1 text-[11px] font-semibold text-white hover:bg-cyan-800 disabled:opacity-50"
                      >
                        Practice
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onUpdateStatus(
                            item.id,
                            item.status === 'learned' ? 'saved' : 'learned'
                          )
                        }
                        className="rounded-md border border-slate-200 px-2 py-1 text-[11px] text-emerald-700 dark:border-slate-700 dark:text-emerald-400"
                      >
                        {item.status === 'learned' ? 'Learned' : 'Mark Learned'}
                      </button>
                      <button
                        type="button"
                        onClick={() => onRemoveWord(item.id)}
                        aria-label={`Remove ${item.word}`}
                        className="rounded-md border border-slate-200 px-2 py-1 text-[11px] text-rose-600 dark:border-slate-700 dark:text-rose-400"
                      >
                        Remove
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((item) => (
            <div
              key={item.id}
              className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-800 dark:bg-[#111C22]"
            >
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                    {item.word}
                  </span>{' '}
                  <span className="italic text-slate-500 dark:text-slate-400">
                    ({item.partOfSpeech})
                  </span>
                  <div className="mt-0.5 font-medium text-cyan-800 dark:text-cyan-300">
                    {item.vietnameseMeaning}
                  </div>
                </div>
                <span
                  className={`font-mono-num text-[11px] font-semibold ${
                    item.status === 'learned'
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : item.status === 'needs_practice'
                      ? 'text-amber-700 dark:text-amber-300'
                      : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {item.status === 'learned'
                    ? 'Learned'
                    : item.status === 'needs_practice'
                    ? 'Need Practice'
                    : 'Saved'}{' '}
                  · {item.practicedCount}x practiced
                </span>
              </div>

              {item.collocation && (
                <div className="mt-2 text-slate-700 dark:text-slate-300">
                  <span className="font-semibold">Collocation:</span> {item.collocation}
                </div>
              )}
              {item.usageExplanation && (
                <div className="mt-1 text-slate-600 dark:text-slate-400">
                  {item.usageExplanation}
                </div>
              )}
              {item.exampleSentence && (
                <div className="mt-2 rounded-lg bg-slate-50 px-2.5 py-1.5 italic text-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
                  “{item.exampleSentence}”
                </div>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  disabled={isCoachLoading}
                  onClick={() => onPracticeWord(item, exerciseType)}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-cyan-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-cyan-800 disabled:opacity-50"
                >
                  <Dumbbell className="h-3.5 w-3.5" aria-hidden="true" />
                  Practice Word
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateStatus(item.id, 'learned')}
                  className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                    item.status === 'learned'
                      ? 'border-emerald-600 bg-emerald-50 text-emerald-800 dark:border-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-300'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Mark as Learned
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateStatus(item.id, 'needs_practice')}
                  className={`inline-flex min-h-[36px] items-center gap-1 rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                    item.status === 'needs_practice'
                      ? 'border-amber-600 bg-amber-50 text-amber-800 dark:border-amber-600 dark:bg-amber-950/50 dark:text-amber-300'
                      : 'border-slate-200 text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800'
                  }`}
                >
                  <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                  Need Practice
                </button>
                <button
                  type="button"
                  onClick={() => onRemoveWord(item.id)}
                  aria-label={`Remove ${item.word}`}
                  className="inline-flex min-h-[36px] items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] text-rose-600 hover:bg-rose-50 dark:border-slate-700 dark:text-rose-400 dark:hover:bg-rose-950/40"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
