export const WIDGET_TYPES = [
  'countdown',
  'todo',
  'note',
  'weather',
  'pomodoro',
  'clock',
  'links',
  'tracker',
  'chart',
] as const;

export type WidgetType = (typeof WIDGET_TYPES)[number];

export const ACCENT_COLORS = [
  'indigo',
  'emerald',
  'amber',
  'rose',
  'sky',
  'violet',
] as const;

export type AccentColor = (typeof ACCENT_COLORS)[number];

export interface CountdownConfig {
  targetDate: string; // ISO date string
  label: string;
  showProgressBar: boolean;
  startDate: string; // ISO date string for progress calculation
}

export interface TodoItem {
  id: string;
  text: string;
  done: boolean;
}

export interface TodoConfig {
  items: TodoItem[];
}

export interface NoteConfig {
  content: string;
}

export interface WeatherConfig {
  city: string;
  unit: 'C' | 'F';
}

export interface PomodoroConfig {
  workMinutes: number;
  breakMinutes: number;
}

export interface ClockConfig {
  timezone: string;
  cityLabel: string;
  showSeconds: boolean;
}

export interface LinkItem {
  id: string;
  label: string;
  url: string;
}

export interface LinksConfig {
  items: LinkItem[];
}

export interface TrackerConfig {
  unit: string;
  target: number;
  current: number;
  step: number;
}

export interface ChartPoint {
  label: string;
  value: number;
}

export interface ChartConfig {
  unit: string;
  points: ChartPoint[];
}

export type WidgetConfig =
  | CountdownConfig
  | TodoConfig
  | NoteConfig
  | WeatherConfig
  | PomodoroConfig
  | ClockConfig
  | LinksConfig
  | TrackerConfig
  | ChartConfig;

export interface WidgetSpec {
  id: string;
  type: WidgetType;
  title: string;
  x: number;
  y: number;
  w: number; // pixel width (220–720)
  h: number; // pixel height (170–560)
  accent: AccentColor;
  config: WidgetConfig;
  createdAt: string;
}

export interface IntentMeta {
  mode: 'deterministic' | 'gemini' | 'openrouter';
  latencyMs: number;
  rawIntent: string;
  reason: string;
}

export interface EngineResult {
  spec: WidgetSpec;
  meta: IntentMeta;
}

export interface EngineError {
  code:
    | 'EMPTY_INPUT'
    | 'UNSAFE_INPUT'
    | 'SCHEMA_INVALID'
    | 'UNKNOWN_INTENT'
    | 'API_ERROR'
    | 'TIMEOUT'
    | 'SIMULATED_ERROR';
  message: string;
  details?: string;
}

export interface ValidationResult<T> {
  ok: boolean;
  value?: T;
  error?: string;
}

export const WIDGET_LABELS: Record<WidgetType, string> = {
  countdown: 'Geri Sayım',
  todo: 'Yapılacaklar',
  note: 'Hızlı Not',
  weather: 'Hava Durumu',
  pomodoro: 'Pomodoro',
  clock: 'Canlı Saat',
  links: 'Bağlantılar',
  tracker: 'Alışkanlık Takipçisi',
  chart: 'Grafik',
};

export const ACCENT_META: Record<
  AccentColor,
  { label: string; hex: string; softBg: string; border: string }
> = {
  indigo: {
    label: 'Çivit',
    hex: '#6366f1',
    softBg: 'rgba(99, 102, 241, 0.14)',
    border: 'rgba(99, 102, 241, 0.45)',
  },
  emerald: {
    label: 'Zümrüt',
    hex: '#10b981',
    softBg: 'rgba(16, 185, 129, 0.14)',
    border: 'rgba(16, 185, 129, 0.45)',
  },
  amber: {
    label: 'Turuncu',
    hex: '#f59e0b',
    softBg: 'rgba(245, 158, 11, 0.14)',
    border: 'rgba(245, 158, 11, 0.45)',
  },
  rose: {
    label: 'Gül',
    hex: '#f43f5e',
    softBg: 'rgba(244, 63, 94, 0.14)',
    border: 'rgba(244, 63, 94, 0.45)',
  },
  sky: {
    label: 'Mavi',
    hex: '#0ea5e9',
    softBg: 'rgba(14, 165, 233, 0.14)',
    border: 'rgba(14, 165, 233, 0.45)',
  },
  violet: {
    label: 'Mor',
    hex: '#8b5cf6',
    softBg: 'rgba(139, 92, 246, 0.14)',
    border: 'rgba(139, 92, 246, 0.45)',
  },
};

export const WIDGET_MIN_W = 240;
export const WIDGET_MAX_W = 680;
export const WIDGET_MIN_H = 180;
export const WIDGET_MAX_H = 540;

const UNSAFE_PATTERNS: RegExp[] = [
  /<\s*script\b/i,
  /<\s*iframe\b/i,
  /javascript\s*:/i,
  /\bonerror\s*=/i,
  /\bonload\s*=/i,
  /\bonclick\s*=/i,
  /<\s*img\b[^>]*onerror/i,
  /\beval\s*\(/i,
];

export function containsUnsafePayload(value: string): boolean {
  return UNSAFE_PATTERNS.some((pattern) => pattern.test(value));
}

function deepScanUnsafe(value: unknown): boolean {
  if (typeof value === 'string') {
    return containsUnsafePayload(value);
  }
  if (Array.isArray(value)) {
    return value.some((item) => deepScanUnsafe(item));
  }
  if (value && typeof value === 'object') {
    return Object.values(value).some((v) => deepScanUnsafe(v));
  }
  return false;
}

export function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function clamp(val: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, val));
}

function validateConfigByType(type: WidgetType, config: unknown): string | null {
  if (!config || typeof config !== 'object' || Array.isArray(config)) {
    return 'Kutu yapılandırması (config) geçerli bir JSON nesnesi olmalıdır.';
  }
  const c = config as Record<string, unknown>;

  switch (type) {
    case 'countdown': {
      if (typeof c.targetDate !== 'string' || Number.isNaN(Date.parse(c.targetDate))) {
        return 'Geri sayım için geçerli bir hedef tarih (targetDate) gerekli.';
      }
      if (typeof c.showProgressBar !== 'boolean') {
        return 'showProgressBar alanı boolean olmalıdır.';
      }
      return null;
    }
    case 'todo': {
      if (!Array.isArray(c.items)) {
        return 'Yapılacaklar listesi bir dizi (items) olmalıdır.';
      }
      for (const item of c.items) {
        if (!item || typeof item !== 'object' || typeof (item as TodoItem).text !== 'string') {
          return 'Her yapılacak madde metin içermelidir.';
        }
      }
      return null;
    }
    case 'note': {
      if (typeof c.content !== 'string') {
        return 'Not içeriği metin (string) olmalıdır.';
      }
      return null;
    }
    case 'weather': {
      if (typeof c.city !== 'string' || c.city.trim().length < 2) {
        return 'Hava durumu için geçerli bir şehir adı gerekli.';
      }
      return null;
    }
    case 'pomodoro': {
      if (
        typeof c.workMinutes !== 'number' ||
        c.workMinutes < 1 ||
        c.workMinutes > 120 ||
        typeof c.breakMinutes !== 'number' ||
        c.breakMinutes < 1 ||
        c.breakMinutes > 60
      ) {
        return 'Pomodoro süreleri geçerli aralıkta olmalıdır (çalışma 1–120 dk, mola 1–60 dk).';
      }
      return null;
    }
    case 'clock': {
      if (typeof c.timezone !== 'string' || c.timezone.trim().length === 0) {
        return 'Saat kutusu için geçerli bir saat dilimi gerekli.';
      }
      return null;
    }
    case 'links': {
      if (!Array.isArray(c.items)) {
        return 'Bağlantılar kutusu bir dizi (items) olmalıdır.';
      }
      for (const link of c.items) {
        if (
          !link ||
          typeof link !== 'object' ||
          typeof (link as LinkItem).label !== 'string' ||
          typeof (link as LinkItem).url !== 'string' ||
          !isValidHttpUrl((link as LinkItem).url)
        ) {
          return 'Bağlantılar yalnızca geçerli http/https URL içermelidir.';
        }
      }
      return null;
    }
    case 'tracker': {
      if (
        typeof c.unit !== 'string' ||
        typeof c.target !== 'number' ||
        c.target <= 0 ||
        c.target > 10000 ||
        typeof c.current !== 'number' ||
        c.current < 0
      ) {
        return 'Takipçi hedefi pozitif bir sayı ve birim metin olmalıdır.';
      }
      return null;
    }
    case 'chart': {
      if (!Array.isArray(c.points) || c.points.length === 0) {
        return 'Grafik kutusu en az 1 veri noktası (points) içermelidir.';
      }
      return null;
    }
  }
}

export function validateWidgetSpec(input: unknown): ValidationResult<WidgetSpec> {
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    return { ok: false, error: 'Model çıktısı geçerli bir JSON nesnesi değil.' };
  }

  if (deepScanUnsafe(input)) {
    return {
      ok: false,
      error: 'Güvenlik kuralı ihlali: HTML/JS veya betik içeriği engellendi (yalnızca JSON şema kabul edilir).',
    };
  }

  const obj = input as Record<string, unknown>;

  if (typeof obj.id !== 'string' || obj.id.trim().length === 0) {
    return { ok: false, error: 'Kutu kimliği (id) eksik veya geçersiz.' };
  }

  if (typeof obj.type !== 'string' || !WIDGET_TYPES.includes(obj.type as WidgetType)) {
    return {
      ok: false,
      error: `Desteklenmeyen kutu türü: "${String(obj.type)}". Geçerli türler: ${WIDGET_TYPES.join(', ')}.`,
    };
  }

  if (typeof obj.title !== 'string' || obj.title.trim().length === 0 || obj.title.length > 80) {
    return { ok: false, error: 'Kutu başlığı 1–80 karakter arasında olmalıdır.' };
  }

  const accent = typeof obj.accent === 'string' && ACCENT_COLORS.includes(obj.accent as AccentColor)
    ? (obj.accent as AccentColor)
    : 'indigo';

  const w = typeof obj.w === 'number' && Number.isFinite(obj.w)
    ? clamp(Math.round(obj.w), WIDGET_MIN_W, WIDGET_MAX_W)
    : 304;
  const h = typeof obj.h === 'number' && Number.isFinite(obj.h)
    ? clamp(Math.round(obj.h), WIDGET_MIN_H, WIDGET_MAX_H)
    : 224;
  const x = typeof obj.x === 'number' && Number.isFinite(obj.x) ? Math.max(0, Math.round(obj.x)) : 32;
  const y = typeof obj.y === 'number' && Number.isFinite(obj.y) ? Math.max(0, Math.round(obj.y)) : 32;

  const configError = validateConfigByType(obj.type as WidgetType, obj.config);
  if (configError) {
    return { ok: false, error: configError };
  }

  return {
    ok: true,
    value: {
      id: obj.id,
      type: obj.type as WidgetType,
      title: obj.title.trim(),
      x,
      y,
      w,
      h,
      accent,
      config: obj.config as WidgetConfig,
      createdAt:
        typeof obj.createdAt === 'string' && !Number.isNaN(Date.parse(obj.createdAt))
          ? obj.createdAt
          : new Date().toISOString(),
    },
  };
}
