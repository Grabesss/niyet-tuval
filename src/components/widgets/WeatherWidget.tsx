import { useEffect, useState } from 'react';
import { Cloud, CloudRain, CloudSun, Droplets, Sun, Wind } from 'lucide-react';
import { WeatherConfig } from '../../engine/schema';

interface Props {
  config: WeatherConfig;
  accentHex: string;
}

interface WeatherData {
  temp: number;
  wind: number;
  humidity: number;
  desc: string;
  code: number;
  source: 'live' | 'fallback';
}

const FALLBACK_BY_CITY: Record<string, WeatherData> = {
  istanbul: { temp: 16, wind: 14, humidity: 68, desc: 'Parçalı bulutlu', code: 2, source: 'fallback' },
  ankara: { temp: 11, wind: 9, humidity: 52, desc: 'Açık ve serin', code: 1, source: 'fallback' },
  izmir: { temp: 19, wind: 16, humidity: 61, desc: 'Güneşli', code: 0, source: 'fallback' },
  samsun: { temp: 14, wind: 12, humidity: 74, desc: 'Bulutlu', code: 3, source: 'fallback' },
  default: { temp: 15, wind: 10, humidity: 64, desc: 'Parçalı bulutlu', code: 2, source: 'fallback' },
};

function describeWmo(code: number): string {
  if (code === 0) return 'Açık ve güneşli';
  if (code <= 2) return 'Parçalı bulutlu';
  if (code === 3) return 'Çok bulutlu';
  if (code <= 48) return 'Sisli';
  if (code <= 67) return 'Yağmurlu';
  if (code <= 77) return 'Karlı';
  if (code <= 82) return 'Sağanak yağışlı';
  return 'Değişken';
}

function getFallback(city: string): WeatherData {
  const key = city.toLocaleLowerCase('tr-TR').replace(/İ/g, 'i').replace(/ı/g, 'i');
  return FALLBACK_BY_CITY[key] ?? FALLBACK_BY_CITY.default;
}

function WeatherIcon({ code, color }: { code: number; color: string }) {
  if (code === 0) return <Sun size={40} color={color} />;
  if (code <= 2) return <CloudSun size={40} color={color} />;
  if (code >= 51) return <CloudRain size={40} color={color} />;
  return <Cloud size={40} color={color} />;
}

export function WeatherWidget({ config, accentHex }: Props) {
  const [data, setData] = useState<WeatherData>(() => getFallback(config.city));
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let active = true;
    const fallback = getFallback(config.city);
    setData(fallback);

    async function load() {
      setLoading(true);
      try {
        const geoRes = await fetch(
          `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(
            config.city
          )}&count=1&language=tr&format=json`
        );
        if (!geoRes.ok) throw new Error('geo failed');
        const geo = (await geoRes.json()) as {
          results?: Array<{ latitude: number; longitude: number }>;
        };
        const first = geo.results?.[0];
        if (!first) throw new Error('city not found');

        const wRes = await fetch(
          `https://api.open-meteo.com/v1/forecast?latitude=${first.latitude}&longitude=${first.longitude}&current=temperature_2m,relative_humidity_2m,wind_speed_10m,weather_code&timezone=auto`
        );
        if (!wRes.ok) throw new Error('weather failed');
        const wJson = (await wRes.json()) as {
          current?: {
            temperature_2m: number;
            relative_humidity_2m: number;
            wind_speed_10m: number;
            weather_code: number;
          };
        };
        if (!wJson.current) throw new Error('empty current');
        if (active) {
          setData({
            temp: Math.round(wJson.current.temperature_2m),
            humidity: Math.round(wJson.current.relative_humidity_2m),
            wind: Math.round(wJson.current.wind_speed_10m),
            code: wJson.current.weather_code,
            desc: describeWmo(wJson.current.weather_code),
            source: 'live',
          });
        }
      } catch {
        if (active) setData(fallback);
      } finally {
        if (active) setLoading(false);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [config.city]);

  return (
    <div className="widget-weather">
      <div className="weather-main">
        <WeatherIcon code={data.code} color={accentHex} />
        <div>
          <div className="weather-temp" style={{ color: accentHex }}>
            {data.temp}°C
          </div>
          <div className="weather-city">{config.city}</div>
        </div>
      </div>

      <div className="weather-desc">
        <span>{data.desc}</span>
        <span className="tiny-pill">
          {loading ? 'Güncelleniyor' : data.source === 'live' ? 'Open-Meteo' : 'Tahmini'}
        </span>
      </div>

      <div className="weather-metrics">
        <div>
          <Droplets size={13} />
          <span>%{data.humidity} Nem</span>
        </div>
        <div>
          <Wind size={13} />
          <span>{data.wind} km/s</span>
        </div>
      </div>
    </div>
  );
}
