import {
  type ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
  provideZonelessChangeDetection,
} from '@angular/core';
import { DOCUMENT } from '@angular/common';
import { provideRouter, withComponentInputBinding, withViewTransitions } from '@angular/router';

import { appRoutes } from './app.routes';
import { createOrbitBridge } from './core/platform/create-orbit-bridge';
import { OrbitBridge } from './core/platform/orbit-bridge';
import { PrivateWindow } from './core/platform/private-window';
import { SettingsState } from './core/settings/settings-state';

/**
 * The window's providers.
 */
export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideZonelessChangeDetection(),
    provideRouter(appRoutes, withComponentInputBinding(), withViewTransitions()),
    {
      provide: OrbitBridge,
      useFactory: (): OrbitBridge => {
        const window: Window | null = inject(DOCUMENT).defaultView;
        if (window === null) {
          throw new Error('Orbit needs a window.');
        }
        return createOrbitBridge(window);
      },
    },
    provideAppInitializer(async (): Promise<void> => inject(SettingsState).start()),
    // Read before the first navigation, while the window's address still says whether it is private.
    provideAppInitializer((): void => {
      inject(PrivateWindow);
    }),
  ],
};
