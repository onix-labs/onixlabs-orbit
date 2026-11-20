import type { Routes } from '@angular/router';

import { SettingsPage } from './pages/settings-page/settings-page';

/**
 * The settings part's routes.
 */
export const settingsRoutes: Routes = [{ path: '', title: 'Settings · Orbit', component: SettingsPage }];
