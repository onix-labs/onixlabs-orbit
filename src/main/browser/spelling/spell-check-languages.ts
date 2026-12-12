import type { SpellCheckOptions } from '@shared/browser/spell-check-options';

import type { AppLogger } from '../../logging/app-logger';
import { chooseSpellCheckLanguages } from './choose-spell-check-languages';
import type { SpellCheckSession } from './spell-check-session';
import { systemSpellCheckLanguages } from './system-spell-check-languages';

/**
 * Keeps every session's spell-check languages to the user's choice (Settings › Browser), or the
 * system's when they chose none. Where the system's own checker is used (macOS) it picks the
 * languages itself and Electron ignores any set, so nothing is set there.
 */
export class SpellCheckLanguages {
  private readonly sessions: Set<WeakRef<SpellCheckSession>> = new Set<WeakRef<SpellCheckSession>>();
  // The sessions Orbit has set languages on.
  private readonly changed: WeakSet<SpellCheckSession> = new WeakSet<SpellCheckSession>();

  /**
   * @param chosen The languages the user chose, read each time they apply.
   * @param preferred The system's preferred languages, most preferred first.
   * @param usesSystemChecker Whether the system's own checker is used (macOS).
   * @param logger Where a language Electron refused is logged.
   */
  public constructor(
    private readonly chosen: () => ReadonlyArray<string>,
    private readonly preferred: () => ReadonlyArray<string>,
    private readonly usesSystemChecker: boolean,
    private readonly logger: AppLogger,
  ) {}

  /**
   * Gives a session the languages, now and whenever they change.
   * @param session The session.
   */
  public add(session: SpellCheckSession): void {
    for (const each of this.sessions) {
      if (each.deref() === session) {
        return;
      }
    }
    this.sessions.add(new WeakRef<SpellCheckSession>(session));
    this.applyTo(session);
  }

  /** The user's choice changed: every session takes it. */
  public apply(): void {
    for (const each of this.sessions) {
      const session: SpellCheckSession | undefined = each.deref();
      if (session === undefined) {
        this.sessions.delete(each);
      } else {
        this.applyTo(session);
      }
    }
  }

  /**
   * What Settings offers.
   * @param session A session, for the languages Electron can check.
   */
  public options(session: SpellCheckSession): SpellCheckOptions {
    const available: ReadonlyArray<string> = [...session.availableSpellCheckerLanguages].sort();
    return {
      available,
      system: systemSpellCheckLanguages(this.preferred(), available),
      usesSystemChecker: this.usesSystemChecker,
    };
  }

  private applyTo(session: SpellCheckSession): void {
    if (this.usesSystemChecker) {
      return;
    }
    const languages: ReadonlyArray<string> = chooseSpellCheckLanguages(
      this.chosen(),
      this.preferred(),
      session.availableSpellCheckerLanguages,
    );
    // With none to use, Electron's own choice stands, unless Orbit set others before: those go.
    if (languages.length === 0 && !this.changed.has(session)) {
      return;
    }
    try {
      session.setSpellCheckerLanguages([...languages]);
      this.changed.add(session);
    } catch (error: unknown) {
      this.logger.warn('browser', 'Could not set the spell-check languages.', error);
    }
  }
}
