import type { Migration } from '../storage/migration';
import type { FeatureContext } from './feature-context';

/**
 * One part of Orbit's main process: its migrations, its message handlers and its actions. Listed
 * in `feature-modules.ts`; the application migrates the database, then starts every module.
 */
export abstract class FeatureModule {
  public abstract readonly name: string;

  /** The part's migrations, in its own range of versions (see `orbit-migrations.ts`). */
  public abstract readonly migrations: ReadonlyArray<Migration>;

  public abstract start(context: FeatureContext): Promise<void>;

  /** Called when the app quits. Waits for anything that must be written. */
  public async stop(): Promise<void> {
    await Promise.resolve();
  }
}
