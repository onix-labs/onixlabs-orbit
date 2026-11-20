import type { RendererApi } from '@shared/ipc/renderer-api';

/**
 * Checks that a value is the API the preload exposes.
 * @param value The value, usually `window.orbit`.
 * @returns Returns `true` when it is.
 */
export function isRendererApi(value: unknown): value is RendererApi {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  const app: unknown = Reflect.get(value, 'app');
  const browser: unknown = Reflect.get(value, 'browser');
  const settings: unknown = Reflect.get(value, 'settings');
  const ai: unknown = Reflect.get(value, 'ai');
  return [app, browser, settings, ai].every((part: unknown): boolean => typeof part === 'object' && part !== null);
}
