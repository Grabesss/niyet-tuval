import {
  ACCENT_META,
  ChartConfig,
  ClockConfig,
  CountdownConfig,
  LinksConfig,
  NoteConfig,
  PomodoroConfig,
  TodoConfig,
  TrackerConfig,
  WeatherConfig,
  WidgetConfig,
  WidgetSpec,
} from '../../engine/schema';
import { CountdownWidget } from './CountdownWidget';
import { TodoWidget } from './TodoWidget';
import { NoteWidget } from './NoteWidget';
import { WeatherWidget } from './WeatherWidget';
import { PomodoroWidget } from './PomodoroWidget';
import { ClockWidget } from './ClockWidget';
import { LinksWidget } from './LinksWidget';
import { TrackerWidget } from './TrackerWidget';
import { ChartWidget } from './ChartWidget';

interface Props {
  spec: WidgetSpec;
  onConfigUpdate?: (nextConfig: WidgetConfig) => void;
  readOnly?: boolean;
}

export function WidgetRenderer({ spec, onConfigUpdate, readOnly }: Props) {
  const accentHex = ACCENT_META[spec.accent].hex;
  const update = (next: WidgetConfig) => onConfigUpdate?.(next);

  switch (spec.type) {
    case 'countdown':
      return <CountdownWidget config={spec.config as CountdownConfig} accentHex={accentHex} />;
    case 'todo':
      return (
        <TodoWidget
          config={spec.config as TodoConfig}
          accentHex={accentHex}
          onUpdate={update}
          readOnly={readOnly}
        />
      );
    case 'note':
      return (
        <NoteWidget
          config={spec.config as NoteConfig}
          onUpdate={update}
          readOnly={readOnly}
        />
      );
    case 'weather':
      return <WeatherWidget config={spec.config as WeatherConfig} accentHex={accentHex} />;
    case 'pomodoro':
      return <PomodoroWidget config={spec.config as PomodoroConfig} accentHex={accentHex} />;
    case 'clock':
      return <ClockWidget config={spec.config as ClockConfig} accentHex={accentHex} />;
    case 'links':
      return (
        <LinksWidget
          config={spec.config as LinksConfig}
          accentHex={accentHex}
          onUpdate={update}
          readOnly={readOnly}
        />
      );
    case 'tracker':
      return (
        <TrackerWidget
          config={spec.config as TrackerConfig}
          accentHex={accentHex}
          onUpdate={update}
          readOnly={readOnly}
        />
      );
    case 'chart':
      return <ChartWidget config={spec.config as ChartConfig} accentHex={accentHex} />;
  }
}
