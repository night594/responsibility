import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  CheckCircle2,
  Compass,
  HelpCircle,
  Lightbulb,
  Loader2,
  PenLine,
  RefreshCw,
  Send,
  Sparkles,
  BookOpen,
  Plus,
  X,
} from 'lucide-react';
import { IDEA_CATEGORIES, LEARNING_STAGES } from '../shared/systemPrompt.ts';
import type {
  ChatMessage,
  CoachRequestMode,
  IdeaCategoryKey,
  LearningStageId,
  VocabStatus,
  VocabularyItem,
} from '../shared/types.ts';
import { SafeMarkdown } from './SafeMarkdown.tsx';

interface SocraticChatProps {
  messages: ChatMessage[];
  currentStage: LearningStageId;
  isLoading: boolean;
  vocabularyBank: VocabularyItem[];
  onSendMessage: (message: string, mode: CoachRequestMode) => void;
  onRetryMessage: (messageId: string) => void;
  onSelectStage: (stage: LearningStageId) => void;
  onSaveVocabItem: (
    item: Omit<VocabularyItem, 'id' | 'status' | 'addedAt' | 'practicedCount'>,
    status?: VocabStatus
  ) => void;
  onAcceptSuggestedIdea: (category: IdeaCategoryKey, text: string) => void;
  onReadyToWrite: () => void;
}

export const SocraticChat: React.FC<SocraticChatProps> = ({
  messages,
  currentStage,
  isLoading,
  vocabularyBank,
  onSendMessage,
  onRetryMessage,
  onSelectStage,
  onSaveVocabItem,
  onAcceptSuggestedIdea,
  onReadyToWrite,
}) => {
  const [input, setInput] = useState('');
  const [dismissedIdeaKeys, setDismissedIdeaKeys] = useState<Record<string, boolean>>({});
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = scrollContainerRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [messages, isLoading]);

  const handleSubmit = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLoading) return;
    const trimmed = input.trim();
    if (!trimmed) return;
    setInput('');
    onSendMessage(trimmed, 'regular_coaching');
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSubmit();
    }
  };

  const quickActions: {
    id: string;
    label: string;
    viLabel: string;
    icon: React.ReactNode;
    onClick: () => void;
    disabled?: boolean;
  }[] = [
    {
      id: 'no-ideas',
      label: 'I have no ideas',
      viLabel: 'Mình bị bí ý tưởng',
      icon: <Lightbulb className="h-4 w-4 shrink-0" aria-hidden="true" />,
      onClick: () =>
        onSendMessage(
          'I have no ideas right now — Mình bị bí ý tưởng. Can you help me brainstorm gently?',
          'brainstorming'
        ),
    },
    {
      id: 'vocab-help',
      label: 'Vocabulary Help',
      viLabel: 'Gợi ý từ vựng',
      icon: <BookOpen className="h-4 w-4 shrink-0" aria-hidden="true" />,
      onClick: () =>
        onSendMessage(
          'Vocabulary Help — Gợi ý từ vựng B1-B2 useful for my topic without changing my current stage.',
          'vocabulary_assistance'
        ),
    },
    {
      id: 'explain-topic',
      label: 'Explain the Topic',
      viLabel: 'Giải thích đề bài',
      icon: <Compass className="h-4 w-4 shrink-0" aria-hidden="true" />,
      onClick: () =>
        onSendMessage(
          'Explain the Topic — Giải thích đề bài clearly and help me see possible directions.',
          'topic_exploration'
        ),
    },
    {
      id: 'give-hint',
      label: 'Give Me a Hint',
      viLabel: 'Cho mình gợi ý',
      icon: <HelpCircle className="h-4 w-4 shrink-0" aria-hidden="true" />,
      onClick: () =>
        onSendMessage(
          'Give Me a Hint — Cho mình gợi ý nhỏ cho bước hiện tại.',
          'regular_coaching'
        ),
    },
    {
      id: 'another-perspective',
      label: 'Explore Another Perspective',
      viLabel: 'Góc nhìn khác',
      icon: <Sparkles className="h-4 w-4 shrink-0" aria-hidden="true" />,
      onClick: () =>
        onSendMessage(
          'Explore Another Perspective — Cho mình xem một góc nhìn khác để suy nghĩ thêm.',
          'regular_coaching'
        ),
    },
    {
      id: 'prev-stage',
      label: 'Previous Stage',
      viLabel: 'Quay lại',
      icon: <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />,
      disabled: currentStage <= 1,
      onClick: () => {
        if (currentStage > 1) {
          const target = (currentStage - 1) as LearningStageId;
          onSelectStage(target);
          const stageObj = LEARNING_STAGES.find((s) => s.id === target);
          onSendMessage(
            `I want to return to Stage ${target} (${stageObj?.title}) — Quay lại bước trước để bổ sung thêm.`,
            'stage_guidance'
          );
        }
      },
    },
    {
      id: 'next-stage',
      label: 'Next Stage',
      viLabel: 'Bước tiếp theo',
      icon: <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />,
      disabled: currentStage >= 8,
      onClick: () => {
        if (currentStage < 8) {
          const target = (currentStage + 1) as LearningStageId;
          onSelectStage(target);
          const stageObj = LEARNING_STAGES.find((s) => s.id === target);
          onSendMessage(
            `I would like to move to Stage ${target} (${stageObj?.title}) — Bước tiếp theo. Can you guide me on what to do here?`,
            'stage_guidance'
          );
        }
      },
    },
    {
      id: 'ready-to-write',
      label: "I'm Ready to Write",
      viLabel: 'Mình đã sẵn sàng viết',
      icon: <PenLine className="h-4 w-4 shrink-0" aria-hidden="true" />,
      onClick: () => {
        onReadyToWrite();
        onSendMessage(
          "I'm Ready to Write — Mình đã sẵn sàng viết đoạn văn của riêng mình.",
          'stage_guidance'
        );
      },
    },
  ];

  const getExistingVocabStatus = (word: string): VocabStatus | null => {
    const found = vocabularyBank.find(
      (v) => v.word.toLowerCase() === word.trim().toLowerCase()
    );
    return found ? found.status : null;
  };

  return (
    <section
      aria-label="Live Socratic AI Coaching Studio"
      className="flex flex-col rounded-2xl border border-slate-200 bg-white shadow-xs dark:border-slate-800 dark:bg-[#111C22]"
    >
      {/* Studio header */}
      <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3 dark:border-slate-800">
        <div>
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Socratic Coach
          </h2>
          <p className="text-xs text-slate-600 dark:text-slate-400">
            You are the main writer · English &amp; Vietnamese supported
          </p>
        </div>
        <span className="font-mono-num text-xs text-cyan-800 dark:text-cyan-300">
          {messages.length} {messages.length === 1 ? 'message' : 'messages'}
        </span>
      </div>

      {/* Chat message list */}
      <div
        ref={scrollContainerRef}
        className="custom-scrollbar max-h-[520px] min-h-[300px] space-y-4 overflow-y-auto p-4 sm:min-h-[340px]"
      >
        {messages.map((msg) => {
          const isUser = msg.role === 'user';

          if (msg.error) {
            return (
              <div
                key={msg.id}
                className="rounded-2xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/40 dark:text-amber-100"
              >
                <p className="font-medium">{msg.content}</p>
                {msg.retryPayload && (
                  <button
                    type="button"
                    onClick={() => onRetryMessage(msg.id)}
                    disabled={isLoading}
                    className="mt-2.5 inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-amber-700 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-amber-800 disabled:opacity-50"
                  >
                    <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
                    Retry Request
                  </button>
                )}
              </div>
            );
          }

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
            >
              <div className="mb-1 flex items-center gap-2 text-[11px] text-slate-500 dark:text-slate-400">
                <span className="font-semibold text-slate-700 dark:text-slate-300">
                  {isUser ? 'You (Writer)' : 'Writing Coach'}
                </span>
                <span aria-hidden="true">·</span>
                <span className="font-mono-num">
                  {new Date(msg.timestamp).toLocaleTimeString([], {
                    hour: '2-digit',
                    minute: '2-digit',
                  })}
                </span>
              </div>

              <div
                className={`max-w-[94%] rounded-2xl px-4 py-3 sm:max-w-[88%] ${
                  isUser
                    ? 'bg-cyan-800 text-white dark:bg-cyan-900 dark:text-slate-50'
                    : 'border border-slate-200 bg-[#F6FAFA] text-slate-800 dark:border-slate-700/80 dark:bg-slate-900/70 dark:text-slate-200'
                }`}
              >
                {isUser ? (
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{msg.content}</p>
                ) : msg.structured ? (
                  <div className="space-y-3">
                    {/* Encouraging sentence */}
                    <p className="text-sm font-medium leading-relaxed text-emerald-800 dark:text-emerald-300">
                      {msg.structured.encouragingSentence}
                    </p>

                    {/* Explanatory support */}
                    {msg.structured.explanatorySupport && (
                      <SafeMarkdown content={msg.structured.explanatorySupport} />
                    )}

                    {/* Inline Vocabulary Cards */}
                    {msg.structured.vocabularyItems &&
                      msg.structured.vocabularyItems.length > 0 && (
                        <div className="space-y-2 pt-1">
                          <div className="text-xs font-semibold text-cyan-800 dark:text-cyan-300">
                            Suggested B1–B2 Vocabulary ({msg.structured.vocabularyItems.length})
                          </div>
                          <div className="grid gap-2 sm:grid-cols-2">
                            {msg.structured.vocabularyItems.map((item, idx) => {
                              const existingStatus = getExistingVocabStatus(item.word);
                              return (
                                <div
                                  key={`${msg.id}_v_${idx}`}
                                  className="rounded-xl border border-slate-200 bg-white p-3 text-xs dark:border-slate-700 dark:bg-[#111C22]"
                                >
                                  <div className="flex items-start justify-between gap-2">
                                    <div>
                                      <span className="font-semibold text-slate-900 dark:text-slate-100">
                                        {item.word}
                                      </span>{' '}
                                      <span className="italic text-slate-500 dark:text-slate-400">
                                        ({item.partOfSpeech})
                                      </span>
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() => onSaveVocabItem(item, 'saved')}
                                      className={`inline-flex min-h-[32px] items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold transition-colors ${
                                        existingStatus
                                          ? 'bg-emerald-50 text-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-300'
                                          : 'bg-cyan-50 text-cyan-800 hover:bg-cyan-100 dark:bg-cyan-950/60 dark:text-cyan-300 dark:hover:bg-cyan-900/70'
                                      }`}
                                    >
                                      {existingStatus ? (
                                        <>
                                          <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                                          Saved
                                        </>
                                      ) : (
                                        <>
                                          <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                                          Save Word
                                        </>
                                      )}
                                    </button>
                                  </div>
                                  <div className="mt-1 font-medium text-cyan-800 dark:text-cyan-300">
                                    {item.vietnameseMeaning}
                                  </div>
                                  {item.collocation && (
                                    <div className="mt-1 text-slate-600 dark:text-slate-400">
                                      <span className="font-medium">Collocation:</span>{' '}
                                      {item.collocation}
                                    </div>
                                  )}
                                  {item.usageExplanation && (
                                    <div className="mt-1 text-slate-600 dark:text-slate-400">
                                      {item.usageExplanation}
                                    </div>
                                  )}
                                  {item.exampleSentence && (
                                    <div className="mt-1.5 rounded-lg bg-slate-50 px-2.5 py-1.5 text-[11px] italic text-slate-700 dark:bg-slate-800/70 dark:text-slate-300">
                                      “{item.exampleSentence}”
                                    </div>
                                  )}
                                </div>
                              );
                            })}
                          </div>
                        </div>
                      )}

                    {/* Focused Socratic Question */}
                    <div className="rounded-xl border border-cyan-200 bg-cyan-50/70 px-3.5 py-2.5 text-sm font-semibold text-cyan-950 dark:border-cyan-800/70 dark:bg-cyan-950/40 dark:text-cyan-100">
                      {msg.structured.socraticQuestion}
                    </div>

                    {/* Student-approved Idea Suggestions */}
                    {msg.structured.suggestedIdeas &&
                      msg.structured.suggestedIdeas.length > 0 && (
                        <div className="space-y-1.5 pt-1">
                          {msg.structured.suggestedIdeas.map((idea, idx) => {
                            const key = `${msg.id}_idea_${idx}`;
                            if (dismissedIdeaKeys[key]) return null;
                            const catLabel =
                              IDEA_CATEGORIES.find((c) => c.key === idea.category)?.label ||
                              idea.category;
                            return (
                              <div
                                key={key}
                                className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-indigo-200/80 bg-indigo-50/45 px-3 py-2 text-xs dark:border-indigo-900/60 dark:bg-indigo-950/25"
                              >
                                <div className="min-w-0 flex-1">
                                  <span className="font-semibold text-indigo-900 dark:text-indigo-200">
                                    Idea detected ({catLabel}):{' '}
                                  </span>
                                  <span className="text-slate-700 dark:text-slate-300">
                                    “{idea.text}”
                                  </span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      onAcceptSuggestedIdea(idea.category, idea.text);
                                      setDismissedIdeaKeys((prev) => ({ ...prev, [key]: true }));
                                    }}
                                    className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-indigo-700 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-indigo-800"
                                  >
                                    <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                                    Add to Idea Board
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() =>
                                      setDismissedIdeaKeys((prev) => ({ ...prev, [key]: true }))
                                    }
                                    aria-label="Dismiss suggested idea"
                                    className="inline-flex min-h-[34px] min-w-[34px] items-center justify-center rounded-lg border border-slate-200 text-slate-500 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-400 dark:hover:bg-slate-800"
                                  >
                                    <X className="h-3.5 w-3.5" aria-hidden="true" />
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      )}

                    {/* Recommended stage transition (student remains in control) */}
                    {msg.structured.suggestedStage &&
                      msg.structured.suggestedStage !== currentStage && (
                        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-300/80 bg-amber-50/70 px-3 py-2 text-xs text-amber-950 dark:border-amber-700/70 dark:bg-amber-950/30 dark:text-amber-100">
                          <span>
                            Ready for{' '}
                            <strong>
                              Stage {msg.structured.suggestedStage}:{' '}
                              {
                                LEARNING_STAGES.find(
                                  (s) => s.id === msg.structured?.suggestedStage
                                )?.title
                              }
                            </strong>
                            ? You choose when to advance.
                          </span>
                          <button
                            type="button"
                            onClick={() => onSelectStage(msg.structured!.suggestedStage!)}
                            className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-amber-700 px-3 py-1 font-semibold text-white hover:bg-amber-800"
                          >
                            Switch to Stage {msg.structured.suggestedStage}
                          </button>
                        </div>
                      )}
                  </div>
                ) : (
                  <SafeMarkdown content={msg.content} />
                )}
              </div>
            </div>
          );
        })}

        {isLoading && (
          <div className="flex items-start gap-2.5">
            <div className="inline-flex items-center gap-2 rounded-2xl border border-slate-200 bg-[#F6FAFA] px-4 py-3 text-xs font-medium text-slate-600 dark:border-slate-700 dark:bg-slate-900/70 dark:text-slate-300">
              <Loader2 className="h-4 w-4 animate-spin text-cyan-700 dark:text-cyan-400" aria-hidden="true" />
              Your writing coach is thinking carefully...
            </div>
          </div>
        )}
      </div>

      {/* Quick Assistance Buttons */}
      <div className="border-t border-slate-200 bg-slate-50/70 px-4 py-3 dark:border-slate-800 dark:bg-slate-900/40">
        <div className="mb-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
          Quick Coaching Assistance
        </div>
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {quickActions.map((action) => {
            const tone =
              action.id === 'no-ideas' ||
              action.id === 'explain-topic' ||
              action.id === 'another-perspective'
                ? {
                    btn: 'border-indigo-200/80 bg-indigo-50/35 hover:border-indigo-400 hover:bg-indigo-50/75 dark:border-indigo-900/50 dark:bg-indigo-950/20 dark:hover:border-indigo-500/60 dark:hover:bg-indigo-950/40',
                    icon: 'text-indigo-700 dark:text-indigo-300',
                  }
                : action.id === 'prev-stage' ||
                  action.id === 'next-stage' ||
                  action.id === 'ready-to-write'
                ? {
                    btn: 'border-amber-200/80 bg-amber-50/35 hover:border-amber-400 hover:bg-amber-50/75 dark:border-amber-900/50 dark:bg-amber-950/20 dark:hover:border-amber-500/60 dark:hover:bg-amber-950/40',
                    icon: 'text-amber-700 dark:text-amber-300',
                  }
                : {
                    btn: 'border-cyan-200/80 bg-cyan-50/35 hover:border-cyan-500 hover:bg-cyan-50/75 dark:border-cyan-900/50 dark:bg-cyan-950/20 dark:hover:border-cyan-500/60 dark:hover:bg-cyan-950/40',
                    icon: 'text-cyan-700 dark:text-cyan-300',
                  };

            return (
              <button
                key={action.id}
                type="button"
                disabled={isLoading || action.disabled}
                onClick={action.onClick}
                className={`flex min-h-[44px] items-center gap-2 rounded-xl border px-3 py-2 text-left text-xs transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${tone.btn}`}
              >
                <span className={tone.icon}>{action.icon}</span>
                <span className="min-w-0 flex-1 truncate">
                  <span className="font-semibold text-slate-800 dark:text-slate-100">
                    {action.label}
                  </span>
                  <span className="text-slate-500 dark:text-slate-400">
                    {' '}
                    — {action.viLabel}
                  </span>
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Message input form */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-slate-200 p-3 sm:p-4 dark:border-slate-800"
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <label htmlFor="socratic-chat-input" className="sr-only">
            Write your message to the writing coach
          </label>
          <textarea
            id="socratic-chat-input"
            ref={textareaRef}
            rows={2}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            disabled={isLoading}
            placeholder="Share your topic, ideas, or ask in English or Vietnamese (Enter to send, Shift+Enter for new line)..."
            className="min-h-[56px] w-full flex-1 resize-y rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-cyan-700 focus:outline-none disabled:opacity-60 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-cyan-500"
          />
          <button
            type="submit"
            disabled={isLoading || !input.trim()}
            className="inline-flex min-h-[44px] w-full shrink-0 items-center justify-center gap-2 rounded-xl bg-cyan-700 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-cyan-800 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
          >
            <Send className="h-4 w-4" aria-hidden="true" />
            Send
          </button>
        </div>
      </form>
    </section>
  );
};
