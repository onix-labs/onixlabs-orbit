import { describe, expect, it } from 'vitest';

import type { SpellCheckOptions } from '@shared/browser/spell-check-options';

import { createSilentLogger } from '../../testing/create-silent-logger';
import { SpellCheckLanguages } from './spell-check-languages';
import type { SpellCheckSession } from './spell-check-session';

class FakeSession implements SpellCheckSession {
  public readonly availableSpellCheckerLanguages: ReadonlyArray<string> = ['fr', 'en-US', 'en-GB'];
  public languages: ReadonlyArray<string> = [];

  public setSpellCheckerLanguages(languages: Array<string>): void {
    this.languages = languages;
  }
}

describe('SpellCheckLanguages', (): void => {
  it('gives a session the system’s languages, then the user’s choice when it changes', (): void => {
    let chosen: ReadonlyArray<string> = [];
    const languages: SpellCheckLanguages = new SpellCheckLanguages(
      (): ReadonlyArray<string> => chosen,
      (): ReadonlyArray<string> => ['en-GB'],
      false,
      createSilentLogger(),
    );
    const session: FakeSession = new FakeSession();

    languages.add(session);
    expect(session.languages).toEqual(['en-GB']);

    chosen = ['fr'];
    languages.apply();
    expect(session.languages).toEqual(['fr']);
  });

  it('takes back a choice when the system’s languages have no checker', (): void => {
    let chosen: ReadonlyArray<string> = ['fr'];
    const languages: SpellCheckLanguages = new SpellCheckLanguages(
      (): ReadonlyArray<string> => chosen,
      (): ReadonlyArray<string> => ['ja-JP'],
      false,
      createSilentLogger(),
    );
    const session: FakeSession = new FakeSession();
    languages.add(session);

    chosen = [];
    languages.apply();

    expect(session.languages).toEqual([]);
  });

  it('sets nothing where the system’s own checker picks the languages', (): void => {
    const languages: SpellCheckLanguages = new SpellCheckLanguages(
      (): ReadonlyArray<string> => ['fr'],
      (): ReadonlyArray<string> => ['en-GB'],
      true,
      createSilentLogger(),
    );
    const session: FakeSession = new FakeSession();

    languages.add(session);

    expect(session.languages).toEqual([]);
    const options: SpellCheckOptions = languages.options(session);
    expect(options).toEqual({ available: ['en-GB', 'en-US', 'fr'], system: ['en-GB'], usesSystemChecker: true });
  });
});
