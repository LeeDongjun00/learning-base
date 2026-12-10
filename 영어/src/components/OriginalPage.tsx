import { useRef, useState } from 'react';
import { Image, Minus, Plus, X } from 'lucide-react';

export function OriginalPage({ src, label }: { src: string; label: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoom, setZoom] = useState(100);
  const [requested, setRequested] = useState(false);
  const [failed, setFailed] = useState(false);
  function open() {
    setRequested(true);
    setZoom(100);
    dialog.current?.showModal();
  }

  return <div>
    <button type="button" className="btn btn-soft original-link" onClick={open} aria-haspopup="dialog">
      <Image size={16}/> {label} 이미지 보기
    </button>
    <dialog ref={dialog} className="original-dialog" aria-label={`${label} 이미지`}>
      <div className="original-toolbar">
        <strong>{label}</strong>
        <div className="flex items-center gap-2">
          <button type="button" className="icon-button" aria-label="축소" disabled={zoom === 100} onClick={() => setZoom(value => value - 50)}><Minus size={18}/></button>
          <span className="text-sm tabular-nums">{zoom}%</span>
          <button type="button" className="icon-button" aria-label="확대" disabled={zoom === 250} onClick={() => setZoom(value => value + 50)}><Plus size={18}/></button>
          <button type="button" className="icon-button" aria-label="원문 닫기" onClick={() => dialog.current?.close()}><X size={20}/></button>
        </div>
      </div>
      <div className="original-canvas">
        {failed ? <p role="status" className="p-4">원문 이미지를 불러오지 못했습니다. 문제 화면에서 텍스트를 확인할 수 있습니다.</p>
          : requested && <img src={src} alt={label} style={{ width: `${zoom}%` }} onError={() => setFailed(true)}/>}
      </div>
    </dialog>
  </div>;
}
