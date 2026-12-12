import type { BrowserPreferences } from '@shared/browser/browser-preferences';

/** Hears the browser's preferences change, with the preferences kept. */
export type BrowserPreferencesChangedListener = (preferences: BrowserPreferences) => void;
