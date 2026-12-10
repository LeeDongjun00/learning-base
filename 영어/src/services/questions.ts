import raw from '../data/questions.json';
import type { Block, OrderMode, Question } from '../types';

const allQuestions = raw.questions as Question[];
export const questionMap = new Map(allQuestions.map(question => [question.id, question]));
export const questions = raw.defaultQuestionIds.map(id => questionMap.get(id)!);
export const chapters = [...new Set(questions.map(question => question.primaryCategory))].sort((a, b) => a.localeCompare(b, 'ko'));
export const examTypeLabels = { national: '국가직', local: '지방직' } as const;
export const exams = (raw.exams as { id: string; year: number; examType: Question['examType']; paperType: string;
  questionIds: string[]; includeInDefaultBank: boolean }[]).sort((a, b) =>
  b.year - a.year || b.examType.localeCompare(a.examType) || a.paperType.localeCompare(b.paperType));

export function blockText(block: Block): string {
  if (block.kind === 'given' && block.label) return `${block.label}\n${block.content}`;
  if (block.kind === 'passage') return `${block.instruction}\n${block.content}`;
  return block.content;
}

const normalize = (text: string) => text.normalize('NFKC').toLowerCase();
const searchText = new Map(allQuestions.map(q => [q.id, normalize(
  [q.year, examTypeLabels[q.examType], q.primaryCategory, q.searchText].join(' ')
)]));

export function compareQuestions(a: Question, b: Question) {
  return a.year - b.year || a.examType.localeCompare(b.examType) ||
    a.paperType.localeCompare(b.paperType) || a.questionNumber - b.questionNumber;
}

export function selectQuestions(menu: string, options: { examId?: string; chapter?: string; query?: string } = {}) {
  const terms = normalize(options.query ?? '').trim().split(/\s+/).filter(Boolean);
  const pool = menu === 'exam'
    ? (exams.find(exam => exam.id === options.examId)?.questionIds ?? []).map(id => questionMap.get(id)!)
    : questions;
  return pool.filter(q => {
    if (menu === 'recent' && q.year < 2024) return false;
    if (menu === 'past' && q.year > 2023) return false;
    if (options.chapter && q.primaryCategory !== options.chapter) return false;
    return terms.every(term => searchText.get(q.id)?.includes(term));
  });
}

export function orderQuestions(items: Question[], mode: OrderMode, random = Math.random) {
  const ordered = [...new Map(items.map(q => [q.id, q])).values()].sort(compareQuestions);
  if (mode === 'sequential') return ordered;
  const units = new Map<string, Question[]>();
  for (const question of ordered) {
    const key = question.sharedPassageId ?? question.id;
    const unit = units.get(key) ?? [];
    unit.push(question);
    units.set(key, unit);
  }
  const shuffled = [...units.values()];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled.flat();
}
