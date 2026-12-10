import raw from '../data/questions.json';
import type { Block, OrderMode, Question } from '../types';

export const questions = raw as Question[];
export const questionMap = new Map(questions.map(question => [question.id, question]));
export const chapters = [...new Set(questions.map(question => question.primaryCategory))].sort((a, b) => a.localeCompare(b, 'ko'));
export const examTypeLabels = { national: '국가직', local: '지방직' } as const;
export const exams = [...new Map(questions.map(q => [`${q.year}-${q.examType}`, { year: q.year, examType: q.examType }])).values()]
  .sort((a, b) => b.year - a.year || a.examType.localeCompare(b.examType));

export function blockText(block: Block): string {
  if (block.kind === 'table') return [block.headers, ...block.rows].map(row => row.join(' | ')).join('\n');
  if (block.kind === 'outline') return [block.heading, ...block.instructions,
    ...block.sections.flatMap(section => [section.title, ...section.items.map(item => item.text ?? '빈칸')])].join('\n');
  return block.content;
}

const normalize = (text: string) => text.normalize('NFKC').toLocaleLowerCase('ko');
const searchText = new Map(questions.map(q => [q.id, normalize([
  q.year, examTypeLabels[q.examType], q.primaryCategory, q.subcategory,
  ...q.questionBlocks.map(blockText), ...q.options.flatMap(option => option.blocks.map(blockText)),
].join(' '))]));

export function compareQuestions(a: Question, b: Question) {
  return a.year - b.year || a.examType.localeCompare(b.examType) || a.questionNumber - b.questionNumber;
}

export function selectQuestions(menu: string, options: { year?: number; examType?: Question['examType']; chapter?: string; query?: string } = {}) {
  const terms = normalize(options.query ?? '').trim().split(/\s+/).filter(Boolean);
  return questions.filter(q => {
    if (menu === 'exam' && (q.year !== options.year || q.examType !== options.examType)) return false;
    if (menu === 'recent' && q.year < 2024) return false;
    if (menu === 'past' && q.year > 2023) return false;
    if (menu === 'advanced' && q.learning.difficulty !== '상') return false;
    if (options.chapter && q.primaryCategory !== options.chapter) return false;
    return terms.every(term => searchText.get(q.id)?.includes(term));
  }).sort(compareQuestions);
}

export function orderQuestions(items: Question[], mode: OrderMode, random = Math.random) {
  const ordered = [...new Map(items.map(q => [q.id, q])).values()].sort(compareQuestions);
  if (mode === 'random') for (let i = ordered.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [ordered[i], ordered[j]] = [ordered[j], ordered[i]];
  }
  return ordered;
}
