import { Minus, Plus, RotateCcw } from 'lucide-react';
import { TrackerConfig } from '../../engine/schema';

interface Props {
  config: TrackerConfig;
  accentHex: string;
  onUpdate: (next: TrackerConfig) => void;
  readOnly?: boolean;
}

export function TrackerWidget({ config, accentHex, onUpdate, readOnly }: Props) {
  const pct = Math.min(100, Math.round((config.current / Math.max(1, config.target)) * 100));

  return (
    <div className="widget-tracker">
      <div className="tracker-display">
        <span className="tracker-current" style={{ color: accentHex }}>
          {config.current}
        </span>
        <span className="tracker-target">
          / {config.target} {config.unit}
        </span>
      </div>

      <div className="progress-meta">
        <span>Günlük hedef</span>
        <strong style={{ color: accentHex }}>%{pct}</strong>
      </div>
      <div className="progress-track">
        <div
          className="progress-fill"
          style={{ width: `${Math.max(pct > 0 ? 5 : 0, pct)}%`, background: accentHex }}
        />
      </div>

      {!readOnly && (
        <div className="tracker-actions">
          <button
            type="button"
            className="btn-ghost-sm"
            onClick={() =>
              onUpdate({ ...config, current: Math.max(0, config.current - config.step) })
            }
            aria-label="Azalt"
          >
            <Minus size={14} />
          </button>
          <button
            type="button"
            className="btn-primary-sm"
            style={{ background: accentHex }}
            onClick={() =>
              onUpdate({
                ...config,
                current: Math.min(config.target * 2, config.current + config.step),
              })
            }
            aria-label="Artır"
          >
            <Plus size={14} />
            <span>{config.step}</span>
          </button>
          <button
            type="button"
            className="btn-ghost-sm"
            onClick={() => onUpdate({ ...config, current: 0 })}
            aria-label="Sıfırla"
          >
            <RotateCcw size={14} />
          </button>
        </div>
      )}
    </div>
  );
}
