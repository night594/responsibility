import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Edit3,
  Eye,
  EyeOff,
  History,
  Loader2,
  Pause,
  Play,
  RefreshCw,
  RotateCcw,
  Send,
  Sparkles,
} from 'lucide-react';
import type { DraftVersion, ScoringScale } from '../shared/types.ts';
import { triggerFileDownload } from '../utils/storage.ts';
import { SafeMarkdown } from './SafeMarkdown.tsx';

interface WritingStudioProps {
  topic: string;
  draft: string;
  draftVersions: DraftVersion[];
  timerSecondsRemaining: number;
  independentMode: boolean;
  isSubmitting: boolean;
  evaluationError: string | null;
  onChangeDraft: (text: string) => void;
  onUpdateTimer: (seconds: number) => void;
  onToggleIndependentMode: () => void;
  onSubmitDraft: (isRevision: boolean, scoringScale: ScoringScale) => void;
  onRetryEvaluation: (scoringScale: ScoringScale) => void;
}

export function countDraftWords(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).length;
}

export function formatTimer(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export const WritingStudio: React.FC<WritingStudioProps> = ({
  topic,
  draft,
  draftVersions,
  timerSecondsRemaining,
  independentMode,
  isSubmitting,
  evaluationError,
  onChangeDraft,
  onUpdateTimer,
  onToggleIndependentMode,
  onSubmitDraft,
  onRetryEvaluation,
}) => {
  const [timerRunning, setTimerRunning] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedRewrite, setCopiedRewrite] = useState(false);
  const [showHistory, setShowHistory] = useState(false);
  const [scoringScale, setScoringScale] = useState<ScoringScale>('scale_10');
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const resultRef = useRef<HTMLDivElement | null>(null);

  const wordCount = countDraftWords(draft);
  const hasSubmittedBefore = draftVersions.length > 0;
  const latestSubmitted = draftVersions[draftVersions.length - 1];

  useEffect(() => {
    if (!timerRunning) return;
    const interval = setInterval(() => {
      onUpdateTimer(Math.max(0, timerSecondsRemaining - 1));
    }, 1000);
    return () => clearInterval(interval);
  }, [timerRunning, timerSecondsRemaining, onUpdateTimer]);

  useEffect(() => {
    if (timerRunning && timerSecondsRemaining <= 0) {
      setTimerRunning(false);
    }
  }, [timerRunning, timerSecondsRemaining]);

  const getWordStatus = () => {
    if (wordCount === 0) {
      return {
        label: 'Not started',
        tone: 'text-slate-600 dark:text-slate-400',
      };
    }
    if (wordCount < 120) {
      return {
        label: 'Below target (120–150)',
        tone: 'text-amber-700 dark:text-amber-300',
      };
    }
    if (wordCount <= 150) {
      return {
        label: 'Target achieved',
        tone: 'text-emerald-700 dark:text-emerald-400',
      };
    }
    return {
      label: 'Above target (120–150)',
      tone: 'text-amber-700 dark:text-amber-300',
    };
  };

  const wordStatus = getWordStatus();

  const handleCopyDraft = async () => {
    if (!draft.trim()) return;
    try {
      await navigator.clipboard.writeText(draft);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleCopyRewrite = async (text: string) => {
    if (!text.trim()) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedRewrite(true);
      setTimeout(() => setCopiedRewrite(false), 1800);
    } catch {
      // Clipboard fallback ignored
    }
  };

  const handleDownloadDraft = () => {
    const content = [
      `Socratic Chatbot — Independent Writing Draft`,
      `Topic: ${topic || 'Not specified'}`,
      `Word Count: ${wordCount} words`,
      `Saved: ${new Date().toLocaleString()}`,
      ``,
      draft,
    ].join('\n');
    triggerFileDownload('my-english-paragraph-draft.txt', content, 'text/plain;charset=utf-8');
  };

  const handleReviseFocus = () => {
    textareaRef.current?.focus();
    textareaRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  };

  const handleTriggerSubmit = (isRevision: boolean) => {
    onSubmitDraft(isRevision, scoringScale);
    setTimeout(() => {
      resultRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
    }, 100);
  };

  const evaluation = latestSubmitted?.examinerEvaluation;

  return (
    <section
      id="writing-studio"
      aria-label="Independent Writing Studio"
      className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs sm:p-5 dark:border-slate-800 dark:bg-[#111C22]"
    >
      {/* Header & Mode Toggle */}
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Independent Writing
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            Write a coherent 120–150 word paragraph independently, then submit for native examiner grading.
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleIndependentMode}
          className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
            independentMode
              ? 'border-cyan-700 bg-cyan-700 text-white hover:bg-cyan-800'
              : 'border-slate-200 bg-slate-50 text-slate-700 hover:border-cyan-700/50 dark:border-slate-700 dark:bg-slate-900/60 dark:text-slate-200'
          }`}
        >
          {independentMode ? (
            <>
              <Eye className="h-4 w-4" aria-hidden="true" />
              Leave Focus Mode (Show Coach)
            </>
          ) : (
            <>
              <EyeOff className="h-4 w-4" aria-hidden="true" />
              Independent Writing Mode
            </>
          )}
        </button>
      </div>

      {/* Metrics, Scale Selector & Timer Bar */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 bg-[#F6FAFA] px-3.5 py-2.5 dark:border-slate-800 dark:bg-slate-900/60">
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div>
            <span className="text-slate-500 dark:text-slate-400">Words: </span>
            <span className="font-mono-num text-sm font-semibold text-slate-900 dark:text-slate-100">
              {wordCount}
            </span>
          </div>
          <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
            |
          </span>
          <span className={`font-medium ${wordStatus.tone}`}>{wordStatus.label}</span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span
            aria-label="15-minute writing timer"
            className="font-mono-num rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-sm font-semibold text-slate-900 dark:border-slate-700 dark:bg-[#111C22] dark:text-slate-100"
          >
            {formatTimer(timerSecondsRemaining)}
          </span>
          <button
            type="button"
            onClick={() => setTimerRunning((prev) => !prev)}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111C22] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            {timerRunning ? (
              <>
                <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                Pause
              </>
            ) : (
              <>
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                Start
              </>
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setTimerRunning(false);
              onUpdateTimer(15 * 60);
            }}
            className="inline-flex min-h-[38px] items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-[#111C22] dark:text-slate-200 dark:hover:bg-slate-800"
          >
            <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
            Reset
          </button>
        </div>
      </div>

      {/* Main Editor */}
      <label htmlFor="independent-draft-editor" className="sr-only">
        Write your 120 to 150 word English paragraph
      </label>
      <textarea
        id="independent-draft-editor"
        ref={textareaRef}
        rows={8}
        value={draft}
        onChange={(e) => onChangeDraft(e.target.value)}
        placeholder="Write your English paragraph here in your own words, choose a scoring scale below, and click Submit Draft to receive detailed grading, corrections, paraphrasing upgrades, and an improved rewrite..."
        className="w-full resize-y rounded-xl border border-slate-300 bg-white p-4 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-cyan-700 focus:outline-none sm:text-[15px] dark:border-slate-700 dark:bg-slate-900/80 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500"
      />

      {/* Scoring Scale Selector */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200/80 bg-amber-50/45 px-3.5 py-2.5 text-xs dark:border-amber-900/50 dark:bg-amber-950/20">
        <label
          htmlFor="scoring-scale-select"
          className="font-semibold text-amber-950 dark:text-amber-200"
        >
          Thang điểm chấm bài khi Submit:
        </label>
        <select
          id="scoring-scale-select"
          value={scoringScale}
          onChange={(e) => setScoringScale(e.target.value as ScoringScale)}
          disabled={isSubmitting}
          className="min-h-[38px] rounded-lg border border-amber-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-900 focus:border-cyan-700 focus:outline-none dark:border-slate-700 dark:bg-[#111C22] dark:text-slate-100"
        >
          <option value="scale_10">Thang điểm 10 (0 – 10)</option>
          <option value="ielts_band">IELTS Band Score (0.0 – 9.0)</option>
          <option value="cefr_level">Trình độ CEFR (A1 – C2)</option>
        </select>
      </div>

      {/* Action Controls */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isSubmitting || !draft.trim()}
            onClick={() => handleTriggerSubmit(false)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-cyan-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isSubmitting ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            <span>Submit Draft</span>
          </button>

          {hasSubmittedBefore && (
            <>
              <button
                type="button"
                onClick={handleReviseFocus}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
              >
                <Edit3 className="h-4 w-4" aria-hidden="true" />
                Revise Draft
              </button>
              <button
                type="button"
                disabled={isSubmitting || !draft.trim()}
                onClick={() => handleTriggerSubmit(true)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                Resubmit Draft
              </button>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={!draft.trim()}
            onClick={handleCopyDraft}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copy My Draft
              </>
            )}
          </button>
          <button
            type="button"
            disabled={!draft.trim()}
            onClick={handleDownloadDraft}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download My Draft
          </button>
          {hasSubmittedBefore && (
            <button
              type="button"
              onClick={() => setShowHistory((prev) => !prev)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-cyan-800 hover:bg-cyan-50/50 dark:border-slate-700 dark:bg-slate-900 dark:text-cyan-300 dark:hover:bg-slate-800"
            >
              <History className="h-4 w-4" aria-hidden="true" />
              Revisions ({draftVersions.length})
            </button>
          )}
        </div>
      </div>

      {/* Examiner Evaluation Loading, Error, and 5-Part Output */}
      <div ref={resultRef}>
        {isSubmitting && (
          <div className="mt-4 flex items-center gap-3 rounded-2xl border border-cyan-200 bg-cyan-50/70 p-4 text-xs font-medium text-cyan-950 dark:border-cyan-900/60 dark:bg-cyan-950/30 dark:text-cyan-100">
            <Loader2 className="h-4 w-4 animate-spin text-cyan-700 dark:text-cyan-400" aria-hidden="true" />
            <span>Giám khảo đang chấm điểm và nhận xét chi tiết bài viết của bạn...</span>
          </div>
        )}

        {evaluationError && !isSubmitting && (
          <div className="mt-4 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-xs text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-100">
            <div className="flex items-start gap-2">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" aria-hidden="true" />
              <div className="flex-1">
                <p className="font-semibold">{evaluationError}</p>
                <button
                  type="button"
                  onClick={() => onRetryEvaluation(scoringScale)}
                  className="mt-2.5 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-amber-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-amber-800"
                >
                  <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                  Thử chấm lại
                </button>
              </div>
            </div>
          </div>
        )}

        {evaluation && !isSubmitting && (
          <div className="mt-5 space-y-4 rounded-2xl border border-cyan-200 bg-[#F6FAFA] p-4 sm:p-5 dark:border-cyan-900/70 dark:bg-slate-900/60">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 pb-3 dark:border-slate-800">
              <div className="flex items-center gap-2">
                <Award className="h-5 w-5 text-cyan-700 dark:text-cyan-300" aria-hidden="true" />
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-slate-100">
                  Nhận xét từ Giám khảo · Draft v{latestSubmitted.versionNumber}
                </h3>
              </div>
              <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                {latestSubmitted.wordCount} words
              </span>
            </div>

            {/* 1. Chấm điểm tổng quan */}
            <div className="rounded-xl border border-cyan-200/80 bg-cyan-50/45 p-4 dark:border-cyan-900/60 dark:bg-cyan-950/25">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display text-sm font-semibold text-cyan-950 dark:text-cyan-200">
                  1. Chấm điểm tổng quan
                </h4>
                <div className="flex items-baseline gap-2">
                  <span className="text-xs text-slate-600 dark:text-slate-400">
                    {evaluation.overallScore.scaleLabel}:
                  </span>
                  <span className="font-mono-num text-xl font-bold text-cyan-700 dark:text-cyan-300">
                    {evaluation.overallScore.scoreValue}
                  </span>
                </div>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                {evaluation.overallScore.taskCompletionComment}
              </p>
            </div>

            {/* 2. Điểm làm tốt */}
            <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/35 p-4 dark:border-emerald-900/50 dark:bg-emerald-950/20">
              <h4 className="font-display mb-2 flex items-center gap-1.5 text-sm font-semibold text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                2. Điểm làm tốt
              </h4>
              {evaluation.strengths.length > 0 ? (
                <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-slate-700 dark:text-slate-300">
                  {evaluation.strengths.map((item, idx) => (
                    <li key={idx}>{item}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Bài viết đã truyền đạt được ý tưởng chính.
                </p>
              )}
            </div>

            {/* 3. Lỗi sai & Cách sửa chi tiết */}
            <div className="rounded-xl border border-amber-200/80 bg-amber-50/35 p-4 dark:border-amber-900/50 dark:bg-amber-950/20">
              <h4 className="font-display mb-2.5 text-sm font-semibold text-amber-900 dark:text-amber-200">
                3. Lỗi sai &amp; Cách sửa chi tiết
              </h4>
              {evaluation.errorCorrections.length > 0 ? (
                <div className="space-y-2.5">
                  {evaluation.errorCorrections.map((err, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-amber-200/70 bg-white p-3 text-xs dark:border-slate-800 dark:bg-[#111C22]"
                    >
                      <div className="flex flex-wrap items-center gap-1.5 leading-relaxed">
                        <span className="font-medium text-rose-700 line-through dark:text-rose-400">
                          {err.originalSentence}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                          {err.correctedSentence}
                        </span>
                      </div>
                      <p className="mt-1.5 text-slate-600 dark:text-slate-400">
                        <strong className="text-slate-700 dark:text-slate-300">Giải thích:</strong>{' '}
                        {err.explanation}
                      </p>
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-emerald-700 dark:text-emerald-400">
                  Không phát hiện lỗi ngữ pháp hoặc chính tả nghiêm trọng nào.
                </p>
              )}
            </div>

            {/* 4. Gợi ý nâng cấp (Paraphrasing) */}
            <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/35 p-4 dark:border-indigo-900/50 dark:bg-indigo-950/20">
              <h4 className="font-display mb-2.5 flex items-center gap-1.5 text-sm font-semibold text-indigo-800 dark:text-indigo-300">
                <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />
                4. Gợi ý nâng cấp (Paraphrasing)
              </h4>
              {evaluation.upgrades.length > 0 ? (
                <div className="space-y-2">
                  {evaluation.upgrades.map((up, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl border border-indigo-200/70 bg-white p-3 text-xs dark:border-slate-800 dark:bg-[#111C22]"
                    >
                      <div className="flex flex-wrap items-center gap-1.5 leading-relaxed">
                        <span className="text-slate-600 dark:text-slate-400">
                          {up.original}
                        </span>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
                        <span className="font-semibold text-indigo-800 dark:text-indigo-300">
                          {up.upgraded}
                        </span>
                      </div>
                      {up.note && (
                        <p className="mt-1 text-slate-600 dark:text-slate-400">
                          {up.note}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  Diễn đạt hiện tại đã rõ ràng và tự nhiên.
                </p>
              )}
            </div>

            {/* 5. Viết lại bài hoàn chỉnh */}
            <div className="rounded-xl border border-cyan-200 bg-white p-4 dark:border-cyan-900/60 dark:bg-[#111C22]">
              <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                <h4 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                  5. Viết lại bài hoàn chỉnh
                </h4>
                <button
                  type="button"
                  onClick={() => handleCopyRewrite(evaluation.rewrittenVersion)}
                  className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
                >
                  {copiedRewrite ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      Copy bài viết lại
                    </>
                  )}
                </button>
              </div>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800 dark:text-slate-200">
                {evaluation.rewrittenVersion}
              </p>
            </div>
          </div>
        )}

        {/* Legacy/Optional Socratic Diagnostic Feedback Summary if present */}
        {latestSubmitted?.feedback && latestSubmitted.feedbackMarkdown && (
          <div className="mt-4 rounded-xl border border-slate-200 bg-[#F6FAFA] p-4 dark:border-slate-800 dark:bg-slate-900/60">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
                Socratic Diagnostic Notes · Draft v{latestSubmitted.versionNumber}
              </h3>
              <span className="font-mono-num text-xs text-slate-500 dark:text-slate-400">
                {latestSubmitted.wordCount} words
              </span>
            </div>
            <SafeMarkdown content={latestSubmitted.feedbackMarkdown} />
          </div>
        )}
      </div>

      {showHistory && draftVersions.length > 0 && (
        <div className="mt-4 space-y-3 border-t border-slate-200 pt-4 dark:border-slate-800">
          <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-slate-100">
            Submitted Draft &amp; Revision Archive
          </h3>
          {[...draftVersions].reverse().map((ver) => (
            <div
              key={ver.id}
              className="rounded-xl border border-slate-200 bg-slate-50/70 p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/40"
            >
              <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-slate-800 dark:text-slate-200">
                  Draft Version {ver.versionNumber}
                  {ver.examinerEvaluation?.overallScore?.scoreValue
                    ? ` · ${ver.examinerEvaluation.overallScore.scoreValue}`
                    : ''}
                </span>
                <span className="font-mono-num text-slate-500 dark:text-slate-400">
                  {ver.wordCount} words · {new Date(ver.submittedAt).toLocaleString()}
                </span>
              </div>
              <p className="whitespace-pre-wrap leading-relaxed text-slate-700 dark:text-slate-300">
                {ver.text}
              </p>
              <button
                type="button"
                onClick={() => onChangeDraft(ver.text)}
                className="mt-2 inline-flex min-h-[34px] items-center rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-cyan-800 hover:bg-cyan-50 dark:border-slate-700 dark:bg-[#111C22] dark:text-cyan-300"
              >
                Load into Editor
              </button>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};
