export type Range = { start: number; end: number; kind: 'underline' | 'blank' };
type OutlineSection = {
  label: string;
  title: string;
  items: { label: string | null; text: string | null; blankMarker: string | null }[];
};

export type Block =
  | { kind: 'text' | 'passage' | 'prompt'; content: string; ranges?: Range[]; instruction?: string }
  | { kind: 'table'; headers: string[]; rows: string[][] }
  | { kind: 'outline'; heading: string; instructions: string[]; sections: OutlineSection[] };

export interface Question {
  id: string;
  year: number;
  examType: 'national' | 'local';
  questionNumber: number;
  primaryCategory: string;
  subcategory: string;
  negative: boolean;
  questionBlocks: Block[];
  options: { number: number; blocks: Block[]; cells?: string[] }[];
  choiceHeaders?: string[];
  answerNumbers: number[];
  noOfficialAnswer: boolean;
  sourceImage: string;
  imagePreferred: boolean;
  learning: {
    explanation: string;
    choiceExplanations: { choiceNumber: number; explanation: string }[];
    keyConcept: string;
    beginnerExplanation: string;
    memorizationTip: string;
    difficulty: '하' | '중' | '상';
    references: { title: string; url: string }[];
  };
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
