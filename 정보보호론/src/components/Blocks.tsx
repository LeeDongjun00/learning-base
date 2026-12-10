import {useState} from 'react'
import type {Block} from '../types'

function QuestionImage({block}:{block:Block}) {
  const [failed,setFailed]=useState(false)
  const path=block.localPath?.replace(/^assets\//,'/')
  if(!path||failed)return <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-amber-800">문제 이미지를 표시할 수 없습니다. {block.localPath}</div>
  return <img src={path} alt={block.alt||'문제 참고 이미지'} onError={()=>setFailed(true)} className="my-3 max-w-full rounded-xl border border-slate-200"/>
}
export function Blocks({blocks}:{blocks?:Block[]}) {
  if(!blocks?.length)return <p className="text-slate-500">내용이 없습니다.</p>
  return <div className="block-list space-y-3 sm:space-y-4">{blocks.map((block,i)=>{
    if(block.kind==='code')return <div key={i} className="overflow-x-auto rounded-xl bg-slate-900 text-slate-100"><div className="border-b border-slate-700 px-4 py-2 text-xs text-slate-300">{block.language||'code'}</div><pre className="p-4 text-sm leading-6"><code>{block.content}</code></pre></div>
    if(block.kind==='table')return <div key={i} className="overflow-x-auto"><table className="w-full border-collapse text-left text-sm">{block.rows?.map((row,r)=><tbody key={r}><tr>{row.map((cell,c)=><td key={c} className="min-w-24 border border-slate-300 p-3 align-top whitespace-pre-wrap">{cell}</td>)}</tr></tbody>)}</table></div>
    if(block.kind==='image')return <QuestionImage key={i} block={block}/>
    const content=block.content||''
    const leadEnd=i===0?content.search(/\r?\n\s*\r?\n/):-1
    return <p key={i} className="whitespace-pre-wrap break-words leading-7 sm:leading-8">{i===0?<><span className="block-lead">{leadEnd<0?content:content.slice(0,leadEnd)}</span>{leadEnd>=0&&<span>{content.slice(leadEnd)}</span>}</>:content}</p>
  })}</div>
}
