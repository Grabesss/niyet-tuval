import { WidgetSpec, validateWidgetSpec } from './schema';

export type EngineMode = 'deterministic' | 'gemini' | 'openrouter';

export interface ApiSettings {
  mode: EngineMode;
  geminiApiKey: string;
  openRouterApiKey: string;
  openRouterModel: string;
}

export interface UserCanvasState {
  widgets: WidgetSpec[];
  theme: 'dark' | 'light';
  updatedAt: string;
}

const SESSION_KEY = 'niyet_tuval_v1_session';
const SETTINGS_KEY = 'niyet_tuval_v1_api_settings';
const USER_PREFIX = 'niyet_tuval_v1_user_';

export function normalizeUsername(raw: string): string {
  return raw
    .trim()
    .toLocaleLowerCase('tr-TR')
    .replace(/ğ/g, 'g')
    .replace(/ü/g, 'u')
    .replace(/ş/g, 's')
    .replace(/ı/g, 'i')
    .replace(/ö/g, 'o')
    .replace(/ç/g, 'c')
    .replace(/[^a-z0-9_-]/g, '');
}

function getUserStorageKey(username: string): string {
  return `${USER_PREFIX}${normalizeUsername(username)}`;
}

export function loadSessionUser(): string | null {
  try {
    const raw = localStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const trimmed = raw.trim();
    return trimmed.length > 0 ? trimmed : null;
  } catch {
    return null;
  }
}

export function saveSessionUser(username: string): void {
  localStorage.setItem(SESSION_KEY, username.trim());
}

export function clearSessionUser(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function loadUserCanvas(username: string): UserCanvasState {
  const empty: UserCanvasState = {
    widgets: [],
    theme: 'dark',
    updatedAt: new Date().toISOString(),
  };

  try {
    const raw = localStorage.getItem(getUserStorageKey(username));
    if (!raw) return empty;
    const parsed = JSON.parse(raw) as Partial<UserCanvasState>;
    const validWidgets: WidgetSpec[] = [];
    if (Array.isArray(parsed.widgets)) {
      for (const item of parsed.widgets) {
        const res = validateWidgetSpec(item);
        if (res.ok && res.value) {
          validWidgets.push(res.value);
        }
      }
    }
    return {
      widgets: validWidgets,
      theme: parsed.theme === 'light' ? 'light' : 'dark',
      updatedAt: typeof parsed.updatedAt === 'string' ? parsed.updatedAt : empty.updatedAt,
    };
  } catch {
    return empty;
  }
}

export function saveUserCanvas(username: string, state: UserCanvasState): void {
  const payload: UserCanvasState = {
    ...state,
    updatedAt: new Date().toISOString(),
  };
  localStorage.setItem(getUserStorageKey(username), JSON.stringify(payload));
}

export const DEFAULT_API_SETTINGS: ApiSettings = {
  mode: 'deterministic',
  geminiApiKey: '',
  openRouterApiKey: '',
  openRouterModel: 'qwen/qwen-2.5-7b-instruct:free',
};

export function loadApiSettings(): ApiSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_API_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<ApiSettings>;
    const mode: EngineMode =
      parsed.mode === 'gemini' || parsed.mode === 'openrouter'
        ? parsed.mode
        : 'deterministic';
    return {
      mode,
      geminiApiKey: typeof parsed.geminiApiKey === 'string' ? parsed.geminiApiKey : '',
      openRouterApiKey:
        typeof parsed.openRouterApiKey === 'string' ? parsed.openRouterApiKey : '',
      openRouterModel:
        typeof parsed.openRouterModel === 'string' && parsed.openRouterModel.trim()
          ? parsed.openRouterModel.trim()
          : DEFAULT_API_SETTINGS.openRouterModel,
    };
  } catch {
    return DEFAULT_API_SETTINGS;
  }
}

export function saveApiSettings(settings: ApiSettings): void {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
}
