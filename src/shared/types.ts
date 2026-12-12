export type LearningStageId = 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;

export type CoachRequestMode =
  | 'regular_coaching'
  | 'topic_exploration'
  | 'brainstorming'
  | 'vocabulary_assistance'
  | 'stage_guidance'
  | 'draft_feedback'
  | 'revision_feedback'
  | 'vocabulary_practice';

export type VocabStatus = 'saved' | 'learned' | 'needs_practice';

export interface VocabularyItem {
  id: string;
  word: string;
  vietnameseMeaning: string;
  partOfSpeech: string;
  usageExplanation: string;
  collocation: string;
  exampleSentence: string;
  status: VocabStatus;
  topic?: string;
  addedAt: string;
  practicedCount: number;
  reusedInDraft?: boolean;
}

export type IdeaCategoryKey =
  | 'topic'
  | 'mainOpinion'
  | 'reason1'
  | 'reason2'
  | 'examples'
  | 'perspectives'
  | 'finalMessage';

export interface IdeaItem {
  id: string;
  text: string;
  createdAt: string;
}

export type IdeaBoardData = Record<IdeaCategoryKey, IdeaItem[]>;

export interface SuggestedIdea {
  category: IdeaCategoryKey;
  text: string;
}

export interface FeedbackIssue {
  quote: string;
  issue: string;
  whyItMatters: string;
  selfCorrectionHint: string;
}

export interface GrammarVocabRow {
  myExpression: string;
  whatIsWrong: string;
  hintToImprove: string;
}

export interface DiagnosticFeedbackDetails {
  didWell: string;
  needsImprovement: FeedbackIssue[];
  grammarVocabTable: GrammarVocabRow[];
  nextChallengeQuestion: string;
}

export interface ObservedEvidence {
  skillsObserved: string[];
  struggles: string[];
  strengths: string[];
  repeatedBasicWords: string[];
  adaptiveHint: 'simplify' | 'maintain' | 'challenge';
}

export interface CoachStructuredResponse {
  encouragingSentence: string;
  explanatorySupport: string;
  socraticQuestion: string;
  vocabularyItems: Omit<VocabularyItem, 'id' | 'status' | 'addedAt' | 'practicedCount'>[];
  suggestedStage: LearningStageId | null;
  suggestedIdeas: SuggestedIdea[];
  observedEvidence: ObservedEvidence;
  feedbackDetails?: DiagnosticFeedbackDetails | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  mode?: CoachRequestMode;
  structured?: CoachStructuredResponse;
  isWelcome?: boolean;
  error?: boolean;
  retryPayload?: {
    message: string;
    mode: CoachRequestMode;
  };
}

export type ScoringScale = 'scale_10' | 'ielts_band' | 'cefr_level';

export interface ExaminerErrorCorrection {
  originalSentence: string;
  correctedSentence: string;
  explanation: string;
}

export interface ExaminerUpgradeSuggestion {
  original: string;
  upgraded: string;
  note: string;
}

export interface ExaminerEvaluation {
  scale: ScoringScale;
  overallScore: {
    scaleLabel: string;
    scoreValue: string;
    taskCompletionComment: string;
  };
  strengths: string[];
  errorCorrections: ExaminerErrorCorrection[];
  upgrades: ExaminerUpgradeSuggestion[];
  rewrittenVersion: string;
}

export interface DraftVersion {
  id: string;
  versionNumber: number;
  text: string;
  wordCount: number;
  submittedAt: string;
  feedback?: DiagnosticFeedbackDetails | null;
  feedbackMarkdown?: string;
  examinerEvaluation?: ExaminerEvaluation | null;
}

export interface WritingSession {
  id: string;
  title: string;
  topic: string;
  createdAt: string;
  updatedAt: string;
  currentStage: LearningStageId;
  messages: ChatMessage[];
  ideaBoard: IdeaBoardData;
  currentDraft: string;
  draftVersions: DraftVersion[];
  timerSecondsRemaining: number;
  completed: boolean;
}

export interface LearningRecords {
  completedSessionsCount: number;
  totalDraftsSubmitted: number;
  totalRevisionsSubmitted: number;
  completedVocabPractices: number;
  observedStrengths: string[];
  recurringDifficulties: string[];
  repeatedBasicWords: Record<string, number>;
  skillsEvidence: Record<string, string[]>;
  misusedVocabulary: string[];
  collocationsToPractice: string[];
  reusedVocabulary: string[];
}

export interface AppPersistedState {
  version: number;
  theme: 'light' | 'dark';
  activeSessionId: string;
  sessions: WritingSession[];
  vocabularyBank: VocabularyItem[];
  learningRecords: LearningRecords;
}
