import raw from '../data/questions.json'
import type {Block,Question,OrderMode} from '../types'

type SourceQuestion={id:string;year:number;exam_type:'national'|'local';number:number;question:string;options:string[];correct_answer:number;category:string;subcategory?:string;topic?:string;explanation?:string|null;status?:string;assets?:string[]}
const source=raw.questions as SourceQuestion[]
const imagePattern=/!\[([^\]]*)\]\((assets\/images\/[^)]+)\)/g

function textBlocks(content:string):Block[]{
  const result:Block[]=[]
  let start=0
  for(const match of content.matchAll(imagePattern)){
    const index=match.index??0
    const before=content.slice(start,index).trim()
    if(before)result.push({kind:'text',content:before})
    result.push({kind:'image',localPath:`/images/${match[2].split('/').pop()}`,alt:match[1]||'문제 원문 그림'})
    start=index+match[0].length
  }
  const after=content.slice(start).trim()
  if(after)result.push({kind:'text',content:after})
  return result
}

function convert(q:SourceQuestion):Question{
  return {
    id:q.id,year:q.year,examType:q.exam_type,questionNumber:q.number,
    primaryCategory:q.category||'기타',subcategory:q.subcategory,topic:q.topic,
    questionBlocks:textBlocks(q.question),
    options:q.options.map((value,index)=>({number:index+1,blocks:textBlocks(value)})),
    answerNumbers:[q.correct_answer],
    explanationBlocks:q.explanation?textBlocks(q.explanation):[],
    reviewStatus:q.status==='verified'?'verified':'needs_review'
  }
}

export const questions=source.filter(q=>q&&q.id&&q.exam_type&&q.question?.trim()&&q.options?.length===4&&Number.isInteger(q.correct_answer)&&q.correct_answer>=1&&q.correct_answer<=4).map(convert)
export const questionMap=new Map(questions.map(q=>[q.id,q]))
export const dataIssues=[...source.filter(q=>!questionMap.has(q?.id)).map(q=>`형식이 잘못된 문제: ${q?.id??'ID 없음'}`),...source.filter((q,i)=>source.findIndex(item=>item.id===q.id)!==i).map(q=>`중복 ID: ${q.id}`)]
export const chapters=[...new Set(questions.map(q=>q.primaryCategory))].sort((a,b)=>a.localeCompare(b,'ko'))
export const examTypeLabels={national:'국가직',local:'지방직'} as const
export function compareQuestions(a:Question,b:Question){return a.year-b.year||a.examType.localeCompare(b.examType)||a.questionNumber-b.questionNumber}
export function selectQuestions(menu:string,options:{year?:number;examType?:'national'|'local';chapter?:string}={}){return questions.filter(q=>{
  if(menu==='exam')return q.year===options.year&&q.examType===options.examType
  if(menu==='recent'&&q.year<2024)return false
  if(menu==='past'&&q.year>2023)return false
  if(menu==='verified'&&q.reviewStatus!=='verified')return false
  return !options.chapter||q.primaryCategory===options.chapter
}).sort(compareQuestions)}
export function orderQuestions(items:Question[],mode:OrderMode,random:()=>number=Math.random){const ordered=[...new Map(items.map(q=>[q.id,q])).values()].sort(compareQuestions);if(mode==='random')for(let i=ordered.length-1;i>0;i--){const j=Math.floor(random()*(i+1));[ordered[i],ordered[j]]=[ordered[j],ordered[i]]}return ordered}
export const exams=[...new Map(questions.map(q=>[`${q.year}-${q.examType}`,{year:q.year,examType:q.examType}])).values()].sort((a,b)=>b.year-a.year||a.examType.localeCompare(b.examType))
