import { unlockedWindow } from '@shared/browser/unlocked-window';
import type { WindowLock } from '@shared/browser/window-lock';
import { windowLockSchema } from '@shared/browser/window-lock-schema';
import type { ZodSafeParseResult } from 'zod';

import type { SavedTab } from '../saved-tab';
import type { BrowserSessionState } from './browser-session-state';
import type { SavedWindow } from './saved-window';
import type { WindowPlacement } from './window-placement';

const mostWindows: number = 50;
const mostTabs: number = 500;

/**
 * Reads a saved session. Ported from Neo's `session.json` reader: Orbit's own version 2, Neo's
 * version 2 (tabs under `browserTabs`) and Neo's version 1 (one window, placed under `window`), so
 * an old session is upgraded rather than lost. Anything else is ignored rather than half-restored.
 * @param value The parsed JSON.
 * @returns Returns the session, or `undefined` when there is nothing usable.
 */
export function readBrowserSession(value: unknown): BrowserSessionState | undefined {
  if (!isRecord(value)) {
    return undefined;
  }
  if (value['version'] === 1) {
    const window: SavedWindow | undefined = readWindow(value, 'window');
    return window === undefined ? undefined : { version: 2, windows: [window] };
  }
  const windows: unknown = value['windows'];
  if (value['version'] !== 2 || !Array.isArray(windows) || windows.length > mostWindows) {
    return undefined;
  }
  const read: Array<SavedWindow> = [];
  for (const candidate of windows) {
    const window: SavedWindow | undefined = isRecord(candidate)
      ? readWindow(candidate, candidate['bounds'] === undefined ? 'placement' : 'bounds')
      : undefined;
    if (window === undefined) {
      return undefined;
    }
    read.push(window);
  }
  return { version: 2, windows: read };
}

function readWindow(value: Readonly<Record<string, unknown>>, placementKey: string): SavedWindow | undefined {
  // Orbit keeps `tabs` and `activeIndex`; Neo kept `browserTabs` and `activeBrowserTab`.
  const tabs: unknown = value['tabs'] ?? value['browserTabs'];
  const activeIndex: unknown = value['activeIndex'] ?? value['activeBrowserTab'];
  const placement: unknown = value[placementKey];
  if (!Array.isArray(tabs) || tabs.length > mostTabs || !isCount(activeIndex)) {
    return undefined;
  }
  if (placement !== undefined && !isPlacement(placement)) {
    return undefined;
  }
  const savedTabs: Array<SavedTab> = [];
  for (const tab of tabs) {
    if (!isRecord(tab) || typeof tab['url'] !== 'string' || typeof tab['title'] !== 'string') {
      return undefined;
    }
    savedTabs.push({ url: tab['url'], title: tab['title'], isPinned: tab['isPinned'] === true });
  }
  return {
    placement: isPlacement(placement) ? placement : undefined,
    tabs: savedTabs,
    activeIndex,
    lock: readLock(value),
  };
}

function readLock(value: Readonly<Record<string, unknown>>): WindowLock | undefined {
  const lock: ZodSafeParseResult<WindowLock> = windowLockSchema.safeParse(value['lock']);
  if (lock.success) {
    return lock.data;
  }
  // Neo locked a window as a whole.
  return value['isLocked'] === true ? { ...unlockedWindow, lockTabs: true, lockLayout: true } : undefined;
}

function isRecord(value: unknown): value is Readonly<Record<string, unknown>> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isCount(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

function isPlacement(value: unknown): value is WindowPlacement {
  return (
    isRecord(value) &&
    [value['x'], value['y'], value['width'], value['height']].every(
      (part: unknown): boolean => typeof part === 'number' && Number.isFinite(part),
    ) &&
    typeof value['isMaximized'] === 'boolean'
  );
}
