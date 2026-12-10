import { useState } from 'react';
import { Copy } from 'lucide-react';
import type { Question } from '../types';
import { blockText, examTypeLabels } from '../services/questions';

export function LearningDetails({ question }: { question: Question }) {
  const [copyStatus, setCopyStatus] = useState('');
  const [manualText, setManualText] = useState('');
  const learning = question.learning;

  async function copyQuestion() {
    const text = [
      '다음 영어 기출문제를 쉽게 설명해 주세요. 각 보기의 판단 근거도 알려 주세요.',
      `${question.year}년 ${examTypeLabels[question.examType]} ${question.paperType}형 ${question.questionNumber}번`,
      ...question.questionBlocks.map(blockText),
      ...question.options.map(option => `${option.number}. ${option.blocks.map(blockText).join('\n')}`),
      learning.explanation,
    ].join('\n\n');
    try {
      await navigator.clipboard.writeText(text);
      setManualText('');
      setCopyStatus('문제를 복사했습니다. ChatGPT에서 붙여넣을 수 있습니다.');
    } catch {
      setManualText(text);
      setCopyStatus('아래 내용을 길게 눌러 복사하세요.');
    }
  }

  return <div className="space-y-4">
    <div className="rounded-xl bg-blue-50 p-4">
      <h3 className="mb-2 font-extrabold text-blue-900">{question.noOfficialAnswer ? '공식 정답 없음' : `정답 · ${question.answerNumbers[0]}번`}</h3>
      <p className="text-sm leading-6">{learning.explanation}</p>
    </div>
    <p className="text-xs text-slate-500">공식 최종 정답 · AI 학습 해설</p>
    <button type="button" className="btn btn-soft w-full text-sm" onClick={() => void copyQuestion()}><Copy size={16}/> GPT 질문용 복사</button>
    {copyStatus && <p role="status" className="text-sm text-slate-600">{copyStatus} <a href="https://chatgpt.com/" target="_blank" rel="noreferrer" className="font-bold text-blue-700 underline">ChatGPT 열기</a></p>}
    {manualText && <textarea className="field min-h-36 text-sm" aria-label="복사할 영어 문제" value={manualText} readOnly onFocus={event => event.currentTarget.select()}/>}
  </div>;
}
