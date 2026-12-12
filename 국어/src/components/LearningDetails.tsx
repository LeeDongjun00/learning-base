import type { Question } from '../types';


export function LearningDetails({ question }: { question: Question }) {
  const learning = question.learning;

  return <div className="space-y-4">
    <div className="rounded-xl bg-blue-50 p-4">
      <h3 className="mb-2 font-extrabold text-blue-900">{question.noOfficialAnswer ? '공식 정답 없음' : `정답 · ${question.answerNumbers[0]}번`}</h3>
      <p className="text-sm leading-6">{learning.explanation}</p>
    </div>
    <p className="text-sm"><strong>핵심 개념</strong> <span className="ml-1">{learning.keyConcept}</span></p>
    <details className="learning-detail"><summary>보기별 해설</summary>
      <ol className="space-y-3 pt-3">{learning.choiceExplanations.map(row => <li key={row.choiceNumber} className="flex gap-2 text-sm leading-6">
        <strong className="shrink-0 text-blue-700">{row.choiceNumber}번</strong>{row.explanation}
      </li>)}</ol>
    </details>
    <details className="learning-detail"><summary>쉽게 이해하기</summary><p className="pt-3 text-sm leading-6">{learning.beginnerExplanation}</p></details>
    <details className="learning-detail"><summary>암기 팁</summary><p className="pt-3 text-sm leading-6">{learning.memorizationTip}</p></details>
    {learning.references.length > 0 && <details className="learning-detail"><summary>참고 자료</summary>
      <ul className="space-y-2 pt-3 text-sm">{learning.references.map(reference => <li key={reference.url}>
        <a className="text-blue-700 underline" href={reference.url} target="_blank" rel="noreferrer">{reference.title}</a>
      </li>)}</ul>
    </details>}
    <p className="text-xs text-slate-500">AI 학습 해설 · 난도 {learning.difficulty} (편집 추정)</p>
  </div>;
}
