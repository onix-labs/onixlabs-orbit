import type { Routes } from '@angular/router';

import { CalendarPage } from './pages/calendar-page/calendar-page';
import { CalendarSearch } from './services/calendar-search';
import { CalendarViewStore } from './services/calendar-view-store';

/**
 * The Calendar part's routes. The stores are provided here, so the view, date and search stay put
 * while the user visits other parts of the window.
 */
export const calendarRoutes: Routes = [
  { path: '', title: 'Calendar · Orbit', component: CalendarPage, providers: [CalendarViewStore, CalendarSearch] },
];
