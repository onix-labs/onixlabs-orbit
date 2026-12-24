import { describe, expect, it } from 'vitest';

import { QuitEnding } from './quit-ending';

describe('QuitEnding', (): void => {
  it('quits, unless something else was asked for', (): void => {
    const done: Array<string> = [];
    const ending: QuitEnding = new QuitEnding((): void => {
      done.push('quit');
    });
    ending.finish();
    ending.use((): void => {
      done.push('update');
    });
    ending.finish();
    expect(done).toEqual(['quit', 'update']);
  });
});
