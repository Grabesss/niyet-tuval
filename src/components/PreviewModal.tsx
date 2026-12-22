import { Check, Sparkles, X } from 'lucide-react';
import { ACCENT_META, EngineResult, WIDGET_LABELS } from '../engine/schema';
import { WidgetRenderer } from './widgets/WidgetRenderer';

interface Props {
  result: EngineResult;
  onConfirm: () => void;
  onReject: () => void;
}

export function PreviewModal({ result, onConfirm, onReject }: Props) {
  const { spec, meta } = result;
  const accent = ACCENT_META[spec.accent];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Kutu Önizleme">
      <div className="preview-modal" data-testid="preview-modal">
        <div className="preview-head">
          <div className="preview-badge" style={{ background: accent.softBg, color: accent.hex }}>
            <Sparkles size={14} />
            <span>Saklayayım mı?</span>
          </div>
          <div className="preview-meta">
            <span className="tiny-pill">{WIDGET_LABELS[spec.type]}</span>
            <span className="tiny-pill">
              {meta.mode === 'deterministic' ? 'Yerel Motor' : meta.mode} · {meta.latencyMs} ms
            </span>
          </div>
        </div>

        <p className="preview-intent">
          İstek: <strong>"{meta.rawIntent}"</strong> — {meta.reason}
        </p>

        <div className="preview-stage">
          <div className="preview-card" style={{ borderColor: accent.border }}>
            <div className="widget-header static">
              <h3 className="widget-title">{spec.title}</h3>
              <span className="tiny-pill" style={{ color: accent.hex }}>
                {spec.w}×{spec.h}px
              </span>
            </div>
            <div className="widget-body">
              <WidgetRenderer spec={spec} readOnly />
            </div>
          </div>
        </div>

        <div className="preview-actions">
          <button
            type="button"
            className="btn-reject"
            data-testid="reject-widget"
            onClick={onReject}
          >
            <X size={16} />
            <span>Hayır, Vazgeç</span>
          </button>
          <button
            type="button"
            className="btn-confirm"
            style={{ background: accent.hex }}
            data-testid="confirm-save-widget"
            onClick={onConfirm}
          >
            <Check size={16} />
            <span>Evet, Tuvale Sabitle</span>
          </button>
        </div>
      </div>
    </div>
  );
}
