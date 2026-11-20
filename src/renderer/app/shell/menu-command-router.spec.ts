import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { MenuCommand } from '@shared/menus/menu-command';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitBridge } from '../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../core/platform/preview-orbit-bridge';
import { PlaceholderPage } from '../shared/ui/placeholder-page/placeholder-page';
import { MenuCommandRouter } from './menu-command-router';

// Navigation finishes after the current task.
async function settle(): Promise<void> {
  await new Promise<void>((resolve: () => void): void => {
    setTimeout(resolve, 0);
  });
}

describe('MenuCommandRouter', (): void => {
  let bridge: PreviewOrbitBridge;

  beforeEach((): void => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: 'calendar', component: PlaceholderPage },
          { path: 'mail', component: PlaceholderPage },
        ]),
        { provide: OrbitBridge, useValue: bridge },
      ],
    });
    TestBed.inject(MenuCommandRouter).start();
  });

  it('goes to the part a Go item names, and to mail with a new message', async (): Promise<void> => {
    const router: Router = TestBed.inject(Router);
    bridge.chooseMenuCommand(MenuCommand.GoCalendar);
    await settle();
    expect(router.url).toBe('/calendar');
    bridge.chooseMenuCommand(MenuCommand.NewMessage);
    await settle();
    expect(router.url).toBe('/mail?compose=new');
  });
});
