import type { Routes } from '@angular/router';

import { BrowserPage } from './pages/browser-page/browser-page';
import { SignInWindowPage } from './pages/sign-in-window-page/sign-in-window-page';
import { BookmarksState } from './services/bookmarks-state';
import { BrowserLayoutState } from './services/browser-layout-state';
import { BrowserStore } from './services/browser-store';
import { BrowsingHistory } from './services/browsing-history';
import { SitePermissionsState } from './services/site-permissions-state';

/**
 * The browser part's routes. The stores are provided here, so they live for the window rather than
 * for one visit to the page. `sign-in-window` is the address strip of a sign-in window a page opened.
 */
export const browserRoutes: Routes = [
  {
    path: '',
    title: 'Browser · Orbit',
    component: BrowserPage,
    providers: [BrowserStore, BookmarksState, BrowserLayoutState, BrowsingHistory, SitePermissionsState],
  },
  { path: 'sign-in-window', title: 'Sign in', component: SignInWindowPage },
];
