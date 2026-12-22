import { useEffect, useState } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { PomodoroConfig } from '../../engine/schema';

interface Props {
  config: PomodoroConfig;
  accentHex: string;
}

export function PomodoroWidget({ config, accentHex }: Props) {
  const [phase, setPhase] = useState<'work' | 'break'>('work');
  const [secondsLeft, setSecondsLeft] = useState(config.workMinutes * 60);
  const [running, setRunning] = useState(false);

  useEffect(() => {
    setRunning(false);
    setSecondsLeft((phase === 'work' ? config.workMinutes : config.breakMinutes) * 60);
  }, [config.workMinutes, config.breakMinutes, phase]);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          setRunning(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [running]);

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const total = (phase === 'work' ? config.workMinutes : config.breakMinutes) * 60;
  const pct = total > 0 ? Math.round(((total - secondsLeft) / total) * 100) : 0;

  return (
    <div className="widget-pomodoro">
      <div className="pomodoro-tabs">
        <button
          type="button"
          className={phase === 'work' ? 'active' : ''}
          style={phase === 'work' ? { background: accentHex, color: '#fff' } : undefined}
          onClick={() => setPhase('work')}
        >
          Odak ({config.workMinutes} dk)
        </button>
        <button
          type="button"
          className={phase === 'break' ? 'active' : ''}
          style={phase === 'break' ? { background: accentHex, color: '#fff' } : undefined}
          onClick={() => setPhase('break')}
        >
          Mola ({config.breakMinutes} dk)
        </button>
      </div>

      <div className="pomodoro-time" style={{ color: accentHex }}>
        {String(mins).padStart(2, '0')}:{String(secs).padStart(2, '0')}
      </div>

      <div className="progress-track mini">
        <div className="progress-fill" style={{ width: `${pct}%`, background: accentHex }} />
      </div>

      <div className="pomodoro-actions">
        <button
          type="button"
          className="btn-primary-sm"
          style={{ background: accentHex }}
          onClick={() => setRunning((r) => !r)}
        >
          {running ? <Pause size={14} /> : <Play size={14} />}
          <span>{running ? 'Duraklat' : 'Başlat'}</span>
        </button>
        <button
          type="button"
          className="btn-ghost-sm"
          onClick={() => {
            setRunning(false);
            setSecondsLeft((phase === 'work' ? config.workMinutes : config.breakMinutes) * 60);
          }}
        >
          <RotateCcw size={14} />
          <span>Sıfırla</span>
        </button>
      </div>
    </div>
  );
}
