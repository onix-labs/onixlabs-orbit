import { beforeEach, describe, expect, it } from 'vitest';

import { HistoryStep } from './history-step';

describe('HistoryStep', (): void => {
  let taken: Array<string>;
  let waiting: Array<() => void>;
  let history: HistoryStep;

  function step(name: string): () => void {
    return (): void => {
      taken.push(name);
    };
  }

  function settle(): void {
    history.settled();
    for (const task of waiting.splice(0)) {
      task();
    }
  }

  beforeEach((): void => {
    taken = [];
    waiting = [];
    history = new HistoryStep((task: () => void): void => {
      waiting.push(task);
    });
  });

  it('takes a step at once, and once, when no page is being handed over', (): void => {
    history.take(false, step('back'));
    expect(taken).toEqual(['back']);
    settle();
    expect(taken).toEqual(['back']);
  });

  it('holds a step while a page is handed over, and takes it once when the page is there', (): void => {
    history.take(true, step('back'));
    expect(taken).toEqual([]);
    history.settled();
    settle();
    expect(taken).toEqual(['back']);
    settle();
    expect(taken).toEqual(['back']);
  });

  it('takes only the last of several held', (): void => {
    history.take(true, step('back'));
    history.take(true, step('forward'));
    settle();
    expect(taken).toEqual(['forward']);
  });

  it('forgets a held step when the page sets off somewhere newer, even just after it arrived', (): void => {
    history.take(true, step('back'));
    history.settled();
    history.forget();
    settle();
    expect(taken).toEqual([]);
  });

  it('drops a held step when a newer one is taken at once', (): void => {
    history.take(true, step('back'));
    history.take(false, step('forward'));
    settle();
    expect(taken).toEqual(['forward']);
  });
});
