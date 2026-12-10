import {useMemo,useState} from 'react'
import {Layers3,CalendarDays,Shuffle,ArrowRight,Check,Star} from 'lucide-react'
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
  {id:'important',title:'중요도 상',desc:'출제 빈도 기반 분류',icon:Star}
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
  const scope=menu==='exam'?`${year}년 ${examTypeLabels[examType]}`:chapter||({recent:'2024–2026년',past:'2020–2023년',all:'2020–2026년',important:'중요도 상'}[menu]??'전체')
  const active=sessions.filter(s=>s.status==='active'||s.status==='paused').length
  return <div className="home-page space-y-6"><section className="home-hero"><img src="/home-hero-approved.png" width={1726} height={911} className="home-hero-image block w-full" alt="책을 보며 공부하는 캐릭터. 오늘도 한 문제씩, 꾸준히 준비해요."/><p className="sr-only">{questions.length}문제 수록 · 현재 이어풀기 {active}개</p></section><section className="home-menus"><div className="mb-3"><h2 className="text-xl font-extrabold">문제은행</h2><p className="muted text-sm">원하는 방식으로 학습을 시작하세요</p></div><div className="menu-grid grid grid-cols-2 gap-3 sm:grid-cols-4">{menus.map(m=><button key={m.id} onClick={()=>{setMenu(m.id);setChapter('')}} aria-pressed={menu===m.id} className={`menu-card card min-h-36 p-4 text-left ${menu===m.id?'menu-card-selected':'hover:border-blue-200'}`}>{m.icon?<m.icon className="mb-3 text-blue-600" size={24}/>:<BrandIcon size={24} className="mb-3 rounded-md"/>}<span className="menu-check rounded-full bg-blue-600 p-1 text-white" aria-hidden="true"><Check size={14}/></span><strong className="block text-sm">{m.title}</strong><span className="mt-1 block text-xs text-slate-500">{m.desc}</span><span className="mt-3 inline-block rounded-full bg-blue-50 px-2 py-1 text-xs font-bold text-blue-700">{m.id==='exam'?questions.length:selectQuestions(m.id).length}문제</span></button>)}</div></section><section className="home-config card space-y-5 p-5"><div><h3 className="text-lg font-extrabold">{menuInfo.title}</h3><p className="muted text-sm">{menuInfo.desc}</p></div>{menu==='exam'&&<div className="grid grid-cols-2 gap-3"><label><span className="label">연도</span><select className="field" value={year} onChange={e=>setYear(Number(e.target.value))}>{[...new Set(exams.map(e=>e.year))].map(y=><option key={y} value={y}>{y}년</option>)}</select></label><label><span className="label">시험</span><select className="field" value={examType} onChange={e=>setExamType(e.target.value as 'national'|'local')}><option value="national">국가직</option><option value="local">지방직</option></select></label></div>}{menu!=='exam'&&<label><span className="label">단원</span><select className="field" value={chapter} onChange={e=>setChapter(e.target.value)}><option value="">전체 단원</option>{chapters.map(c=><option key={c} value={c}>{c} ({selectQuestions(menu,{chapter:c}).length})</option>)}</select></label>}<div><span className="label">풀이 순서</span><div className="flex gap-2">{(['sequential','random'] as OrderMode[]).map(o=><button key={o} onClick={()=>setMode(o)} className={`chip ${mode===o?'chip-active':''}`}>{o==='random'&&<Shuffle size={14} className="mr-1 inline"/>}{o==='sequential'?'순서대로':'랜덤'}</button>)}</div></div><div className="flex items-center justify-between gap-3 border-t pt-4"><span className="text-sm font-semibold text-slate-600">선택 범위 <strong className="text-blue-700">{selected.length}문제</strong></span><button className="btn btn-primary" disabled={!selected.length} onClick={()=>void startSession(menu,menuInfo.title,scope,selected,mode,{yearRange:menu==='recent'?[2024,2026]:menu==='past'?[2020,2023]:menu==='all'?[2020,2026]:menu==='exam'?[year,year]:null,category:chapter||null})}>문제 풀기 <ArrowRight size={17}/></button></div></section><p className="px-1 text-xs leading-5 text-slate-500">국가직 140문제 · 지방직 140문제 · 데이터 오류 {dataIssues.length}건</p><p className="px-1 text-xs leading-5 text-slate-500">학습 기록과 북마크는 {native?'이 앱의 저장 공간':'이 브라우저의 저장 공간'}에 보관됩니다.</p><p className="px-1 text-xs leading-5 text-slate-500">문제·정답은 수집한 기출 자료 기준입니다. 해설은 현재 데이터에 포함되지 않았습니다.</p></div>
}

