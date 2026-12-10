import Dexie, {type EntityTable} from 'dexie'
import type {Bookmark,StudySession} from '../types'

class StudyDatabase extends Dexie {
  bookmarks!:EntityTable<Bookmark,'questionId'>
  sessions!:EntityTable<StudySession,'id'>
  constructor(){super('civil-service-english-cbt');this.version(1).stores({bookmarks:'questionId,createdAt',sessions:'id,status,updatedAt'})}
}
export const db = new StudyDatabase()
export const bookmarkService = {
  list:()=>db.bookmarks.toArray(),
  toggle:(id:string)=>db.transaction('rw', db.bookmarks, async()=>{const old=await db.bookmarks.get(id);if(old){await db.bookmarks.delete(id);return false}await db.bookmarks.put({questionId:id,createdAt:new Date().toISOString()});return true})
}
export const sessionService = {
  list:async()=>(await db.sessions.toArray()).sort((a,b)=>b.updatedAt.localeCompare(a.updatedAt)),
  get:(id:string)=>db.sessions.get(id),
  save:(session:StudySession)=>db.sessions.put(session),
  remove:(id:string)=>db.sessions.delete(id)
}
