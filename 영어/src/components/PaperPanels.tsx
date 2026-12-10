import type { ReactNode } from 'react';

type Frame = { box: [number, number, number, number] };
type Message = { speaker: string; text: string; right: boolean; time: string };
export type PaperPanel = Frame & (
  | { kind: 'chat'; messages: Message[] }
  | { kind: 'browser' | 'poster'; lines: string[]; variant: string }
  | { kind: 'browserBar' | 'email' | 'museumArt' | 'paletteArt' }
);

function Avatar({ right }: { right: boolean }) {
  return <svg viewBox="0 0 32 32" aria-hidden="true" className="paper-avatar">
    <circle cx="16" cy="16" r="15" fill="#f4f4f4" stroke="#888"/>
    <path d="M6 27c1-6 6-8 10-8s9 2 10 8" fill="#ddd" stroke="#555"/>
    <ellipse cx="16" cy="14" rx="6.8" ry="8" fill="white" stroke="#555"/>
    <path d={right ? 'M8 16C5 5 12 3 17 4c6 0 9 6 8 13l-4 4V11l-8-2-4 6z'
      : 'M8 14C7 7 11 4 17 5c4 0 7 3 7 8l-5-4-5 3z'} fill={right ? '#555' : '#bbb'} stroke="#555"/>
    <path d="M13 15h1m4 0h1m-5 4q2 2 4 0" stroke="#555" fill="none" strokeLinecap="round"/>
  </svg>;
}

function BlankText({ text }: { text: string }) {
  return <>{text.split(/(_{2,})/).map((chunk, index) => /^_{2,}$/.test(chunk)
    ? <span className="paper-message-blank" key={index} aria-label="빈칸"/>
    : chunk)}</>;
}

function BrowserBar({ address, tab, compact }: { address?: string; tab?: string; compact?: boolean }) {
  return <div className={`paper-browser-bar ${compact ? 'is-compact' : ''}`} aria-hidden="true">
    <div className="paper-window-tabs"><span>{tab || '　'}　×</span><span>＋</span><i>−　□　×</i></div>
    <div className="paper-window-address">↻ <span>{address || '　'}</span> ☆　•••</div>
  </div>;
}

function AviationFlyer({ lines }: { lines: string[] }) {
  return <div className="paper-document paper-flyer">
    <h3 className="paper-flyer-title">THE LARGEST AVIATION<br/>COLLECTIBLES SHOW<br/>IN THE EAST COAST</h3>
    <div className="paper-flyer-details">
      <svg viewBox="0 0 180 160" aria-hidden="true">
        <path d="M88 32q8-27 40-26 30 0 60 39v95l-77-42Q87 81 88 32Z" fill="#eee" stroke="#444" strokeWidth="2.5"/>
        <path d="m143 12 19 11 5 8-25-12m-37 23 80 59v8l-81-58" fill="#666"/>
        <path d="M8 115l88-6 46 19-120-6z" fill="#eee" stroke="#555" strokeWidth="2"/>
        <ellipse cx="39" cy="131" rx="19" ry="15" fill="#ccc" stroke="#666" strokeWidth="2"/>
        <ellipse cx="36" cy="131" rx="10" ry="11" fill="#666"/>
      </svg>
      <strong>{lines[1]}</strong><p>{lines[2]}<br/>{lines[3]}</p>
      <strong>{lines[4]}</strong><p>{lines[5]}<br/>{lines[6]}</p>
      <div className="paper-flyer-badge">{lines[7]}<br/>{lines[8]}<strong>{lines[9]}</strong></div>
    </div>
    <p className="paper-flyer-caption">{lines[10]}</p>
    <div className="paper-flyer-bottom"><p>{lines[11]}</p><p>{lines.slice(12).map(line => <span key={line}>{line}</span>)}</p></div>
  </div>;
}

function PosterBanner({ museum, park, title, subtitle }: { museum: boolean; park: boolean; title: string; subtitle: string }) {
  return <div className={`paper-poster-banner ${museum ? 'gallery' : park ? 'mountains' : 'works'}`}>
    <svg viewBox="0 0 300 100" aria-hidden="true" preserveAspectRatio="none">
      {park ? <>
        <path d="M0 100V39l60-21 38 16 30 4 38 18 35-8 48 8 51-8v52Z" fill="#919191"/>
        <path d="M0 100V45l38-13 59-7 32 12 51 32-29 5-60-32-52 3L0 62z" fill="#eee"/>
        {[158,175,192,210,225,240,256,271,286,300].map((x, index) =>
          <path key={x} d={`M${x-12} 98l12 -${30+index*3} 12 ${30+index*3}Z`} fill="#333" stroke="#ddd"/>)}
        <path d="M23 98V81q10-15 29-8 15 0 20 25m-41-28 7-17 25 3 7 18z" fill="#eee" stroke="#333" strokeWidth="2"/>
      </> : museum ? <>
        <rect width="300" height="100" fill="#393c3d"/>
        <path d="M0 0h300v7H0zm5 15h57v61H5zm70-4h58v63H75zm89-5h55v72h-55z" fill="#686b6c"/>
        <path d="M185 100V0h13v100m29 0V0h8v100m14-14c-13-8-10-27 2-30v-8h17v8c16 8 14 25 3 30Z" fill="#e2e2e2"/>
      </> : <>
        <path d="M200 88V12h83v11h-47v65m-53 0h110m-12-61v29m-9-2h16M194 13h-10m44 70V23" fill="none" stroke="#555" strokeWidth="2"/>
        <path d="M250 38l19 29h-38z" fill="#eee" stroke="#444" strokeWidth="2"/>
        <text x="248" y="63" fontSize="18" fontWeight="bold">!</text>
      </>}
    </svg>
    <span>{title}</span>
    <strong>{subtitle}</strong>
  </div>;
}

function ManualContent({ panel }: { panel: Extract<PaperPanel, { kind: 'browser' | 'poster' }> }) {
  const { lines, variant } = panel;
  const address = lines[0].startsWith('https://') ? lines[0] : undefined;
  const content = address ? lines.slice(1) : lines;
  const parking = variant === 'EN-2025-L-B-P6-7';
  const recycling = variant === 'EN-2026-N-가-P6-7';
  const browser = panel.kind === 'browser';
  const headings = /^(?:When does Springfield|Admission is free\.|Admission ticket for)/;
  const museum = variant === 'EN-2026-N-가-011';
  const park = variant === 'EN-2026-L-D-011';
  const construction = variant === 'EN-2026-L-D-012';
  const poster = museum || park || construction;
  if (variant === 'EN-2025-L-B-012') return <AviationFlyer lines={content}/>;
  return <div className={`paper-document ${parking || recycling ? 'paper-notice' : ''} ${poster ? 'paper-poster' : ''} ${browser ? 'paper-browser' : ''}`}>
    {browser && <BrowserBar address={address} tab={address?.split('/')[2]}/>}
    {browser && !parking && !recycling && <div className="paper-window-nav">HOME　　ABOUT US　　CONTACT　　SEARCH</div>}
    <div className="paper-document-body">
      {poster && <PosterBanner museum={museum} park={park} title={content[0]} subtitle={content[1]}/>}
      {content.map((line, index) => {
        if (poster && index < 2) return null;
        if (line === '(A)') return <div className="paper-title-blank" key={index}>{line}</div>;
        if (index === 0) return <h3 key={index}>{line}</h3>;
        if (headings.test(line) || (line.endsWith(':') && !line.startsWith('The new default'))) return <h4 key={index}>{line}</h4>;
        if (/^[•▪—]\s/.test(line)) return <p className={`paper-document-bullet ${museum ? 'paper-museum-heading' : ''}`} key={index}>
          <span>{line[0]}</span>{line.slice(2)}</p>;
        if (recycling && index === 4) return <p className="paper-document-bullet" key={index}><span>—</span>{line}</p>;
        return <p key={index} className={recycling && index === 1 ? 'paper-notice-lead' : ''}>{line}</p>;
      })}
      {(parking || recycling) && <div className="paper-window-footer">□ Don’t show again <span>Close ⊠</span></div>}
    </div>
  </div>;
}

function ForeignPanel({ box, children }: Frame & { children: ReactNode }) {
  return <foreignObject x={box[0]} y={box[1]} width={box[2]} height={box[3]}>
    <div className="paper-panel-html">{children}</div>
  </foreignObject>;
}

export function PaperPanelView({ panel }: { panel: PaperPanel }) {
  const [x, y, w, h] = panel.box;
  if (panel.kind === 'chat') return <ForeignPanel box={panel.box}>
    <div className="paper-chat" data-dense={panel.messages.length > 10}>
      {panel.messages.map((message, index) => <div key={index}
        className={`paper-message ${message.right ? 'is-right' : ''} ${panel.messages[index-1]?.speaker === message.speaker ? 'is-followup' : ''}`}>
        <Avatar right={message.right}/>
        <div className="paper-message-body">
          <strong>{message.speaker}</strong>
          <p><BlankText text={message.text}/></p>
          <time>{message.time}</time>
        </div>
      </div>)}
    </div>
  </ForeignPanel>;
  if (panel.kind === 'browser' || panel.kind === 'poster') return <ForeignPanel box={panel.box}><ManualContent panel={panel}/></ForeignPanel>;
  if (panel.kind === 'email') return <g transform={`translate(${x} ${y})`} fontFamily="Arial, sans-serif" fontSize="8" fill="#444">
    <rect width={w} height={h} fill="white"/>
    <path d={`M0 20H${w}`} stroke="#ccc" strokeWidth=".5"/>
    <rect x="60" width="38" height="19" fill="#555"/>
    <text x="10" y="13">✎</text><text x="67" y="13" fill="white">Send</text>
    <text x="105" y="13">Preview</text><text x="151" y="13">Save</text>
    {['To', 'From', 'Date', 'Subject'].map((label, index) => <g key={label} transform={`translate(0 ${28 + index * 17.5})`}>
      <text x="10" y="9">{label}</text>
      <rect x="60" width={w - 70} height="14" fill="none" stroke="#bbb" strokeWidth=".45"/>
    </g>)}
    <text x="10" y="116">⌇</text><text x="64" y="116">My PC　　Browse</text>
    <rect y={h-18} width={w} height="18" fill="#eee"/>
    <text x="16" y={h-6}>Times New ▾　　10pt ▾　　 B　 I　 U　 ≡</text>
  </g>;
  if (panel.kind === 'browserBar') return <ForeignPanel box={panel.box}><BrowserBar compact/></ForeignPanel>;
  if (panel.kind === 'paletteArt') return <svg x={x} y={y} width={w} height={h} viewBox="0 0 150 90">
    <path d="M22 62C-1 53 13 28 43 19 74 10 105 17 113 35c8 20-12 32-27 23-9-5-11-6-21 1-11 8-29 11-43 3Z" fill="#fafafa" stroke="#222" strokeWidth="2"/>
    <ellipse cx="30" cy="48" rx="7" ry="4" fill="#333"/><ellipse cx="45" cy="36" rx="7" ry="4" fill="#666"/>
    <ellipse cx="63" cy="29" rx="7" ry="4" fill="#888"/><ellipse cx="81" cy="26" rx="7" ry="4" fill="#bbb"/>
    <path d="M34 84l79-66 8 7-84 61zM113 18c4-15 16-7 19-17 7 12-1 20-11 24z" fill="#ddd" stroke="#222" strokeWidth="1.8"/>
  </svg>;
  return <svg x={x} y={y} width={w} height={h} viewBox="0 0 300 70" preserveAspectRatio="none">
    <rect width="300" height="70" fill="#e4e4e4"/>
    <path d="M0 55h200v15H0zm20-17L100 9l80 29zm13 5h134v5H33zm4 18V47h8v14zm28 0V47h8v14zm32 0V47h8v14zm30 0V47h8v14zm28 0V47h8v14z" fill="#777"/>
    <rect x="207" width="93" height="70" fill="#444"/>
    <text x="216" y="45" fill="white" fontFamily="Arial, sans-serif" fontSize="8">The National</text>
    <text x="216" y="56" fill="white" fontFamily="Arial, sans-serif" fontSize="8">Independence Museum</text>
  </svg>;
}
