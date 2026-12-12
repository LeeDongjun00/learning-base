import type { Question } from '../types';


export function LearningDetails({ question }: { question: Question }) {
  const learning = question.learning;

  return <div className="space-y-4">
    <div className="rounded-xl bg-blue-50 p-4">
      <h3 className="mb-2 font-extrabold text-blue-900">{question.noOfficialAnswer ? '공식 정답 없음' : `정답 · ${question.answerNumbers[0]}번`}</h3>
      <p className="text-sm leading-6">{learning.explanation}</p>
    </div>
    <p className="text-xs text-slate-500">공식 최종 정답 · AI 학습 해설</p>
  </div>;
}
