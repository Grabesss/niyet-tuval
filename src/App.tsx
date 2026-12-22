import { FormEvent, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  LayoutGrid,
  LogOut,
  Mic,
  MicOff,
  Moon,
  Send,
  Settings,
  Sun,
  X,
} from 'lucide-react';
import { EngineError, EngineResult, WidgetConfig, WidgetSpec } from './engine/schema';
import { improveWidget, resolveIntent } from './engine/intentEngine';
import {
  ApiSettings,
  clearSessionUser,
  loadApiSettings,
  loadSessionUser,
  loadUserCanvas,
  saveApiSettings,
  saveSessionUser,
  saveUserCanvas,
} from './engine/storage';
import { LoginScreen } from './components/LoginScreen';
import { CanvasWidgetCard } from './components/CanvasWidgetCard';
import { PreviewModal } from './components/PreviewModal';
import { SettingsModal } from './components/SettingsModal';

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
}

const INSPIRATION_CHIPS = [
  'Final sınavıma geri sayım koy',
  'Bugünkü yapılacaklarım',
  'İstanbul hava durumu',
  '25 dakikalık pomodoro sayacı',
  'Su içme takipçisi hedef 8 bardak',
];

export default function App() {
  const [user, setUser] = useState<string | null>(() => loadSessionUser());
  const [widgets, setWidgets] = useState<WidgetSpec[]>([]);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [apiSettings, setApiSettings] = useState<ApiSettings>(() => loadApiSettings());
  const [settingsOpen, setSettingsOpen] = useState(false);

  const [intentInput, setIntentInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [preview, setPreview] = useState<EngineResult | null>(null);
  const [errorBanner, setErrorBanner] = useState<EngineError | null>(null);
  const [toast, setToast] = useState<string | null>(null);
  const [listening, setListening] = useState(false);
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const speechSupported = useMemo(() => {
    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    return Boolean(w.SpeechRecognition || w.webkitSpeechRecognition);
  }, []);

  // Load user's canvas whenever active user changes (Z1 + Z2 + Z7)
  useEffect(() => {
    if (!user) {
      setWidgets([]);
      return;
    }
    const loaded = loadUserCanvas(user);
    setWidgets(loaded.widgets);
    setTheme(loaded.theme);
  }, [user]);

  // Persist user's canvas automatically on any change (Z7)
  useEffect(() => {
    if (!user) return;
    saveUserCanvas(user, {
      widgets,
      theme,
      updatedAt: new Date().toISOString(),
    });
  }, [user, widgets, theme]);

  // Apply theme attribute to document root
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  // Auto-dismiss transient toast
  useEffect(() => {
    if (!toast) return;
    const t = window.setTimeout(() => setToast(null), 2800);
    return () => window.clearTimeout(t);
  }, [toast]);

  function handleLogin(username: string) {
    saveSessionUser(username);
    const loaded = loadUserCanvas(username);
    setWidgets(loaded.widgets);
    setTheme(loaded.theme);
    setPreview(null);
    setErrorBanner(null);
    setUser(username);
  }

  function handleLogout() {
    clearSessionUser();
    setUser(null);
    setWidgets([]);
    setPreview(null);
    setErrorBanner(null);
  }

  async function submitIntent(rawText: string) {
    setBusy(true);
    setErrorBanner(null);
    const res = await resolveIntent(rawText, apiSettings, widgets);
    setBusy(false);

    if (!res.ok) {
      setErrorBanner(res.error);
      return;
    }

    setPreview(res.result);
    setIntentInput('');
  }

  function handleFormSubmit(e: FormEvent) {
    e.preventDefault();
    void submitIntent(intentInput);
  }

  function handleConfirmPreview() {
    if (!preview) return;
    setWidgets((prev) => [...prev, preview.spec]);
    setToast(`"${preview.spec.title}" tuvale sabitlendi.`);
    setPreview(null);
  }

  function handleRejectPreview() {
    if (!preview) return;
    setToast('Kutu önizlemesi iptal edildi, tuvale eklenmedi.');
    setPreview(null);
  }

  function handleMove(id: string, x: number, y: number) {
    setWidgets((prev) => prev.map((w) => (w.id === id ? { ...w, x, y } : w)));
  }

  function handleResize(id: string, w: number, h: number) {
    setWidgets((prev) => prev.map((item) => (item.id === id ? { ...item, w, h } : item)));
  }

  function handleConfigUpdate(id: string, config: WidgetConfig) {
    setWidgets((prev) => prev.map((item) => (item.id === id ? { ...item, config } : item)));
  }

  function handleImprove(id: string, instruction: string): boolean {
    const target = widgets.find((w) => w.id === id);
    if (!target) return false;
    const res = improveWidget(target, instruction);
    if (!res.ok) {
      setErrorBanner(res.error);
      return false;
    }
    setErrorBanner(null);
    setWidgets((prev) => prev.map((item) => (item.id === id ? res.spec : item)));
    setToast(`Kutu güncellendi: ${res.summary}`);
    return true;
  }

  function handleDelete(id: string) {
    const target = widgets.find((w) => w.id === id);
    setWidgets((prev) => prev.filter((item) => item.id !== id));
    if (target) {
      setToast(`"${target.title}" tuvalden silindi.`);
    }
  }

  function handleVoiceToggle() {
    if (!speechSupported) {
      setErrorBanner({
        code: 'API_ERROR',
        message: 'Tarayıcınız Web Speech API sesli girişini desteklemiyor. Yazılı komut kullanabilirsiniz.',
      });
      return;
    }

    if (listening) {
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }

    const w = window as unknown as {
      SpeechRecognition?: new () => SpeechRecognitionLike;
      webkitSpeechRecognition?: new () => SpeechRecognitionLike;
    };
    const Ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
    if (!Ctor) return;

    const rec = new Ctor();
    rec.lang = 'tr-TR';
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    rec.onresult = (ev) => {
      const text = ev.results?.[0]?.[0]?.transcript ?? '';
      if (text) setIntentInput(text);
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  }

  function handleSaveSettings(next: ApiSettings) {
    setApiSettings(next);
    saveApiSettings(next);
    setToast('Karar motoru ayarları kaydedildi.');
  }

  if (!user) {
    return <LoginScreen onLogin={handleLogin} />;
  }

  const canvasMinHeight = Math.max(
    640,
    ...widgets.map((w) => w.y + w.h + 140)
  );

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-left">
          <div className="brand-mark">
            <LayoutGrid size={16} color="#fff" />
          </div>
          <span className="brand-name">NiyetTuval</span>
          <span className="divider-dot" />
          <span className="user-pill" data-testid="active-user">
            @{user}
          </span>
          <span className="count-pill" data-testid="widget-count">
            {widgets.length} kutu
          </span>
        </div>

        <div className="topbar-right">
          <button
            type="button"
            className="mode-pill"
            onClick={() => setSettingsOpen(true)}
            title="Motor ve API ayarları"
          >
            <Settings size={13} />
            <span>
              {apiSettings.mode === 'deterministic'
                ? 'Yerel Motor'
                : apiSettings.mode === 'gemini'
                  ? 'Gemini Flash'
                  : 'OpenRouter'}
            </span>
          </button>

          <button
            type="button"
            className="icon-btn top"
            onClick={() => setTheme((t) => (t === 'dark' ? 'light' : 'dark'))}
            title="Tema değiştir"
            aria-label="Tema değiştir"
          >
            {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
          </button>

          <button
            type="button"
            className="btn-logout"
            data-testid="logout-btn"
            onClick={handleLogout}
          >
            <LogOut size={14} />
            <span>Çıkış</span>
          </button>
        </div>
      </header>

      {errorBanner && (
        <div className="error-banner" role="alert" data-testid="error-banner">
          <div className="error-banner-body">
            <AlertCircle size={16} />
            <div>
              <strong>{errorBanner.message}</strong>
              {errorBanner.details && <span className="error-details"> {errorBanner.details}</span>}
            </div>
          </div>
          <button
            type="button"
            className="icon-btn"
            onClick={() => setErrorBanner(null)}
            aria-label="Hata mesajını kapat"
          >
            <X size={15} />
          </button>
        </div>
      )}

      {toast && (
        <div className="toast-banner" role="status">
          {toast}
        </div>
      )}

      <main className="canvas-viewport">
        <div
          className="canvas-surface"
          data-testid="canvas-surface"
          style={{ minHeight: canvasMinHeight }}
        >
          {widgets.length === 0 ? (
            <div className="empty-state" data-testid="empty-canvas">
              <div className="empty-ring">
                <LayoutGrid size={28} />
              </div>
              <h2>Tuvalin şu an bomboş</h2>
              <p>
                Aşağıya ne görmek istediğini yaz veya söyle. Önerilen kutuyu onayladığında
                tuvaline sabitlenir.
              </p>
              <div className="chip-row">
                {INSPIRATION_CHIPS.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    className="chip"
                    onClick={() => setIntentInput(chip)}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            widgets.map((widget) => (
              <CanvasWidgetCard
                key={widget.id}
                widget={widget}
                onMove={handleMove}
                onResize={handleResize}
                onConfigUpdate={handleConfigUpdate}
                onImprove={handleImprove}
                onDelete={handleDelete}
              />
            ))
          )}
        </div>
      </main>

      <footer className="command-dock">
        <form className="command-bar" onSubmit={handleFormSubmit}>
          <button
            type="button"
            className={`mic-btn ${listening ? 'listening' : ''}`}
            onClick={handleVoiceToggle}
            title={
              speechSupported
                ? 'Sesle niyet söyle (Türkçe)'
                : 'Tarayıcı sesli girişi desteklemiyor'
            }
            aria-label="Sesli giriş"
          >
            {listening ? <MicOff size={17} /> : <Mic size={17} />}
          </button>

          <input
            type="text"
            value={intentInput}
            onChange={(e) => setIntentInput(e.target.value)}
            placeholder='Ne eklemek istersin? Örn: "Final sınavıma geri sayım koy" veya "İstanbul hava durumu"'
            data-testid="intent-input"
            disabled={busy}
          />

          <button
            type="submit"
            className="send-btn"
            data-testid="intent-submit"
            disabled={busy}
          >
            <Send size={15} />
            <span>{busy ? 'Düşünüyor...' : 'Oluştur'}</span>
          </button>
        </form>
      </footer>

      {preview && (
        <PreviewModal
          result={preview}
          onConfirm={handleConfirmPreview}
          onReject={handleRejectPreview}
        />
      )}

      {settingsOpen && (
        <SettingsModal
          settings={apiSettings}
          onSave={handleSaveSettings}
          onClose={() => setSettingsOpen(false)}
          onTestError={() => void submitIntent('__simulate_error__')}
        />
      )}
    </div>
  );
}
