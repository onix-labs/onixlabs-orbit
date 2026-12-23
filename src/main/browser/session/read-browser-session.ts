import { unlockedWindow } from '@shared/browser/unlocked-window';
import type { WindowLock } from '@shared/browser/window-lock';
import { windowLockSchema } from '@shared/browser/window-lock-schema';
import type { ZodSafeParseResult } from 'zod';

import type { ClosedTab } from '../closed-tab';
import { keepTabHistory, mostHistoryEntries } from '../keep-tab-history';
import type { SavedTab } from '../saved-tab';
import type { TabHistory } from '../tab-history';
import type { BrowserSessionState } from './browser-session-state';
import type { SavedWindow } from './saved-window';
import type { WindowPlacement } from './window-placement';

const mostWindows: number = 50;
const mostTabs: number = 500;
const mostClosedWindows: number = 10;
const mostClosedTabs: number = 25;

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
  // Closed windows are a convenience: any that can't be read are left out, never the session.
  const closed: unknown = value['closedWindows'];
  const closedWindows: Array<SavedWindow> = (Array.isArray(closed) ? closed.slice(-mostClosedWindows) : []).flatMap(
    (candidate: unknown): Array<SavedWindow> => {
      const window: SavedWindow | undefined = isRecord(candidate) ? readWindow(candidate, 'placement') : undefined;
      return window === undefined ? [] : [window];
    },
  );
  return closedWindows.length === 0 ? { version: 2, windows: read } : { version: 2, windows: read, closedWindows };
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
    const saved: SavedTab = { url: tab['url'], title: tab['title'], isPinned: tab['isPinned'] === true };
    const history: TabHistory | undefined = readHistory(tab['history']);
    savedTabs.push(history === undefined ? saved : { ...saved, history });
  }
  const closedTabs: ReadonlyArray<ClosedTab> = readClosedTabs(value['closedTabs']);
  const profileId: unknown = value['profileId'];
  const window: SavedWindow = {
    ...(typeof profileId === 'string' ? { profileId } : {}),
    placement: isPlacement(placement) ? placement : undefined,
    tabs: savedTabs,
    activeIndex,
    lock: readLock(value),
  };
  return closedTabs.length === 0 ? window : { ...window, closedTabs };
}

// A tab's back and forward list, kept to web pages; anything odd is dropped, never the tab.
function readHistory(value: unknown): TabHistory | undefined {
  if (!isRecord(value) || !Array.isArray(value['entries']) || !isCount(value['index'])) {
    return undefined;
  }
  const entries: Array<{ url: string; title: string }> = [];
  for (const entry of value['entries'].slice(0, mostHistoryEntries * 2)) {
    if (!isRecord(entry) || typeof entry['url'] !== 'string' || typeof entry['title'] !== 'string') {
      return undefined;
    }
    entries.push({ url: entry['url'], title: entry['title'] });
  }
  return keepTabHistory(entries, value['index']);
}

function readClosedTabs(value: unknown): ReadonlyArray<ClosedTab> {
  if (!Array.isArray(value)) {
    return [];
  }
  return value.slice(-mostClosedTabs).flatMap((tab: unknown): Array<ClosedTab> => {
    if (
      !isRecord(tab) ||
      typeof tab['url'] !== 'string' ||
      typeof tab['title'] !== 'string' ||
      !isCount(tab['index'])
    ) {
      return [];
    }
    const closed: ClosedTab = {
      url: tab['url'],
      title: tab['title'],
      index: tab['index'],
      isPinned: tab['isPinned'] === true,
    };
    const history: TabHistory | undefined = readHistory(tab['history']);
    return [history === undefined ? closed : { ...closed, history }];
  });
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
