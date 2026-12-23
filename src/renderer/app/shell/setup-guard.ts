import { inject } from '@angular/core';
import { type CanMatchFn, type Route, Router, type UrlSegment, type UrlTree } from '@angular/router';

import { AppPath } from '../app-path';
import { PrivateWindow } from '../core/platform/private-window';
import { SettingsState } from '../core/settings/settings-state';

/**
 * Sends a window opening on the browser, where Orbit starts, to the setup wizard until that has
 * been finished or skipped. Private windows and sign-in windows go straight in, as do the other
 * parts, which only open when something asked for them.
 */
export const setupGuard: CanMatchFn = (_route: Route, segments: ReadonlyArray<UrlSegment>): boolean | UrlTree => {
  const isOwnPage: boolean = segments.length > 1;
  return isOwnPage || inject(PrivateWindow).isPrivate || inject(SettingsState).settings().isSetupDone
    ? true
    : inject(Router).createUrlTree(['/', AppPath.Setup]);
};
