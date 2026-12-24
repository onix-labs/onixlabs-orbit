import { describe, expect, it, vi } from 'vitest';

import type { Migration } from '../storage/migration';
import type { FeatureModule } from './feature-module';
import { createFeatureModules } from './feature-modules';

// The modules only touch Electron when they start; building them must not.
vi.mock('electron', (): Readonly<Record<string, unknown>> => ({
  app: {},
  BrowserWindow: {},
  session: {},
  webContents: {},
}));

describe('createFeatureModules', (): void => {
  it('starts mail before calendar and to-dos, and the AI engine last', (): void => {
    const names: ReadonlyArray<string> = createFeatureModules().map((module: FeatureModule): string => module.name);
    expect(names).toEqual(['browser', 'dock', 'downloads', 'mail', 'calendar', 'todos', 'notes', 'updates', 'ai']);
  });

  it('gives every module its own migration versions', (): void => {
    const versions: ReadonlyArray<number> = createFeatureModules().flatMap(
      (module: FeatureModule): ReadonlyArray<number> =>
        module.migrations.map((migration: Migration): number => migration.version),
    );
    expect(new Set<number>(versions).size).toBe(versions.length);
  });
});
