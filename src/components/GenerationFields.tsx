/** Brief, attachment, and optional password fields for quiz generation. */
import { CloudUpload } from 'lucide-react';
import type { ReferenceFile, useQuizGeneration } from '../hooks/useQuizGeneration';
import { isQuizType } from '../core/banks';
import { difficultyLevels } from '../core/generation';
import { number, t } from '../i18n';

type GenerationFlow = ReturnType<typeof useQuizGeneration>;
type BriefProps = Pick<GenerationFlow, 'form' | 'setForm'>;

function QuizTypeField({ form, setForm }: BriefProps) {
  return (
    <>
      <label htmlFor="generation-type">{t('generationQuizType')}</label>
      <select
        id="generation-type"
        value={form.type}
        onChange={event => {
          const type = event.target.value;

          if (isQuizType(type)) setForm({ ...form, type });
        }}
      >
        <option value="multiple-choice">{t('multipleChoiceType')}</option>
        <option value="short-answer">{t('shortAnswerType')}</option>
      </select>
    </>
  );
}

const difficultyLabels = {
  easy: 'difficultyEasy',
  medium: 'difficultyMedium',
  hard: 'difficultyHard',
} as const;

function DifficultyField({ form, setForm }: BriefProps) {
  return (
    <fieldset className="generation-difficulty">
      <legend>{t('generationDifficulty')}</legend>
      {difficultyLevels.map(difficulty => (
        <label key={difficulty}>
          <input
            type="radio"
            name="difficulty"
            value={difficulty}
            checked={form.difficulty === difficulty}
            onChange={() => setForm({ ...form, difficulty })}
          />
          {t(difficultyLabels[difficulty])}
        </label>
      ))}
    </fieldset>
  );
}

function TitleField({ form, setForm }: BriefProps) {
  return (
    <>
      <label htmlFor="generation-title">{t('generationTitle')}</label>
      <input
        id="generation-title"
        autoFocus
        required
        maxLength={120}
        value={form.title}
        onChange={event => setForm({ ...form, title: event.target.value })}
      />
    </>
  );
}

function DescriptionField({ form, setForm }: BriefProps) {
  return (
    <>
      <label htmlFor="generation-description">{t('generationDescription')}</label>
      <textarea
        id="generation-description"
        required
        maxLength={5000}
        rows={3}
        value={form.description}
        aria-describedby="generation-description-hint"
        onChange={event => setForm({ ...form, description: event.target.value })}
      />
      <p id="generation-description-hint" className="generation-hint">
        {t('generationDescriptionHint')}
      </p>
    </>
  );
}

function CountField({ form, setForm }: BriefProps) {
  return (
    <>
      <label htmlFor="generation-count">{t('generationCount')}</label>
      <input
        id="generation-count"
        type="number"
        required
        min={1}
        max={50}
        step={1}
        value={Number.isNaN(form.questionCount) ? '' : form.questionCount}
        onChange={event => setForm({ ...form, questionCount: event.target.valueAsNumber })}
      />
    </>
  );
}

function ReferenceFileItem({
  item,
  onRemove,
}: {
  item: ReferenceFile;
  onRemove(id: string): void;
}) {
  const status =
    item.error ??
    (item.text
      ? t('generationFileReady', { count: number(item.text.length) })
      : t('generationFilePending'));

  return (
    <li>
      <div>
        <strong>{item.file.name}</strong>
        <span>{status}</span>
      </div>
      <button
        type="button"
        className="text-button"
        aria-label={t('generationRemoveFile', { name: item.file.name })}
        onClick={() => onRemove(item.id)}
      >
        {t('generationRemove')}
      </button>
    </li>
  );
}

function ReferenceFields({ flow }: { flow: GenerationFlow }) {
  return (
    <>
      <label className="drop-zone" htmlFor="generation-documents"
        onDragOver={event => event.preventDefault()}
        onDrop={event => {
          event.preventDefault();
          if (flow.phase === 'idle') flow.addFiles(Array.from(event.dataTransfer.files));
        }}>
        <CloudUpload size={30} aria-hidden="true" />{t('dropLabel')}
      </label>
      <input
        id="generation-documents"
        aria-labelledby="generation-material-heading"
        type="file"
        multiple
        accept=".pdf,.docx,.txt,.md,.markdown"
        aria-describedby="generation-document-hints"
        onChange={event => {
          flow.addFiles(Array.from(event.target.files ?? []));
          event.target.value = '';
        }}
      />
      <div id="generation-document-hints">
        <p className="generation-hint">{t('generationDocumentHint')}</p>
        <p className="generation-hint">{t('generationCopyrightNotice')}</p>
        {flow.form.type === 'short-answer' && (
          <p className="generation-hint">{t('generationShortAnswerSource')}</p>
        )}
      </div>
      {flow.files.length > 0 && (
        <ul className="generation-files">
          {flow.files.map(item => (
            <ReferenceFileItem key={item.id} item={item} onRemove={flow.removeFile} />
          ))}
        </ul>
      )}
      {flow.files.some(item => /\.pdf$/i.test(item.file.name)) && (
        <p className="generation-hint">{t('generationPdfHint')}</p>
      )}
    </>
  );
}

function PasswordField({ form, setForm }: BriefProps) {
  return (
    <>
      <label htmlFor="generation-password">{t('generationPassword')}</label>
      <input
        id="generation-password"
        type="password"
        required
        maxLength={1024}
        autoComplete="off"
        aria-describedby="generation-password-hint"
        value={form.password}
        onChange={event => setForm({ ...form, password: event.target.value })}
      />
      <p id="generation-password-hint" className="generation-hint">
        {t('generationPasswordHint')}
      </p>
    </>
  );
}

export function GenerationFields({
  flow,
  passwordRequired,
}: {
  flow: GenerationFlow;
  passwordRequired: boolean;
}) {
  const brief = { form: flow.form, setForm: flow.setForm };

  return (
    <fieldset disabled={flow.phase !== 'idle'}>
      <section className="generation-brief">
        <h3>{t('quizDetails')}</h3>
        <TitleField {...brief} />
        <DescriptionField {...brief} />
        <div className="generation-settings">
          <div><QuizTypeField {...brief} /></div>
          <div><CountField {...brief} /></div>
          <DifficultyField {...brief} />
        </div>
        {passwordRequired && <PasswordField {...brief} />}
      </section>
      <section className="generation-material">
        <h3 id="generation-material-heading">{t('generationDocuments')}</h3>
        <ReferenceFields flow={flow} />
      </section>
    </fieldset>
  );
}
