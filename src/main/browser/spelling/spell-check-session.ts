/** What spell-check languages need of an Electron session, so tests can stand in for one. */
export interface SpellCheckSession {
  readonly availableSpellCheckerLanguages: ReadonlyArray<string>;
  setSpellCheckerLanguages(languages: Array<string>): void;
}
