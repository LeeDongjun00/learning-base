import type {Block,Question} from '../types'
import {examTypeLabels} from './questions'

function blockText(block:Block):string{
  if(block.kind==='image')return '[원문 그림: 앱 화면의 그림을 캡처해 첨부해 주세요]'
  if(block.kind==='table')return (block.rows||[]).map(row=>row.join(' | ')).join('\n')
  return block.content||''
}

function content(blocks:Block[]):string{return blocks.map(blockText).filter(Boolean).join('\n').trim()}

export function questionPrompt(question:Question):string{
  const options=question.options.map(option=>`${option.number}. ${content(option.blocks)}`).join('\n')
  return [
    '다음 9급 전산직 컴퓨터일반 기출문제를 쉽게 풀어 주세요. 정답이 되는 이유와 다른 보기의 핵심 오류를 간단히 설명하고, 문항이나 공식 정답에 의문이 있으면 알려 주세요.',
    `${question.year}년 ${examTypeLabels[question.examType]} ${question.questionNumber}번 (${question.id})`,
    content(question.questionBlocks),
    '보기:\n'+options,
    `수록된 정답: ${question.answerNumbers.map(number=>`${number}번`).join(', ')}`,
    question.explanationBlocks.length?'현재 앱의 해설:\n'+content(question.explanationBlocks):''
  ].filter(Boolean).join('\n\n')
}
