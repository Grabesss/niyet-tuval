import { NoteConfig } from '../../engine/schema';

interface Props {
  config: NoteConfig;
  onUpdate: (next: NoteConfig) => void;
  readOnly?: boolean;
}

export function NoteWidget({ config, onUpdate, readOnly }: Props) {
  return (
    <div className="widget-note">
      <textarea
        value={config.content}
        readOnly={readOnly}
        onChange={(e) => onUpdate({ content: e.target.value })}
        placeholder="Notunu buraya yaz..."
        aria-label="Hızlı not metni"
      />
    </div>
  );
}
