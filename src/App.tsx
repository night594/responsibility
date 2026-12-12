import React, { useEffect, useMemo, useState } from 'react';
import {
  BookOpen,
  Compass,
  FolderArchive,
  HelpCircle,
  Layers,
  MessageSquare,
  Moon,
  PenLine,
  PlusCircle,
  Sparkles,
  Sun,
  X,
} from 'lucide-react';
import { IdeaBoard } from './components/IdeaBoard.tsx';
import { OnboardingModal } from './components/OnboardingModal.tsx';
import { PedagogicalGuide } from './components/PedagogicalGuide.tsx';
import { ProgressTracker } from './components/ProgressTracker.tsx';
import { SessionManagerModal } from './components/SessionManagerModal.tsx';
import { SocraticChat } from './components/SocraticChat.tsx';
import { StageTracker } from './components/StageTracker.tsx';
import { SystemPromptPanel } from './components/SystemPromptPanel.tsx';
import { VocabularyBank } from './components/VocabularyBank.tsx';
import { countDraftWords, WritingStudio } from './components/WritingStudio.tsx';
import { BASIC_OVERUSED_WORDS, LEARNING_STAGES } from './shared/systemPrompt.ts';
import type {
  AppPersistedState,
  ChatMessage,
  CoachRequestMode,
  CoachStructuredResponse,
  DraftVersion,
  ExaminerEvaluation,
  IdeaCategoryKey,
  LearningStageId,
  ScoringScale,
  VocabStatus,
  VocabularyItem,
  WritingSession,
} from './shared/types.ts';
import {
  createId,
  createInitialAppState,
  createNewSession,
  loadAppState,
  saveAppState,
} from './utils/storage.ts';

type PrimaryView = 'studio' | 'vocabulary' | 'progress' | 'prompt' | 'guide';
type RightPanelTab = 'learning' | 'vocabulary' | 'ideas' | 'progress' | 'prompt' | 'guide';
type MobileTab = 'coach' | 'write' | 'ideas' | 'vocab' | 'more';

const ONBOARDING_STORAGE_KEY = 'mindspark_onboarding_seen_v2';

export default function App() {
  const [appState, setAppState] = useState<AppPersistedState>(() => loadAppState());
  const [primaryView, setPrimaryView] = useState<PrimaryView>('studio');
  const [rightTab, setRightTab] = useState<RightPanelTab>('learning');
  const [mobileTab, setMobileTab] = useState<MobileTab>('coach');
  const [independentMode, setIndependentMode] = useState(false);
  const [isCoachLoading, setIsCoachLoading] = useState(false);
  const [isEvaluatingDraft, setIsEvaluatingDraft] = useState(false);
  const [evaluationError, setEvaluationError] = useState<string | null>(null);
  const [lastEvaluationAttempt, setLastEvaluationAttempt] = useState<{
    isRevision: boolean;
    scoringScale: ScoringScale;
  } | null>(null);
  const [showNewSessionConfirm, setShowNewSessionConfirm] = useState(false);
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [showOnboarding, setShowOnboarding] = useState<boolean>(() => {
    if (typeof window === 'undefined' || !window.localStorage) return true;
    return window.localStorage.getItem(ONBOARDING_STORAGE_KEY) !== 'true';
  });
  const [lastSuggestedStage, setLastSuggestedStage] = useState<LearningStageId | null>(null);
  const [flashTarget, setFlashTarget] = useState<
    'quick-guide' | 'pedagogical-guide' | 'sessions-btn' | null
  >(null);

  const triggerFlash = (
    target: 'quick-guide' | 'pedagogical-guide' | 'sessions-btn'
  ) => {
    setFlashTarget(null);
    requestAnimationFrame(() => {
      setFlashTarget(target);
    });
  };

  useEffect(() => {
    if (!flashTarget) return;
    const timer = setTimeout(() => setFlashTarget(null), 1300);
    return () => clearTimeout(timer);
  }, [flashTarget]);

  const handleCloseOnboarding = () => {
    setShowOnboarding(false);
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(ONBOARDING_STORAGE_KEY, 'true');
    }
  };

  const activeSession: WritingSession = useMemo(() => {
    return (
      appState.sessions.find((s) => s.id === appState.activeSessionId) ||
      appState.sessions[0]
    );
  }, [appState.sessions, appState.activeSessionId]);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (appState.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [appState.theme]);

  // Persist to LocalStorage whenever state changes
  useEffect(() => {
    saveAppState(appState);
  }, [appState]);

  const updateActiveSession = (updater: (session: WritingSession) => WritingSession) => {
    setAppState((prev) => ({
      ...prev,
      sessions: prev.sessions.map((s) =>
        s.id === activeSession.id
          ? { ...updater(s), updatedAt: new Date().toISOString() }
          : s
      ),
    }));
  };

  const toggleTheme = () => {
    setAppState((prev) => ({
      ...prev,
      theme: prev.theme === 'light' ? 'dark' : 'light',
    }));
  };

  const handleSelectStage = (stage: LearningStageId) => {
    setLastSuggestedStage(null);
    updateActiveSession((s) => ({ ...s, currentStage: stage }));
  };

  const handleUpdateTopic = (nextTopic: string) => {
    updateActiveSession((s) => ({
      ...s,
      topic: nextTopic,
      title: nextTopic.trim() ? nextTopic.trim() : 'Untitled Writing Session',
    }));
  };

  const handleAddIdea = (category: IdeaCategoryKey, text: string) => {
    const item = { id: createId('idea'), text, createdAt: new Date().toISOString() };
    updateActiveSession((s) => {
      const nextBoard = {
        ...s.ideaBoard,
        [category]: [...(s.ideaBoard[category] || []), item],
      };
      const nextTopic =
        category === 'topic' && !s.topic.trim() ? text : s.topic;
      return {
        ...s,
        topic: nextTopic,
        title: nextTopic.trim() ? nextTopic.trim() : s.title,
        ideaBoard: nextBoard,
      };
    });
  };

  const handleEditIdea = (category: IdeaCategoryKey, id: string, text: string) => {
    updateActiveSession((s) => ({
      ...s,
      ideaBoard: {
        ...s.ideaBoard,
        [category]: (s.ideaBoard[category] || []).map((item) =>
          item.id === id ? { ...item, text } : item
        ),
      },
    }));
  };

  const handleDeleteIdea = (category: IdeaCategoryKey, id: string) => {
    updateActiveSession((s) => ({
      ...s,
      ideaBoard: {
        ...s.ideaBoard,
        [category]: (s.ideaBoard[category] || []).filter((item) => item.id !== id),
      },
    }));
  };

  const handleMoveIdea = (
    category: IdeaCategoryKey,
    id: string,
    direction: 'up' | 'down'
  ) => {
    updateActiveSession((s) => {
      const arr = [...(s.ideaBoard[category] || [])];
      const idx = arr.findIndex((item) => item.id === id);
      if (idx === -1) return s;
      const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
      if (targetIdx < 0 || targetIdx >= arr.length) return s;
      const [moved] = arr.splice(idx, 1);
      arr.splice(targetIdx, 0, moved);
      return {
        ...s,
        ideaBoard: {
          ...s.ideaBoard,
          [category]: arr,
        },
      };
    });
  };

  const handleSaveVocabItem = (
    item: Omit<VocabularyItem, 'id' | 'status' | 'addedAt' | 'practicedCount'>,
    status: VocabStatus = 'saved'
  ) => {
    setAppState((prev) => {
      const existing = prev.vocabularyBank.find(
        (v) => v.word.toLowerCase() === item.word.trim().toLowerCase()
      );
      if (existing) {
        return {
          ...prev,
          vocabularyBank: prev.vocabularyBank.map((v) =>
            v.id === existing.id ? { ...v, status } : v
          ),
        };
      }
      const nextItem: VocabularyItem = {
        ...item,
        id: createId('vocab'),
        status,
        topic: activeSession.topic || undefined,
        addedAt: new Date().toISOString(),
        practicedCount: 0,
      };
      const nextCollocations =
        item.collocation &&
        !prev.learningRecords.collocationsToPractice.includes(item.collocation)
          ? [...prev.learningRecords.collocationsToPractice, item.collocation]
          : prev.learningRecords.collocationsToPractice;

      return {
        ...prev,
        vocabularyBank: [nextItem, ...prev.vocabularyBank],
        learningRecords: {
          ...prev.learningRecords,
          collocationsToPractice: nextCollocations,
        },
      };
    });
  };

  const handleUpdateVocabStatus = (id: string, status: VocabStatus) => {
    setAppState((prev) => ({
      ...prev,
      vocabularyBank: prev.vocabularyBank.map((v) =>
        v.id === id ? { ...v, status } : v
      ),
    }));
  };

  const handleRemoveVocab = (id: string) => {
    setAppState((prev) => ({
      ...prev,
      vocabularyBank: prev.vocabularyBank.filter((v) => v.id !== id),
    }));
  };

  const recordLearningEvidence = (
    studentText: string,
    structured: CoachStructuredResponse,
    mode: CoachRequestMode,
    draftText?: string
  ) => {
    setAppState((prev) => {
      const records = { ...prev.learningRecords };
      const nextBasicCounts = { ...records.repeatedBasicWords };
      const combinedLower = `${studentText} ${draftText || ''}`.toLowerCase();

      for (const word of BASIC_OVERUSED_WORDS) {
        const matches = combinedLower.match(new RegExp(`\\b${word}\\b`, 'g'));
        if (matches && matches.length > 0) {
          nextBasicCounts[word] = (nextBasicCounts[word] || 0) + matches.length;
        }
      }

      const nextSkills = { ...records.skillsEvidence };
      for (const skill of structured.observedEvidence?.skillsObserved || []) {
        const list = nextSkills[skill] ? [...nextSkills[skill]] : [];
        const note =
          structured.observedEvidence.strengths[0] ||
          `Observed during Stage ${activeSession.currentStage}`;
        if (!list.includes(note)) list.push(note);
        nextSkills[skill] = list.slice(-5);
      }

      const nextDifficulties = [...records.recurringDifficulties];
      for (const struggle of structured.observedEvidence?.struggles || []) {
        if (struggle && !nextDifficulties.includes(struggle)) {
          nextDifficulties.push(struggle);
        }
      }

      const nextStrengths = [...records.observedStrengths];
      for (const str of structured.observedEvidence?.strengths || []) {
        if (str && !nextStrengths.includes(str)) {
          nextStrengths.push(str);
        }
      }

      // Check reused saved vocabulary in draft
      let updatedVocab = prev.vocabularyBank;
      const nextReused = [...records.reusedVocabulary];
      if (draftText && draftText.trim()) {
        const draftLower = draftText.toLowerCase();
        updatedVocab = prev.vocabularyBank.map((v) => {
          const used = draftLower.includes(v.word.toLowerCase());
          if (used && !nextReused.includes(v.word)) {
            nextReused.push(v.word);
          }
          return used ? { ...v, reusedInDraft: true } : v;
        });
      }

      return {
        ...prev,
        vocabularyBank: updatedVocab,
        learningRecords: {
          ...records,
          repeatedBasicWords: nextBasicCounts,
          skillsEvidence: nextSkills,
          recurringDifficulties: nextDifficulties.slice(-15),
          observedStrengths: nextStrengths.slice(-15),
          reusedVocabulary: nextReused,
          completedVocabPractices:
            mode === 'vocabulary_practice'
              ? records.completedVocabPractices + 1
              : records.completedVocabPractices,
        },
      };
    });
  };

  const dispatchCoachRequest = async (
    messageText: string,
    mode: CoachRequestMode,
    options?: {
      appendUserMessage?: boolean;
      replaceErrorMessageId?: string;
      stageOverride?: LearningStageId;
      practiceWord?: VocabularyItem | null;
      isRevision?: boolean;
    }
  ) => {
    if (isCoachLoading) return;
    setIsCoachLoading(true);

    const appendUser = options?.appendUserMessage !== false;
    const userMsg: ChatMessage | null = appendUser
      ? {
          id: createId('msg'),
          role: 'user',
          content: messageText,
          timestamp: new Date().toISOString(),
          mode,
        }
      : null;

    // Infer topic on Stage 1 if topic is not set yet and student sends a regular message
    const inferredTopic =
      !activeSession.topic.trim() &&
      mode === 'regular_coaching' &&
      activeSession.currentStage === 1 &&
      messageText.trim().length >= 3 &&
      messageText.trim().length <= 160
        ? messageText.trim()
        : activeSession.topic;

    const historyForApi = activeSession.messages
      .filter((m) => !m.error)
      .map((m) => ({ role: m.role, content: m.content }));

    if (options?.replaceErrorMessageId) {
      updateActiveSession((s) => ({
        ...s,
        messages: s.messages.filter((m) => m.id !== options.replaceErrorMessageId),
      }));
    } else if (userMsg) {
      updateActiveSession((s) => ({
        ...s,
        topic: inferredTopic,
        title: inferredTopic || s.title,
        currentStage: options?.stageOverride || s.currentStage,
        messages: [...s.messages, userMsg],
      }));
    }

    const previousDraft =
      options?.isRevision && activeSession.draftVersions.length > 0
        ? activeSession.draftVersions[activeSession.draftVersions.length - 1].text
        : undefined;

    try {
      const res = await fetch('/api/coach/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          mode,
          message: messageText,
          history: historyForApi,
          currentStage: options?.stageOverride || activeSession.currentStage,
          topic: inferredTopic,
          ideaBoard: activeSession.ideaBoard,
          vocabularyBank: appState.vocabularyBank,
          draft: activeSession.currentDraft,
          previousDraft,
          learningRecords: appState.learningRecords,
          practiceWord: options?.practiceWord || null,
        }),
      });

      const payload = (await res.json().catch(() => null)) as
        | { ok?: boolean; data?: CoachStructuredResponse; message?: string }
        | null;

      if (!res.ok || !payload?.ok || !payload.data) {
        throw new Error(
          payload?.message ||
            'Unable to get a response from the AI writing coach. Please try again.'
        );
      }

      const structured = payload.data;
      const formattedText = [
        structured.encouragingSentence,
        structured.explanatorySupport,
        structured.socraticQuestion,
      ]
        .filter(Boolean)
        .join('\n\n');

      const assistantMsg: ChatMessage = {
        id: createId('msg'),
        role: 'assistant',
        content: formattedText,
        timestamp: new Date().toISOString(),
        mode,
        structured,
      };

      // Never change stage during vocabulary assistance/practice
      if (
        mode !== 'vocabulary_assistance' &&
        mode !== 'vocabulary_practice' &&
        structured.suggestedStage
      ) {
        setLastSuggestedStage(structured.suggestedStage);
      } else {
        setLastSuggestedStage(null);
      }

      updateActiveSession((s) => {
        let nextDraftVersions = s.draftVersions;
        if (mode === 'draft_feedback' || mode === 'revision_feedback') {
          const versionNumber = s.draftVersions.length + 1;
          const draftVersion: DraftVersion = {
            id: createId('draft'),
            versionNumber,
            text: s.currentDraft,
            wordCount: countDraftWords(s.currentDraft),
            submittedAt: new Date().toISOString(),
            feedback: structured.feedbackDetails || null,
            feedbackMarkdown: structured.explanatorySupport,
          };
          nextDraftVersions = [...s.draftVersions, draftVersion];
        }

        return {
          ...s,
          messages: [...s.messages, assistantMsg],
          draftVersions: nextDraftVersions,
          completed:
            mode === 'draft_feedback' || mode === 'revision_feedback'
              ? true
              : s.completed,
        };
      });

      if (mode === 'draft_feedback' || mode === 'revision_feedback') {
        setAppState((prev) => ({
          ...prev,
          learningRecords: {
            ...prev.learningRecords,
            completedSessionsCount: activeSession.completed
              ? prev.learningRecords.completedSessionsCount
              : prev.learningRecords.completedSessionsCount + 1,
            totalDraftsSubmitted:
              mode === 'draft_feedback'
                ? prev.learningRecords.totalDraftsSubmitted + 1
                : prev.learningRecords.totalDraftsSubmitted,
            totalRevisionsSubmitted:
              mode === 'revision_feedback'
                ? prev.learningRecords.totalRevisionsSubmitted + 1
                : prev.learningRecords.totalRevisionsSubmitted,
          },
        }));
      }

      if (options?.practiceWord) {
        setAppState((prev) => ({
          ...prev,
          vocabularyBank: prev.vocabularyBank.map((v) =>
            v.id === options.practiceWord!.id
              ? { ...v, practicedCount: (v.practicedCount || 0) + 1 }
              : v
          ),
        }));
      }

      recordLearningEvidence(
        messageText,
        structured,
        mode,
        mode === 'draft_feedback' || mode === 'revision_feedback'
          ? activeSession.currentDraft
          : undefined
      );
    } catch (err) {
      const errorMsg: ChatMessage = {
        id: createId('err'),
        role: 'assistant',
        content:
          err instanceof Error
            ? err.message
            : 'Connection error while contacting the writing coach.',
        timestamp: new Date().toISOString(),
        error: true,
        retryPayload: {
          message: messageText,
          mode,
        },
      };
      updateActiveSession((s) => ({
        ...s,
        messages: [...s.messages, errorMsg],
      }));
    } finally {
      setIsCoachLoading(false);
    }
  };

  const handleRetryMessage = (errorMessageId: string) => {
    const errMsg = activeSession.messages.find((m) => m.id === errorMessageId);
    if (!errMsg?.retryPayload) return;
    dispatchCoachRequest(errMsg.retryPayload.message, errMsg.retryPayload.mode, {
      appendUserMessage: false,
      replaceErrorMessageId: errorMessageId,
    });
  };

  const handleSubmitDraft = async (isRevision: boolean, scoringScale: ScoringScale) => {
    const draftText = activeSession.currentDraft.trim();
    if (!draftText || isEvaluatingDraft) return;

    setEvaluationError(null);
    setLastEvaluationAttempt({ isRevision, scoringScale });
    setIsEvaluatingDraft(true);

    const previousDraft =
      isRevision && activeSession.draftVersions.length > 0
        ? activeSession.draftVersions[activeSession.draftVersions.length - 1].text
        : undefined;

    try {
      const response = await fetch('/api/writing/evaluate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          draft: activeSession.currentDraft,
          topic: activeSession.topic,
          scoringScale,
          isRevision,
          previousDraft,
        }),
      });

      const payload = (await response.json()) as {
        ok?: boolean;
        data?: ExaminerEvaluation;
        message?: string;
      };

      if (!response.ok || !payload.ok || !payload.data) {
        throw new Error(
          payload.message || 'Không thể chấm bài lúc này. Vui lòng thử lại.'
        );
      }

      const evaluation = payload.data;
      const submittedDraftText = activeSession.currentDraft;

      updateActiveSession((s) => {
        const versionNumber = s.draftVersions.length + 1;
        const draftVersion: DraftVersion = {
          id: createId('draft'),
          versionNumber,
          text: submittedDraftText,
          wordCount: countDraftWords(submittedDraftText),
          submittedAt: new Date().toISOString(),
          feedback: null,
          feedbackMarkdown: '',
          examinerEvaluation: evaluation,
        };
        return {
          ...s,
          currentStage: 8,
          draftVersions: [...s.draftVersions, draftVersion],
          completed: true,
        };
      });

      setAppState((prev) => {
        const records = { ...prev.learningRecords };
        const nextBasicCounts = { ...records.repeatedBasicWords };
        const draftLower = submittedDraftText.toLowerCase();

        for (const word of BASIC_OVERUSED_WORDS) {
          const matches = draftLower.match(new RegExp(`\\b${word}\\b`, 'g'));
          if (matches && matches.length > 0) {
            nextBasicCounts[word] = (nextBasicCounts[word] || 0) + matches.length;
          }
        }

        const nextReused = [...records.reusedVocabulary];
        const updatedVocab = prev.vocabularyBank.map((v) => {
          const used = draftLower.includes(v.word.toLowerCase());
          if (used && !nextReused.includes(v.word)) {
            nextReused.push(v.word);
          }
          return used ? { ...v, reusedInDraft: true } : v;
        });

        const nextStrengths = [...records.observedStrengths];
        for (const str of evaluation.strengths.slice(0, 3)) {
          if (str && !nextStrengths.includes(str)) {
            nextStrengths.push(str);
          }
        }

        return {
          ...prev,
          vocabularyBank: updatedVocab,
          learningRecords: {
            ...records,
            completedSessionsCount: activeSession.completed
              ? records.completedSessionsCount
              : records.completedSessionsCount + 1,
            totalDraftsSubmitted: !isRevision
              ? records.totalDraftsSubmitted + 1
              : records.totalDraftsSubmitted,
            totalRevisionsSubmitted: isRevision
              ? records.totalRevisionsSubmitted + 1
              : records.totalRevisionsSubmitted,
            repeatedBasicWords: nextBasicCounts,
            reusedVocabulary: nextReused,
            observedStrengths: nextStrengths.slice(-15),
          },
        };
      });
    } catch (err) {
      setEvaluationError(
        err instanceof Error
          ? err.message
          : 'Lỗi kết nối khi chấm điểm bài viết. Vui lòng thử lại.'
      );
    } finally {
      setIsEvaluatingDraft(false);
    }
  };

  const handlePracticeWord = (
    item: VocabularyItem,
    exerciseType: 'meaning' | 'collocation' | 'gap_fill' | 'sentence'
  ) => {
    const typeLabels = {
      meaning: 'Meaning Recognition',
      collocation: 'Collocation Practice',
      gap_fill: 'Gap Filling',
      sentence: 'Independent Sentence Creation',
    };
    setPrimaryView('studio');
    setMobileTab('coach');
    setIndependentMode(false);
    dispatchCoachRequest(
      `Let's practice the word "${item.word}" using ${typeLabels[exerciseType]}. Give me one short practice task right now.`,
      'vocabulary_practice',
      { practiceWord: item }
    );
  };

  const handleStartNewSession = () => {
    const fresh = createNewSession();
    setAppState((prev) => ({
      ...prev,
      activeSessionId: fresh.id,
      sessions: [fresh, ...prev.sessions],
    }));
    setLastSuggestedStage(null);
    setEvaluationError(null);
    setLastEvaluationAttempt(null);
    setIndependentMode(false);
    setShowNewSessionConfirm(false);
    setPrimaryView('studio');
    setMobileTab('coach');
  };

  const handleDeleteAllHistory = () => {
    const freshState = createInitialAppState();
    setAppState((prev) => ({
      ...freshState,
      theme: prev.theme,
    }));
    setLastSuggestedStage(null);
    setEvaluationError(null);
    setLastEvaluationAttempt(null);
  };

  const currentStageObj =
    LEARNING_STAGES.find((s) => s.id === activeSession.currentStage) ||
    LEARNING_STAGES[0];

  const renderRightPanelContent = (tab: RightPanelTab) => {
    switch (tab) {
      case 'learning':
        return (
          <div className="space-y-4">
            <div className="rounded-xl border border-cyan-200/80 bg-cyan-50/40 p-3.5 dark:border-cyan-900/50 dark:bg-cyan-950/20">
              <label
                htmlFor="topic-input"
                className="block text-xs font-semibold text-cyan-900 dark:text-cyan-200"
              >
                Current Writing Topic (Any Topic Allowed)
              </label>
              <input
                id="topic-input"
                type="text"
                value={activeSession.topic}
                onChange={(e) => handleUpdateTopic(e.target.value)}
                placeholder="Type any writing topic or prompt..."
                className="mt-1.5 min-h-[42px] w-full rounded-xl border border-cyan-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-cyan-700 focus:outline-none dark:border-slate-700 dark:bg-[#111C22] dark:text-slate-100"
              />
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <div className="rounded-xl border border-indigo-200/80 bg-indigo-50/45 p-3 dark:border-indigo-900/50 dark:bg-indigo-950/25">
                <div className="font-mono-num text-lg font-bold text-indigo-800 dark:text-indigo-300">
                  Stage {currentStageObj.id}/8
                </div>
                <div className="mt-0.5 truncate text-xs font-medium text-slate-700 dark:text-slate-300">
                  {currentStageObj.title}
                </div>
              </div>
              <div className="rounded-xl border border-amber-200/80 bg-amber-50/45 p-3 dark:border-amber-900/50 dark:bg-amber-950/25">
                <div className="font-mono-num text-lg font-bold text-amber-800 dark:text-amber-300">
                  {countDraftWords(activeSession.currentDraft)} / 150
                </div>
                <div className="mt-0.5 text-xs font-medium text-slate-700 dark:text-slate-300">
                  Draft words
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 bg-white p-3.5 text-xs dark:border-slate-800 dark:bg-[#111C22]">
              <h3 className="font-semibold text-slate-900 dark:text-slate-100">
                Observed Learning Focus
              </h3>
              {appState.learningRecords.observedStrengths.length > 0 ||
              appState.learningRecords.recurringDifficulties.length > 0 ? (
                <div className="mt-2 space-y-2">
                  {appState.learningRecords.observedStrengths.length > 0 && (
                    <div>
                      <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                        Strengths:{' '}
                      </span>
                      <span className="text-slate-600 dark:text-slate-400">
                        {appState.learningRecords.observedStrengths.slice(-2).join(' · ')}
                      </span>
                    </div>
                  )}
                  {appState.learningRecords.recurringDifficulties.length > 0 && (
                    <div>
                      <span className="font-semibold text-amber-700 dark:text-amber-300">
                        Focus Areas:{' '}
                      </span>
                      <span className="text-slate-600 dark:text-slate-400">
                        {appState.learningRecords.recurringDifficulties
                          .slice(-2)
                          .join(' · ')}
                      </span>
                    </div>
                  )}
                </div>
              ) : (
                <p className="mt-1.5 text-slate-500 dark:text-slate-400">
                  Not enough evidence yet. Start chatting or submit a draft so your coach can adapt to your writing needs.
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 bg-[#F6FAFA] p-3.5 text-xs dark:border-slate-800 dark:bg-slate-900/50">
              <p className="text-slate-600 dark:text-slate-400">
                Learning data is stored locally in your browser on this device.
              </p>
              <button
                type="button"
                onClick={() => setShowSessionModal(true)}
                className="mt-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-700 dark:bg-[#111C22] dark:text-slate-200"
              >
                <FolderArchive className="h-3.5 w-3.5 text-cyan-700 dark:text-cyan-400" aria-hidden="true" />
                Sessions, Export &amp; Import
              </button>
            </div>
          </div>
        );
      case 'vocabulary':
        return (
          <VocabularyBank
            items={appState.vocabularyBank}
            isCoachLoading={isCoachLoading}
            onUpdateStatus={handleUpdateVocabStatus}
            onRemoveWord={handleRemoveVocab}
            onAddCustomWord={handleSaveVocabItem}
            onPracticeWord={handlePracticeWord}
          />
        );
      case 'ideas':
        return (
          <IdeaBoard
            ideaBoard={activeSession.ideaBoard}
            onAddIdea={handleAddIdea}
            onEditIdea={handleEditIdea}
            onDeleteIdea={handleDeleteIdea}
            onMoveIdea={handleMoveIdea}
          />
        );
      case 'progress':
        return (
          <ProgressTracker
            sessions={appState.sessions}
            vocabularyBank={appState.vocabularyBank}
            learningRecords={appState.learningRecords}
          />
        );
      case 'prompt':
        return <SystemPromptPanel />;
      case 'guide':
        return <PedagogicalGuide />;
    }
  };

  return (
    <div className="min-h-dvh bg-[#F6FAFA] pb-20 text-[#0F172A] lg:pb-10 dark:bg-[#0B1317] dark:text-slate-100">
      {/* Top Header: Clean 3-zone contract on desktop, non-sticky compact bar on mobile */}
      <header className="border-b border-slate-200 bg-white/95 backdrop-blur-sm lg:sticky lg:top-0 lg:z-30 dark:border-slate-800 dark:bg-[#111C22]/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:gap-8">
          {/* Zone 1: Single text element wordmark */}
          <button
            type="button"
            onClick={() => {
              setPrimaryView('studio');
              setMobileTab('coach');
            }}
            className="font-display inline-flex shrink-0 items-center gap-1.5 text-left text-lg font-bold tracking-tight whitespace-nowrap text-cyan-800 dark:text-cyan-300"
          >
            <Sparkles className="h-4 w-4 text-cyan-700 dark:text-cyan-400" aria-hidden="true" />
            <span>Socratic Chatbot</span>
          </button>

          {/* Zone 2: Desktop Navigation Links */}
          <nav
            aria-label="Primary Navigation"
            className="hidden items-center gap-6 lg:flex"
          >
            {(
              [
                ['studio', 'Coach'],
                ['vocabulary', 'Vocabulary'],
                ['progress', 'Progress'],
                ['prompt', 'Prompt'],
                ['guide', 'Guide'],
              ] as const
            ).map(([viewKey, label]) => {
              const active = primaryView === viewKey;
              return (
                <button
                  key={viewKey}
                  type="button"
                  onClick={() => setPrimaryView(viewKey)}
                  className={`border-b-2 py-1 text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'border-cyan-700 text-cyan-800 dark:border-cyan-400 dark:text-cyan-300'
                      : 'border-transparent text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Hướng dẫn + New Session + Theme Toggle */}
          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <button
              type="button"
              onClick={() => setShowOnboarding(true)}
              aria-label="Mở hướng dẫn sử dụng"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 transition-colors hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              <HelpCircle className="h-3.5 w-3.5 text-cyan-700 dark:text-cyan-400" aria-hidden="true" />
              <span>Hướng dẫn</span>
            </button>

            <button
              type="button"
              onClick={() => setShowSessionModal(true)}
              aria-label="Manage saved sessions and export data"
              className="hidden min-h-[40px] items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium whitespace-nowrap text-slate-700 hover:bg-slate-50 sm:inline-flex lg:hidden dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200"
            >
              <FolderArchive className="h-4 w-4" aria-hidden="true" />
              <span>Sessions</span>
            </button>

            <button
              type="button"
              onClick={() => setShowNewSessionConfirm(true)}
              aria-label="Start a new writing session"
              className="inline-flex min-h-[40px] items-center gap-1 rounded-xl bg-cyan-700 px-2.5 py-2 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-cyan-800 sm:px-3.5"
            >
              <PlusCircle className="h-3.5 w-3.5 sm:h-4 sm:w-4" aria-hidden="true" />
              <span className="sm:hidden">Mới</span>
              <span className="hidden sm:inline">New Session</span>
            </button>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                appState.theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'
              }
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {appState.theme === 'dark' ? (
                <Sun className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Moon className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="mx-auto max-w-7xl px-4 pt-5 sm:px-6">
        {/* Prominent Top Vietnamese Quick-Guide Banner */}
        <section
          id="top-quick-guide"
          aria-label="Hướng dẫn nhanh"
          className={`mb-4 rounded-2xl border bg-white p-3.5 shadow-xs transition-shadow sm:p-4 dark:bg-[#111C22] ${
            flashTarget === 'quick-guide'
              ? 'animate-flash-once border-cyan-600 ring-2 ring-cyan-500/70 dark:border-cyan-400'
              : 'border-slate-200 dark:border-slate-800'
          }`}
        >
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-cyan-700 dark:text-cyan-300" aria-hidden="true" />
              <h2 className="font-display text-sm font-bold text-slate-900 sm:text-base dark:text-slate-100">
                Bạn cần làm gì?
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setShowOnboarding(true)}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg bg-cyan-700 px-3 py-1 text-xs font-semibold text-white transition-colors hover:bg-cyan-800"
            >
              <HelpCircle className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Hướng dẫn</span>
            </button>
          </div>
          <div className="grid gap-2 text-xs sm:grid-cols-3">
            <div className="rounded-xl border border-cyan-200/85 bg-cyan-50/65 px-3 py-2.5 dark:border-cyan-900/60 dark:bg-cyan-950/30">
              <span className="font-semibold text-cyan-900 dark:text-cyan-200">1. Chọn chủ đề:</span>{' '}
              <span className="text-slate-700 dark:text-slate-300">
                Nhập đề bài vào chat &amp; trả lời gợi ý.
              </span>
            </div>
            <div className="rounded-xl border border-indigo-200/85 bg-indigo-50/65 px-3 py-2.5 dark:border-indigo-900/60 dark:bg-indigo-950/30">
              <span className="font-semibold text-indigo-900 dark:text-indigo-200">2. Gom ý &amp; từ:</span>{' '}
              <span className="text-slate-700 dark:text-slate-300">
                Lưu từ B1–B2 hay lên Idea Board.
              </span>
            </div>
            <div className="rounded-xl border border-amber-200/85 bg-amber-50/65 px-3 py-2.5 dark:border-amber-900/60 dark:bg-amber-950/30">
              <span className="font-semibold text-amber-900 dark:text-amber-200">3. Tự viết &amp; sửa:</span>{' '}
              <span className="text-slate-700 dark:text-slate-300">
                Viết 120–150 từ &amp; bấm Submit Draft.
              </span>
            </div>
          </div>
        </section>

        {/* Introduction / Hero Section */}
        <section className="mb-5 rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-[#F6FAFA] to-cyan-50/55 p-4 shadow-xs sm:p-6 dark:border-slate-800 dark:from-[#111C22] dark:via-[#111C22] dark:to-cyan-950/25">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="max-w-3xl">
              <div className="mb-1 text-xs font-semibold text-cyan-800 dark:text-cyan-300">
                Socratic Chatbot · Thinking &amp; Writing Assistant
              </div>
              <h1 className="font-display text-balance text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl dark:text-slate-100">
                Personal Socratic English Writing Coach
              </h1>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600 dark:text-slate-300">
                Develop your English writing skills through personalized Socratic dialogue, independent thinking, active vocabulary learning, and guided self-correction.
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-cyan-800 dark:text-cyan-300">
                <span>CEFR B1–B2</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                  ·
                </span>
                <span>Socratic Learning</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                  ·
                </span>
                <span>Adaptive Coaching</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                  ·
                </span>
                <span>Independent Writing</span>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">
                  ·
                </span>
                <span>Any Writing Topic</span>
              </div>
            </div>

            <div className="hidden shrink-0 items-center gap-2 lg:flex">
              <button
                type="button"
                onClick={() => setShowSessionModal(true)}
                className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border bg-[#F6FAFA] px-4 py-2 text-xs font-semibold text-slate-800 hover:bg-cyan-50 dark:bg-slate-900 dark:text-slate-200 ${
                  flashTarget === 'sessions-btn'
                    ? 'animate-flash-once border-cyan-600 ring-2 ring-cyan-500/70 dark:border-cyan-400'
                    : 'border-slate-200 dark:border-slate-700'
                }`}
              >
                <FolderArchive className="h-4 w-4 text-cyan-700 dark:text-cyan-400" aria-hidden="true" />
                Sessions &amp; Data ({appState.sessions.length})
              </button>
            </div>
          </div>
        </section>

        {/* Desktop Secondary Full Views (when top nav selects Vocabulary, Progress, Prompt, Guide) */}
        {primaryView !== 'studio' ? (
          <div className="hidden lg:block">
            <div
              className={`rounded-2xl border bg-white p-6 shadow-xs dark:bg-[#111C22] ${
                flashTarget === 'pedagogical-guide' && primaryView === 'guide'
                  ? 'animate-flash-once border-cyan-600 ring-2 ring-cyan-500/70 dark:border-cyan-400'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="mb-4 flex items-center justify-between border-b border-slate-200 pb-3 dark:border-slate-800">
                <h2 className="font-display text-xl font-semibold text-slate-900 dark:text-slate-100">
                  {primaryView === 'vocabulary' && 'Vocabulary'}
                  {primaryView === 'progress' && 'Progress'}
                  {primaryView === 'prompt' && 'System Prompt'}
                  {primaryView === 'guide' && 'Guide'}
                </h2>
                <button
                  type="button"
                  onClick={() => setPrimaryView('studio')}
                  className="min-h-[40px] rounded-xl bg-cyan-700 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-800"
                >
                  Back to Coaching Studio
                </button>
              </div>
              {primaryView === 'vocabulary' && renderRightPanelContent('vocabulary')}
              {primaryView === 'progress' && renderRightPanelContent('progress')}
              {primaryView === 'prompt' && <SystemPromptPanel defaultExpanded />}
              {primaryView === 'guide' && renderRightPanelContent('guide')}
            </div>
          </div>
        ) : (
          /* Desktop 60 / 40 Workspace */
          <div className="hidden lg:grid lg:grid-cols-12 lg:items-start lg:gap-6">
            {/* Left Column (~60% -> 7 of 12 cols) */}
            <div className="space-y-5 lg:col-span-7">
              <StageTracker
                currentStage={activeSession.currentStage}
                onSelectStage={handleSelectStage}
                suggestedStage={lastSuggestedStage}
              />

              {!independentMode ? (
                <SocraticChat
                  messages={activeSession.messages}
                  currentStage={activeSession.currentStage}
                  isLoading={isCoachLoading}
                  vocabularyBank={appState.vocabularyBank}
                  onSendMessage={(msg, mode) => dispatchCoachRequest(msg, mode)}
                  onRetryMessage={handleRetryMessage}
                  onSelectStage={handleSelectStage}
                  onSaveVocabItem={handleSaveVocabItem}
                  onAcceptSuggestedIdea={handleAddIdea}
                  onReadyToWrite={() => {
                    handleSelectStage(7);
                    document
                      .getElementById('writing-studio')
                      ?.scrollIntoView({ behavior: 'smooth' });
                  }}
                />
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-cyan-200 bg-cyan-50/60 p-4 dark:border-cyan-900/60 dark:bg-cyan-950/30">
                  <div className="text-xs text-cyan-950 dark:text-cyan-100">
                    <strong>Independent Writing Mode Active:</strong> AI coaching is temporarily hidden so you can write with full concentration.
                  </div>
                  <button
                    type="button"
                    onClick={() => setIndependentMode(false)}
                    className="min-h-[40px] rounded-xl bg-cyan-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-cyan-800"
                  >
                    Return to AI Coach
                  </button>
                </div>
              )}

              <WritingStudio
                topic={activeSession.topic}
                draft={activeSession.currentDraft}
                draftVersions={activeSession.draftVersions}
                timerSecondsRemaining={activeSession.timerSecondsRemaining}
                independentMode={independentMode}
                isSubmitting={isEvaluatingDraft}
                evaluationError={evaluationError}
                onChangeDraft={(text) =>
                  updateActiveSession((s) => ({ ...s, currentDraft: text }))
                }
                onUpdateTimer={(secs) =>
                  updateActiveSession((s) => ({ ...s, timerSecondsRemaining: secs }))
                }
                onToggleIndependentMode={() => setIndependentMode((prev) => !prev)}
                onSubmitDraft={handleSubmitDraft}
                onRetryEvaluation={(scale) =>
                  handleSubmitDraft(
                    lastEvaluationAttempt?.isRevision ??
                      activeSession.draftVersions.length > 0,
                    scale
                  )
                }
              />
            </div>

            {/* Right Column (~40% -> 5 of 12 cols) */}
            <aside
              aria-label="Learning Tools Panel"
              className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs lg:sticky lg:top-20 lg:col-span-5 dark:border-slate-800 dark:bg-[#111C22]"
            >
              <div className="mb-4 flex flex-wrap gap-1 rounded-xl bg-slate-100 p-1 dark:bg-slate-900">
                {(
                  [
                    ['learning', 'My Learning'],
                    ['vocabulary', 'Vocabulary'],
                    ['ideas', 'Idea Board'],
                    ['progress', 'Progress'],
                    ['prompt', 'Prompt'],
                    ['guide', 'Guide'],
                  ] as const
                ).map(([tabKey, label]) => (
                  <button
                    key={tabKey}
                    type="button"
                    onClick={() => setRightTab(tabKey)}
                    className={`min-h-[36px] flex-1 rounded-lg px-2 py-1.5 text-xs font-medium whitespace-nowrap transition-colors ${
                      rightTab === tabKey
                        ? 'bg-white text-cyan-800 shadow-xs dark:bg-[#16242B] dark:text-cyan-300'
                        : 'text-slate-600 hover:text-slate-900 dark:text-slate-400 dark:hover:text-slate-100'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <div className="custom-scrollbar max-h-[calc(100dvh-11rem)] overflow-y-auto pr-0.5">
                {renderRightPanelContent(rightTab)}
              </div>
            </aside>
          </div>
        )}

        {/* Mobile Phone Responsive Views (< lg) */}
        <div className="space-y-4 lg:hidden">
          {mobileTab === 'coach' && (
            <>
              <StageTracker
                currentStage={activeSession.currentStage}
                onSelectStage={handleSelectStage}
                suggestedStage={lastSuggestedStage}
              />
              {!independentMode ? (
                <SocraticChat
                  messages={activeSession.messages}
                  currentStage={activeSession.currentStage}
                  isLoading={isCoachLoading}
                  vocabularyBank={appState.vocabularyBank}
                  onSendMessage={(msg, mode) => dispatchCoachRequest(msg, mode)}
                  onRetryMessage={handleRetryMessage}
                  onSelectStage={handleSelectStage}
                  onSaveVocabItem={handleSaveVocabItem}
                  onAcceptSuggestedIdea={handleAddIdea}
                  onReadyToWrite={() => {
                    handleSelectStage(7);
                    setMobileTab('write');
                  }}
                />
              ) : (
                <div className="rounded-2xl border border-cyan-200 bg-cyan-50/70 p-4 text-xs dark:border-cyan-900/60 dark:bg-cyan-950/30">
                  <p className="text-cyan-950 dark:text-cyan-100">
                    <strong>Independent Writing Mode Active.</strong> Switch to the Write tab or tap below to return to the AI Coach.
                  </p>
                  <button
                    type="button"
                    onClick={() => setIndependentMode(false)}
                    className="mt-2.5 min-h-[44px] rounded-xl bg-cyan-700 px-4 py-2 font-semibold text-white"
                  >
                    Return to AI Coach
                  </button>
                </div>
              )}
            </>
          )}

          {mobileTab === 'write' && (
            <WritingStudio
              topic={activeSession.topic}
              draft={activeSession.currentDraft}
              draftVersions={activeSession.draftVersions}
              timerSecondsRemaining={activeSession.timerSecondsRemaining}
              independentMode={independentMode}
              isSubmitting={isEvaluatingDraft}
              evaluationError={evaluationError}
              onChangeDraft={(text) =>
                updateActiveSession((s) => ({ ...s, currentDraft: text }))
              }
              onUpdateTimer={(secs) =>
                updateActiveSession((s) => ({ ...s, timerSecondsRemaining: secs }))
              }
              onToggleIndependentMode={() => setIndependentMode((prev) => !prev)}
              onSubmitDraft={handleSubmitDraft}
              onRetryEvaluation={(scale) =>
                handleSubmitDraft(
                  lastEvaluationAttempt?.isRevision ??
                    activeSession.draftVersions.length > 0,
                  scale
                )
              }
            />
          )}

          {mobileTab === 'ideas' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111C22]">
              <h2 className="font-display mb-3 text-lg font-semibold text-slate-900 dark:text-slate-100">
                My Idea Board
              </h2>
              {renderRightPanelContent('ideas')}
            </div>
          )}

          {mobileTab === 'vocab' && (
            <div className="rounded-2xl border border-slate-200 bg-white p-4 dark:border-slate-800 dark:bg-[#111C22]">
              <h2 className="font-display mb-3 text-lg font-semibold text-slate-900 dark:text-slate-100">
                Vocabulary Bank
              </h2>
              {renderRightPanelContent('vocabulary')}
            </div>
          )}

          {mobileTab === 'more' && (
            <div className="space-y-4">
              <div className="flex flex-wrap gap-1 rounded-xl bg-slate-200/70 p-1 dark:bg-slate-900">
                {(
                  [
                    ['learning', 'Overview'],
                    ['progress', 'My Progress'],
                    ['prompt', 'System Prompt'],
                    ['guide', 'Guide'],
                  ] as const
                ).map(([key, label]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setRightTab(key)}
                    className={`min-h-[40px] flex-1 rounded-lg px-2.5 py-1.5 text-xs font-medium whitespace-nowrap ${
                      rightTab === key || (rightTab === 'vocabulary' && key === 'learning')
                        ? 'bg-white text-cyan-800 shadow-xs dark:bg-[#111C22] dark:text-cyan-300'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
              <div
                className={`rounded-2xl border bg-white p-4 dark:bg-[#111C22] ${
                  flashTarget === 'pedagogical-guide' && rightTab === 'guide'
                    ? 'animate-flash-once border-cyan-600 ring-2 ring-cyan-500/70 dark:border-cyan-400'
                    : 'border-slate-200 dark:border-slate-800'
                }`}
              >
                {renderRightPanelContent(
                  rightTab === 'vocabulary' || rightTab === 'ideas' ? 'learning' : rightTab
                )}
              </div>
            </div>
          )}
        </div>
      </main>

      {/* Quiet Academic Footer */}
      <footer className="mx-auto mt-8 max-w-7xl border-t border-slate-200 px-4 py-6 text-xs text-slate-500 sm:px-6 dark:border-slate-800 dark:text-slate-400">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="font-display font-bold text-slate-800 dark:text-slate-200">
              Socratic Chatbot
            </span>
            <span aria-hidden="true">·</span>
            <span>You are the GUIDE. I am the MAIN WRITER.</span>
          </div>
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={() => {
                setPrimaryView('studio');
                setMobileTab('coach');
                window.scrollTo({ top: 0, behavior: 'smooth' });
                setTimeout(() => triggerFlash('quick-guide'), 280);
              }}
              className="font-medium text-cyan-800 hover:underline dark:text-cyan-300"
            >
              Hướng dẫn nhanh
            </button>
            <button
              type="button"
              onClick={() => {
                setPrimaryView('guide');
                setMobileTab('more');
                setRightTab('guide');
                window.scrollTo({ top: 0, behavior: 'smooth' });
                setTimeout(() => triggerFlash('pedagogical-guide'), 280);
              }}
              className="hover:text-slate-800 hover:underline dark:hover:text-slate-200"
            >
              Pedagogical Guide
            </button>
            <button
              type="button"
              onClick={() => {
                window.scrollTo({ top: 0, behavior: 'smooth' });
                triggerFlash('sessions-btn');
                setTimeout(() => setShowSessionModal(true), 320);
              }}
              className="hover:text-slate-800 hover:underline dark:hover:text-slate-200"
            >
              Local Data &amp; Backup
            </button>
          </div>
        </div>
      </footer>

      {/* Mobile Fixed Bottom Tab Bar (Thumb-Zone Ergonomics, <= 15% height) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="fixed right-0 bottom-0 left-0 z-40 grid h-14 grid-cols-5 border-t border-slate-200 bg-white/95 backdrop-blur-md lg:hidden dark:border-slate-800 dark:bg-[#111C22]/95"
      >
        {(
          [
            ['coach', 'Coach', MessageSquare],
            ['write', 'Write', PenLine],
            ['ideas', 'Ideas', Layers],
            ['vocab', 'Vocab', BookOpen],
            ['more', 'More', Compass],
          ] as const
        ).map(([tabKey, label, Icon]) => {
          const active = mobileTab === tabKey;
          return (
            <button
              key={tabKey}
              type="button"
              onClick={() => setMobileTab(tabKey)}
              className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
                active
                  ? 'text-cyan-700 dark:text-cyan-300'
                  : 'text-slate-500 dark:text-slate-400'
              }`}
            >
              <Icon className="h-5 w-5" aria-hidden="true" />
              <span>{label}</span>
            </button>
          );
        })}
      </nav>

      {/* New Session Confirmation Modal */}
      {showNewSessionConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Start New Writing Session"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-5 shadow-xl dark:border-slate-800 dark:bg-[#111C22]">
            <div className="flex items-start justify-between gap-2">
              <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
                Start a New Writing Session?
              </h2>
              <button
                type="button"
                onClick={() => setShowNewSessionConfirm(false)}
                aria-label="Close confirmation"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
              Your current writing session will be safely kept in your session list, and your Vocabulary Bank and Progress history will be preserved.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setShowNewSessionConfirm(false)}
                className="min-h-[42px] rounded-xl border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleStartNewSession}
                className="min-h-[42px] rounded-xl bg-cyan-700 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-800"
              >
                Start New Session
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sessions & Data Export/Import Modal */}
      <SessionManagerModal
        isOpen={showSessionModal}
        onClose={() => setShowSessionModal(false)}
        appState={appState}
        activeSession={activeSession}
        onSwitchSession={(id) => {
          setAppState((prev) => ({ ...prev, activeSessionId: id }));
          setLastSuggestedStage(null);
          setEvaluationError(null);
          setLastEvaluationAttempt(null);
        }}
        onImportState={(imported) => {
          setAppState(imported);
          setLastSuggestedStage(null);
          setEvaluationError(null);
          setLastEvaluationAttempt(null);
        }}
        onDeleteAllHistory={handleDeleteAllHistory}
        highlightPulse={flashTarget === 'sessions-btn'}
      />

      {/* Quick 3-Step Onboarding Pop-up */}
      <OnboardingModal isOpen={showOnboarding} onClose={handleCloseOnboarding} />
    </div>
  );
}
