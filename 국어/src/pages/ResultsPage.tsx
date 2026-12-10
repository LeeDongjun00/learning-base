import { Link, useParams } from 'react-router-dom';
import { CircleCheck } from 'lucide-react';
import { useApp } from '../App';
import { questionMap } from '../services/questions';

export function CompletePage() {
  const { id } = useParams();
  const { sessions, startSession } = useApp();
  const session = sessions.find(item => item.id === id && item.status === 'completed');
  if (!session) return <div className="card p-6">완료 기록을 찾을 수 없습니다. <Link to="/history" className="text-blue-700 underline">히스토리</Link></div>;
  const items = session.questionIds.map(questionId => questionMap.get(questionId)).filter(question => question !== undefined);
  const scorable = items.filter(question => !question.noOfficialAnswer);
  const selected = session.selectedAnswerNumbers ?? {};
  const attempted = scorable.filter(question => selected[question.id] !== undefined);
  const correct = attempted.filter(question => question.answerNumbers.includes(selected[question.id])).length;
  const wrong = attempted.filter(question => !question.answerNumbers.includes(selected[question.id]));
  const excluded = items.length - scorable.length;

  return <section className="card space-y-5 p-5 text-center sm:p-7">
    <CircleCheck className="mx-auto text-blue-600" size={46}/>
    <div><h2 className="text-2xl font-extrabold">학습을 마쳤어요!</h2><p className="muted mt-1 text-sm">{session.label} · {session.scope}</p></div>
    <dl className="grid grid-cols-3 gap-2 text-sm">
      <div className="rounded-xl bg-blue-50 p-3"><dt>맞힌 문제</dt><dd className="text-xl font-extrabold text-blue-700">{correct} / {scorable.length}</dd></div>
      <div className="rounded-xl bg-slate-50 p-3"><dt>응답</dt><dd className="text-xl font-extrabold">{attempted.length}</dd></div>
      <div className="rounded-xl bg-slate-50 p-3"><dt>미응답</dt><dd className="text-xl font-extrabold">{scorable.length - attempted.length}</dd></div>
    </dl>
    {excluded > 0 && <p className="text-sm text-slate-600">공식 정답 없음 {excluded}문항은 채점에서 제외했습니다.</p>}
    <div className="flex flex-col gap-2">
      {wrong.length > 0 && <button type="button" className="btn btn-primary"
        onClick={() => void startSession('incorrect', '오답 다시 풀기', session.scope, wrong, 'sequential')}>오답 {wrong.length}문제 다시 풀기</button>}
      <button type="button" className="btn btn-soft" onClick={() => void startSession(session.menuType, session.label, session.scope, items, session.orderMode,
        { yearRange: session.yearRange, round: session.round, category: session.category })}>동일 범위 다시 풀기</button>
      <Link to="/bookmarks" className="btn btn-plain">시험 전 모아보기</Link>
      <Link to="/" className="btn btn-plain">문제은행으로 이동</Link>
    </div>
  </section>;
}
