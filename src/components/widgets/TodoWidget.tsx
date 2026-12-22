import { FormEvent, useState } from 'react';
import { Check, Plus, Trash2 } from 'lucide-react';
import { TodoConfig } from '../../engine/schema';

interface Props {
  config: TodoConfig;
  accentHex: string;
  onUpdate: (next: TodoConfig) => void;
  readOnly?: boolean;
}

export function TodoWidget({ config, accentHex, onUpdate, readOnly }: Props) {
  const [draft, setDraft] = useState('');
  const doneCount = config.items.filter((i) => i.done).length;

  function toggleItem(id: string) {
    if (readOnly) return;
    onUpdate({
      items: config.items.map((item) =>
        item.id === id ? { ...item, done: !item.done } : item
      ),
    });
  }

  function removeItem(id: string) {
    if (readOnly) return;
    onUpdate({
      items: config.items.filter((item) => item.id !== id),
    });
  }

  function addItem(e: FormEvent) {
    e.preventDefault();
    if (readOnly) return;
    const text = draft.trim();
    if (!text) return;
    onUpdate({
      items: [
        ...config.items,
        { id: `td-${Date.now().toString(36)}`, text, done: false },
      ],
    });
    setDraft('');
  }

  return (
    <div className="widget-todo">
      <div className="todo-summary">
        <span className="muted-text">
          {doneCount}/{config.items.length} tamamlandı
        </span>
        <div className="progress-track mini">
          <div
            className="progress-fill"
            style={{
              width: `${
                config.items.length ? Math.round((doneCount / config.items.length) * 100) : 0
              }%`,
              background: accentHex,
            }}
          />
        </div>
      </div>

      <ul className="todo-list">
        {config.items.map((item) => (
          <li key={item.id} className={`todo-item ${item.done ? 'done' : ''}`}>
            <button
              type="button"
              className="todo-check"
              style={item.done ? { background: accentHex, borderColor: accentHex } : undefined}
              onClick={() => toggleItem(item.id)}
              aria-label={item.done ? 'Tamamlanmadı yap' : 'Tamamlandı yap'}
            >
              {item.done && <Check size={12} strokeWidth={3} color="#fff" />}
            </button>
            <span className="todo-text">{item.text}</span>
            {!readOnly && (
              <button
                type="button"
                className="todo-del"
                onClick={() => removeItem(item.id)}
                aria-label="Maddeyi sil"
              >
                <Trash2 size={12} />
              </button>
            )}
          </li>
        ))}
      </ul>

      {!readOnly && (
        <form className="todo-add" onSubmit={addItem}>
          <input
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Yeni görev ekle..."
          />
          <button type="submit" style={{ background: accentHex }} aria-label="Ekle">
            <Plus size={14} color="#fff" />
          </button>
        </form>
      )}
    </div>
  );
}
