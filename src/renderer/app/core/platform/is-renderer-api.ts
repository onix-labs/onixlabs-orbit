import type { RendererApi } from '@shared/ipc/renderer-api';

// One line per part of the API, so each part adds its own line.
const parts: ReadonlyArray<string> = [
  'app',
  'browser',
  'settings',
  'downloads',
  'dock',
  'notes',
  'todos',
  'ai',
  'mail',
  'accounts',
  'calendar',
  'backup',
  'media',
  'updates',
];

/**
 * Checks that a value is the API the preload exposes.
 * @param value The value, usually `window.orbit`.
 * @returns Returns `true` when it is.
 */
export function isRendererApi(value: unknown): value is RendererApi {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return parts.every((name: string): boolean => {
    const part: unknown = Reflect.get(value, name);
    return typeof part === 'object' && part !== null;
  });
}
