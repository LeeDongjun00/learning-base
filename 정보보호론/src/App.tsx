import {createContext,useCallback,useContext,useEffect,useLayoutEffect,useState,type ReactNode} from 'react'
import {NavLink,Route,Routes,useLocation,useNavigate} from 'react-router-dom'
import {Capacitor} from '@capacitor/core'
import {Bookmark,Clock3,TriangleAlert,Settings2,Sun,Moon,type LucideIcon} from 'lucide-react'
import {BrandIcon} from './components/BrandIcon'
import {bookmarkService,sessionService} from './storage/database'
import type {Bookmark as BookmarkRecord,StudySession,OrderMode,Question} from './types'
import {createSession} from './services/sessions'
import {HomePage} from './pages/CivilHomePage'
import {BookmarkPage} from './pages/CivilBookmarkPage'
import {HistoryPage} from './pages/HistoryPage'
import {StudyPage} from './pages/CivilStudyPage'
import {CompletePage} from './pages/CompletePage'
import {WebSettingsPage} from './pages/WebSettingsPage'
import {applyWebPreferences,defaultWebPreferences,loadWebPreferences,saveWebPreferences,type WebPreferences} from './services/webSettings'

const webOnly=import.meta.env.MODE==='web'

type ContextValue={bookmarks:BookmarkRecord[];sessions:StudySession[];loading:boolean;error:string;refresh:()=>Promise<void>;toggleBookmark:(id:string)=>Promise<void>;saveSession:(s:StudySession)=>Promise<void>;deleteSession:(id:string)=>Promise<void>;startSession:(menu:string,label:string,scope:string,items:Question[],mode:OrderMode,meta?:{yearRange?:[number,number]|null;round?:number|null;category?:string|null})=>Promise<void>}
const AppContext=createContext<ContextValue|null>(null)
export function useApp(){const ctx=useContext(AppContext);if(!ctx)throw new Error('App context missing');return ctx}
function AppShell({children,preferences,onPreferencesChange}:{children:ReactNode;preferences:WebPreferences;onPreferencesChange:(value:WebPreferences)=>void}){
  const isStudy=useLocation().pathname.startsWith('/study/')
  const native=Capacitor.isNativePlatform()
  const navItems:{to:string;label:string;icon:LucideIcon|null}[]=[{to:'/',label:'문제은행',icon:null},{to:'/bookmarks',label:'시험 전 모아보기',icon:Bookmark},{to:'/history',label:'히스토리',icon:Clock3}]
  if(webOnly)navItems.push({to:'/settings',label:'설정',icon:Settings2})
  return <div className={`app-shell mx-auto min-h-screen max-w-3xl safe-bottom ${native?'native-app':''} ${isStudy?'study-shell':''}`}>
    {native&&<div className="system-bar-guard" aria-hidden="true"/>}
    <header className="app-header px-4 pb-3 sm:px-8">
      <div className="flex items-center gap-3">
        <BrandIcon size={44} className="brand-icon rounded-xl"/>
        <div><h1 className="app-title text-xl font-extrabold tracking-tight">9급 전산직 정보보호론 CBT</h1><p className="app-subtitle text-xs text-slate-500">기출로 익히고, 헷갈리는 문제를 다시</p></div>
        <nav className="desktop-nav ml-auto" aria-label="주 메뉴">{navItems.map(item=><NavLink key={item.to} to={item.to} end={item.to==='/'} className={({isActive})=>`desktop-nav-link ${isActive?'desktop-nav-active':''}`}>{item.icon&&<item.icon size={17}/>}<span>{item.label}</span></NavLink>)}{webOnly&&<button type="button" className="desktop-theme-toggle" aria-label={preferences.theme==='dark'?'밝은 테마로 변경':'어두운 테마로 변경'} title="테마 변경" onClick={()=>onPreferencesChange({...preferences,theme:preferences.theme==='dark'?'light':'dark'})}>{preferences.theme==='dark'?<Sun size={19}/>:<Moon size={19}/>}</button>}</nav>
      </div>
    </header>
    <main className="px-4 pb-8 sm:px-8">{children}</main>
    <nav className="bottom-nav fixed bottom-0 left-0 right-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur">
      <div className="mx-auto grid max-w-3xl grid-cols-3">{navItems.map(item=><NavLink key={item.to} to={item.to} end={item.to==='/'} className={({isActive})=>`flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-bold ${isActive?'text-emerald-600':'text-slate-500'}`}>{item.icon?<item.icon size={22}/>:<BrandIcon size={26} className="rounded-md"/>}{item.label}</NavLink>)}</div>
    </nav>
  </div>
}
export default function App(){
  const navigate=useNavigate()
  const [preferences,setPreferences]=useState<WebPreferences>(()=>webOnly?loadWebPreferences():{...defaultWebPreferences})
  const [bookmarks,setBookmarks]=useState<BookmarkRecord[]>([])
  const [sessions,setSessions]=useState<StudySession[]>([])
  const [loading,setLoading]=useState(true)
  const [error,setError]=useState('')
  useLayoutEffect(()=>{if(webOnly)applyWebPreferences(preferences)},[preferences])
  const changePreferences=(next:WebPreferences)=>{try{saveWebPreferences(next);setPreferences(next);setError('')}catch(e){setError(`화면 설정을 저장할 수 없습니다: ${String(e)}`)}}
  const refresh=useCallback(async()=>{try{const [b,s]=await Promise.all([bookmarkService.list(),sessionService.list()]);setBookmarks(b);setSessions(s);setError('')}catch(e){setError(`브라우저 저장소를 읽을 수 없습니다: ${String(e)}`)}finally{setLoading(false)}},[])
  useEffect(()=>{void refresh()},[refresh])
  const toggleBookmark=async(id:string)=>{try{await bookmarkService.toggle(id);await refresh()}catch(e){setError(`북마크 저장에 실패했습니다: ${String(e)}`);throw e}}
  const saveSession=async(s:StudySession)=>{try{await sessionService.save(s);await refresh()}catch(e){setError(`학습 기록 저장에 실패했습니다: ${String(e)}`);throw e}}
  const deleteSession=async(id:string)=>{try{await sessionService.remove(id);await refresh()}catch(e){setError(`학습 기록 삭제에 실패했습니다: ${String(e)}`);throw e}}
  const startSession=async(menu:string,label:string,scope:string,items:Question[],mode:OrderMode,meta:Parameters<typeof createSession>[5]={})=>{if(!items.length){setError('선택한 범위에 문제가 없습니다.');return}const s=createSession(menu,label,scope,items,mode,meta);await saveSession(s);navigate(`/study/${s.id}`)}
  return <AppContext.Provider value={{bookmarks,sessions,loading,error,refresh,toggleBookmark,saveSession,deleteSession,startSession}}><AppShell preferences={preferences} onPreferencesChange={changePreferences}>{error&&<div role="alert" className="mb-4 flex gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900"><TriangleAlert size={18}/>{error}</div>}{loading?<div className="card p-8 text-center">학습 기록을 불러오는 중입니다…</div>:<Routes><Route path="/" element={<HomePage/>}/><Route path="/bookmarks" element={<BookmarkPage/>}/><Route path="/history" element={<HistoryPage/>}/><Route path="/study/:id" element={<StudyPage/>}/><Route path="/complete/:id" element={<CompletePage/>}/>{webOnly&&<Route path="/settings" element={<WebSettingsPage preferences={preferences} onPreferencesChange={changePreferences} refresh={refresh} bookmarks={bookmarks.length} sessions={sessions.length}/>}/>}<Route path="*" element={<HomePage/>}/></Routes>}</AppShell></AppContext.Provider>
}
