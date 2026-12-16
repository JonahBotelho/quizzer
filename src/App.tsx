/** Render the current practice screen inside the workbench shell and storage notices. */
import { useState } from 'react';
import type { Bank } from './core/types';
import { CircleAlert, X } from 'lucide-react';
import { sessionStore } from './hooks/useQuizSession';
import { usePracticeFlow } from './hooks/usePracticeFlow';
import { useBankLibrary } from './hooks/useBankLibrary';
import { AppShell } from './components/AppShell';
import { ConfirmDialog } from './components/ConfirmDialog';
import { Setup } from './components/Setup';
import { Quiz } from './components/Quiz';
import { Results } from './components/Results';
import { History } from './components/History';
import { t } from './i18n';

export function App() {
  const flow = usePracticeFlow();
  const { state, screen, result } = flow;
  const library = useBankLibrary();
  const hasNotice = Boolean(state.notice || library.notice);

  const [shortcut, setShortcut] = useState<Bank | 'generate' | null>(null);
  const recentIds = new Set(state.history.map(attempt => attempt.bankId));
  const recent = Array.from(recentIds)
    .map(id => library.banks.find(bank => bank.id === id))
    .filter((bank): bank is Bank => !!bank)
    .slice(0, 3);

  function openSetup(action: Bank | 'generate') {
    setShortcut(action);
    flow.showSetup();
  }

  return (
    <AppShell
      quizActive={screen === 'quiz' && !!state.active}
      historySelected={screen === 'history'}
      historyCount={state.history.length}
      recent={recent}
      onGenerate={() => openSetup('generate')}
      onBank={openSetup}
      onPractice={flow.showSetup}
      onHistory={flow.showHistory}
    >
      {hasNotice && (
        <div className="app-notices">
          {state.notice && (
            <div className="notice" role="status">
              <CircleAlert size={19} />
              <p>{t(state.notice)}</p>
              <button
                className="icon-button"
                aria-label={t('noticeClose')}
                onClick={() => sessionStore.dismissNotice()}
              >
                <X size={17} />
              </button>
            </div>
          )}
          {library.notice && (
            <p className="notice" role="status">
              {t(library.notice)}
            </p>
          )}
        </div>
      )}
      {!state.ready ? (
        <p role="status" className="loading">
          {t('loading')}
        </p>
      ) : (
        <>
          {screen === 'setup' && (
            <Setup
              banks={library.banks}
              shortcut={shortcut}
            onHandled={() => setShortcut(null)}
            importReady={library.ready}
              onImport={library.importFile}
              onRemoveBank={library.removeBank}
              onSaveGenerated={library.saveGenerated}
              active={state.active}
              busy={state.saving}
              onStart={flow.start}
              onResume={flow.resume}
              onDiscard={flow.discard}
            />
          )}
          {screen === 'quiz' && state.active && (
            <Quiz
              key={state.active.id}
              attempt={state.active}
              busy={state.saving}
              onAnswer={(position, answer) => {
                void sessionStore.answer(state.active!.id, position, answer);
              }}
              onNavigate={position => {
                void sessionStore.navigate(state.active!.id, position);
              }}
              onFinish={flow.finish}
              onBack={flow.showSetup}
            />
          )}
          {screen === 'results' &&
            (result ? (
              <Results
                banks={library.banks}
                attempt={result}
                busy={state.saving}
                grading={flow.grading}
                onGrade={() => { void flow.grade(result.id); }}
                onRepeat={flow.start}
                onSetup={flow.showSetup}
              />
            ) : (
              <div className="results-content">
                <div className="empty-state">
                  <p>{t('resultMissing')}</p>
                  <button className="button" onClick={flow.showHistory}>
                    {t('navHistory')}
                  </button>
                </div>
              </div>
            ))}
          {screen === 'history' && (
            <History
              attempts={state.history}
              banks={library.banks}
              busy={state.saving}
              onOpen={flow.openResult}
              onRepeat={flow.start}
              onDelete={flow.deleteCompleted}
              onSetup={flow.showSetup}
            />
          )}
          {flow.confirmation && (
            <ConfirmDialog
              title={t(
                flow.confirmation.kind === 'discard' ? 'discardTitle' : 'replaceTitle',
              )}
              description={t(
                flow.confirmation.kind === 'discard' ? 'discardConfirm' : 'replaceConfirm',
              )}
              cancelLabel={t('dialogCancel')}
              confirmLabel={t(
                flow.confirmation.kind === 'discard' ? 'discardAction' : 'replaceAction',
              )}
              onClose={confirmed => {
                void flow.resolveConfirmation(confirmed);
              }}
            />
          )}
        </>
      )}
    </AppShell>
  );
}
