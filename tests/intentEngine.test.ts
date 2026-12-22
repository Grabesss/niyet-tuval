import { describe, expect, it } from 'vitest';
import golden from './golden.json';
import { buildDeterministicWidget, improveWidget } from '../src/engine/intentEngine';
import {
  ChartConfig,
  ClockConfig,
  CountdownConfig,
  LinksConfig,
  NoteConfig,
  PomodoroConfig,
  TodoConfig,
  TrackerConfig,
  WeatherConfig,
  validateWidgetSpec,
} from '../src/engine/schema';

describe('Golden Set (12 deterministik niyet vakası)', () => {
  for (const testCase of golden) {
    it(`${testCase.id}: "${testCase.intent}"`, () => {
      const res = buildDeterministicWidget(testCase.intent, []);

      if (testCase.expectError) {
        expect(res.ok).toBe(false);
        if (!res.ok && testCase.expectedErrorCode) {
          expect(res.error.code).toBe(testCase.expectedErrorCode);
        }
        return;
      }

      expect(res.ok).toBe(true);
      if (!res.ok) return;

      const { spec } = res.result;
      expect(validateWidgetSpec(spec).ok).toBe(true);
      expect(spec.type).toBe(testCase.expectedType);

      const assertions = testCase.assertions as Record<string, unknown> | undefined;
      if (!assertions) return;

      if (spec.type === 'countdown' && 'showProgressBar' in assertions) {
        expect((spec.config as CountdownConfig).showProgressBar).toBe(assertions.showProgressBar);
      }
      if (spec.type === 'todo' && 'itemCount' in assertions) {
        expect((spec.config as TodoConfig).items).toHaveLength(assertions.itemCount as number);
      }
      if (spec.type === 'weather' && 'city' in assertions) {
        expect((spec.config as WeatherConfig).city).toBe(assertions.city);
      }
      if (spec.type === 'pomodoro' && 'workMinutes' in assertions) {
        expect((spec.config as PomodoroConfig).workMinutes).toBe(assertions.workMinutes);
      }
      if (spec.type === 'tracker') {
        const cfg = spec.config as TrackerConfig;
        if ('target' in assertions) expect(cfg.target).toBe(assertions.target);
        if ('unit' in assertions) expect(cfg.unit).toBe(assertions.unit);
      }
      if (spec.type === 'note' && 'contentIncludes' in assertions) {
        expect((spec.config as NoteConfig).content).toContain(assertions.contentIncludes as string);
      }
      if (spec.type === 'clock' && 'timezone' in assertions) {
        expect((spec.config as ClockConfig).timezone).toBe(assertions.timezone);
      }
      if (spec.type === 'links' && 'minItems' in assertions) {
        expect((spec.config as LinksConfig).items.length).toBeGreaterThanOrEqual(
          assertions.minItems as number
        );
      }
      if (spec.type === 'chart' && 'minPoints' in assertions) {
        expect((spec.config as ChartConfig).points.length).toBeGreaterThanOrEqual(
          assertions.minPoints as number
        );
      }
    });
  }
});

describe('improveWidget (Z6 iyileştirme komutları)', () => {
  it('geri sayıma ilerleme çubuğu ekler ve rengi günceller', () => {
    const initial = buildDeterministicWidget('Final sınavıma geri sayım koy', []);
    expect(initial.ok).toBe(true);
    if (!initial.ok) return;

    const improved = improveWidget(
      initial.result.spec,
      'geri sayıma ilerleme çubuğu ekle rengini zümrüt yap'
    );
    expect(improved.ok).toBe(true);
    if (!improved.ok) return;

    expect((improved.spec.config as CountdownConfig).showProgressBar).toBe(true);
    expect(improved.spec.accent).toBe('emerald');
  });

  it('takipçi hedefini günceller', () => {
    const initial = buildDeterministicWidget('Su içme takipçisi hedef 8 bardak', []);
    expect(initial.ok).toBe(true);
    if (!initial.ok) return;

    const improved = improveWidget(initial.result.spec, 'hedefi 12 yap');
    expect(improved.ok).toBe(true);
    if (!improved.ok) return;

    expect((improved.spec.config as TrackerConfig).target).toBe(12);
  });

  it('XSS içeren iyileştirme komutunu reddeder (Z9)', () => {
    const initial = buildDeterministicWidget('Hızlı not: test', []);
    expect(initial.ok).toBe(true);
    if (!initial.ok) return;

    const improved = improveWidget(initial.result.spec, '<img src=x onerror=alert(1)>');
    expect(improved.ok).toBe(false);
    if (!improved.ok) {
      expect(improved.error.code).toBe('UNSAFE_INPUT');
    }
  });
});

describe('validateWidgetSpec (şema güvenliği)', () => {
  it('bilinmeyen widget türünü reddeder', () => {
    const res = validateWidgetSpec({
      id: 'bad-1',
      type: 'arbitrary_html',
      title: 'Kötü Kutu',
      x: 10,
      y: 10,
      w: 300,
      h: 200,
      accent: 'indigo',
      config: {},
    });
    expect(res.ok).toBe(false);
  });

  it('javascript: link şemasını reddeder', () => {
    const res = validateWidgetSpec({
      id: 'bad-2',
      type: 'links',
      title: 'Bağlantılar',
      x: 10,
      y: 10,
      w: 300,
      h: 200,
      accent: 'indigo',
      config: { items: [{ id: '1', label: 'Bad', url: 'javascript:alert(1)' }] },
    });
    expect(res.ok).toBe(false);
  });
});
