/** Capture a short response and show saved text while reviewing an attempt. */
import { shortAnswerLimits } from '../core/shortAnswer';
import { t } from '../i18n';

interface Props {
  value: string;
  readOnly: boolean;
  onChange(answer: string): void;
}

export function ShortAnswerField({ value, readOnly, onChange }: Props) {
  return (
    <div className="short-answer-field">
      <label htmlFor="short-answer-response">{t('shortAnswerLabel')}</label>
      <textarea
        id="short-answer-response"
        aria-describedby="answer-hint"
        rows={4}
        maxLength={shortAnswerLimits.answer}
        value={value}
        readOnly={readOnly}
        onChange={event => onChange(event.target.value)}
      />
    </div>
  );
}
