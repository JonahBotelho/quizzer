/** Screen navigation and confirmations for replacing, finishing, or deleting attempts. */
import { useCallback, useEffect, useRef, useState } from 'react';
import { sessionStore, useQuizSession } from './useQuizSession';
import { useQuizGrading } from './useQuizGrading';
import { needsGrading } from '../core/shortAnswer';
import { noTimeLimit } from '../core/timing';
import type { TimeLimit } from '../core/timingTypes';
import type { Bank } from '../core/types';
import { t } from '../i18n';

type Screen = 'setup' | 'quiz' | 'history' | 'results';

export type PendingConfirmation =
  | { kind: 'discard'; trigger: HTMLElement | null }
  | {
      kind: 'replace';
      bank: Bank;
      count: number;
      limit: TimeLimit;
      trigger: HTMLElement | null;
    };

function activeTrigger(): HTMLElement | null {
  return document.activeElement instanceof HTMLElement ? document.activeElement : null;
}

export function usePracticeFlow() {
  const [screen, setScreen] = useState<Screen>('setup');
  const [resultId, setResultId] = useState<string | null>(null);
  const [confirmation, setConfirmation] = useState<PendingConfirmation | null>(null);
  const resume = useCallback(() => setScreen('quiz'), []);
  const initialized = useRef(false);
  const state = useQuizSession();
  const { statuses, grade } = useQuizGrading();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [screen, resultId]);

  useEffect(() => {
    if (state.ready && screen === 'quiz' && !state.active) setScreen('setup');
  }, [state.ready, state.active, screen]);

  useEffect(() => {
    if (!state.ready) return;
    // Reconcile saved deadlines on startup without navigating away from home.
    if (initialized.current && state.autoCompletedId) {
      const completed = sessionStore.getSnapshot().history.find(
        attempt => attempt.id === state.autoCompletedId,
      );

      openResult(state.autoCompletedId);

      if (completed && needsGrading(completed)) void grade(completed.id);
    }

    initialized.current = true;
  }, [state.autoCompletedId, state.ready, grade]);

  function openResult(id: string) {
    setResultId(id);
    setScreen('results');
  }

  async function start(bank: Bank, count: number, limit: TimeLimit = noTimeLimit) {
    const expected = sessionStore.getSnapshot().active;

    if (expected) {
      setConfirmation({ kind: 'replace', bank, count, limit, trigger: activeTrigger() });
      return;
    }

    const attempt = await sessionStore.start(bank, count, expected, limit);

    if (attempt) resume();
  }

  async function finish() {
    if (!state.active) return;

    const completed = await sessionStore.finish(state.active.id);

    if (!completed) return;

    openResult(completed.id);

    if (needsGrading(completed)) void grade(completed.id);
  }

  function discard() {
    if (!sessionStore.getSnapshot().active) return;

    setConfirmation({ kind: 'discard', trigger: activeTrigger() });
  }

  async function resolveConfirmation(confirmed: boolean) {
    if (!confirmation) return;

    const pending = confirmation;
    setConfirmation(null);

    if (!confirmed) {
      if (pending.trigger?.isConnected) pending.trigger.focus();
      return;
    }

    if (pending.kind === 'discard') {
      const active = sessionStore.getSnapshot().active;
      if (active) void sessionStore.discard(active);
      return;
    }

    const expected = sessionStore.getSnapshot().active;
    const attempt = await sessionStore.start(pending.bank, pending.count, expected, pending.limit);

    if (attempt) resume();
  }

  function deleteCompleted(id?: string) {
    if (window.confirm(t(id ? 'deleteConfirm' : 'clearConfirm')))
      void sessionStore.removeCompleted(id);
  }

  return {
    state,
    screen,
    confirmation,
    result: state.history.find(attempt => attempt.id === resultId),
    grading: resultId ? statuses[resultId] : undefined,
    grade,
    resume,
    start,
    finish,
    discard,
    resolveConfirmation,
    deleteCompleted,
    openResult,
    showSetup: () => setScreen('setup'),
    showHistory: () => setScreen('history'),
  };
}
