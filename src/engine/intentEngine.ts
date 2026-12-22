import {
  AccentColor,
  ChartConfig,
  ClockConfig,
  CountdownConfig,
  EngineError,
  EngineResult,
  LinksConfig,
  NoteConfig,
  PomodoroConfig,
  TodoConfig,
  TrackerConfig,
  WeatherConfig,
  WIDGET_MAX_H,
  WIDGET_MAX_W,
  WIDGET_MIN_H,
  WIDGET_MIN_W,
  WidgetSpec,
  WidgetType,
  clamp,
  containsUnsafePayload,
  validateWidgetSpec,
} from './schema';
import { ApiSettings } from './storage';

let idCounter = 0;
function makeId(prefix: string): string {
  idCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${idCounter}`;
}

export function normalizeTr(text: string): string {
  return text
    .toLocaleLowerCase('tr-TR')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/\s+/g, ' ')
    .trim();
}

const KNOWN_CITIES = [
  'İstanbul',
  'Ankara',
  'İzmir',
  'Samsun',
  'Bursa',
  'Antalya',
  'Trabzon',
  'Adana',
  'Konya',
  'Eskişehir',
  'Gaziantep',
  'Kayseri',
  'Mersin',
  'Denizli',
  'Sakarya',
  'Kocaeli',
  'Muğla',
  'Londra',
  'London',
  'Tokyo',
  'Paris',
  'Berlin',
  'Amsterdam',
  'New York',
];

const TIMEZONE_MAP: Array<{ match: string; timezone: string; label: string }> = [
  { match: 'tokyo', timezone: 'Asia/Tokyo', label: 'Tokyo' },
  { match: 'londra', timezone: 'Europe/London', label: 'Londra' },
  { match: 'london', timezone: 'Europe/London', label: 'Londra' },
  { match: 'new york', timezone: 'America/New_York', label: 'New York' },
  { match: 'berlin', timezone: 'Europe/Berlin', label: 'Berlin' },
  { match: 'paris', timezone: 'Europe/Paris', label: 'Paris' },
  { match: 'amsterdam', timezone: 'Europe/Amsterdam', label: 'Amsterdam' },
  { match: 'dubai', timezone: 'Asia/Dubai', label: 'Dubai' },
  { match: 'seul', timezone: 'Asia/Seoul', label: 'Seul' },
  { match: 'istanbul', timezone: 'Europe/Istanbul', label: 'İstanbul' },
  { match: 'ankara', timezone: 'Europe/Istanbul', label: 'Ankara' },
  { match: 'samsun', timezone: 'Europe/Istanbul', label: 'Samsun' },
];

const MONTHS_TR: Record<string, number> = {
  ocak: 0,
  subat: 1,
  mart: 2,
  nisan: 3,
  mayis: 4,
  haziran: 5,
  temmuz: 6,
  agustos: 7,
  eylul: 8,
  ekim: 9,
  kasim: 10,
  aralik: 11,
};

function detectAccent(normalized: string): AccentColor | null {
  if (/(zumrut|yesil|emerald|green)/.test(normalized)) return 'emerald';
  if (/(mor|menekse|violet|purple)/.test(normalized)) return 'violet';
  if (/(turuncu|amber|sari|orange|yellow)/.test(normalized)) return 'amber';
  if (/(gul|kirmizi|pembe|rose|red|pink)/.test(normalized)) return 'rose';
  if (/(mavi|gokyuzu|turkuaz|sky|blue)/.test(normalized)) return 'sky';
  if (/(civit|indigo)/.test(normalized)) return 'indigo';
  return null;
}

function defaultAccentForType(type: WidgetType): AccentColor {
  switch (type) {
    case 'countdown':
      return 'indigo';
    case 'todo':
      return 'emerald';
    case 'note':
      return 'amber';
    case 'weather':
      return 'sky';
    case 'pomodoro':
      return 'rose';
    case 'clock':
      return 'violet';
    case 'links':
      return 'indigo';
    case 'tracker':
      return 'sky';
    case 'chart':
      return 'emerald';
  }
}

function extractTargetDate(raw: string, normalized: string): { date: string; label: string } {
  const now = new Date();
  const explicitDate = normalized.match(
    /(\d{1,2})\s+(ocak|subat|mart|nisan|mayis|haziran|temmuz|agustos|eylul|ekim|kasim|aralik)(?:\s+(\d{4}))?/
  );
  if (explicitDate) {
    const day = Number(explicitDate[1]);
    const month = MONTHS_TR[explicitDate[2]];
    let year = explicitDate[3] ? Number(explicitDate[3]) : now.getFullYear();
    const candidate = new Date(year, month, day, 9, 0, 0);
    if (!explicitDate[3] && candidate.getTime() < now.getTime()) {
      year += 1;
    }
    const finalDate = new Date(year, month, day, 9, 0, 0);
    return {
      date: finalDate.toISOString(),
      label: `${day} ${explicitDate[2].charAt(0).toLocaleUpperCase('tr-TR')}${explicitDate[2].slice(1)}`,
    };
  }

  const daysMatch = normalized.match(/(\d{1,3})\s*gun/);
  if (daysMatch) {
    const days = clamp(Number(daysMatch[1]), 1, 365);
    const future = new Date(now.getTime() + days * 86400_000);
    return { date: future.toISOString(), label: `${days} gün sonra` };
  }

  if (/final/.test(normalized)) {
    const future = new Date(now.getTime() + 14 * 86400_000);
    future.setHours(9, 0, 0, 0);
    return { date: future.toISOString(), label: 'Final Sınavı' };
  }

  if (/vize/.test(normalized)) {
    const future = new Date(now.getTime() + 7 * 86400_000);
    future.setHours(9, 0, 0, 0);
    return { date: future.toISOString(), label: 'Vize Sınavı' };
  }

  if (/(sunum|teslim|deadline|proje)/.test(normalized)) {
    const future = new Date(now.getTime() + 5 * 86400_000);
    future.setHours(23, 59, 0, 0);
    return { date: future.toISOString(), label: raw.trim().slice(0, 32) };
  }

  const fallback = new Date(now.getTime() + 10 * 86400_000);
  fallback.setHours(9, 0, 0, 0);
  return { date: fallback.toISOString(), label: 'Hedef Tarih' };
}

function extractCity(raw: string, normalized: string): string {
  for (const city of KNOWN_CITIES) {
    if (normalized.includes(normalizeTr(city))) {
      return city;
    }
  }
  const beforeWeather = raw.match(/([A-ZÇĞİÖŞÜa-zçğıöşü]+)\s+(?:için\s+)?hava/i);
  if (beforeWeather && beforeWeather[1].length >= 3) {
    const word = beforeWeather[1];
    return word.charAt(0).toLocaleUpperCase('tr-TR') + word.slice(1).toLocaleLowerCase('tr-TR');
  }
  return 'İstanbul';
}

function extractTodoItems(raw: string): string[] {
  const colonIdx = raw.indexOf(':');
  const body = colonIdx >= 0 ? raw.slice(colonIdx + 1).trim() : '';
  if (body.length > 0) {
    const split = body
      .split(/[,;\n]+/)
      .map((s) => s.trim())
      .filter((s) => s.length > 0 && s.length <= 80);
    if (split.length > 0) {
      return split.slice(0, 8);
    }
  }
  return [
    'Öncelikli görevi tamamla',
    'Kısa mola ve not kontrolü',
    'Günü özetle ve planla',
  ];
}

function getSmartPosition(existing: WidgetSpec[]): { x: number; y: number } {
  const slot = existing.length;
  const cols = 3;
  const col = slot % cols;
  const row = Math.floor(slot / cols);
  return {
    x: 32 + col * 344,
    y: 32 + row * 264,
  };
}

function defaultSizeForType(type: WidgetType): { w: number; h: number } {
  switch (type) {
    case 'countdown':
      return { w: 320, h: 232 };
    case 'todo':
      return { w: 320, h: 256 };
    case 'weather':
      return { w: 304, h: 224 };
    case 'tracker':
      return { w: 304, h: 224 };
    case 'pomodoro':
      return { w: 304, h: 240 };
    case 'clock':
      return { w: 288, h: 192 };
    case 'note':
      return { w: 304, h: 224 };
    case 'links':
      return { w: 320, h: 240 };
    case 'chart':
      return { w: 368, h: 256 };
  }
}

export function buildDeterministicWidget(
  rawIntent: string,
  existingWidgets: WidgetSpec[] = []
): { ok: true; result: EngineResult } | { ok: false; error: EngineError } {
  const started = performance.now();
  const trimmed = rawIntent.trim();

  if (!trimmed) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_INPUT',
        message: 'Lütfen tuvale eklemek istediğin kutuyu kısa bir cümleyle yaz.',
      },
    };
  }

  if (trimmed === '__simulate_error__') {
    return {
      ok: false,
      error: {
        code: 'SIMULATED_ERROR',
        message: 'Simüle edilmiş API / şema hatası yakalandı. Mevcut tuvalin güvende ve uygulama çalışmaya devam ediyor.',
        details: 'Z9 Güvenli Hata Yönetimi testi başarıyla doğrulandı.',
      },
    };
  }

  if (containsUnsafePayload(trimmed)) {
    return {
      ok: false,
      error: {
        code: 'UNSAFE_INPUT',
        message: 'Güvenlik doğrulaması: HTML/script içeren istekler engellendi. Lütfen yalnızca doğal dilde bir niyet yaz.',
        details: 'Decision, not Generate — ham HTML/JS çalıştırılmaz.',
      },
    };
  }

  const n = normalizeTr(trimmed);
  const accentOverride = detectAccent(n);
  const pos = getSmartPosition(existingWidgets);
  let candidate: WidgetSpec | null = null;
  let reason = '';

  // 1. Countdown
  if (/(geri sayim|countdown|sinav|exam|final|vize|kac gun|days left)/.test(n) && !/(grafik|chart|not:)/.test(n)) {
    const { date, label } = extractTargetDate(trimmed, n);
    const startDate = new Date(Date.now() - 10 * 86400_000).toISOString();
    const showProgressBar = /(ilerleme|progress|cubug|cubuk|bar)/.test(n);
    const title = /final/.test(n)
      ? 'Final Sınavı Geri Sayım'
      : /vize/.test(n)
        ? 'Vize Sınavı Geri Sayım'
        : 'Geri Sayım';
    const size = defaultSizeForType('countdown');
    const config: CountdownConfig = {
      targetDate: date,
      label,
      showProgressBar,
      startDate,
    };
    candidate = {
      id: makeId('cd'),
      type: 'countdown',
      title,
      x: pos.x,
      y: pos.y,
      w: size.w,
      h: size.h,
      accent: accentOverride ?? defaultAccentForType('countdown'),
      config,
      createdAt: new Date().toISOString(),
    };
    reason = 'Zaman/sınav geri sayım niyeti algılandı.';
  }
  // 2. Pomodoro
  else if (/(pomodoro|odak|focus|calisma sayaci|timer|zamanlayici)/.test(n)) {
    const workMatch = n.match(/(\d{1,3})\s*(?:dk|dakika|min)/);
    const workMinutes = workMatch ? clamp(Number(workMatch[1]), 5, 90) : 25;
    const breakMatch = n.match(/mola\s*(\d{1,2})|(\d{1,2})\s*(?:dk|dakika)\s*mola/);
    const breakMinutes = breakMatch ? clamp(Number(breakMatch[1] || breakMatch[2]), 1, 30) : 5;
    const size = defaultSizeForType('pomodoro');
    const config: PomodoroConfig = { workMinutes, breakMinutes };
    candidate = {
      id: makeId('pm'),
      type: 'pomodoro',
      title: `Pomodoro (${workMinutes}/${breakMinutes} dk)`,
      x: pos.x,
      y: pos.y,
      w: size.w,
      h: size.h,
      accent: accentOverride ?? defaultAccentForType('pomodoro'),
      config,
      createdAt: new Date().toISOString(),
    };
    reason = `${workMinutes} dk çalışma / ${breakMinutes} dk mola sayacı seçildi.`;
  }
  // 3. Weather
  else if (/(hava|weather|sicaklik|yagmur|derece)/.test(n)) {
    const city = extractCity(trimmed, n);
    const size = defaultSizeForType('weather');
    const config: WeatherConfig = { city, unit: 'C' };
    candidate = {
      id: makeId('wt'),
      type: 'weather',
      title: `${city} Hava Durumu`,
      x: pos.x,
      y: pos.y,
      w: size.w,
      h: size.h,
      accent: accentOverride ?? defaultAccentForType('weather'),
      config,
      createdAt: new Date().toISOString(),
    };
    reason = `"${city}" için hava durumu bileşeni seçildi.`;
  }
  // 4. Todo (check before tracker so words like "sunumu" don't trigger "su")
  else if (/\b(yapilacak\w*|todo|gorev\w*|liste\w*|alisveris\w*|task\w*)\b/.test(n)) {
    const items = extractTodoItems(trimmed).map((text, idx) => ({
      id: makeId(`tdi-${idx}`),
      text,
      done: false,
    }));
    const title = /alisveris/.test(n) ? 'Alışveriş Listesi' : 'Bugünkü Yapılacaklar';
    const size = defaultSizeForType('todo');
    const config: TodoConfig = { items };
    candidate = {
      id: makeId('td'),
      type: 'todo',
      title,
      x: pos.x,
      y: pos.y,
      w: size.w,
      h: size.h,
      accent: accentOverride ?? defaultAccentForType('todo'),
      config,
      createdAt: new Date().toISOString(),
    };
    reason = `${items.length} maddelik yapılacaklar listesi seçildi.`;
  }
  // 5. Tracker (water / habit)
  else if (/\b(su|bardak|takip\w*|tracker|aliskanlik\w*|habit|adim|sayfa|litre|hedef\w*)\b/.test(n)) {
    const targetMatch = n.match(/(\d{1,4})/);
    const isWater = /\b(su|bardak|litre|water)\b/.test(n);
    const isBook = /\b(kitap|sayfa|okuma|page)\b/.test(n);
    const isSteps = /\b(adim|step)\b/.test(n);
    const unit = isWater ? 'bardak' : isBook ? 'sayfa' : isSteps ? 'adım' : 'birim';
    const target = targetMatch
      ? clamp(Number(targetMatch[1]), 1, 10000)
      : isWater
        ? 8
        : isBook
          ? 30
          : isSteps
            ? 8000
            : 5;
    const title = isWater
      ? 'Su İçme Takipçisi'
      : isBook
        ? 'Okuma Takipçisi'
        : isSteps
          ? 'Günlük Adım Takibi'
          : 'Alışkanlık Takipçisi';
    const size = defaultSizeForType('tracker');
    const config: TrackerConfig = { unit, target, current: 0, step: isSteps ? 500 : 1 };
    candidate = {
      id: makeId('tr'),
      type: 'tracker',
      title,
      x: pos.x,
      y: pos.y,
      w: size.w,
      h: size.h,
      accent: accentOverride ?? defaultAccentForType('tracker'),
      config,
      createdAt: new Date().toISOString(),
    };
    reason = `Günlük ${target} ${unit} hedefli takipçi bileşeni seçildi.`;
  }
  // 6. Clock
  else if (/(saat|clock|time|zaman dilimi)/.test(n)) {
    const tzMatch = TIMEZONE_MAP.find((entry) => n.includes(entry.match)) ?? {
      timezone: 'Europe/Istanbul',
      label: 'İstanbul',
    };
    const size = defaultSizeForType('clock');
    const config: ClockConfig = {
      timezone: tzMatch.timezone,
      cityLabel: tzMatch.label,
      showSeconds: true,
    };
    candidate = {
      id: makeId('ck'),
      type: 'clock',
      title: `${tzMatch.label} Saati`,
      x: pos.x,
      y: pos.y,
      w: size.w,
      h: size.h,
      accent: accentOverride ?? defaultAccentForType('clock'),
      config,
      createdAt: new Date().toISOString(),
    };
    reason = `${tzMatch.label} (${tzMatch.timezone}) canlı saat bileşeni seçildi.`;
  }
  // 7. Links
  else if (/(link|baglanti|yer imi|bookmark|kaynak|url)/.test(n)) {
    const size = defaultSizeForType('links');
    const config: LinksConfig = {
      items: [
        { id: makeId('lk-1'), label: 'GitHub', url: 'https://github.com' },
        { id: makeId('lk-2'), label: 'Google Classroom', url: 'https://classroom.google.com' },
        { id: makeId('lk-3'), label: 'MDN Web Docs', url: 'https://developer.mozilla.org' },
      ],
    };
    candidate = {
      id: makeId('lk'),
      type: 'links',
      title: 'Hızlı Bağlantılar',
      x: pos.x,
      y: pos.y,
      w: size.w,
      h: size.h,
      accent: accentOverride ?? defaultAccentForType('links'),
      config,
      createdAt: new Date().toISOString(),
    };
    reason = 'Sık kullanılan bağlantılar kutusu seçildi.';
  }
  // 8. Chart
  else if (/(grafik|chart|istatistik|analiz|haftalik calisma)/.test(n)) {
    const size = defaultSizeForType('chart');
    const config: ChartConfig = {
      unit: 'saat',
      points: [
        { label: 'Pzt', value: 3 },
        { label: 'Sal', value: 5 },
        { label: 'Çar', value: 4 },
        { label: 'Per', value: 6 },
        { label: 'Cum', value: 4 },
        { label: 'Cmt', value: 2 },
        { label: 'Paz', value: 3 },
      ],
    };
    candidate = {
      id: makeId('ch'),
      type: 'chart',
      title: 'Haftalık Çalışma Grafiği',
      x: pos.x,
      y: pos.y,
      w: size.w,
      h: size.h,
      accent: accentOverride ?? defaultAccentForType('chart'),
      config,
      createdAt: new Date().toISOString(),
    };
    reason = 'Haftalık veri görselleştirme grafiği seçildi.';
  }
  // 9. Note
  else if (/(not|hatirlat|memo|yaz|note|fikir)/.test(n)) {
    const colonIdx = trimmed.indexOf(':');
    const content =
      colonIdx >= 0 && trimmed.slice(colonIdx + 1).trim().length > 0
        ? trimmed.slice(colonIdx + 1).trim()
        : trimmed;
    const size = defaultSizeForType('note');
    const config: NoteConfig = { content };
    candidate = {
      id: makeId('nt'),
      type: 'note',
      title: 'Hızlı Not',
      x: pos.x,
      y: pos.y,
      w: size.w,
      h: size.h,
      accent: accentOverride ?? defaultAccentForType('note'),
      config,
      createdAt: new Date().toISOString(),
    };
    reason = 'Serbest metin not kutusu seçildi.';
  }

  if (!candidate) {
    return {
      ok: false,
      error: {
        code: 'UNKNOWN_INTENT',
        message:
          'Bu isteği desteklenen 9 kutu türünden birine güvenle eşleyemedim. Örnek: "Final sınavıma geri sayım", "İstanbul hava durumu", "Bugünkü yapılacaklarım", "25 dk pomodoro".',
      },
    };
  }

  const validated = validateWidgetSpec(candidate);
  if (!validated.ok || !validated.value) {
    return {
      ok: false,
      error: {
        code: 'SCHEMA_INVALID',
        message: validated.error ?? 'Üretilen JSON şema doğrulamasından geçemedi.',
      },
    };
  }

  return {
    ok: true,
    result: {
      spec: validated.value,
      meta: {
        mode: 'deterministic',
        latencyMs: Math.max(1, Math.round(performance.now() - started)),
        rawIntent: trimmed,
        reason,
      },
    },
  };
}

export function improveWidget(
  widget: WidgetSpec,
  rawInstruction: string
): { ok: true; spec: WidgetSpec; summary: string } | { ok: false; error: EngineError } {
  const trimmed = rawInstruction.trim();
  if (!trimmed) {
    return {
      ok: false,
      error: {
        code: 'EMPTY_INPUT',
        message: 'Lütfen kutuda yapmak istediğin değişikliği yaz.',
      },
    };
  }
  if (containsUnsafePayload(trimmed)) {
    return {
      ok: false,
      error: {
        code: 'UNSAFE_INPUT',
        message: 'Güvenlik kuralı: HTML/JS içeren iyileştirme komutu reddedildi.',
      },
    };
  }

  const n = normalizeTr(trimmed);
  const next: WidgetSpec = JSON.parse(JSON.stringify(widget)) as WidgetSpec;
  const changes: string[] = [];

  // Progress bar for countdown
  if (next.type === 'countdown' && /(ilerleme|progress|cubuk|cubug|bar)/.test(n)) {
    const cfg = next.config as CountdownConfig;
    const turnOff = /(kaldir|gizle|kapat|sil)/.test(n);
    cfg.showProgressBar = !turnOff;
    changes.push(turnOff ? 'İlerleme çubuğu gizlendi' : 'İlerleme çubuğu eklendi');
  }

  // Accent color
  const newAccent = detectAccent(n);
  if (newAccent) {
    next.accent = newAccent;
    changes.push(`Renk "${newAccent}" olarak güncellendi`);
  }

  // Title update
  const titleMatch = trimmed.match(/başlığı\s+(.+?)\s+yap/i) || trimmed.match(/basligi\s+(.+?)\s+yap/i);
  if (titleMatch && titleMatch[1].trim()) {
    next.title = titleMatch[1].trim().slice(0, 60);
    changes.push(`Başlık "${next.title}" yapıldı`);
  }

  // Size adjustments
  if (/(buyut|genislet|larger|bigger)/.test(n)) {
    next.w = clamp(next.w + 64, WIDGET_MIN_W, WIDGET_MAX_W);
    next.h = clamp(next.h + 48, WIDGET_MIN_H, WIDGET_MAX_H);
    changes.push('Kutu büyütüldü');
  } else if (/(kucult|daralt|smaller)/.test(n)) {
    next.w = clamp(next.w - 48, WIDGET_MIN_W, WIDGET_MAX_W);
    next.h = clamp(next.h - 32, WIDGET_MIN_H, WIDGET_MAX_H);
    changes.push('Kutu küçültüldü');
  }

  // Tracker target update
  if (next.type === 'tracker' && /(hedef|target)/.test(n)) {
    const num = n.match(/(\d{1,4})/);
    if (num) {
      const cfg = next.config as TrackerConfig;
      cfg.target = clamp(Number(num[1]), 1, 10000);
      changes.push(`Hedef ${cfg.target} ${cfg.unit} yapıldı`);
    }
  }

  // Weather city change
  if (next.type === 'weather' && /(sehir|sehri|city|yap)/.test(n)) {
    for (const city of KNOWN_CITIES) {
      if (n.includes(normalizeTr(city))) {
        (next.config as WeatherConfig).city = city;
        next.title = `${city} Hava Durumu`;
        changes.push(`Şehir ${city} olarak güncellendi`);
        break;
      }
    }
  }

  // Todo add item
  if (next.type === 'todo' && /(ekle|add)/.test(n)) {
    const colon = trimmed.indexOf(':');
    const text =
      colon >= 0
        ? trimmed.slice(colon + 1).trim()
        : trimmed.replace(/^(?:madde\s+)?ekle\s*/i, '').trim();
    if (text) {
      const cfg = next.config as TodoConfig;
      cfg.items.push({ id: makeId('tdi'), text: text.slice(0, 80), done: false });
      changes.push(`"${text.slice(0, 30)}" maddesi eklendi`);
    }
  }

  // Pomodoro minutes update
  if (next.type === 'pomodoro') {
    const m = n.match(/(\d{1,3})\s*(?:dk|dakika|min)/);
    if (m) {
      const cfg = next.config as PomodoroConfig;
      cfg.workMinutes = clamp(Number(m[1]), 5, 90);
      next.title = `Pomodoro (${cfg.workMinutes}/${cfg.breakMinutes} dk)`;
      changes.push(`Çalışma süresi ${cfg.workMinutes} dk yapıldı`);
    }
  }

  if (changes.length === 0) {
    return {
      ok: false,
      error: {
        code: 'UNKNOWN_INTENT',
        message:
          'Bu düzenleme komutunu anlayamadım. Örnek: "ilerleme çubuğu ekle", "rengini zümrüt yap", "büyüt", "hedefi 10 yap".',
      },
    };
  }

  const validated = validateWidgetSpec(next);
  if (!validated.ok || !validated.value) {
    return {
      ok: false,
      error: {
        code: 'SCHEMA_INVALID',
        message: validated.error ?? 'Güncellenen kutu şema kontrolünden geçemedi.',
      },
    };
  }

  return { ok: true, spec: validated.value, summary: changes.join(' • ') };
}

const SYSTEM_PROMPT = `Sen NiyetTuval adlı bir AI-Native web tuvali için karar motorusun.
Kullanıcının Türkçe veya İngilizce niyetini YALNIZCA aşağıdaki JSON şemasında döndür. Serbest HTML veya JS üretme.
Geçerli type değerleri: countdown | todo | note | weather | pomodoro | clock | links | tracker | chart.
Geçerli accent değerleri: indigo | emerald | amber | rose | sky | violet.
JSON formatı:
{"id":"w-1","type":"countdown","title":"...","x":32,"y":32,"w":320,"h":232,"accent":"indigo","config":{...}}`;

function parseJsonFromLlmText(text: string): unknown {
  const cleaned = text.trim().replace(/^```json\s*/i, '').replace(/```$/i, '').trim();
  return JSON.parse(cleaned);
}

export async function resolveIntent(
  rawIntent: string,
  settings: ApiSettings,
  existingWidgets: WidgetSpec[]
): Promise<{ ok: true; result: EngineResult } | { ok: false; error: EngineError }> {
  const trimmed = rawIntent.trim();
  if (!trimmed || trimmed === '__simulate_error__' || containsUnsafePayload(trimmed)) {
    return buildDeterministicWidget(trimmed, existingWidgets);
  }

  if (settings.mode === 'deterministic') {
    return buildDeterministicWidget(trimmed, existingWidgets);
  }

  const started = performance.now();
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 10_000);

  try {
    let rawText = '';

    if (settings.mode === 'gemini') {
      if (!settings.geminiApiKey.trim()) {
        clearTimeout(timer);
        return {
          ok: false,
          error: {
            code: 'API_ERROR',
            message: 'Gemini Flash modu seçili ancak API anahtarı girilmemiş. Ayarlar panelinden anahtar ekleyin veya Yerel Akıllı Motor moduna geçin.',
          },
        };
      }
      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${encodeURIComponent(
          settings.geminiApiKey.trim()
        )}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            generationConfig: {
              temperature: 0,
              responseMimeType: 'application/json',
            },
            contents: [
              {
                role: 'user',
                parts: [{ text: `${SYSTEM_PROMPT}\n\nKullanıcı niyeti: ${trimmed}` }],
              },
            ],
          }),
        }
      );
      if (!res.ok) {
        throw new Error(`Gemini API HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      rawText = data.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
    } else if (settings.mode === 'openrouter') {
      if (!settings.openRouterApiKey.trim()) {
        clearTimeout(timer);
        return {
          ok: false,
          error: {
            code: 'API_ERROR',
            message: 'OpenRouter modu seçili ancak API anahtarı girilmemiş. Ayarlar panelinden anahtar ekleyin veya Yerel Akıllı Motor moduna geçin.',
          },
        };
      }
      const res = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${settings.openRouterApiKey.trim()}`,
        },
        signal: controller.signal,
        body: JSON.stringify({
          model: settings.openRouterModel || 'qwen/qwen-2.5-7b-instruct:free',
          temperature: 0,
          messages: [
            { role: 'system', content: SYSTEM_PROMPT },
            { role: 'user', content: trimmed },
          ],
        }),
      });
      if (!res.ok) {
        throw new Error(`OpenRouter API HTTP ${res.status}`);
      }
      const data = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      rawText = data.choices?.[0]?.message?.content ?? '';
    }

    clearTimeout(timer);
    const parsed = parseJsonFromLlmText(rawText) as Record<string, unknown>;
    const pos = getSmartPosition(existingWidgets);
    const merged = {
      ...parsed,
      id: makeId('ai'),
      x: pos.x,
      y: pos.y,
      createdAt: new Date().toISOString(),
    };
    const validated = validateWidgetSpec(merged);
    if (!validated.ok || !validated.value) {
      return {
        ok: false,
        error: {
          code: 'SCHEMA_INVALID',
          message: `Model çıktısı şema doğrulamasından geçemedi: ${validated.error}`,
        },
      };
    }

    return {
      ok: true,
      result: {
        spec: validated.value,
        meta: {
          mode: settings.mode,
          latencyMs: Math.max(1, Math.round(performance.now() - started)),
          rawIntent: trimmed,
          reason: `${settings.mode} modeli (temperature: 0) tarafından JSON şemasına dönüştürüldü.`,
        },
      },
    };
  } catch (err) {
    clearTimeout(timer);
    const isAbort = err instanceof Error && err.name === 'AbortError';
    return {
      ok: false,
      error: {
        code: isAbort ? 'TIMEOUT' : 'API_ERROR',
        message: isAbort
          ? 'Model yanıt süresi doldu (10 sn). Lütfen tekrar deneyin veya Yerel Akıllı Motor moduna geçin.'
          : 'API isteği başarısız oldu veya bozuk JSON döndü. Mevcut tuvaliniz etkilenmedi.',
        details: err instanceof Error ? err.message : String(err),
      },
    };
  }
}
