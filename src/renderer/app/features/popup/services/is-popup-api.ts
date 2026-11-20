import type { PopupApi } from '@shared/ipc/popup-api';

/**
 * Checks that a value is the API the pop-up preload exposes.
 * @param value The value, usually `window.orbitPopup`.
 * @returns Returns `true` when it is.
 */
export function isPopupApi(value: unknown): value is PopupApi {
  if (typeof value !== 'object' || value === null) {
    return false;
  }
  return ['getContent', 'onContent', 'resize', 'choose'].every(
    (name: string): boolean => typeof Reflect.get(value, name) === 'function',
  );
}
