/** Keyboard-accessible stepping through a range or a single review item. */
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { t } from '../i18n';

interface Props {
  index: number;
  last: number;
  label: string;
  review?: boolean;
  onChange(index: number): void;
}

export function Pager({ index, last, label, review, onChange }: Props) {
  return (
    <div className="pager">
      <button className="icon-button" disabled={!index} onClick={() => onChange(index - 1)}
        aria-label={t(review ? 'previousMistake' : 'previousRange')}>
        <ChevronLeft size={18} />
      </button>
      <strong aria-live="polite">{label}</strong>
      <button className="icon-button" disabled={index >= last} onClick={() => onChange(index + 1)}
        aria-label={t(review ? 'nextMistake' : 'nextRange')}>
        <ChevronRight size={18} />
      </button>
    </div>
  );
}
