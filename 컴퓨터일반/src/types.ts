export type Block = {kind:'text'|'code'|'image'|'table';content?:string;language?:string;rows?:string[][];localPath?:string;alt?:string}
export interface Question {id:string;year:number;examType:'national'|'local';questionNumber:number;primaryCategory:string;subcategory?:string;topic?:string;importance?:string;questionBlocks:Block[];options:{number:number;blocks:Block[]}[];answerNumbers:number[];explanationBlocks:Block[];reviewStatus?:string}
export interface Bookmark {questionId:string;createdAt:string}
export type OrderMode = 'sequential'|'random'
export type SessionStatus = 'active'|'paused'|'completed'|'discarded'
export interface StudySession {id:string;menuType:string;label:string;scope:string;yearRange:[number,number]|null;round:number|null;category:string|null;orderMode:OrderMode;questionIds:string[];currentIndex:number;visitedQuestionIds:string[];revealedAnswerIds:string[];selectedAnswerNumbers?:Record<string,number>;status:SessionStatus;createdAt:string;updatedAt:string;completedAt?:string}
