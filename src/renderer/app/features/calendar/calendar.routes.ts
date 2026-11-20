import type { Routes } from '@angular/router';

import { CalendarPage } from './pages/calendar-page/calendar-page';
import { CalendarViewStore } from './services/calendar-view-store';

/**
 * The Calendar part's routes. The store is provided here, so the view and date stay put while the
 * user visits other parts of the window.
 */
export const calendarRoutes: Routes = [
  { path: '', title: 'Calendar · Orbit', component: CalendarPage, providers: [CalendarViewStore] },
];
