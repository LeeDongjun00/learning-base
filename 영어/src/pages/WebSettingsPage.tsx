import {useRef,useState,type ChangeEvent} from 'react'
import {Download,Moon,Sun,Trash2,Upload} from 'lucide-react'
import {exams,questions} from '../services/questions'
import {clearWebData,createWebBackup,defaultWebPreferences,replaceWebData,validateWebBackup,type WebBackupData,type WebPreferences} from '../services/webSettings'

type Props={preferences:WebPreferences;onPreferencesChange:(value:WebPreferences)=>void;refresh:()=>Promise<void>;bookmarks:number;sessions:number}

export function WebSettingsPage({preferences,onPreferencesChange,refresh,bookmarks,sessions}:Props){
  const fileInput=useRef<HTMLInputElement>(null)
  const [pendingImport,setPendingImport]=useState<WebBackupData|null>(null)
  const [pendingClear,setPendingClear]=useState(false)
  const [busy,setBusy]=useState(false)
  const [notice,setNotice]=useState('')
  const [failure,setFailure]=useState('')

  const exportData=async()=>{
    setBusy(true);setFailure('');setNotice('')
    try{
      const payload=await createWebBackup()
      const url=URL.createObjectURL(new Blob([JSON.stringify(payload,null,2)],{type:'application/json'}))
      const link=document.createElement('a')
      link.href=url;link.download=`english-cbt-backup-${new Date().toISOString().slice(0,10)}.json`
      document.body.append(link);link.click();link.remove()
      window.setTimeout(()=>URL.revokeObjectURL(url),30000)
      setNotice('학습 기록 백업 파일을 내려받았습니다.')
    }catch(e){setFailure(`내보내기에 실패했습니다: ${String(e)}`)}finally{setBusy(false)}
  }

  const chooseImport=async(event:ChangeEvent<HTMLInputElement>)=>{
    const file=event.target.files?.[0]
    event.target.value=''
    if(!file)return
    setFailure('');setNotice('');setPendingImport(null)
    try{
      if(file.size>20*1024*1024)throw Error('20MB 이하의 JSON 파일을 선택하세요.')
      setPendingImport(validateWebBackup(JSON.parse(await file.text())))
    }catch(e){setFailure(`가져오기 실패: ${e instanceof Error?e.message:String(e)}`)}
  }

  const confirmImport=async()=>{
    if(!pendingImport)return
    setBusy(true);setFailure('')
    try{
      await replaceWebData(pendingImport)
      onPreferencesChange(pendingImport.prefs)
      await refresh()
      setPendingImport(null)
      setNotice('백업 기록을 복원했습니다.')
    }catch(e){setFailure(`가져오기에 실패했습니다: ${String(e)}`)}finally{setBusy(false)}
  }

  const confirmClear=async()=>{
    setBusy(true);setFailure('')
    try{
      await clearWebData()
      onPreferencesChange({...defaultWebPreferences})
      await refresh()
      setPendingClear(false)
      setNotice('학습 데이터가 초기화되었습니다.')
    }catch(e){setFailure(`초기화에 실패했습니다: ${String(e)}`)}finally{setBusy(false)}
  }

  return <div className="settings-page space-y-7">
    <header><p className="text-xs font-extrabold uppercase tracking-widest text-blue-700">학습 환경</p><h2 className="mt-2 text-3xl font-extrabold">설정 및 백업</h2><p className="muted mt-2 text-sm">학습 기록은 이 브라우저의 저장 공간에 보관됩니다.</p></header>
    {failure&&<p role="alert" className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">{failure}</p>}
    {notice&&<p role="status" className="rounded-xl border border-green-200 bg-green-50 p-4 text-sm text-green-800">{notice}</p>}
    <section className="card space-y-5 p-6"><div><h3 className="text-lg font-extrabold">화면 배치</h3><p className="muted mt-1 text-sm">읽기 편한 테마와 화면 위치를 선택하세요.</p></div><div><span className="label">테마</span><div className="flex flex-wrap gap-2"><button type="button" aria-pressed={preferences.theme==='light'} className={`chip ${preferences.theme==='light'?'chip-active':''}`} onClick={()=>onPreferencesChange({...preferences,theme:'light'})}><Sun size={17} className="mr-1 inline"/> 밝게</button><button type="button" aria-pressed={preferences.theme==='dark'} className={`chip ${preferences.theme==='dark'?'chip-active':''}`} onClick={()=>onPreferencesChange({...preferences,theme:'dark'})}><Moon size={17} className="mr-1 inline"/> 어둡게</button></div></div><div className="border-t border-slate-200 pt-5"><label className="inline-flex cursor-pointer items-center gap-3 font-bold"><input type="checkbox" checked={preferences.leftAligned} onChange={event=>onPreferencesChange({...preferences,leftAligned:event.target.checked})} className="h-5 w-5 accent-blue-600"/><span>좌로 밀착</span></label><p className="muted mt-2 text-sm">화면을 왼쪽에 붙여 오른쪽에 다른 창을 놓을 공간을 만듭니다.</p></div></section>
    <section><h3 className="mb-3 text-xl font-extrabold">학습 데이터</h3><div className="card space-y-5 p-6"><p className="muted text-sm leading-6">현재 북마크 {bookmarks}개와 학습 세션 {sessions}개가 이 브라우저에 저장돼 있습니다. 중요한 기록은 JSON 파일로 백업하세요.</p><div className="flex flex-wrap gap-2"><button type="button" className="btn btn-primary" disabled={busy} onClick={()=>void exportData()}><Download size={17}/>기록 내보내기</button><button type="button" className="btn btn-soft" disabled={busy} onClick={()=>fileInput.current?.click()}><Upload size={17}/>기록 가져오기</button><button type="button" className="btn border border-red-200 bg-red-50 text-red-700" disabled={busy} onClick={()=>setPendingClear(true)}><Trash2 size={17}/>학습 데이터 초기화</button></div><input ref={fileInput} type="file" accept="application/json,.json" className="hidden" aria-label="백업 JSON 파일" onChange={event=>void chooseImport(event)}/><p className="muted text-xs leading-5">가져오기는 현재 북마크와 학습 세션을 백업 파일의 내용으로 교체합니다. 원본 문제은행은 변경되지 않습니다.</p></div></section>
    <section><h3 className="mb-3 text-xl font-extrabold">문제은행</h3><div className="card space-y-3 p-6"><p className="font-semibold">총 {questions.length}문항 · {exams.length}회차 · 2020–2026년</p><p className="muted text-sm">국가직 {questions.filter(q=>q.examType==='national').length}문항 · 지방직 {questions.filter(q=>q.examType==='local').length}문항</p><p className="muted text-xs leading-5">문제와 원문 이미지은 웹앱에 포함돼 있습니다. 학습 기록은 Android 앱과 자동 동기화되지 않습니다.</p></div></section>
    {(pendingImport||pendingClear)&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-5"><div role="dialog" aria-modal="true" aria-labelledby="settings-confirm-title" className="card w-full max-w-md p-6"><h3 id="settings-confirm-title" className="text-lg font-extrabold">{pendingImport?'현재 기록을 백업으로 교체할까요?':'학습 데이터를 초기화할까요?'}</h3><p className="muted mt-3 text-sm leading-6">{pendingImport?`백업의 북마크 ${pendingImport.bookmarks.length}개와 학습 세션 ${pendingImport.sessions.length}개로 현재 기록을 교체합니다.`:`북마크 ${bookmarks}개와 학습 세션 ${sessions}개를 삭제합니다. 먼저 기록을 내보내면 다시 가져올 수 있습니다.`}</p><div className="mt-6 flex gap-2"><button type="button" className="btn btn-plain flex-1" disabled={busy} onClick={()=>{setPendingImport(null);setPendingClear(false)}}>취소</button><button type="button" className={`btn flex-1 ${pendingImport?'btn-primary':'bg-red-600 text-white'}`} disabled={busy} onClick={()=>void (pendingImport?confirmImport():confirmClear())}>{pendingImport?'교체하기':'초기화'}</button></div></div></div>}
  </div>
}
