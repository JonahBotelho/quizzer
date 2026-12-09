/** Import parsing, persistence, and removal use the public question schema. */
import 'fake-indexeddb/auto';
import { afterEach, describe, expect, it } from 'vitest';
import { openDB } from 'idb';
import { importBank, isImportedBank } from '../core/importBank';
import { readQuizFile, writeQuizFile } from '../core/banks';
import { BankRepository } from '../storage/bankRepository';
import sample from '../data/sample-quiz.json';

const question = {
  id: 1,
  question: 'Choose the third option',
  options: ['One', 'Two', 'Three', 'Four'],
  answer: 3,
};
const repositories: BankRepository[] = [];

async function open(name: string = crypto.randomUUID()) {
  const repository = await BankRepository.open(name);
  repositories.push(repository);

  return repository;
}

afterEach(() => repositories.splice(0).forEach(repository => repository.close()));

describe('JSON imports', () => {
  it('imports arrays and a single question with one-based answers', () => {
    const bank = importBank('my-quiz.JSON', '\uFEFF' + JSON.stringify([question]), []);
    expect(bank.name).toBe('My Quiz');
    expect(bank.questions).toEqual([question]);
    expect(isImportedBank(bank)).toBe(true);
    expect(importBank('one.json', JSON.stringify(question), []).questions).toEqual([question]);
  });
  it('rejects malformed JSON, invalid structure, duplicate IDs, and zero-based answers', () => {
    expect(() => importBank('quiz.txt', '[]', [])).toThrow('.json');
    expect(() => importBank('bad.json', '[', [])).toThrow('bad.json');

    for (const data of [
      [],
      { questions: [question] },
      [question, question],
      [{ ...question, answer: 0 }],
      [{ ...question, options: ['Only one'] }],
    ]) {
      expect(() => importBank('bad.json', JSON.stringify(data), [])).toThrow();
    }
  });
  it('does not overwrite bundled or imported names and strips unrelated properties', () => {
    const bundled = { id: 'my-quiz', name: 'My Quiz', questions: [question], sample: false };
    const imported = importBank(
      'my-quiz.json',
      JSON.stringify([{ ...question, extra: 'ignored' }]),
      [bundled],
    );
    const copy = importBank('my-quiz.json', JSON.stringify([question]), [bundled, imported]);
    expect(imported.id).not.toBe(bundled.id);
    expect(copy.id).not.toBe(imported.id);
    expect(imported.name).toBe('My Quiz (2)');
    expect(copy.name).toBe('My Quiz (3)');
    expect(imported.questions[0]).not.toHaveProperty('extra');
    expect(bundled.name).toBe('My Quiz');
  });
  it('exports a valid sample that can be imported unchanged', () => {
    expect(readQuizFile(sample).error).toBeUndefined();
    expect(sample.questions[0].answer).toBe(3);
    const bank = importBank('quizzer-sample.json', JSON.stringify(sample), []);

    expect(bank.type).toBe('mixed');
    expect(isImportedBank(bank)).toBe(true);
    expect(writeQuizFile(bank)).toEqual(sample);
  });

  it.each(['multiple-choice', 'short-answer'])('imports a mixed quiz with only %s questions', type => {
    const questions = sample.questions.filter(question => question.type === type);
    const data = { type: 'mixed', questions };

    const bank = importBank('mixed.json', JSON.stringify(data), []);

    expect(isImportedBank(bank)).toBe(true);
    expect(writeQuizFile(bank)).toEqual(data);
  });

  it('requires an explicit and valid question type on every mixed quiz question', () => {
    const typedQuestion = { ...question, type: 'multiple-choice' };
    const untypedQuestion = { ...question, id: 2 };
    const invalidTypeQuestion = { ...untypedQuestion, type: 'mixed' };

    for (const entry of [untypedQuestion, invalidTypeQuestion]) {
      const data = { type: 'mixed', questions: [typedQuestion, entry] };

      expect(readQuizFile(data).error).toBeTruthy();
    }
  });

  it('rejects questions that conflict with a single-format quiz type', () => {
    expect(readQuizFile({ ...sample, type: 'multiple-choice' }).error).toBeTruthy();
  });
});

describe('imported bank storage', () => {
  it('restores imported questions across repository reloads', async () => {
    const name = crypto.randomUUID();
    const repository = await open(name);
    const bank = importBank('local.json', JSON.stringify([question]), []);
    await repository.add(bank);
    repository.close();
    expect((await (await open(name)).load()).banks).toEqual([bank]);
  });
  it('keeps both same-filename imports and skips invalid stored records', async () => {
    const name = crypto.randomUUID();
    const repository = await open(name);
    const first = importBank('local.json', JSON.stringify([question]), []);
    const second = importBank('local.json', JSON.stringify([question]), [first]);
    await repository.add(first);
    await repository.add(second);
    const raw = await openDB(name);
    await raw.put('banks', { id: 'bad', version: 99 });
    raw.close();
    const saved = await repository.load();
    expect(saved.banks).toHaveLength(2);
    expect(saved.invalid).toBe(true);
  });

  it('removes only the requested bank across connections and allows repeat deletion', async () => {
    const name = crypto.randomUUID();
    const repository = await open(name);
    const removed = importBank('remove.json', JSON.stringify(question), []);
    const retained = importBank('retain.json', JSON.stringify(question), [removed]);
    await repository.add(removed);
    await repository.add(retained);

    const other = await open(name);
    await other.remove(removed.id);
    await other.remove(removed.id);

    expect((await repository.load()).banks).toEqual([retained]);
  });

  it('upgrades existing libraries and persists bundled removals separately', async () => {
    const name = crypto.randomUUID();
    const bank = importBank('legacy.json', JSON.stringify(question), []);
    const legacy = await openDB(name, 1, {
      upgrade(database) {
        database.createObjectStore('banks', { keyPath: 'id' });
      },
    });
    await legacy.add('banks', bank);
    legacy.close();

    const repository = await open(name);
    expect(await repository.load()).toEqual({ banks: [bank], hiddenBankIds: [], invalid: false });
    await repository.hideBundled('bundled-quiz');
    await repository.hideBundled('bundled-quiz');

    const reopened = await open(name);
    expect(await reopened.load()).toEqual({
      banks: [bank],
      hiddenBankIds: ['bundled-quiz'],
      invalid: false,
    });
  });
});
