import { FormEvent, useState } from 'react';
import { ExternalLink, Plus } from 'lucide-react';
import { LinksConfig, isValidHttpUrl } from '../../engine/schema';

interface Props {
  config: LinksConfig;
  accentHex: string;
  onUpdate: (next: LinksConfig) => void;
  readOnly?: boolean;
}

export function LinksWidget({ config, accentHex, onUpdate, readOnly }: Props) {
  const [label, setLabel] = useState('');
  const [url, setUrl] = useState('');

  function addLink(e: FormEvent) {
    e.preventDefault();
    if (readOnly) return;
    const cleanUrl = url.trim().startsWith('http') ? url.trim() : `https://${url.trim()}`;
    if (!label.trim() || !isValidHttpUrl(cleanUrl)) return;
    onUpdate({
      items: [
        ...config.items,
        { id: `lk-${Date.now().toString(36)}`, label: label.trim(), url: cleanUrl },
      ],
    });
    setLabel('');
    setUrl('');
  }

  return (
    <div className="widget-links">
      <ul className="links-list">
        {config.items.map((link) => (
          <li key={link.id}>
            <a href={link.url} target="_blank" rel="noreferrer noopener">
              <span>{link.label}</span>
              <ExternalLink size={13} color={accentHex} />
            </a>
          </li>
        ))}
      </ul>

      {!readOnly && (
        <form className="links-add" onSubmit={addLink}>
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            placeholder="Başlık"
          />
          <input
            type="text"
            value={url}
            onChange={(e) => setUrl(e.target.value)}
            placeholder="https://..."
          />
          <button type="submit" style={{ background: accentHex }} aria-label="Link ekle">
            <Plus size={14} color="#fff" />
          </button>
        </form>
      )}
    </div>
  );
}
