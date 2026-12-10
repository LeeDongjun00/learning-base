import { useEffect, useState } from 'react';
import type { Question } from '../types';
import { PaperPanelView, type PaperPanel } from './PaperPanels';

type PaperRegion = {
  width: number;
  height: number;
  shapes: { path: string; fill: string; stroke: string; width: number }[];
  runs: { x: number[]; y: number; text: string; font: 'serif' | 'sans'; size: number; weight: number; italic: boolean; color: string }[];
  panels: PaperPanel[];
  options: { number: number; box: [number, number, number, number] }[];
};

type PaperSection = Question['paperSections'][number] & { regions: PaperRegion[] };
const paperCache = new Map<string, PaperRegion[]>();
const fonts = {
  serif: '"Times New Roman", "Batang", "Noto Serif CJK KR", serif',
  sans: 'Arial, "Malgun Gothic", "Noto Sans CJK KR", sans-serif'
};

async function loadSection(section: Question['paperSections'][number], signal: AbortSignal): Promise<PaperSection> {
  const cached = paperCache.get(section.id);
  if (cached) return { ...section, regions: cached };
  const response = await fetch(`${import.meta.env.BASE_URL}english-paper/${section.asset}`, { signal });
  if (!response.ok) throw new Error(`Paper layout unavailable: ${section.id}`);
  const regions: PaperRegion[] = await response.json();
  paperCache.set(section.id, regions);
  return { ...section, regions };
}

export function PaperQuestion({ question, selected, revealed, busy, choose, showReading, zoom, setZoom }: {
  question: Question;
  selected?: number;
  revealed: boolean;
  busy: boolean;
  choose: (number: number) => void;
  showReading: () => void;
  zoom: number;
  setZoom: (value: number) => void;
}) {
  const [sections, setSections] = useState<PaperSection[]>();
  const [failed, setFailed] = useState(false);
  const layout = question.paperSections;
  useEffect(() => {
    const abort = new AbortController();
    Promise.all(layout.map(section => loadSection(section, abort.signal))).then(result => {
      if (!abort.signal.aborted) setSections(result);
    }).catch(() => {
      if (!abort.signal.aborted) setFailed(true);
    });
    return () => abort.abort();
  }, [layout]);

  if (failed) return <div className="flex flex-wrap items-center gap-3 text-sm" role="status">
    시험지 배치를 불러오지 못했습니다. <button type="button" className="btn btn-plain" onClick={showReading}>읽기 모드로 전환</button>
  </div>;
  if (!sections) return <p className="py-4 text-sm muted" role="status">시험지 불러오는 중…</p>;

  return <div>
    <div className="paper-tools">
      <label htmlFor="paper-scale">시험지 배율</label>
      <select id="paper-scale" value={zoom} onChange={event => setZoom(Number(event.target.value))}>
        {[100, 125, 150, 200].map(value => <option key={value} value={value}>{value}%</option>)}
      </select>
    </div>
    <div className="paper-scroll">
      <div className="paper-sheet" style={{ width: `${zoom}%` }}>
        {sections.map(section => <section key={section.id} data-paper-section={section.id} aria-label={section.label}>
          {section.regions.map((region, index) =>
            <svg className="paper-svg" key={index} viewBox={`0 0 ${region.width} ${region.height}`} width={region.width} height={region.height}>
              {region.shapes.map((shape, i) => <path key={i} d={shape.path} fill={shape.fill} stroke={shape.stroke} strokeWidth={shape.width}/>)}
              {region.panels.map((panel, i) => <PaperPanelView key={i} panel={panel}/>)}
              {region.runs.map((run, i) => <text key={i} x={run.x.join(' ')} y={run.y} fill={run.color}
                fontFamily={fonts[run.font]} fontSize={run.size} fontWeight={run.weight} fontStyle={run.italic ? 'italic' : 'normal'}
                xmlSpace="preserve">{run.text}</text>)}
              {region.options.map(({ number, box: [x, y, width, height] }) => {
                const correct = revealed && question.answerNumbers.includes(number);
                const wrong = revealed && !question.noOfficialAnswer && selected === number && !correct;
                const option = question.options.find(item => item.number === number);
                const label = option?.pair?.join(', ') ?? option?.blocks.map(block => block.content).join(' ');
                return <rect key={number} className={`paper-choice ${correct ? 'is-correct' : wrong ? 'is-wrong' : ''}`}
                  data-choice={number} role="button" tabIndex={busy ? -1 : 0} aria-label={`보기 ${number}${label ? `번 ${label}` : '번'}`}
                  aria-disabled={busy} aria-pressed={selected === number}
                  x={x} y={y} width={width} height={height} rx="2"
                  onClick={() => { if (!busy) choose(number); }}
                  onKeyDown={event => {
                    if (!busy && (event.key === 'Enter' || event.key === ' ')) {
                      event.preventDefault();
                      choose(number);
                    }
                  }}/>;
              })}
            </svg>)}
        </section>)}
      </div>
    </div>
  </div>;
}
