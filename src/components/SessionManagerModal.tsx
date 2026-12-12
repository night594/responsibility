import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  Download,
  FileText,
  FolderOpen,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import type { AppPersistedState, WritingSession } from '../shared/types.ts';
import {
  exportSessionAsMarkdown,
  exportSessionAsText,
  exportVocabularyAsCsv,
  normalizeImportedState,
  triggerFileDownload,
} from '../utils/storage.ts';

interface SessionManagerModalProps {
  isOpen: boolean;
  onClose: () => void;
  appState: AppPersistedState;
  activeSession: WritingSession;
  onSwitchSession: (sessionId: string) => void;
  onImportState: (nextState: AppPersistedState) => void;
  onDeleteAllHistory: () => void;
  highlightPulse?: boolean;
}

export const SessionManagerModal: React.FC<SessionManagerModalProps> = ({
  isOpen,
  onClose,
  appState,
  activeSession,
  onSwitchSession,
  onImportState,
  onDeleteAllHistory,
  highlightPulse = false,
}) => {
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmDeleteAll, setConfirmDeleteAll] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  if (!isOpen) return null;

  const handleExportJson = () => {
    triggerFileDownload(
      `study-with-ai-backup-${new Date().toISOString().slice(0, 10)}.json`,
      JSON.stringify(appState, null, 2),
      'application/json'
    );
  };

  const handleExportSessionMd = () => {
    const md = exportSessionAsMarkdown(activeSession);
    triggerFileDownload(
      `session-${activeSession.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-') || 'writing'}.md`,
      md,
      'text/markdown;charset=utf-8'
    );
  };

  const handleExportSessionTxt = () => {
    const txt = exportSessionAsText(activeSession);
    triggerFileDownload(
      `session-${activeSession.title.toLowerCase().replace(/[^a-z0-9]+/gi, '-') || 'writing'}.txt`,
      txt,
      'text/plain;charset=utf-8'
    );
  };

  const handleExportVocabCsv = () => {
    const csv = exportVocabularyAsCsv(appState.vocabularyBank);
    triggerFileDownload('study-with-ai-vocabulary.csv', csv, 'text/csv;charset=utf-8');
  };

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const normalized = normalizeImportedState(parsed);
      onImportState(normalized);
      onClose();
    } catch (err) {
      setImportError(
        err instanceof Error
          ? `Could not import file: ${err.message}`
          : 'Invalid JSON backup file.'
      );
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Sessions and Local Learning Data"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
    >
      <div
        className={`custom-scrollbar max-h-[90dvh] w-full max-w-2xl overflow-y-auto rounded-2xl border bg-white p-5 shadow-xl dark:bg-[#111C22] ${
          highlightPulse
            ? 'animate-flash-once border-cyan-500 ring-2 ring-cyan-500/60 dark:border-cyan-400'
            : 'border-slate-200 dark:border-slate-800'
        }`}
      >
        <div className="mb-4 flex items-start justify-between gap-3 border-b border-slate-200 pb-3 dark:border-slate-800">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Sessions &amp; Data
            </h2>
            <p className="mt-0.5 text-xs text-slate-600 dark:text-slate-400">
              Your sessions, drafts, and vocabulary are saved locally in your browser on this device. Export a JSON backup anytime to transfer devices.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sessions dialog"
            className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Previous & Current Sessions */}
        <div className="mb-5">
          <h3 className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
            Writing Sessions ({appState.sessions.length})
          </h3>
          <div className="space-y-2">
            {appState.sessions.map((sess) => {
              const isActive = sess.id === activeSession.id;
              return (
                <div
                  key={sess.id}
                  className={`flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-xs ${
                    isActive
                      ? 'border-cyan-700 bg-cyan-50/70 dark:border-cyan-500 dark:bg-cyan-950/40'
                      : 'border-slate-200 bg-slate-50/70 dark:border-slate-800 dark:bg-slate-900/40'
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    <div className="truncate font-semibold text-slate-900 dark:text-slate-100">
                      {sess.topic || sess.title}
                    </div>
                    <div className="font-mono-num mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      Stage {sess.currentStage}/8 · {sess.draftVersions.length} submitted drafts ·{' '}
                      {new Date(sess.updatedAt).toLocaleDateString()}
                    </div>
                  </div>
                  {isActive ? (
                    <span className="text-[11px] font-semibold text-cyan-800 dark:text-cyan-300">
                      Current Session
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        onSwitchSession(sess.id);
                        onClose();
                      }}
                      className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-cyan-700 px-3 py-1 text-[11px] font-semibold text-white hover:bg-cyan-800"
                    >
                      <FolderOpen className="h-3.5 w-3.5" aria-hidden="true" />
                      Continue
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Export & Import */}
        <div className="mb-5 space-y-2.5 border-t border-slate-200 pt-4 dark:border-slate-800">
          <div>
            <h3 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
              Xuất bản &amp; Sao lưu (Export &amp; Import)
            </h3>
            <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
              Bản xuất chỉ giữ phần trọng tâm: Chủ đề, Dàn ý đã lưu, Bài viết và Điểm sửa lỗi.
            </p>
          </div>
          <div className="grid gap-2 sm:grid-cols-2">
            <button
              type="button"
              onClick={handleExportJson}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-cyan-200/80 bg-cyan-50/45 px-3 py-2 text-xs font-semibold text-cyan-950 hover:bg-cyan-50 dark:border-cyan-900/50 dark:bg-cyan-950/25 dark:text-cyan-200"
            >
              <Download className="h-4 w-4 text-cyan-700 dark:text-cyan-400" aria-hidden="true" />
              Sao lưu toàn bộ (JSON)
            </button>

            <label className="inline-flex min-h-[44px] cursor-pointer items-center justify-center gap-2 rounded-xl border border-cyan-200/80 bg-cyan-50/45 px-3 py-2 text-xs font-semibold text-cyan-950 hover:bg-cyan-50 dark:border-cyan-900/50 dark:bg-cyan-950/25 dark:text-cyan-200">
              <Upload className="h-4 w-4 text-cyan-700 dark:text-cyan-400" aria-hidden="true" />
              Khôi phục sao lưu (JSON)
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                onChange={handleFileImport}
                className="sr-only"
              />
            </label>

            <button
              type="button"
              onClick={handleExportSessionMd}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/40 px-3 py-2 text-xs font-medium text-indigo-950 hover:bg-indigo-50 dark:border-indigo-900/50 dark:bg-indigo-950/20 dark:text-indigo-200"
            >
              <FileText className="h-4 w-4 text-indigo-700 dark:text-indigo-400" aria-hidden="true" />
              Xuất tóm tắt (.MD)
            </button>

            <button
              type="button"
              onClick={handleExportSessionTxt}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-amber-200/80 bg-amber-50/40 px-3 py-2 text-xs font-medium text-amber-950 hover:bg-amber-50 dark:border-amber-900/50 dark:bg-amber-950/20 dark:text-amber-200"
            >
              <FileText className="h-4 w-4 text-amber-700 dark:text-amber-400" aria-hidden="true" />
              Xuất bản đọc nhanh (.TXT)
            </button>

            <button
              type="button"
              disabled={appState.vocabularyBank.length === 0}
              onClick={handleExportVocabCsv}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 sm:col-span-2 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Tải danh sách Từ vựng (.CSV)
            </button>
          </div>
          {importError && (
            <p className="text-xs font-medium text-rose-600 dark:text-rose-400">
              {importError}
            </p>
          )}
        </div>

        {/* Delete All Learning History */}
        <div className="border-t border-slate-200 pt-4 dark:border-slate-800">
          {!confirmDeleteAll ? (
            <button
              type="button"
              onClick={() => setConfirmDeleteAll(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-rose-300 px-3.5 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 dark:border-rose-800 dark:text-rose-400 dark:hover:bg-rose-950/40"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Delete All Learning History
            </button>
          ) : (
            <div className="rounded-xl border border-rose-300 bg-rose-50 p-3 text-xs dark:border-rose-800 dark:bg-rose-950/40">
              <div className="flex items-center gap-2 font-semibold text-rose-800 dark:text-rose-200">
                <AlertTriangle className="h-4 w-4" aria-hidden="true" />
                Delete all saved sessions, drafts, and vocabulary from this browser?
              </div>
              <div className="mt-2.5 flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onDeleteAllHistory();
                    setConfirmDeleteAll(false);
                    onClose();
                  }}
                  className="min-h-[38px] rounded-lg bg-rose-700 px-3 py-1.5 font-semibold text-white hover:bg-rose-800"
                >
                  Confirm Delete All
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDeleteAll(false)}
                  className="min-h-[38px] rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-slate-700 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
