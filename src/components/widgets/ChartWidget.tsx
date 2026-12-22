import { ChartConfig } from '../../engine/schema';

interface Props {
  config: ChartConfig;
  accentHex: string;
}

export function ChartWidget({ config, accentHex }: Props) {
  const maxVal = Math.max(1, ...config.points.map((p) => p.value));
  const total = config.points.reduce((sum, p) => sum + p.value, 0);

  return (
    <div className="widget-chart">
      <div className="chart-header">
        <span className="muted-text">Toplam</span>
        <strong style={{ color: accentHex }}>
          {total} {config.unit}
        </strong>
      </div>
      <div className="chart-bars">
        {config.points.map((point) => {
          const pct = Math.max(8, Math.round((point.value / maxVal) * 100));
          return (
            <div key={point.label} className="chart-col" title={`${point.label}: ${point.value} ${config.unit}`}>
              <span className="chart-val">{point.value}</span>
              <div className="chart-bar-wrap">
                <div
                  className="chart-bar"
                  style={{ height: `${pct}%`, background: accentHex }}
                />
              </div>
              <span className="chart-lbl">{point.label}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
