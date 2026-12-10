import type { Block, Range } from '../types';

function RichText({ text, ranges = [] }: { text: string; ranges?: Range[] }) {
  const chars = Array.from(text);
  const points = [...new Set([0, chars.length, ...ranges.flatMap(range => [range.start, range.end])])].sort((a, b) => a - b);
  return <>{points.slice(0, -1).map((start, index) => {
    const end = points[index + 1];
    const value = chars.slice(start, end).join('').replace(/(?<=[A-Za-z]-)\n(?=[A-Za-z])/g, '');
    const active = ranges.filter(range => range.start <= start && range.end >= end);
    if (active.some(range => range.kind === 'blank')) {
      return <span key={start} className="text-blank">{value.startsWith('(') ? value : '빈칸'}</span>;
    }
    if (active.some(range => range.kind === 'marker')) {
      return <span key={start} className="inline-question-marker">{value}</span>;
    }
    const styled = active.some(range => range.kind === 'italic') ? <em>{value}</em> : value;
    return active.some(range => range.kind === 'underline')
      ? <u key={start}>{styled}</u>
      : <span key={start}>{styled}</span>;
  })}</>;
}

function ContentBlock({ block }: { block: Block }) {
  if (block.kind === 'prompt') return <h3 className="question-prompt">{block.content}</h3>;
  if (block.kind === 'passage') return <section className="passage-panel" aria-label="공통 지문">
    <p className="section-kicker">공통 지문</p>
    <p className="mb-2 text-sm font-semibold">{block.instruction}</p>
    <div className="space-y-2">{block.paragraphs.map((paragraph, index) =>
      <p className="source-text" key={index}><RichText text={paragraph.content} ranges={paragraph.ranges}/></p>)}</div>
  </section>;
  if (block.kind === 'given') return <section className="passage-panel">
    <p className="section-kicker">{block.label}</p>
    <p className="source-text"><RichText text={block.content} ranges={block.ranges}/></p>
  </section>;
  return <p className="source-text"><RichText text={block.content} ranges={block.ranges}/></p>;
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return <div className="block-list space-y-3">{blocks.map((block, index) => <ContentBlock key={index} block={block}/>)}</div>;
}
