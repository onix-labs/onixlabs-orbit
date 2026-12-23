import { defaultProfileId } from '@shared/browser/profiles/default-profile-id';
import { describe, expect, it } from 'vitest';

import { AppLogger } from '../../logging/app-logger';
import { LogLevel } from '../../logging/log-level';
import { InProcessDatabase } from '../../storage/in-process-database';
import { Migrator } from '../../storage/migrator';
import { browserMigrations } from '../storage/browser-migrations';
import { StoredZoomLevels } from './stored-zoom-levels';

describe('StoredZoomLevels', (): void => {
  it('remembers a site’s zoom across a restart, and forgets actual size', async (): Promise<void> => {
    const database: InProcessDatabase = new InProcessDatabase();
    await new Migrator(database, browserMigrations).migrate();
    const logger: AppLogger = new AppLogger([], LogLevel.Error);
    const zoom: StoredZoomLevels = new StoredZoomLevels(database, defaultProfileId, logger);
    zoom.set('a.example', 1.25);
    zoom.set('b.example', 1.5);
    zoom.set('b.example', 1);
    await Promise.resolve();
    const reloaded: StoredZoomLevels = new StoredZoomLevels(database, defaultProfileId, logger);
    await reloaded.load();
    expect(reloaded.factorFor('a.example')).toBe(1.25);
    expect(reloaded.factorFor('b.example')).toBeUndefined();
  });
});
