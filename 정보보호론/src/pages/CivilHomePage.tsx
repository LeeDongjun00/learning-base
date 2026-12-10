import {useMemo,useState} from 'react'
import {Layers3,CalendarDays,Shuffle,ArrowRight,Check,ShieldCheck} from 'lucide-react'
import {BrandIcon} from '../components/BrandIcon'
import {Capacitor} from '@capacitor/core'
import {chapters,exams,questions,selectQuestions,dataIssues,examTypeLabels} from '../services/questions'
import {useApp} from '../App'
import type {OrderMode} from '../types'

const menus=[
  {id:'exam',title:'회차별 기출',desc:'연도와 국가직·지방직 선택',icon:CalendarDays},
  {id:'recent',title:'최신 3개년',desc:'2024–2026 · 120문제',icon:Layers3},
  {id:'past',title:'과거 4개년',desc:'2020–2023 · 160문제',icon:Layers3},
  {id:'all',title:'전체 문제',desc:'2020–2026 · 280문제',icon:null},
  {id:'verified',title:'검증 완료',desc:'원문 확인이 끝난 문제',icon:ShieldCheck}
]
export function HomePage(){
  const native=Capacitor.isNativePlatform()
  const {startSession,sessions}=useApp()
  const [menu,setMenu]=useState('exam')
  const [year,setYear]=useState(exams[0]?.year??2026)
  const [examType,setExamType]=useState<'national'|'local'>('national')
  const [chapter,setChapter]=useState('')
  const [mode,setMode]=useState<OrderMode>('sequential')
  const selected=useMemo(()=>selectQuestions(menu,{year,examType,chapter}),[menu,year,examType,chapter])
  const menuInfo=menus.find(m=>m.id===menu)!
  const scope=menu==='exam'?`${year}년 ${examTypeLabels[examType]}`:chapter||({recent:'2024–2026년',past:'2020–2023년',all:'2020–2026년',verified:'검증 완료'}[menu]??'전체')
  const active=sessions.filter(s=>s.status==='active'||s.status==='paused').length
  const verifiedCount=questions.filter(q=>q.reviewStatus==='verified').length
  return <div className="home-page space-y-6"><section className="security-hero rounded-3xl bg-gradient-to-br from-emerald-800 via-emerald-600 to-lime-500 p-6 text-white shadow-lg shadow-emerald-200"><div className="flex items-start justify-between gap-3"><div><p className="text-sm text-emerald-50">9급 전산직 · 정보보호론</p><h2 className="mt-2 text-2xl font-extrabold">오늘도 한 문제씩,<br/>꾸준히 준비해요.</h2></div><BrandIcon size={62} className="rounded-2xl shadow-sm"/></div><div className="mt-5 flex gap-4 text-sm"><span><strong className="text-lg">{questions.length}</strong>문제 수록</span><span><strong className="text-lg">{active}</strong>개 이어풀기</span></div><p className="mt-3 text-xs text-emerald-50">원문 검증 {verifiedCount}문제 · 추가 검증 {questions.length-verifiedCount}문제</p></section><section className="home-menus"><div className="mb-3"><h2 className="text-xl font-extrabold">문제은행</h2><p className="muted text-sm">원하는 방식으로 학습을 시작하세요</p></div><div className="menu-grid grid grid-cols-2 gap-3 sm:grid-cols-4">{menus.map(m=><button key={m.id} onClick={()=>{setMenu(m.id);setChapter('')}} aria-pressed={menu===m.id} className={`menu-card card min-h-36 p-4 text-left ${menu===m.id?'menu-card-selected':'hover:border-emerald-200'}`}>{m.icon?<m.icon className="mb-3 text-emerald-600" size={24}/>:<BrandIcon size={24} className="mb-3 rounded-md"/>}<span className="menu-check rounded-full bg-emerald-600 p-1 text-white" aria-hidden="true"><Check size={14}/></span><strong className="block text-sm">{m.title}</strong><span className="mt-1 block text-xs text-slate-500">{m.desc}</span><span className="mt-3 inline-block rounded-full bg-emerald-50 px-2 py-1 text-xs font-bold text-emerald-700">{m.id==='exam'?questions.length:selectQuestions(m.id).length}문제</span></button>)}</div></section><section className="home-config card space-y-5 p-5"><div><h3 className="text-lg font-extrabold">{menuInfo.title}</h3><p className="muted text-sm">{menuInfo.desc}</p></div>{menu==='exam'&&<div className="grid grid-cols-2 gap-3"><label><span className="label">연도</span><select className="field" value={year} onChange={e=>setYear(Number(e.target.value))}>{[...new Set(exams.map(e=>e.year))].map(y=><option key={y} value={y}>{y}년</option>)}</select></label><label><span className="label">시험</span><select className="field" value={examType} onChange={e=>setExamType(e.target.value as 'national'|'local')}><option value="national">국가직</option><option value="local">지방직</option></select></label></div>}{menu!=='exam'&&<label><span className="label">단원</span><select className="field" value={chapter} onChange={e=>setChapter(e.target.value)}><option value="">전체 단원</option>{chapters.map(c=><option key={c} value={c}>{c} ({selectQuestions(menu,{chapter:c}).length})</option>)}</select></label>}<div><span className="label">풀이 순서</span><div className="flex gap-2">{(['sequential','random'] as OrderMode[]).map(o=><button key={o} onClick={()=>setMode(o)} className={`chip ${mode===o?'chip-active':''}`}>{o==='random'&&<Shuffle size={14} className="mr-1 inline"/>}{o==='sequential'?'순서대로':'랜덤'}</button>)}</div></div><div className="flex items-center justify-between gap-3 border-t pt-4"><span className="text-sm font-semibold text-slate-600">선택 범위 <strong className="text-emerald-700">{selected.length}문제</strong></span><button className="btn btn-primary" disabled={!selected.length} onClick={()=>void startSession(menu,menuInfo.title,scope,selected,mode,{yearRange:menu==='recent'?[2024,2026]:menu==='past'?[2020,2023]:menu==='all'?[2020,2026]:menu==='exam'?[year,year]:null,category:chapter||null})}>문제 풀기 <ArrowRight size={17}/></button></div></section><p className="px-1 text-xs leading-5 text-slate-500">국가직 140문제 · 지방직 140문제 · 데이터 오류 {dataIssues.length}건</p><p className="px-1 text-xs leading-5 text-slate-500">학습 기록과 북마크는 {native?'이 앱의 저장 공간':'이 브라우저의 저장 공간'}에 보관됩니다.</p><p className="px-1 text-xs leading-5 text-slate-500">문제·정답은 수집한 기출 자료 기준입니다. 해설은 현재 데이터에 포함되지 않았습니다.</p></div>
}

