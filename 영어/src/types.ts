export type Range = { start: number; end: number; kind: 'underline' | 'italic' | 'blank' | 'marker' };
export type Block =
  | { kind: 'text' | 'prompt' | 'given'; content: string; ranges?: Range[]; label?: string }
  | { kind: 'passage'; content: string; instruction: string; paragraphs: { content: string; ranges?: Range[] }[] };

export interface Question {
  id: string;
  year: number;
  examType: 'national' | 'local';
  examId: string;
  paperType: string;
  questionNumber: number;
  primaryCategory: string;
  taskType: string;
  canonicalId: string;
  sharedPassageId: string | null;
  searchText: string;
  negative: boolean;
  questionBlocks: Block[];
  options: { number: number; blocks: Block[]; pair?: [string, string] }[];
  answerNumbers: number[];
  noOfficialAnswer: boolean;
  sourceImages: { path: string; label: string }[];
  paperSections: { id: string; asset: string; label: string }[];
  learning: { explanation: string };
}

export interface Bookmark { questionId: string; createdAt: string }
export type OrderMode = 'sequential' | 'random';
export type SessionStatus = 'active' | 'paused' | 'completed' | 'discarded';
export interface StudySession {
  id: string;
  menuType: string;
  label: string;
  scope: string;
  yearRange: [number, number] | null;
  round: number | null;
  category: string | null;
  orderMode: OrderMode;
  questionIds: string[];
  currentIndex: number;
  visitedQuestionIds: string[];
  revealedAnswerIds: string[];
  selectedAnswerNumbers?: Record<string, number>;
  status: SessionStatus;
  createdAt: string;
  updatedAt: string;
  completedAt?: string;
}
