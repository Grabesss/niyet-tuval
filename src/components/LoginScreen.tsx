import { FormEvent, useState } from 'react';
import { ArrowRight, LayoutGrid, ShieldCheck, Sparkles } from 'lucide-react';

interface Props {
  onLogin: (username: string) => void;
}

export function LoginScreen({ onLogin }: Props) {
  const [username, setUsername] = useState('');
  const [error, setError] = useState('');

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const trimmed = username.trim();
    if (trimmed.length < 2) {
      setError('Lütfen en az 2 karakterli bir kullanıcı adı girin.');
      return;
    }
    setError('');
    onLogin(trimmed);
  }

  return (
    <div className="login-backdrop">
      <div className="login-card">
        <div className="brand-mark lg">
          <LayoutGrid size={22} color="#fff" />
        </div>
        <h1>NiyetTuval</h1>
        <p className="login-subtitle">
          Bomboş bir tuvalle başla. Ne görmek istediğini Türkçe yaz veya söyle; kutular
          sadece güvenli JSON şemasıyla tuvaline yerleşsin.
        </p>

        <form onSubmit={handleSubmit} className="login-form">
          <label htmlFor="username-input">Kullanıcı Adı</label>
          <input
            id="username-input"
            data-testid="login-username"
            type="text"
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="örn. cem"
            autoFocus
            autoComplete="username"
          />
          {error && <div className="inline-error">{error}</div>}
          <button type="submit" className="btn-login" data-testid="login-submit">
            <span>Tuvalime Gir</span>
            <ArrowRight size={16} />
          </button>
        </form>

        <div className="login-features">
          <div>
            <Sparkles size={14} />
            <span>Her yeni kullanıcı boş tuvalle başlar (Z2)</span>
          </div>
          <div>
            <ShieldCheck size={14} />
            <span>Ham HTML/JS çalıştırılmaz — strict JSON şema (Z9)</span>
          </div>
        </div>
      </div>
    </div>
  );
}
