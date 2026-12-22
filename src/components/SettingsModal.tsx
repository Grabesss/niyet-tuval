import { FormEvent, useState } from 'react';
import { AlertTriangle, KeyRound, X } from 'lucide-react';
import { ApiSettings, EngineMode } from '../engine/storage';

interface Props {
  settings: ApiSettings;
  onSave: (next: ApiSettings) => void;
  onClose: () => void;
  onTestError: () => void;
}

export function SettingsModal({ settings, onSave, onClose, onTestError }: Props) {
  const [draft, setDraft] = useState<ApiSettings>(settings);

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSave(draft);
    onClose();
  }

  const modes: Array<{ id: EngineMode; title: string; desc: string }> = [
    {
      id: 'deterministic',
      title: 'Yerel Akıllı Motor (Varsayılan · Ücretsiz)',
      desc: 'API anahtarı gerekmez. 9 kutu türünü deterministik Türkçe/İngilizce şema çıkarımıyla ~1 ms içinde çözer.',
    },
    {
      id: 'gemini',
      title: 'Google Gemini Flash API (temperature: 0)',
      desc: 'Ücretsiz katman API anahtarınız yalnızca bu tarayıcının localStorage alanında saklanır.',
    },
    {
      id: 'openrouter',
      title: 'OpenRouter API (temperature: 0)',
      desc: 'Qwen / Llama gibi ücretsiz modelleri kendi anahtarınızla doğrudan tarayıcıdan çağırın.',
    },
  ];

  return (
    <div className="modal-backdrop" role="dialog" aria-modal="true" aria-label="Ayarlar">
      <div className="settings-modal">
        <div className="settings-head">
          <div className="settings-title">
            <KeyRound size={17} />
            <h2>Karar Motoru & API Ayarları</h2>
          </div>
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Kapat">
            <X size={16} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="settings-form">
          <div className="mode-list">
            {modes.map((m) => (
              <label
                key={m.id}
                className={`mode-option ${draft.mode === m.id ? 'selected' : ''}`}
              >
                <input
                  type="radio"
                  name="engine-mode"
                  checked={draft.mode === m.id}
                  onChange={() => setDraft({ ...draft, mode: m.id })}
                />
                <div>
                  <strong>{m.title}</strong>
                  <p>{m.desc}</p>
                </div>
              </label>
            ))}
          </div>

          {draft.mode === 'gemini' && (
            <div className="field-group">
              <label htmlFor="gemini-key">Gemini API Anahtarı (localStorage)</label>
              <input
                id="gemini-key"
                type="password"
                value={draft.geminiApiKey}
                onChange={(e) => setDraft({ ...draft, geminiApiKey: e.target.value })}
                placeholder="AIza..."
              />
            </div>
          )}

          {draft.mode === 'openrouter' && (
            <>
              <div className="field-group">
                <label htmlFor="or-key">OpenRouter API Anahtarı (localStorage)</label>
                <input
                  id="or-key"
                  type="password"
                  value={draft.openRouterApiKey}
                  onChange={(e) => setDraft({ ...draft, openRouterApiKey: e.target.value })}
                  placeholder="sk-or-..."
                />
              </div>
              <div className="field-group">
                <label htmlFor="or-model">Model</label>
                <input
                  id="or-model"
                  type="text"
                  value={draft.openRouterModel}
                  onChange={(e) => setDraft({ ...draft, openRouterModel: e.target.value })}
                />
              </div>
            </>
          )}

          <div className="settings-note">
            Güvenlik notu: API anahtarları asla koda gömülmez veya repoya gönderilmez.
          </div>

          <div className="settings-footer">
            <button
              type="button"
              className="btn-ghost-sm"
              data-testid="simulate-error-btn"
              onClick={() => {
                onClose();
                onTestError();
              }}
            >
              <AlertTriangle size={14} />
              <span>Hata Senaryosu Test Et (Z9)</span>
            </button>

            <div className="settings-footer-right">
              <button type="button" className="btn-ghost-sm" onClick={onClose}>
                İptal
              </button>
              <button type="submit" className="btn-primary-sm">
                Kaydet
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
