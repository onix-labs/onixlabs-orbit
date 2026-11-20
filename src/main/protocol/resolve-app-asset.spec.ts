import { describe, expect, it } from 'vitest';

import { resolveAppAsset } from './resolve-app-asset';

describe('resolveAppAsset', (): void => {
  const root: string = '/apps/orbit/renderer';

  it('serves a file from the build folder', (): void => {
    expect(resolveAppAsset(root, 'app://orbit/main-ABC.js')).toBe('/apps/orbit/renderer/main-ABC.js');
  });

  it('serves index.html for an app route', (): void => {
    expect(resolveAppAsset(root, 'app://orbit/settings')).toBe('/apps/orbit/renderer/index.html');
  });

  it('refuses an escape hidden behind encoded slashes', (): void => {
    expect(resolveAppAsset(root, 'app://orbit/..%2F..%2Fsecret.txt')).toBeUndefined();
  });

  it('keeps dot segments inside the folder', (): void => {
    expect(resolveAppAsset(root, 'app://orbit/%2e%2e/%2e%2e/secret.txt')).toBe('/apps/orbit/renderer/secret.txt');
  });

  it('refuses an encoded null byte', (): void => {
    expect(resolveAppAsset(root, 'app://orbit/a%00.js')).toBeUndefined();
  });
});
