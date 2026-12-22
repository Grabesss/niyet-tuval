import { useEffect, useState } from 'react';
import { CountdownConfig } from '../../engine/schema';

interface Props {
  config: CountdownConfig;
  accentHex: string;
}

function computeRemaining(targetIso: string) {
  const diff = Math.max(0, Date.parse(targetIso) - Date.now());
  const days = Math.floor(diff / 86400_000);
  const hours = Math.floor((diff % 86400_000) / 3600_000);
  const minutes = Math.floor((diff % 3600_000) / 60_000);
  const seconds = Math.floor((diff % 60_000) / 1000);
  return { diff, days, hours, minutes, seconds };
}

export function CountdownWidget({ config, accentHex }: Props) {
  const [rem, setRem] = useState(() => computeRemaining(config.targetDate));

  useEffect(() => {
    setRem(computeRemaining(config.targetDate));
    const timer = window.setInterval(() => {
      setRem(computeRemaining(config.targetDate));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [config.targetDate]);

  const startMs = Date.parse(config.startDate) || Date.now() - 10 * 86400_000;
  const targetMs = Date.parse(config.targetDate);
  const totalSpan = Math.max(1, targetMs - startMs);
  const elapsed = Math.min(totalSpan, Math.max(0, Date.now() - startMs));
  const progressPct = Math.round((elapsed / totalSpan) * 100);

  const formattedDate = Number.isNaN(targetMs)
    ? config.targetDate
    : new Date(targetMs).toLocaleDateString('tr-TR', {
        day: 'numeric',
        month: 'long',
        year: 'numeric',
      });

  return (
    <div className="widget-countdown">
      <div className="countdown-label">
        <span className="muted-text">{config.label}</span>
        <span className="tiny-pill">{formattedDate}</span>
      </div>

      <div className="countdown-grid">
        <div className="countdown-cell">
          <span className="countdown-num" style={{ color: accentHex }}>
            {String(rem.days).padStart(2, '0')}
          </span>
          <span className="countdown-unit">Gün</span>
        </div>
        <div className="countdown-cell">
          <span className="countdown-num">{String(rem.hours).padStart(2, '0')}</span>
          <span className="countdown-unit">Saat</span>
        </div>
        <div className="countdown-cell">
          <span className="countdown-num">{String(rem.minutes).padStart(2, '0')}</span>
          <span className="countdown-unit">Dk</span>
        </div>
        <div className="countdown-cell">
          <span className="countdown-num">{String(rem.seconds).padStart(2, '0')}</span>
          <span className="countdown-unit">Sn</span>
        </div>
      </div>

      {config.showProgressBar && (
        <div className="countdown-progress" data-testid="countdown-progress-bar">
          <div className="progress-meta">
            <span>İlerleme</span>
            <strong style={{ color: accentHex }}>%{progressPct}</strong>
          </div>
          <div className="progress-track">
            <div
              className="progress-fill"
              style={{ width: `${Math.max(4, progressPct)}%`, background: accentHex }}
            />
          </div>
        </div>
      )}
    </div>
  );
}
