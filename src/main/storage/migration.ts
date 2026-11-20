/**
 * One numbered change to the database's layout. Migrations only ever move forward: a released
 * migration is never edited, only followed by a new one.
 */
export interface Migration {
  readonly version: number;
  readonly description: string;
  readonly statements: ReadonlyArray<string>;
}
