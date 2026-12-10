import { useRef, useState } from 'react';
import { Image, Minus, Plus, X } from 'lucide-react';

export function OriginalPage({ src, preferred }: { src: string; preferred: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(100);
  const [failed, setFailed] = useState(false);
  function open() {
    setZoom(100);
    dialog.current?.showModal();
  }

  return <div>
    {preferred ? <button type="button" className="original-thumbnail" onClick={open} aria-label="원문 이미지 확대">
      {failed ? <span className="p-3">원문 이미지를 불러오지 못했습니다.</span> : <img src={src} alt="문제 원문" onError={() => setFailed(true)}/>}
      <span><Image size={16}/> 원문 이미지 확대</span>
    </button> : <button type="button" className="btn btn-soft text-sm" onClick={open}><Image size={17}/> 원문 보기</button>}
    <dialog ref={dialog} className="original-dialog" aria-label="문제 원문 이미지">
      <div className="original-toolbar">
        <strong>문제 원문</strong>
        <div className="flex items-center gap-2">
          <button type="button" className="icon-button" aria-label="축소" disabled={zoom === 100} onClick={() => setZoom(value => value - 50)}><Minus size={18}/></button>
          <span className="text-sm tabular-nums">{zoom}%</span>
          <button type="button" className="icon-button" aria-label="확대" disabled={zoom === 250} onClick={() => setZoom(value => value + 50)}><Plus size={18}/></button>
          <button type="button" className="icon-button" aria-label="원문 닫기" onClick={() => dialog.current?.close()}><X size={20}/></button>
        </div>
      </div>
      <div className="original-canvas">
        {failed ? <p role="status" className="p-4">원문 이미지를 불러오지 못했습니다. 문제 화면에서 텍스트를 확인할 수 있습니다.</p>
          : <img src={src} loading="lazy" alt="문제 원문 확대 이미지" style={{ width: `${zoom}%` }} onError={() => setFailed(true)}/>}
      </div>
    </dialog>
  </div>;
}
