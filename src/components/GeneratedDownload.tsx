/** Offer a JSON backup strip, including when a generated bank lives only in memory. */
import { useEffect, useState } from 'react';
import { Download } from 'lucide-react';
import type { Bank } from '../core/types';
import { writeQuizFile } from '../core/banks';
import { t } from '../i18n';

export function GeneratedDownload({ bank }: { bank: Bank }) {
  const [url, setUrl] = useState<string>();
  useEffect(() => {
    const next = URL.createObjectURL(
      new Blob([JSON.stringify(writeQuizFile(bank), null, 2)], { type: 'application/json' }),
    );
    setUrl(next);

    return () => URL.revokeObjectURL(next);
  }, [bank]);
  const filename = bank.name.replace(/[^\p{L}\p{N} _-]/gu, '').trim() || 'quiz';

  return (
    <div className="generated-download">
      <p>{t('generatedBackupNote', { name: bank.name })}</p>
      <a className="button secondary small" href={url} download={`${filename}.json`}>
        <Download size={15} aria-hidden="true" />
        {t('downloadGeneratedQuiz')}
      </a>
    </div>
  );
}
