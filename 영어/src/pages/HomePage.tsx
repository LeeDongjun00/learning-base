import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, CalendarDays, Check, Clock3, Layers3, LibraryBig, Search, Shuffle } from 'lucide-react';
import { useApp } from '../App';
import { chapters, exams, examTypeLabels, questions, selectQuestions } from '../services/questions';
import type { OrderMode, Question } from '../types';

const menus = [
  { id: 'exam', title: '회차별 기출', description: '연도와 시험 선택', icon: CalendarDays },
  { id: 'recent', title: '최신 3개년', description: '2024–2026', icon: Layers3 },
  { id: 'past', title: '과거 4개년', description: '2020–2023', icon: Layers3 },
  { id: 'all', title: '전체 문제', description: '2020–2026', icon: LibraryBig },
];

export function HomePage() {
  const { startSession, sessions } = useApp();
  const [menu, setMenu] = useState('exam');
  const [year, setYear] = useState(exams[0].year);
  const [examType, setExamType] = useState<Question['examType']>('national');
  const [paperType, setPaperType] = useState('');
  const [chapter, setChapter] = useState('');
  const [mode, setMode] = useState<OrderMode>('sequential');
  const [query, setQuery] = useState('');
  const papers = exams.filter(exam => exam.year === year && exam.examType === examType);
  const exam = papers.find(item => item.paperType === paperType) ?? papers[0];
  const selected = useMemo(() => selectQuestions(menu, { examId: exam?.id, chapter, query }), [menu, exam?.id, chapter, query]);
  const menuInfo = menus.find(item => item.id === menu)!;
  const scope = [menu === 'exam' ? `${year}년 ${examTypeLabels[examType]} ${exam?.paperType ?? ''}형` : menuInfo.description, chapter, query.trim()].filter(Boolean).join(' · ');
  const active = sessions.filter(session => session.status === 'active' || session.status === 'paused');

  return <div className="home-page grid gap-5">
    <div className="home-intro space-y-4">
    <section className="korean-hero">
      <div className="hero-content">
        <p className="hero-kicker">2020–2026 기출</p>
        <h2>한 문제씩,<br/>영어 실력을 쌓아요</h2>
        <p className="hero-details">기본 {questions.length}문항 · {exams.length}개 책형 · 전 문항 해설</p>
      </div>
      <BookOpen size={98} strokeWidth={1.25} className="hero-book" aria-hidden="true"/>
    </section>

    {active.length > 0 && <Link to={`/study/${active[0].id}`} className="card flex items-center gap-3 p-4" aria-label="최근 학습 이어서 풀기">
      <span className="rounded-xl bg-blue-50 p-2 text-blue-700"><Clock3 size={19}/></span>
      <span className="min-w-0 flex-1"><strong className="block text-sm">이어서 풀기</strong>
        <span className="block truncate text-xs text-slate-500">{active[0].scope} · {active[0].currentIndex + 1}/{active[0].questionIds.length}문제</span></span>
      <ArrowRight size={18} className="text-blue-700"/>
    </Link>}
    </div>

    <section className="home-menus" aria-labelledby="bank-title">
      <h2 id="bank-title" className="mb-1 text-xl font-extrabold">문제은행</h2>
      <p className="muted mb-3 text-sm">풀고 싶은 범위를 선택하세요.</p>
      <div className="menu-grid grid grid-cols-2 gap-3 sm:grid-cols-3">
        {menus.map(({ id, title, description, icon: Icon }) => <button key={id} type="button" aria-pressed={menu === id}
          onClick={() => { setMenu(id); setChapter(''); }} className={`menu-card card p-3.5 text-left ${menu === id ? 'menu-card-selected' : ''}`}>
          <Icon className="mb-2 text-blue-600" size={21}/>
          <span className="menu-check rounded-full bg-blue-600 p-1 text-white" aria-hidden="true"><Check size={13}/></span>
          <strong className="block text-sm">{title}</strong><span className="block text-xs text-slate-500">{description}</span>
        </button>)}
      </div>
    </section>

    <section className="home-config card space-y-4 p-4 sm:p-5" aria-label="풀이 범위 설정">
      <h3 className="text-lg font-extrabold">{menuInfo.title}</h3>
      {menu === 'exam' && <div className="grid grid-cols-2 gap-3">
        <label><span className="label">연도</span><select aria-label="연도" className="field" value={year} onChange={event => { setYear(Number(event.target.value)); setPaperType(''); }}>
          {[...new Set(exams.map(exam => exam.year))].map(value => <option key={value} value={value}>{value}년</option>)}
        </select></label>
        <label><span className="label">시험</span><select aria-label="시험" className="field" value={examType} onChange={event => { setExamType(event.target.value as Question['examType']); setPaperType(''); }}>
          <option value="national">국가직</option><option value="local">지방직</option>
        </select></label>
        {papers.length > 1 && <label className="col-span-2"><span className="label">책형</span>
          <select aria-label="책형" className="field" value={exam?.paperType} onChange={event => setPaperType(event.target.value)}>
            {papers.map(paper => <option key={paper.id} value={paper.paperType}>{paper.paperType}형</option>)}
          </select>
        </label>}
      </div>}
      <label className="block"><span className="label">단원</span><select className="field" value={chapter} onChange={event => setChapter(event.target.value)}>
        <option value="">전체 단원</option>{chapters.map(value => <option key={value}>{value}</option>)}
      </select></label>
      <label className="block"><span className="label">문제 검색</span><span className="search-field"><Search size={17} aria-hidden="true"/>
        <input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="예: 관계사, climate, 밑줄"/>
      </span></label>
      <div><span className="label">풀이 순서</span><div className="flex gap-2">
        <button type="button" aria-pressed={mode === 'sequential'} className={`chip ${mode === 'sequential' ? 'chip-active' : ''}`} onClick={() => setMode('sequential')}>순서대로</button>
        <button type="button" aria-pressed={mode === 'random'} className={`chip ${mode === 'random' ? 'chip-active' : ''}`} onClick={() => setMode('random')}><Shuffle size={14} className="mr-1 inline"/>랜덤</button>
      </div></div>
      <div className="flex items-center justify-between gap-2 border-t pt-4">
        <p className="text-sm text-slate-600" aria-live="polite">선택 범위 <strong className="text-blue-700">{selected.length}문제</strong></p>
        <button type="button" className="btn btn-primary" disabled={!selected.length}
          onClick={() => void startSession(menu, menuInfo.title, scope, selected, mode, { yearRange: menu === 'exam' ? [year, year] : null, category: chapter || null })}>
          문제 풀기 <ArrowRight size={17}/>
        </button>
      </div>
    </section>
  </div>;
}
