import {db} from '../storage/database'
import {questionMap} from './questions'
import type {Bookmark,StudySession} from '../types'

export type WebPreferences={theme:'light'|'dark';leftAligned:boolean}
export type WebBackupData={bookmarks:Bookmark[];sessions:StudySession[];prefs:WebPreferences}
export const defaultWebPreferences:WebPreferences={theme:'light',leftAligned:false}
const preferenceKey='civil-service-computer-general-web-prefs-v1'
const backupApp='civil-service-computer-general-web'

function isRecord(value:unknown):value is Record<string,unknown>{return typeof value==='object'&&value!==null&&!Array.isArray(value)}
function validPreferences(value:unknown):value is WebPreferences{return isRecord(value)&&(value.theme==='light'||value.theme==='dark')&&typeof value.leftAligned==='boolean'}
function validStrings(value:unknown):value is string[]{return Array.isArray(value)&&value.every(item=>typeof item==='string')}
function knownIds(value:unknown):value is string[]{return validStrings(value)&&value.every(id=>questionMap.has(id))}
function validSession(value:unknown):value is StudySession{
  if(!isRecord(value)||typeof value.id!=='string'||!value.id||typeof value.menuType!=='string'||typeof value.label!=='string'||typeof value.scope!=='string')return false
  const ids=value.questionIds,visited=value.visitedQuestionIds,revealed=value.revealedAnswerIds
  if(!knownIds(ids)||ids.length===0||new Set(ids).size!==ids.length||!Number.isInteger(value.currentIndex)||Number(value.currentIndex)<0||Number(value.currentIndex)>=ids.length)return false
  if(!knownIds(visited)||!knownIds(revealed)||visited.some(id=>!ids.includes(id))||revealed.some(id=>!ids.includes(id)))return false
  if(value.selectedAnswerNumbers!==undefined){
    if(!isRecord(value.selectedAnswerNumbers))return false
    for(const [id,number] of Object.entries(value.selectedAnswerNumbers)){
      if(!ids.includes(id)||!questionMap.get(id)?.options.some(option=>option.number===number)||!revealed.includes(id))return false
    }
  }
  if(!['sequential','random'].includes(String(value.orderMode))||!['active','paused','completed','discarded'].includes(String(value.status)))return false
  if(typeof value.createdAt!=='string'||typeof value.updatedAt!=='string'||(value.completedAt!==undefined&&typeof value.completedAt!=='string'))return false
  if(!(value.yearRange===null||(Array.isArray(value.yearRange)&&value.yearRange.length===2&&value.yearRange.every(Number.isInteger))))return false
  return (value.round===null||Number.isInteger(value.round))&&(value.category===null||typeof value.category==='string')
}

export function loadWebPreferences():WebPreferences{
  try{const saved=JSON.parse(localStorage.getItem(preferenceKey)||'null');return validPreferences(saved)?saved:{...defaultWebPreferences}}catch{return {...defaultWebPreferences}}
}
export function applyWebPreferences(prefs:WebPreferences){document.documentElement.dataset.theme=prefs.theme;document.documentElement.dataset.layout=prefs.leftAligned?'left':'center'}
export function saveWebPreferences(prefs:WebPreferences){localStorage.setItem(preferenceKey,JSON.stringify(prefs));applyWebPreferences(prefs)}

export async function createWebBackup(){
  const [bookmarks,sessions]=await Promise.all([db.bookmarks.toArray(),db.sessions.toArray()])
  return {app:backupApp,version:1,exportedAt:new Date().toISOString(),data:{bookmarks,sessions,prefs:loadWebPreferences()}}
}

export function validateWebBackup(payload:unknown):WebBackupData{
  if(!isRecord(payload)||payload.app!==backupApp||payload.version!==1||!isRecord(payload.data))throw Error('이 컴퓨터일반 웹앱의 백업 파일이 아닙니다.')
  const {bookmarks,sessions,prefs}=payload.data
  if(!Array.isArray(bookmarks)||!Array.isArray(sessions)||!validPreferences(prefs))throw Error('백업 파일의 학습 데이터 형식이 올바르지 않습니다.')
  const bookmarkIds=new Set<string>()
  for(const item of bookmarks){
    if(!isRecord(item)||typeof item.questionId!=='string'||!questionMap.has(item.questionId)||typeof item.createdAt!=='string'||bookmarkIds.has(item.questionId))throw Error('북마크 기록에 알 수 없는 문제나 중복 항목이 있습니다.')
    bookmarkIds.add(item.questionId)
  }
  const sessionIds=new Set<string>()
  for(const item of sessions){
    if(!validSession(item)||sessionIds.has(item.id))throw Error('학습 세션에 알 수 없는 문제나 잘못된 값이 있습니다.')
    sessionIds.add(item.id)
  }
  return {bookmarks:bookmarks as Bookmark[],sessions:sessions as StudySession[],prefs}
}

export async function replaceWebData(data:WebBackupData){
  await db.transaction('rw',db.bookmarks,db.sessions,async()=>{
    await db.bookmarks.clear();await db.sessions.clear()
    if(data.bookmarks.length)await db.bookmarks.bulkAdd(data.bookmarks)
    if(data.sessions.length)await db.sessions.bulkAdd(data.sessions)
  })
}

export async function clearWebData(){await db.transaction('rw',db.bookmarks,db.sessions,async()=>{await db.bookmarks.clear();await db.sessions.clear()})}
