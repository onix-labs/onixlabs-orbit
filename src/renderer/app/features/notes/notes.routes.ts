import type { Routes } from '@angular/router';

import { NotesPage } from './pages/notes-page/notes-page';
import { AttachmentImages } from './services/attachment-images';
import { NotesStore } from './services/notes-store';

/**
 * The notes part's routes. The store and image cache are provided here, so they live for the
 * window rather than for one visit to the page.
 */
export const notesRoutes: Routes = [
  { path: '', title: 'Notes · Orbit', component: NotesPage, providers: [NotesStore, AttachmentImages] },
];
