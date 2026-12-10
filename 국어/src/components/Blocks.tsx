import type { Block, Range } from '../types';

function Blank({ label = '빈칸' }: { label?: string }) {
  return <span className="text-blank" aria-label={label}>{label}</span>;
}

function RichText({ text, ranges = [] }: { text: string; ranges?: Range[] }) {
  if (!ranges.length) return <>{text}</>;
  const chars = Array.from(text);
  const points = [...new Set([0, chars.length, ...ranges.flatMap(range => [range.start, range.end])])].sort((a, b) => a - b);
  return <>{points.slice(0, -1).map((start, index) => {
    const end = points[index + 1];
    const value = chars.slice(start, end).join('');
    if (ranges.some(range => range.kind === 'blank' && range.start <= start && range.end >= end)) return <Blank key={start}/>;
    if (ranges.some(range => range.kind === 'underline' && range.start <= start && range.end >= end)) return <u key={start}>{value}</u>;
    return <span key={start}>{value}</span>;
  })}</>;
}

function ContentBlock({ block }: { block: Block }) {
  if (block.kind === 'table') return <div className="overflow-x-auto">
    <table className="source-table">
      <thead><tr>{block.headers.map((header, index) => <th scope="col" key={index}>{header}</th>)}</tr></thead>
      <tbody>{block.rows.map((row, index) => <tr key={index}>{row.map((cell, col) => <td key={col}>{cell}</td>)}</tr>)}</tbody>
    </table>
  </div>;

  if (block.kind === 'outline') return <section className="passage-panel space-y-4">
    {block.instructions.length > 0 && <div><h4 className="font-bold">지침</h4><ul className="mt-2 space-y-1">{block.instructions.map(line => <li key={line}>{line}</li>)}</ul></div>}
    <div><p className="section-kicker">개요</p><h4 className="font-bold">{block.heading}</h4></div>
    {block.sections.map(section => <div key={section.label}>
      <h5 className="font-bold">{section.label} {section.title}</h5>
      <ul className="mt-1 space-y-1 pl-3">{section.items.map((item, index) => <li key={index}>
        {item.label && <span className="mr-2 text-slate-500">{item.label}</span>}
        {item.blankMarker ? <Blank label={item.blankMarker === 'blank-1' ? '빈칸' : item.blankMarker}/> : item.text}
      </li>)}</ul>
    </div>)}
  </section>;

  if (block.kind === 'prompt') return <h3 className="question-prompt">{block.content}</h3>;
  if (block.kind === 'passage') return <section className="passage-panel" aria-label="공통 지문">
    <p className="section-kicker">공통 지문</p>
    <p className="mb-2 text-sm font-semibold text-slate-600">{block.instruction}</p>
    <p className="source-text"><RichText text={block.content} ranges={block.ranges}/></p>
  </section>;
  return <p className="source-text"><RichText text={block.content} ranges={block.ranges}/></p>;
}

export function Blocks({ blocks }: { blocks: Block[] }) {
  return <div className="block-list space-y-3">{blocks.map((block, index) => <ContentBlock key={index} block={block}/>)}</div>;
}
