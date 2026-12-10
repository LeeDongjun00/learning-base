import type {Question,OrderMode,StudySession} from '../types'
import {orderQuestions} from './questions'

export function createSession(menuType:string,label:string,scope:string,items:Question[],orderMode:OrderMode,options:{yearRange?:[number,number]|null;round?:number|null;category?:string|null}={}):StudySession {
  const now=new Date().toISOString()
  const ids=orderQuestions(items,orderMode).map(q=>q.id)
  return {id:crypto.randomUUID(),menuType,label,scope,yearRange:options.yearRange??null,round:options.round??null,category:options.category??null,orderMode,questionIds:ids,currentIndex:0,visitedQuestionIds:ids.length?[ids[0]]:[],revealedAnswerIds:[],selectedAnswerNumbers:{},status:'active',createdAt:now,updatedAt:now}
}
export function updateSession(session:StudySession,patch:Partial<StudySession>):StudySession {return {...session,...patch,updatedAt:new Date().toISOString()}}
