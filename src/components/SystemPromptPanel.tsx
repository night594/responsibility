import React, { useState } from 'react';
import { Check, ChevronDown, ChevronUp, Copy, Download, ShieldCheck } from 'lucide-react';
import { AUTHORITATIVE_SYSTEM_PROMPT } from '../shared/systemPrompt.ts';
import { triggerFileDownload } from '../utils/storage.ts';

export const SystemPromptPanel: React.FC<{ defaultExpanded?: boolean }> = ({
  defaultExpanded = false,
}) => {
  const [expanded, setExpanded] = useState(defaultExpanded);
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(AUTHORITATIVE_SYSTEM_PROMPT);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleDownload = () => {
    triggerFileDownload(
      'socratic-writing-coach-system-prompt.txt',
      AUTHORITATIVE_SYSTEM_PROMPT,
      'text/plain;charset=utf-8'
    );
  };

  return (
    <div className="space-y-3">
      <div className="rounded-xl border border-cyan-200 bg-cyan-50/60 p-3.5 text-xs text-cyan-950 dark:border-cyan-900/60 dark:bg-cyan-950/30 dark:text-cyan-100">
        <div className="flex items-start gap-2">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-cyan-700 dark:text-cyan-400" aria-hidden="true" />
          <div>
            <strong>Authoritative Backend Instruction:</strong> This exact prompt is enforced on the server for every Gemini coaching turn and cannot be bypassed from the chat box.
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111C22] dark:text-slate-200"
        >
          {expanded ? (
            <>
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
              Collapse Prompt
            </>
          ) : (
            <>
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
              Expand Full Prompt
            </>
          )}
        </button>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111C22] dark:text-slate-200"
          >
            {copied ? (
              <>
                <Check className="h-4 w-4 text-emerald-600" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-4 w-4" aria-hidden="true" />
                Copy System Prompt
              </>
            )}
          </button>
          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-cyan-700 px-3 py-2 text-xs font-semibold text-white hover:bg-cyan-800"
          >
            <Download className="h-4 w-4" aria-hidden="true" />
            Download TXT
          </button>
        </div>
      </div>

      <div
        className={`custom-scrollbar overflow-y-auto rounded-xl border border-slate-200 bg-white p-4 font-mono text-xs leading-relaxed text-slate-700 dark:border-slate-800 dark:bg-slate-950 dark:text-slate-300 ${
          expanded ? 'max-h-[680px]' : 'max-h-[260px]'
        }`}
      >
        <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed">
          {AUTHORITATIVE_SYSTEM_PROMPT}
        </pre>
      </div>
    </div>
  );
};
