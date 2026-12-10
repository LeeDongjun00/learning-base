import raw from '../data/questions.json'
import type {Block,Question,OrderMode} from '../types'

type SourceBlock={type:string;raw?:string;asset?:string;language?:string;rows?:string[][];parts?:SourceBlock[]}
type SourceOption={number:number;blocks:SourceBlock[]}
type SourceQuestion={id:string;year:number;exam_type:'national'|'local';number:number;question:string;options:string[];correct_answer:number|number[];category:string;subcategory?:string;topic?:string;importance?:{level:string};explanation?:string|null;status?:string;question_structure?:{prompt:string;blocks:SourceBlock[];options:SourceOption[]}}
const source=raw.questions as SourceQuestion[]
const imagePath=(path:string)=>`/images/${path.split('/').pop()}`
function blocks(items:SourceBlock[]):Block[]{return items.flatMap(item=>item.parts?.length?blocks(item.parts):[item.type==='image'?{kind:'image',localPath:imagePath(item.asset||''),alt:'문제 원문 그림'}:item.type==='table'?{kind:'table',rows:item.rows||[]}:item.type==='code'?{kind:'code',content:item.raw||'',language:item.language||'code'}:{kind:'text',content:item.raw||''}])}
function convert(q:SourceQuestion):Question{
  const structure=q.question_structure
  const questionBlocks:Block[]=structure?[{kind:'text',content:structure.prompt},...blocks(structure.blocks)]:[{kind:'text',content:q.question}]
  const options=(structure?.options?.length?structure.options:q.options.map((value,i)=>({number:i+1,blocks:[{type:'text',raw:value}]}))).map(o=>({number:o.number,blocks:blocks(o.blocks)}))
  return {id:q.id,year:q.year,examType:q.exam_type,questionNumber:q.number,primaryCategory:q.category||'기타',subcategory:q.subcategory,topic:q.topic,importance:q.importance?.level,questionBlocks,options,answerNumbers:Array.isArray(q.correct_answer)?q.correct_answer:[q.correct_answer],explanationBlocks:q.explanation?[{kind:'text',content:q.explanation}]:[],reviewStatus:q.status==='verified'?'verified':'needs_review'}
}
export const questions=source.filter(q=>q&&q.id&&q.exam_type&&(Array.isArray(q.correct_answer)?q.correct_answer.length>0&&q.correct_answer.every(Number.isInteger):Number.isInteger(q.correct_answer))).map(convert)
export const questionMap=new Map(questions.map(q=>[q.id,q]))
export const dataIssues=[...source.filter(q=>!questionMap.has(q?.id)).map(q=>`형식이 잘못된 문제: ${q?.id??'ID 없음'}`),...source.filter((q,i)=>source.findIndex(item=>item.id===q.id)!==i).map(q=>`중복 ID: ${q.id}`)]
export const chapters=[...new Set(questions.map(q=>q.primaryCategory))].sort((a,b)=>a.localeCompare(b,'ko'))
export const examTypeLabels={national:'국가직',local:'지방직'} as const
export function compareQuestions(a:Question,b:Question){return a.year-b.year||a.examType.localeCompare(b.examType)||a.questionNumber-b.questionNumber}
export function selectQuestions(menu:string,options:{year?:number;examType?:'national'|'local';chapter?:string}={}){return questions.filter(q=>{
  if(menu==='exam')return q.year===options.year&&q.examType===options.examType
  if(menu==='recent'&&q.year<2024)return false
  if(menu==='past'&&q.year>2023)return false
  if(menu==='important'&&q.importance!=='상')return false
  return !options.chapter||q.primaryCategory===options.chapter
}).sort(compareQuestions)}
export function orderQuestions(items:Question[],mode:OrderMode,random:()=>number=Math.random){const ordered=[...new Map(items.map(q=>[q.id,q])).values()].sort(compareQuestions);if(mode==='random')for(let i=ordered.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[ordered[i],ordered[j]]=[ordered[j],ordered[i]]}return ordered}
export const exams=[...new Map(questions.map(q=>[`${q.year}-${q.examType}`,{year:q.year,examType:q.examType}])).values()].sort((a,b)=>b.year-a.year||a.examType.localeCompare(b.examType))
