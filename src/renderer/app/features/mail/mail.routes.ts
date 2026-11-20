import type { Routes } from '@angular/router';

import { MailPage } from './pages/mail-page/mail-page';
import { MailStore } from './services/mail-store';

/**
 * The Mail part's routes.
 */
export const mailRoutes: Routes = [{ path: '', title: 'Mail · Orbit', component: MailPage, providers: [MailStore] }];
