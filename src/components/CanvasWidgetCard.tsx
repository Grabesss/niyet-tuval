import { FormEvent, useRef, useState } from 'react';
import {
  Activity,
  BarChart3,
  CheckSquare,
  Clock,
  CloudSun,
  GripHorizontal,
  Link2,
  Maximize2,
  Sparkles,
  StickyNote,
  Timer,
  Trash2,
  X,
} from 'lucide-react';
import {
  ACCENT_META,
  WIDGET_MAX_H,
  WIDGET_MAX_W,
  WIDGET_MIN_H,
  WIDGET_MIN_W,
  WidgetConfig,
  WidgetSpec,
  WidgetType,
  clamp,
} from '../engine/schema';
import { WidgetRenderer } from './widgets/WidgetRenderer';

interface Props {
  widget: WidgetSpec;
  onMove: (id: string, x: number, y: number) => void;
  onResize: (id: string, w: number, h: number) => void;
  onConfigUpdate: (id: string, config: WidgetConfig) => void;
  onImprove: (id: string, instruction: string) => boolean;
  onDelete: (id: string) => void;
}

const GRID = 16;
function snap(value: number): number {
  return Math.round(value / GRID) * GRID;
}

function TypeIcon({ type, color }: { type: WidgetType; color: string }) {
  const props = { size: 14, color };
  switch (type) {
    case 'countdown':
      return <Clock {...props} />;
    case 'todo':
      return <CheckSquare {...props} />;
    case 'note':
      return <StickyNote {...props} />;
    case 'weather':
      return <CloudSun {...props} />;
    case 'pomodoro':
      return <Timer {...props} />;
    case 'clock':
      return <Clock {...props} />;
    case 'links':
      return <Link2 {...props} />;
    case 'tracker':
      return <Activity {...props} />;
    case 'chart':
      return <BarChart3 {...props} />;
  }
}

export function CanvasWidgetCard({
  widget,
  onMove,
  onResize,
  onConfigUpdate,
  onImprove,
  onDelete,
}: Props) {
  const [improveOpen, setImproveOpen] = useState(false);
  const [instruction, setInstruction] = useState('');
  const [dragging, setDragging] = useState(false);
  const [resizing, setResizing] = useState(false);
  const startRef = useRef<{ px: number; py: number; x: number; y: number; w: number; h: number }>({
    px: 0,
    py: 0,
    x: widget.x,
    y: widget.y,
    w: widget.w,
    h: widget.h,
  });

  const accent = ACCENT_META[widget.accent];

  function handleDragStart(e: React.PointerEvent<HTMLDivElement>) {
    if ((e.target as HTMLElement).closest('button')) return;
    e.preventDefault();
    startRef.current = {
      px: e.clientX,
      py: e.clientY,
      x: widget.x,
      y: widget.y,
      w: widget.w,
      h: widget.h,
    };
    setDragging(true);

    const onPointerMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startRef.current.px;
      const dy = ev.clientY - startRef.current.py;
      const nx = Math.max(8, snap(startRef.current.x + dx));
      const ny = Math.max(8, snap(startRef.current.y + dy));
      onMove(widget.id, nx, ny);
    };

    const onPointerUp = () => {
      setDragging(false);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  }

  function handleResizeStart(e: React.PointerEvent<HTMLButtonElement>) {
    e.preventDefault();
    e.stopPropagation();
    startRef.current = {
      px: e.clientX,
      py: e.clientY,
      x: widget.x,
      y: widget.y,
      w: widget.w,
      h: widget.h,
    };
    setResizing(true);

    const onPointerMove = (ev: PointerEvent) => {
      const dx = ev.clientX - startRef.current.px;
      const dy = ev.clientY - startRef.current.py;
      const nw = clamp(snap(startRef.current.w + dx), WIDGET_MIN_W, WIDGET_MAX_W);
      const nh = clamp(snap(startRef.current.h + dy), WIDGET_MIN_H, WIDGET_MAX_H);
      onResize(widget.id, nw, nh);
    };

    const onPointerUp = () => {
      setResizing(false);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
    };

    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
  }

  function handleImproveSubmit(e: FormEvent) {
    e.preventDefault();
    const ok = onImprove(widget.id, instruction);
    if (ok) {
      setInstruction('');
      setImproveOpen(false);
    }
  }

  return (
    <article
      className={`widget-card ${dragging ? 'dragging' : ''} ${resizing ? 'resizing' : ''}`}
      data-testid={`widget-card-${widget.type}`}
      data-widget-id={widget.id}
      style={{
        left: widget.x,
        top: widget.y,
        width: widget.w,
        height: widget.h,
        borderColor: dragging || resizing ? accent.hex : undefined,
      }}
    >
      <div
        className="widget-header"
        data-testid={`widget-drag-${widget.type}`}
        onPointerDown={handleDragStart}
      >
        <div className="widget-title-wrap">
          <GripHorizontal size={14} className="drag-grip" />
          <span
            className="widget-type-dot"
            style={{ background: accent.softBg, borderColor: accent.border }}
          >
            <TypeIcon type={widget.type} color={accent.hex} />
          </span>
          <h3 className="widget-title" title={widget.title}>
            {widget.title}
          </h3>
        </div>
        <div className="widget-controls">
          <button
            type="button"
            className="icon-btn"
            data-testid={`widget-improve-${widget.type}`}
            onClick={() => setImproveOpen((v) => !v)}
            title="Kutuyu iyileştir"
            aria-label="İyileştir"
          >
            <Sparkles size={13} />
          </button>
          <button
            type="button"
            className="icon-btn danger"
            data-testid={`widget-delete-${widget.type}`}
            onClick={() => onDelete(widget.id)}
            title="Kutuyu sil"
            aria-label="Sil"
          >
            <Trash2 size={13} />
          </button>
        </div>
      </div>

      {improveOpen && (
        <form className="improve-bar" onSubmit={handleImproveSubmit}>
          <input
            type="text"
            value={instruction}
            onChange={(e) => setInstruction(e.target.value)}
            placeholder="Örn: ilerleme çubuğu ekle, rengini zümrüt yap"
            data-testid={`widget-improve-input-${widget.type}`}
            autoFocus
          />
          <button
            type="submit"
            className="improve-apply"
            style={{ background: accent.hex }}
            data-testid={`widget-improve-apply-${widget.type}`}
          >
            Uygula
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setImproveOpen(false)}
            aria-label="Kapat"
          >
            <X size={13} />
          </button>
        </form>
      )}

      <div className="widget-body">
        <WidgetRenderer
          spec={widget}
          onConfigUpdate={(nextConfig) => onConfigUpdate(widget.id, nextConfig)}
        />
      </div>

      <button
        type="button"
        className="resize-handle"
        data-testid={`widget-resize-${widget.type}`}
        onPointerDown={handleResizeStart}
        title="Sürükleyerek boyutlandır"
        aria-label="Boyutlandır"
      >
        <Maximize2 size={11} />
      </button>
    </article>
  );
}
