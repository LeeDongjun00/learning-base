import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { NavLink, Route, Routes, useLocation, useNavigate } from 'react-router-dom';
import { Capacitor } from '@capacitor/core';
import { Bookmark, Clock3, LibraryBig, Moon, Settings2, Sun } from 'lucide-react';
import { BrandIcon } from './components/BrandIcon';
import { HomePage } from './pages/HomePage';
import { BookmarkPage } from './pages/CivilBookmarkPage';
import { HistoryPage } from './pages/HistoryPage';
import { StudyPage } from './pages/StudyPage';
import { CompletePage } from './pages/ResultsPage';
import { WebSettingsPage } from './pages/WebSettingsPage';
import { createSession } from './services/sessions';
import { applyWebPreferences, defaultWebPreferences, loadWebPreferences, saveWebPreferences, type WebPreferences } from './services/webSettings';
import { bookmarkService, sessionService } from './storage/database';
import type { Bookmark as BookmarkRecord, StudySession } from './types';

type ContextValue = {
  bookmarks: BookmarkRecord[];
  sessions: StudySession[];
  toggleBookmark: (id: string) => Promise<void>;
  saveSession: (session: StudySession) => Promise<boolean>;
  deleteSession: (id: string) => Promise<void>;
  startSession: (...args: Parameters<typeof createSession>) => Promise<void>;
};
const AppContext = createContext<ContextValue | null>(null);

export function useApp() {
  const context = useContext(AppContext);
  if (!context) throw new Error('Missing study context');
  return context;
}

const webBuild = import.meta.env.MODE === 'web';
const navItems = [
  { to: '/', label: '문제은행', icon: LibraryBig },
  { to: '/bookmarks', label: '시험 전 모아보기', icon: Bookmark },
  { to: '/history', label: '히스토리', icon: Clock3 },
  ...(webBuild ? [{ to: '/settings', label: '설정', icon: Settings2 }] : []),
];

export default function App() {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [bookmarks, setBookmarks] = useState<BookmarkRecord[]>([]);
  const [sessions, setSessions] = useState<StudySession[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [preferences, setPreferences] = useState(() => webBuild ? loadWebPreferences() : defaultWebPreferences);
  const starting = useRef(false);
  const native = Capacitor.isNativePlatform();

  const refresh = useCallback(async () => {
    const [savedBookmarks, savedSessions] = await Promise.all([bookmarkService.list(), sessionService.list()]);
    setBookmarks(savedBookmarks);
    setSessions(savedSessions);
  }, []);

  useEffect(() => {
    void refresh().catch(() => setError('학습 기록을 읽을 수 없습니다. 앱을 다시 열어 주세요.')).finally(() => setLoading(false));
  }, [refresh]);
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  useLayoutEffect(() => { if (webBuild) applyWebPreferences(preferences); }, [preferences]);

  function changePreferences(next: WebPreferences) {
    try {
      saveWebPreferences(next);
      setPreferences(next);
    } catch {
      setError('화면 설정을 저장하지 못했습니다.');
    }
  }

  async function save(action: () => Promise<unknown>, message: string) {
    try {
      await action();
      await refresh();
      setError('');
      return true;
    } catch {
      setError(message);
      return false;
    }
  }

  const saveSession = (session: StudySession) => save(() => sessionService.save(session), '풀이 기록을 저장하지 못했습니다. 다시 시도해 주세요.');
  const context: ContextValue = {
    bookmarks, sessions, saveSession,
    async toggleBookmark(id) { await save(() => bookmarkService.toggle(id), '북마크를 저장하지 못했습니다.'); },
    async deleteSession(id) { await save(() => sessionService.remove(id), '학습 기록을 삭제하지 못했습니다.'); },
    async startSession(...args) {
      if (starting.current || !args[3].length) return;
      starting.current = true;
      try {
        const session = createSession(...args);
        if (await saveSession(session)) navigate(`/study/${session.id}`);
      } finally { starting.current = false; }
    },
  };

  return <AppContext.Provider value={context}>
    <div className={`app-shell mx-auto min-h-screen max-w-3xl safe-bottom ${native ? 'native-app' : ''} ${pathname.startsWith('/study/') ? 'study-shell' : ''}`}>
      {native && <div className="system-bar-guard" aria-hidden="true"/>}
      <header className="app-header px-4 pb-4 sm:px-8">
        <div className="flex items-center gap-3">
          <BrandIcon className="brand-icon rounded-xl"/>
          <div><h1 className="app-title text-xl font-extrabold tracking-tight">9급 국어 CBT</h1><p className="app-subtitle text-xs text-slate-500">국가직·지방직 기출 학습</p></div>
          {webBuild && <nav className="desktop-nav ml-auto" aria-label="주 메뉴">
            {navItems.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} end={to === '/'}
              className="desktop-nav-link"><Icon size={17}/>{label}</NavLink>)}
            <button type="button" className="icon-button desktop-theme-toggle"
              aria-label={preferences.theme === 'dark' ? '밝은 테마로 변경' : '어두운 테마로 변경'}
              onClick={() => changePreferences({ ...preferences, theme: preferences.theme === 'dark' ? 'light' : 'dark' })}>
              {preferences.theme === 'dark' ? <Sun size={19}/> : <Moon size={19}/>}
            </button>
          </nav>}
        </div>
      </header>
      <main className="px-4 pb-8 sm:px-8">
        {error && <p role="alert" className="mb-4 rounded-xl bg-amber-50 p-3 text-sm text-amber-900">{error}</p>}
        {loading ? <p className="card p-8 text-center">학습 기록을 불러오는 중입니다…</p> : <Routes>
          <Route path="/" element={<HomePage/>}/>
          <Route path="/bookmarks" element={<BookmarkPage/>}/>
          <Route path="/history" element={<HistoryPage/>}/>
          <Route path="/study/:id" element={<StudyPage/>}/>
          <Route path="/complete/:id" element={<CompletePage/>}/>
          {webBuild && <Route path="/settings" element={<WebSettingsPage preferences={preferences}
            onPreferencesChange={changePreferences} refresh={refresh} bookmarks={bookmarks.length} sessions={sessions.length}/>}/>}
          <Route path="*" element={<HomePage/>}/>
        </Routes>}
      </main>
      <nav className="bottom-nav fixed inset-x-0 bottom-0 z-30 border-t border-slate-200 bg-white/95 backdrop-blur" aria-label="주 메뉴">
        <div className="mx-auto grid max-w-3xl grid-cols-3">
          {navItems.map(({ to, label, icon: Icon }) => <NavLink key={to} to={to} end={to === '/'}
            className={({ isActive }) => `flex min-h-16 flex-col items-center justify-center gap-1 text-xs font-bold ${isActive ? 'text-blue-700' : 'text-slate-600'}`}>
            <Icon size={21}/>{label}
          </NavLink>)}
        </div>
      </nav>
    </div>
  </AppContext.Provider>;
}
