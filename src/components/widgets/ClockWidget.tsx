import { useEffect, useState } from 'react';
import { ClockConfig } from '../../engine/schema';

interface Props {
  config: ClockConfig;
  accentHex: string;
}

export function ClockWidget({ config, accentHex }: Props) {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 1000);
    return () => window.clearInterval(id);
  }, []);

  let timeStr = '';
  let dateStr = '';
  try {
    timeStr = now.toLocaleTimeString('tr-TR', {
      timeZone: config.timezone,
      hour: '2-digit',
      minute: '2-digit',
      second: config.showSeconds ? '2-digit' : undefined,
    });
    dateStr = now.toLocaleDateString('tr-TR', {
      timeZone: config.timezone,
      weekday: 'long',
      day: 'numeric',
      month: 'long',
    });
  } catch {
    timeStr = now.toLocaleTimeString('tr-TR');
    dateStr = now.toLocaleDateString('tr-TR');
  }

  return (
    <div className="widget-clock">
      <span className="tiny-pill">{config.timezone}</span>
      <div className="clock-time" style={{ color: accentHex }}>
        {timeStr}
      </div>
      <div className="muted-text">{dateStr}</div>
    </div>
  );
}
