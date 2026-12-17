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
          { path: 'notes', component: PlaceholderPage },
          { path: 'browser', component: PlaceholderPage },
          { path: 'assistant/usage', component: PlaceholderPage },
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

  it('goes to the assistant’s usage page when a paused-agents notice is clicked', async (): Promise<void> => {
    const router: Router = TestBed.inject(Router);
    bridge.chooseMenuCommand(MenuCommand.ShowBackgroundBudget);
    await settle();
    expect(router.url).toBe('/assistant/usage');
  });

  it('makes New something new in the part showing, and a new window in the browser', async (): Promise<void> => {
    const router: Router = TestBed.inject(Router);
    await router.navigateByUrl('/notes');
    bridge.chooseMenuCommand(MenuCommand.NewItem);
    await settle();
    expect(router.url).toBe('/notes?new=1');
    await router.navigateByUrl('/browser');
    bridge.chooseMenuCommand(MenuCommand.NewItem);
    await settle();
    expect(router.url).toBe('/browser');
    expect(bridge.browser.opened).toEqual([{ isPrivate: false }]);
  });

  it('opens the quick-add window for Quick Add To-do, staying where it is', async (): Promise<void> => {
    const router: Router = TestBed.inject(Router);
    await router.navigateByUrl('/notes');
    bridge.chooseMenuCommand(MenuCommand.QuickAddTodo);
    await settle();
    expect(router.url).toBe('/notes');
    expect(bridge.todos.quickAddShown).toEqual([true]);
  });

  it('shows and hides the assistant panel, staying where it is', async (): Promise<void> => {
    const router: Router = TestBed.inject(Router);
    await router.navigateByUrl('/mail');
    bridge.chooseMenuCommand(MenuCommand.ToggleAssistantPanel);
    await settle();
    expect(router.url).toBe('/mail');
    await expect(bridge.settings.get()).resolves.toMatchObject({ isAssistantPanelShown: true });
    bridge.chooseMenuCommand(MenuCommand.ToggleAssistantPanel);
    await settle();
    await expect(bridge.settings.get()).resolves.toMatchObject({ isAssistantPanelShown: false });
  });
});
