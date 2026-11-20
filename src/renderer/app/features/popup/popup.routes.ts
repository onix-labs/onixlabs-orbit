import { DOCUMENT } from '@angular/common';
import { inject } from '@angular/core';
import type { Routes } from '@angular/router';

import { PopupPage } from './pages/popup-page/popup-page';
import { createPopupBridge } from './services/create-popup-bridge';
import { PopupBridge } from './services/popup-bridge';
import { PopupSession } from './services/popup-session';

/**
 * The page a pop-up window loads. Pop-up windows have their own preload, which exposes only the
 * pop-up API; this route never touches `window.orbit`.
 */
export const popupRoutes: Routes = [
  {
    path: '',
    title: 'Orbit',
    component: PopupPage,
    providers: [
      {
        provide: PopupBridge,
        useFactory: (): PopupBridge => {
          const window: Window | null = inject(DOCUMENT).defaultView;
          if (window === null) {
            throw new Error('A pop-up needs a window.');
          }
          return createPopupBridge(window);
        },
      },
      PopupSession,
    ],
  },
];
