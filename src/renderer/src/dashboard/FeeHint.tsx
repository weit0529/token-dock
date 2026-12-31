// 仪表盘底部的费用说明：平时一个小提示，悬停、聚焦或点开时往上展开全文（用户 2026-12-04：整行注释太突兀）。
// 展开的内容里有按钮，所以不是 tooltip；Esc 收起。
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Info } from 'lucide-react';

export function FeeHint({ text, children }: { text: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLSpanElement | null>(null);
  const trigger = useRef<HTMLButtonElement | null>(null);

  // 只靠鼠标悬停展开时焦点不在这里，所以听整个页面的 Esc
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      // 焦点在展开的按钮上：收起后按钮会消失，先把焦点还给提示（聚焦会再展开，所以最后才收起）
      if (root.current?.contains(document.activeElement)) trigger.current?.focus();
      setOpen(false);
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);

  return (
    <span
      className={`feehint${open ? ' open' : ''}`}
      ref={root}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => { if (!root.current?.contains(document.activeElement)) setOpen(false); }}
      onFocus={() => setOpen(true)}
      onBlur={(e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
    >
      <button type="button" className="feehint-btn" ref={trigger} aria-expanded={open} aria-controls="fee-pop" onClick={() => setOpen(true)}>
        <Info className="icon" aria-hidden="true" />
        <span>{text}</span>
      </button>
      <span className="feepop" id="fee-pop" role="group" aria-label="费用说明">{children}</span>
    </span>
  );
}
