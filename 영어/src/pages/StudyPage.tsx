import '../../../study-library/question-copy.js';
import { useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Bookmark, ChevronLeft, ChevronRight, Eye, EyeOff } from 'lucide-react';
import { useApp } from '../App';
import { Blocks } from '../components/Blocks';
import { LearningDetails } from '../components/LearningDetails';
import { OriginalPage } from '../components/OriginalPage';
import { PaperQuestion } from '../components/PaperQuestion';
import { examTypeLabels, questionMap } from '../services/questions';
import { updateSession } from '../services/sessions';
import type { StudySession } from '../types';

const optionSymbols = ['①', '②', '③', '④'];

export function StudyPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { sessions, bookmarks, toggleBookmark, saveSession } = useApp();
  const session = sessions.find(item => item.id === id);
  const [busy, setBusy] = useState(false);
  const [reading, setReading] = useState(false);
  const [paperZoom, setPaperZoom] = useState(100);
  const lock = useRef(false);
  const questionTop = useRef<HTMLElement>(null);
  const answerPanel = useRef<HTMLElement>(null);
  const discardDialog = useRef<HTMLDialogElement>(null);

  if (!session || session.status === 'discarded') return <div className="card p-6">학습 기록을 찾을 수 없습니다. <Link className="text-blue-700 underline" to="/history">히스토리</Link></div>;
  if (session.status === 'completed') return <div className="card p-6">완료한 학습입니다. <Link className="text-blue-700 underline" to={`/complete/${id}`}>완료 기록 보기</Link></div>;
  const qid = session.questionIds[session.currentIndex];
  const question = questionMap.get(qid);
  if (!question) return <div className="card p-6">문제를 찾을 수 없습니다. <Link className="text-blue-700 underline" to="/">문제은행</Link></div>;

  const total = session.questionIds.length;
  const selected = session.selectedAnswerNumbers?.[qid];
  const revealed = session.revealedAnswerIds.includes(qid);
  const marked = bookmarks.some(bookmark => bookmark.questionId === qid);
  const correct = selected !== undefined && question.answerNumbers.includes(selected);
  const visited = session.visitedQuestionIds.length;

  async function commit(patch: Partial<StudySession>, after?: () => void) {
    if (lock.current || !session) return;
    lock.current = true;
    setBusy(true);
    try {
      if (await saveSession(updateSession(session, { status: 'active', ...patch }))) after?.();
    } finally { lock.current = false; setBusy(false); }
  }

  function move(index: number) {
    if (!session || index < 0 || index >= total) return;
    const next = session.questionIds[index];
    void commit({ currentIndex: index, visitedQuestionIds: [...new Set([...session.visitedQuestionIds, next])] },
      () => requestAnimationFrame(() => questionTop.current?.scrollIntoView({ block: 'start' })));
  }

  function choose(number: number) {
    if (!session) return;
    void commit({ selectedAnswerNumbers: { ...session.selectedAnswerNumbers, [qid]: number },
      revealedAnswerIds: [...new Set([...session.revealedAnswerIds, qid])] },
      () => requestAnimationFrame(() => answerPanel.current?.scrollIntoView({ block: 'nearest' })));
  }

  function toggleAnswer() {
    if (!session) return;
    if (!revealed) { void commit({ revealedAnswerIds: [...session.revealedAnswerIds, qid] }); return; }
    const selections = { ...session.selectedAnswerNumbers };
    delete selections[qid];
    void commit({ selectedAnswerNumbers: selections, revealedAnswerIds: session.revealedAnswerIds.filter(item => item !== qid) });
  }

  return <div className="study-page grid gap-3">
    <div className="study-heading flex items-start justify-between gap-3">
      <div className="min-w-0"><p className="truncate text-xs font-bold text-blue-700">{session.label} · {session.scope}</p>
        <h2 className="study-count mt-1 text-xl font-extrabold">{session.currentIndex + 1} / {total} 문제</h2></div>
      <button type="button" className={`icon-button ${marked ? 'bg-blue-50 text-blue-700' : 'bg-white text-slate-600'}`} aria-pressed={marked}
        aria-label={marked ? '북마크 해제' : '북마크 등록'} onClick={() => void toggleBookmark(qid)}><Bookmark size={22} fill={marked ? 'currentColor' : 'none'}/></button>
    </div>
    <div className="study-jump flex items-center gap-3">
      <progress value={visited} max={total} aria-label={`방문 ${visited} / ${total}문제`} className="study-progress min-w-0 flex-1"/>
      <select className="field question-jump" aria-label="문제로 이동" value={session.currentIndex} disabled={busy} onChange={event => move(Number(event.target.value))}>
        {session.questionIds.map((questionId, index) => <option key={questionId} value={index}>{index + 1}번으로 이동</option>)}
      </select>
    </div>
    <article ref={questionTop} className="question-card card overflow-hidden" data-question-id={qid}>
      <header className="question-card-header border-b border-slate-100 px-4 py-3 text-xs font-bold text-slate-600">
        {question.year}년 {examTypeLabels[question.examType]} {question.paperType}형 · 원문 {question.questionNumber}번 · {question.primaryCategory}
      </header>
      <div className="question-body space-y-4 p-4 sm:p-6">
        <div className="flex flex-wrap items-center gap-2">
          <div className="paper-mode" role="group" aria-label="문제 표시 방식">
            <button type="button" aria-pressed={!reading} onClick={() => setReading(false)}>시험지 모드</button>
            <button type="button" aria-pressed={reading} onClick={() => setReading(true)}>읽기 모드</button>
          </div>
          {question.negative && <span className="rounded-lg bg-amber-100 px-2 py-1 text-xs font-bold text-amber-900">부정 발문</span>}
          {question.noOfficialAnswer && <span className="rounded-lg bg-slate-100 px-2 py-1 text-xs font-bold text-slate-600">채점 제외</span>}
        </div>
        {!reading ? <PaperQuestion key={qid} question={question} busy={busy} selected={selected} revealed={revealed}
          choose={choose} showReading={() => setReading(true)} zoom={paperZoom} setZoom={setPaperZoom}/> : <>
        <div className="reading-content"><Blocks blocks={question.questionBlocks}/></div>
        <div className="space-y-2" aria-label="선택지">
          {question.options.map(option => {
            const isAnswer = revealed && question.answerNumbers.includes(option.number);
            const isWrong = revealed && !question.noOfficialAnswer && selected === option.number && !isAnswer;
            return <button type="button" key={option.number} disabled={busy} aria-pressed={selected === option.number} onClick={() => choose(option.number)}
              className={`option-choice flex w-full gap-2 rounded-xl border p-3 text-left ${isAnswer ? 'option-correct' : isWrong ? 'option-wrong' : selected === option.number ? 'border-blue-500 bg-blue-50' : 'border-slate-200'}`}>
              <span className="shrink-0 font-extrabold text-blue-700">{optionSymbols[option.number - 1]}</span>
              <div className="min-w-0 flex-1">
                {option.pair ? <span className="paired-choice">{option.pair.map((value, index) =>
                  <span key={index}><strong>({'AB'[index]})</strong> {value}</span>)}</span>
                  : question.taskType === 'sentence_insertion' ? '삽입 위치' : <Blocks blocks={option.blocks}/>}
              </div>
              {isAnswer && <span className="option-result">정답</span>}{isWrong && <span className="option-result">오답</span>}
            </button>;
          })}
        </div></>}
        <div className="flex flex-wrap gap-2" aria-label="원본 PDF 이미지">
          {question.sourceImages.map((image, index) => <OriginalPage key={`${qid}-${index}`}
            src={`${import.meta.env.BASE_URL}${image.path}`} label={image.label}/>)}
        </div>
      </div>
    </article>
    <div className="study-panels space-y-3">
    <section ref={answerPanel} className="answer-card card space-y-4 p-4 sm:p-6" aria-label="정답과 해설">
      <button type="button" className={`btn w-full ${revealed ? 'btn-plain' : 'btn-primary'}`} disabled={busy} aria-expanded={revealed} onClick={toggleAnswer}>
        {revealed ? <><EyeOff size={18}/> 정답 다시 가리기</> : <><Eye size={18}/> 정답 보기</>}
      </button>
      {revealed && selected !== undefined && <p role="status" className={`rounded-xl border p-3 text-sm font-bold ${question.noOfficialAnswer ? 'bg-slate-50 text-slate-700' : correct ? 'feedback-correct' : 'feedback-wrong'}`}>
        {question.noOfficialAnswer ? '공식 정답 없음 · 채점에서 제외합니다.' : correct ? `정답입니다. ${selected}번을 선택했습니다.` : `오답입니다. ${selected}번을 선택했습니다.`}
      </p>}
      {revealed && <>
        <div ref={node => window.StudyCopy.mount(node, "영어", question, selected)} />
        <LearningDetails key={qid} question={question}/>
      </>}
    </section>
    <div className="card study-controls grid grid-cols-2 gap-2 p-3">
      <button type="button" className="btn btn-plain" disabled={busy || session.currentIndex === 0} onClick={() => move(session.currentIndex - 1)}><ChevronLeft size={18}/> 이전 문제</button>
      {session.currentIndex === total - 1 ? <button type="button" className="btn btn-primary" disabled={busy}
        onClick={() => void commit({ status: 'completed', completedAt: new Date().toISOString() }, () => navigate(`/complete/${session.id}`))}>학습 완료</button>
        : <button type="button" className="btn btn-primary" disabled={busy} onClick={() => move(session.currentIndex + 1)}>다음 문제 <ChevronRight size={18}/></button>}
      <button type="button" className="btn btn-plain" disabled={busy} onClick={() => discardDialog.current?.showModal()}>그만 풀기</button>
      <button type="button" className="btn btn-soft" disabled={busy} onClick={() => void commit({ status: 'paused' }, () => navigate('/'))}>저장하고 나가기</button>
    </div>
    </div>
    <dialog ref={discardDialog} className="discard-dialog card p-5" aria-label="학습 그만두기">
      <h3 className="text-lg font-extrabold">학습을 그만둘까요?</h3>
      <p className="mt-2 text-sm text-slate-600">이 세션을 이어풀기 목록에서 제외합니다.</p>
      <div className="mt-4 flex gap-2">
        <button type="button" className="btn btn-plain flex-1" onClick={() => discardDialog.current?.close()}>계속 풀기</button>
        <button type="button" className="btn flex-1 bg-red-600 text-white" onClick={() => { discardDialog.current?.close(); void commit({ status: 'discarded' }, () => navigate('/')); }}>그만 풀기</button>
      </div>
    </dialog>
  </div>;
}
