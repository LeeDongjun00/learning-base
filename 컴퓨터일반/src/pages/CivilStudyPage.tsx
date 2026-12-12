import '../../../study-library/question-copy.js';
import {useEffect,useRef,useState} from 'react'
import {Link,useNavigate,useParams} from 'react-router-dom'
import {Bookmark,ChevronLeft,ChevronRight,Eye,EyeOff,MessageCircleQuestion} from 'lucide-react'
import {Capacitor} from '@capacitor/core'
import {useApp} from '../App'
import {questionMap,examTypeLabels} from '../services/questions'
import {updateSession} from '../services/sessions'
import {questionPrompt} from '../services/questionPrompt'
import {Blocks} from '../components/Blocks'
import type {StudySession} from '../types'

export function StudyPage(){
  const {id}=useParams();const navigate=useNavigate();const {sessions,bookmarks,toggleBookmark,saveSession}=useApp();const session=sessions.find(s=>s.id===id)
  const [pending,setPending]=useState(false);const [busy,setBusy]=useState(false);const [gptNotice,setGptNotice]=useState('');const [manualPrompt,setManualPrompt]=useState('');const questionTop=useRef<HTMLElement>(null)
  useEffect(()=>{if(session?.status==='paused')void saveSession(updateSession(session,{status:'active'}))},[id])
  useEffect(()=>{setGptNotice('');setManualPrompt('')},[id,session?.currentIndex])
  if(!session)return <div className="card p-8 text-center">학습 기록을 찾을 수 없습니다. <Link className="text-blue-600 underline" to="/history">히스토리로 이동</Link></div>
  if(session.status==='completed')return <div className="card p-8 text-center">완료한 학습입니다. <Link className="text-blue-600 underline" to={`/complete/${id}`}>완료 화면 보기</Link></div>
  const qid=session.questionIds[session.currentIndex];const question=questionMap.get(qid);const total=session.questionIds.length;const revealed=session.revealedAnswerIds.includes(qid);const selected=session.selectedAnswerNumbers?.[qid];const marked=bookmarks.some(b=>b.questionId===qid)
  const commit=async(patch:Partial<StudySession>,to?:string,scroll=false)=>{if(busy)return;setBusy(true);try{await saveSession(updateSession(session,patch));if(to)navigate(to);else if(scroll)requestAnimationFrame(()=>questionTop.current?.scrollIntoView({behavior:'smooth',block:'start'}))}finally{setBusy(false)}}
  const move=(index:number)=>{const next=session.questionIds[index];void commit({currentIndex:index,visitedQuestionIds:[...new Set([...session.visitedQuestionIds,next])]},undefined,true)}
  const pause=()=>void commit({status:'paused'},'/')
  const discard=()=>{setPending(false);void commit({status:'discarded'},'/')}
  const finish=()=>void commit({status:'completed',completedAt:new Date().toISOString()},`/complete/${session.id}`)
  const choose=(number:number)=>void commit({selectedAnswerNumbers:{...session.selectedAnswerNumbers,[qid]:number},revealedAnswerIds:[...new Set([...session.revealedAnswerIds,qid])]})
  const toggleAnswer=()=>{if(!revealed){void commit({revealedAnswerIds:[...session.revealedAnswerIds,qid]});return}const selectedAnswerNumbers={...session.selectedAnswerNumbers};delete selectedAnswerNumbers[qid];void commit({revealedAnswerIds:session.revealedAnswerIds.filter(x=>x!==qid),selectedAnswerNumbers})}
  const askGpt=()=>{
    if(!question)return
    const prompt=questionPrompt(question)
    const input=document.createElement('textarea')
    input.value=prompt
    input.setAttribute('readonly','')
    input.style.cssText='position:fixed;left:-9999px;top:0'
    document.body.appendChild(input)
    input.select()
    let copied=false
    try{copied=document.execCommand('copy')}catch{copied=false}
    input.remove()
    if(copied){setGptNotice('문제를 복사했습니다. ChatGPT 입력창에 붙여넣으세요.');setManualPrompt('')}
    else if(navigator.clipboard?.writeText){void navigator.clipboard.writeText(prompt).then(()=>{setGptNotice('문제를 복사했습니다. ChatGPT 입력창에 붙여넣으세요.');setManualPrompt('')}).catch(()=>{setGptNotice('자동 복사에 실패했습니다. 아래 내용을 직접 복사해 주세요.');setManualPrompt(prompt)})}
    else{setGptNotice('자동 복사에 실패했습니다. 아래 내용을 직접 복사해 주세요.');setManualPrompt(prompt)}
    if(Capacitor.isNativePlatform())window.location.assign('https://chatgpt.com/')
    else{const tab=window.open('https://chatgpt.com/','_blank');if(tab)tab.opener=null}
  }
  if(!question)return <div className="card space-y-3 p-6"><h2 className="font-bold">원본 문제를 찾을 수 없습니다</h2><p className="text-sm text-slate-600">문제 ID: {qid||'없음'}</p><button className="btn btn-soft" onClick={pause}>문제은행으로</button></div>
  const answers=question.options.filter(o=>question.answerNumbers.includes(o.number))
  const correct=selected!==undefined&&question.answerNumbers.includes(selected)
  return <div className="study-page sm:space-y-4"><div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold text-blue-700">{session.label} · {session.scope}</p><h2 className="study-count mt-1 text-xl font-extrabold">{session.currentIndex+1} / {total} 문제</h2></div><button aria-label={marked?'북마크 해제':'북마크 등록'} aria-pressed={marked} className={`rounded-xl border p-3 ${marked?'border-blue-300 bg-blue-50 text-blue-600':'border-slate-200 bg-white text-slate-500'}`} onClick={async()=>{if(busy)return;setBusy(true);try{await toggleBookmark(qid);await saveSession(updateSession(session,{}))}finally{setBusy(false)}}}><Bookmark fill={marked?'currentColor':'none'} size={23}/></button></div><div className="flex justify-between text-xs text-slate-500"><span>방문 {session.visitedQuestionIds.length}문제</span><span>{Math.round(session.visitedQuestionIds.length/total*100)}%</span></div><div className="h-2 overflow-hidden rounded-full bg-slate-200"><div className="h-full bg-blue-600" style={{width:`${session.visitedQuestionIds.length/total*100}%`}}/></div><article ref={questionTop} className="question-card card overflow-hidden"><div className="question-card-header border-b border-slate-100 px-5 py-4 text-xs font-bold text-slate-500">{question.year}년 {examTypeLabels[question.examType]} · {question.questionNumber}번 · 컴퓨터일반 · {question.primaryCategory}</div><div className="question-body p-5 sm:p-7"><Blocks blocks={question.questionBlocks}/><p className="mt-5 text-sm text-slate-500">보기를 누르면 정답 여부를 확인할 수 있습니다.</p><div className="mt-3 space-y-3">{question.options.map(option=>{const isAnswer=revealed&&question.answerNumbers.includes(option.number);const isWrong=revealed&&selected===option.number&&!question.answerNumbers.includes(option.number);return <button type="button" key={option.number} disabled={busy} aria-pressed={selected===option.number} onClick={()=>choose(option.number)} className={`option-row option-choice flex w-full gap-3 rounded-xl border p-3 text-left ${isAnswer?'option-correct':isWrong?'option-wrong':'border-slate-200'}`}><span className="shrink-0 font-bold text-blue-700">{['','①','②','③','④'][option.number]||option.number}</span><div className="min-w-0 flex-1"><Blocks blocks={option.blocks}/></div>{isAnswer&&<span className="option-result">정답</span>}{isWrong&&<span className="option-result">오답</span>}</button>})}</div>{question.reviewStatus==='needs_review'&&<p className="mt-5 rounded-lg bg-amber-50 p-3 text-xs text-amber-800">원문 또는 정답에 추가 검토가 필요한 문제입니다.</p>}</div></article><div className="study-side"><section className="answer-card card p-5 sm:p-7"><button className={`btn w-full ${revealed?'btn-plain':'btn-primary'}`} disabled={busy} aria-expanded={revealed} onClick={toggleAnswer}>{revealed?<><EyeOff size={18}/> 정답 다시 가리기</>:<><Eye size={18}/> 정답 보기</>}</button>
{revealed && <div ref={node => window.StudyCopy.mount(node, "컴퓨터일반", question, selected)} />}
{selected!==undefined&&revealed&&<div role="status" className={`answer-feedback mt-4 rounded-xl border p-4 font-bold ${correct?'feedback-correct':'feedback-wrong'}`}>{correct?'정답입니다!':'오답입니다.'} 선택한 보기: {selected}번{correct&&question.answerNumbers.length>1?' (복수 정답 중 하나)':''}</div>}{revealed&&<div className="mt-5 space-y-5"><div className="rounded-xl border border-blue-100 bg-blue-50 p-4"><h3 className="mb-3 font-extrabold text-blue-800">정답 · {question.answerNumbers.map(n=>`${n}번`).join(", ")}</h3>{answers.map(option=><div key={option.number} className="mb-3"><strong className="mr-2 text-blue-700">{option.number}번</strong><Blocks blocks={option.blocks}/></div>)}</div>{question.explanationBlocks.length>0?<div><h3 className="mb-3 font-extrabold">해설</h3><Blocks blocks={question.explanationBlocks}/></div>:<p className="text-sm text-slate-500">이 문제의 해설은 아직 준비 중입니다.</p>}</div>}<button type="button" className="btn btn-soft mt-5 w-full" onClick={askGpt}><MessageCircleQuestion size={18}/> GPT에게 이 문제 물어보기</button><p className="mt-2 text-xs text-slate-500">문제 내용이 복사되고 ChatGPT가 열립니다. 입력창에 붙여넣어 질문하세요.</p>{gptNotice&&<p role="status" className="mt-2 text-sm text-blue-700">{gptNotice} <a className="underline" href="https://chatgpt.com/" target="_blank" rel="noopener noreferrer">ChatGPT 다시 열기</a></p>}{manualPrompt&&<textarea className="field mt-2 min-h-40 text-xs" readOnly value={manualPrompt} aria-label="GPT에 붙여넣을 문제" onFocus={event=>event.currentTarget.select()}/>}</section><div className="card study-controls grid grid-cols-2 gap-2 p-3"><button className="btn btn-plain" disabled={busy||session.currentIndex===0} onClick={()=>move(session.currentIndex-1)}><ChevronLeft size={18}/> 이전 문제</button>{session.currentIndex===total-1?<button className="btn btn-primary" disabled={busy} onClick={finish}>학습 완료</button>:<button className="btn btn-primary" disabled={busy} onClick={()=>move(session.currentIndex+1)}>다음 문제 <ChevronRight size={18}/></button>}<button className="btn btn-plain text-slate-600" disabled={busy} onClick={()=>setPending(true)}>그만 풀기</button><button className="btn btn-soft" disabled={busy} onClick={pause}>이어서 풀기</button></div></div>{pending&&<div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-5"><div role="dialog" aria-modal="true" aria-labelledby="discard-title" className="card w-full max-w-sm p-6"><h3 id="discard-title" className="text-lg font-extrabold">학습을 그만둘까요?</h3><p className="muted mt-2 text-sm">이 세션은 이어풀기 목록에서 제외됩니다. 북마크는 유지됩니다.</p><div className="mt-5 flex gap-2"><button className="btn btn-plain flex-1" onClick={()=>setPending(false)}>계속 풀기</button><button className="btn flex-1 bg-red-600 text-white" onClick={discard}>그만 풀기</button></div></div></div>}</div>
}

