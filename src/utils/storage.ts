import { WELCOME_MESSAGE } from '../shared/systemPrompt.ts';
import type {
  AppPersistedState,
  ChatMessage,
  IdeaBoardData,
  LearningRecords,
  VocabularyItem,
  WritingSession,
} from '../shared/types.ts';

export const STORAGE_KEY = 'study_with_ai_socratic_v1';

export function createId(prefix = 'id'): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}_${crypto.randomUUID()}`;
  }
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

export function createEmptyIdeaBoard(): IdeaBoardData {
  return {
    topic: [],
    mainOpinion: [],
    reason1: [],
    reason2: [],
    examples: [],
    perspectives: [],
    finalMessage: [],
  };
}

export function createEmptyLearningRecords(): LearningRecords {
  return {
    completedSessionsCount: 0,
    totalDraftsSubmitted: 0,
    totalRevisionsSubmitted: 0,
    completedVocabPractices: 0,
    observedStrengths: [],
    recurringDifficulties: [],
    repeatedBasicWords: {},
    skillsEvidence: {},
    misusedVocabulary: [],
    collocationsToPractice: [],
    reusedVocabulary: [],
  };
}

export function createWelcomeMessage(): ChatMessage {
  return {
    id: createId('msg'),
    role: 'assistant',
    content: WELCOME_MESSAGE,
    timestamp: new Date().toISOString(),
    isWelcome: true,
  };
}

export function createNewSession(topic = ''): WritingSession {
  const now = new Date().toISOString();
  const ideaBoard = createEmptyIdeaBoard();
  if (topic.trim()) {
    ideaBoard.topic.push({
      id: createId('idea'),
      text: topic.trim(),
      createdAt: now,
    });
  }
  return {
    id: createId('sess'),
    title: topic.trim() ? topic.trim() : 'Untitled Writing Session',
    topic: topic.trim(),
    createdAt: now,
    updatedAt: now,
    currentStage: 1,
    messages: [createWelcomeMessage()],
    ideaBoard,
    currentDraft: '',
    draftVersions: [],
    timerSecondsRemaining: 15 * 60,
    completed: false,
  };
}

export function createInitialAppState(): AppPersistedState {
  const firstSession = createNewSession();
  return {
    version: 1,
    theme: 'light',
    activeSessionId: firstSession.id,
    sessions: [firstSession],
    vocabularyBank: [],
    learningRecords: createEmptyLearningRecords(),
  };
}

export function loadAppState(): AppPersistedState {
  if (typeof window === 'undefined' || !window.localStorage) {
    return createInitialAppState();
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialAppState();
    const parsed = JSON.parse(raw) as Partial<AppPersistedState>;
    return normalizeImportedState(parsed);
  } catch {
    return createInitialAppState();
  }
}

export function saveAppState(state: AppPersistedState): void {
  if (typeof window === 'undefined' || !window.localStorage) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function normalizeImportedState(raw: unknown): AppPersistedState {
  if (!raw || typeof raw !== 'object') {
    throw new Error('Invalid JSON structure.');
  }
  const obj = raw as Partial<AppPersistedState>;
  if (!Array.isArray(obj.sessions) || obj.sessions.length === 0) {
    throw new Error('Missing sessions array in data.');
  }

  const sessions: WritingSession[] = obj.sessions.map((s) => ({
    id: typeof s.id === 'string' && s.id ? s.id : createId('sess'),
    title: typeof s.title === 'string' && s.title ? s.title : 'Untitled Writing Session',
    topic: typeof s.topic === 'string' ? s.topic : '',
    createdAt: typeof s.createdAt === 'string' ? s.createdAt : new Date().toISOString(),
    updatedAt: typeof s.updatedAt === 'string' ? s.updatedAt : new Date().toISOString(),
    currentStage:
      typeof s.currentStage === 'number' && s.currentStage >= 1 && s.currentStage <= 8
        ? s.currentStage
        : 1,
    messages:
      Array.isArray(s.messages) && s.messages.length > 0
        ? s.messages
        : [createWelcomeMessage()],
    ideaBoard: {
      ...createEmptyIdeaBoard(),
      ...(s.ideaBoard && typeof s.ideaBoard === 'object' ? s.ideaBoard : {}),
    },
    currentDraft: typeof s.currentDraft === 'string' ? s.currentDraft : '',
    draftVersions: Array.isArray(s.draftVersions) ? s.draftVersions : [],
    timerSecondsRemaining:
      typeof s.timerSecondsRemaining === 'number' && s.timerSecondsRemaining >= 0
        ? s.timerSecondsRemaining
        : 15 * 60,
    completed: Boolean(s.completed),
  }));

  const activeSessionId =
    typeof obj.activeSessionId === 'string' && sessions.some((s) => s.id === obj.activeSessionId)
      ? obj.activeSessionId
      : sessions[0].id;

  const vocabularyBank: VocabularyItem[] = Array.isArray(obj.vocabularyBank)
    ? obj.vocabularyBank.filter((v) => v && typeof v.word === 'string')
    : [];

  const learningRecords: LearningRecords = {
    ...createEmptyLearningRecords(),
    ...(obj.learningRecords && typeof obj.learningRecords === 'object' ? obj.learningRecords : {}),
  };

  return {
    version: 1,
    theme: obj.theme === 'dark' ? 'dark' : 'light',
    activeSessionId,
    sessions,
    vocabularyBank,
    learningRecords,
  };
}

export function triggerFileDownload(filename: string, content: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

function getNonEmptyIdeaGroups(session: WritingSession): Array<{ label: string; items: string[] }> {
  const board = session.ideaBoard;
  const labels: Array<[keyof IdeaBoardData, string]> = [
    ['topic', 'Chủ đề'],
    ['mainOpinion', 'Quan điểm chính'],
    ['reason1', 'Lý do 1'],
    ['reason2', 'Lý do 2'],
    ['examples', 'Ví dụ minh họa'],
    ['perspectives', 'Góc nhìn khác'],
    ['finalMessage', 'Kết luận'],
  ];
  return labels
    .map(([key, label]) => ({
      label,
      items: (board[key] || []).map((i) => i.text.trim()).filter(Boolean),
    }))
    .filter((group) => group.items.length > 0);
}

export function exportSessionAsMarkdown(session: WritingSession): string {
  const lines: string[] = [];
  const draftText = session.currentDraft.trim();
  const wordCount = draftText ? draftText.split(/\s+/).length : 0;
  const latestVersion = session.draftVersions[session.draftVersions.length - 1];
  const evaluation = latestVersion?.examinerEvaluation;
  const ideaGroups = getNonEmptyIdeaGroups(session);

  lines.push(`# Socratic Chatbot — Tóm tắt bài viết`);
  lines.push(`- **Chủ đề:** ${session.topic.trim() || 'Chưa đặt chủ đề'}`);
  lines.push(`- **Tiến độ:** Giai đoạn ${session.currentStage}/8`);
  lines.push(`- **Cập nhật:** ${new Date(session.updatedAt || session.createdAt).toLocaleDateString()}`);
  lines.push('');

  lines.push(`## 1. Dàn ý trọng tâm`);
  if (ideaGroups.length === 0) {
    lines.push(`- Chưa lưu ý tưởng nào.`);
  } else {
    ideaGroups.forEach((group) => {
      lines.push(`- **${group.label}:** ${group.items.join(' | ')}`);
    });
  }
  lines.push('');

  lines.push(`## 2. Bài viết của tôi (${wordCount} từ)`);
  lines.push(draftText || '_Chưa có bài viết._');
  lines.push('');

  if (evaluation) {
    lines.push(`## 3. Chấm điểm & Sửa lỗi trọng tâm (Draft v${latestVersion.versionNumber})`);
    lines.push(
      `- **Điểm (${evaluation.overallScore.scaleLabel}):** ${evaluation.overallScore.scoreValue}`
    );
    lines.push(`- **Nhận xét:** ${evaluation.overallScore.taskCompletionComment}`);
    if (evaluation.strengths.length > 0) {
      lines.push(`- **Điểm tốt:** ${evaluation.strengths.slice(0, 3).join(' | ')}`);
    }
    if (evaluation.errorCorrections.length > 0) {
      lines.push('');
      lines.push(`### Lỗi cần sửa`);
      evaluation.errorCorrections.forEach((err) => {
        lines.push(
          `- "${err.originalSentence}" -> "${err.correctedSentence}" (${err.explanation})`
        );
      });
    }
    if (evaluation.upgrades.length > 0) {
      lines.push('');
      lines.push(`### Gợi ý nâng cấp`);
      evaluation.upgrades.forEach((up) => {
        lines.push(`- "${up.original}" -> **${up.upgraded}**`);
      });
    }
    if (evaluation.rewrittenVersion) {
      lines.push('');
      lines.push(`### Bài viết lại hoàn chỉnh`);
      lines.push(evaluation.rewrittenVersion);
    }
  } else if (latestVersion?.feedbackMarkdown) {
    lines.push(`## 3. Nhận xét gần nhất (Draft v${latestVersion.versionNumber})`);
    lines.push(latestVersion.feedbackMarkdown.trim());
  }

  return lines.join('\n');
}

export function exportSessionAsText(session: WritingSession): string {
  const lines: string[] = [];
  const draftText = session.currentDraft.trim();
  const wordCount = draftText ? draftText.split(/\s+/).length : 0;
  const latestVersion = session.draftVersions[session.draftVersions.length - 1];
  const evaluation = latestVersion?.examinerEvaluation;
  const ideaGroups = getNonEmptyIdeaGroups(session);

  lines.push(`SOCRATIC CHATBOT — TÓM TẮT BÀI VIẾT`);
  lines.push(`Chủ đề: ${session.topic.trim() || 'Chưa đặt chủ đề'}`);
  lines.push(`Tiến độ: Giai đoạn ${session.currentStage}/8`);
  lines.push('');

  lines.push(`1. DÀN Ý TRỌNG TÂM`);
  if (ideaGroups.length === 0) {
    lines.push(`- Chưa lưu ý tưởng nào.`);
  } else {
    ideaGroups.forEach((group) => {
      lines.push(`- ${group.label}: ${group.items.join(' | ')}`);
    });
  }
  lines.push('');

  lines.push(`2. BÀI VIẾT CỦA TÔI (${wordCount} từ)`);
  lines.push(draftText || '(Chưa có bài viết)');
  lines.push('');

  if (evaluation) {
    lines.push(`3. CHẤM ĐIỂM & SỬA LỖI TRỌNG TÂM`);
    lines.push(`- Điểm (${evaluation.overallScore.scaleLabel}): ${evaluation.overallScore.scoreValue}`);
    lines.push(`- Nhận xét: ${evaluation.overallScore.taskCompletionComment}`);
    if (evaluation.strengths.length > 0) {
      lines.push(`- Điểm tốt: ${evaluation.strengths.slice(0, 3).join(' | ')}`);
    }
    if (evaluation.errorCorrections.length > 0) {
      lines.push(`- Lỗi cần sửa:`);
      evaluation.errorCorrections.forEach((err) => {
        lines.push(`  • ${err.originalSentence} -> ${err.correctedSentence} (${err.explanation})`);
      });
    }
    if (evaluation.upgrades.length > 0) {
      lines.push(`- Gợi ý nâng cấp:`);
      evaluation.upgrades.forEach((up) => {
        lines.push(`  • ${up.original} -> ${up.upgraded}`);
      });
    }
    if (evaluation.rewrittenVersion) {
      lines.push('');
      lines.push(`BÀI VIẾT LẠI HOÀN CHỈNH:`);
      lines.push(evaluation.rewrittenVersion);
    }
  }

  return lines.join('\n');
}

export function exportVocabularyAsCsv(vocab: VocabularyItem[]): string {
  const escapeCsv = (val: string) => `"${(val || '').replace(/"/g, '""')}"`;
  const header = [
    'Word / Phrase',
    'Vietnamese Meaning',
    'Part of Speech',
    'Status',
    'Usage Explanation',
    'Common Collocation',
    'Example Sentence',
    'Practiced Count',
    'Topic',
  ].join(',');

  const rows = vocab.map((v) =>
    [
      escapeCsv(v.word),
      escapeCsv(v.vietnameseMeaning),
      escapeCsv(v.partOfSpeech),
      escapeCsv(v.status),
      escapeCsv(v.usageExplanation),
      escapeCsv(v.collocation),
      escapeCsv(v.exampleSentence),
      String(v.practicedCount || 0),
      escapeCsv(v.topic || ''),
    ].join(',')
  );

  return [header, ...rows].join('\n');
}
