import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { beforeEach, describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../testing/query-by-test-id';
import { OrbitBridge } from '../../core/platform/orbit-bridge';
import { PreviewOrbitBridge } from '../../core/platform/preview-orbit-bridge';
import { SidebarMenu } from './sidebar-menu';
import { SidebarMenuItem } from './sidebar-menu-item';

describe('SidebarMenu', (): void => {
  let bridge: PreviewOrbitBridge;
  let fixture: ComponentFixture<SidebarMenu>;

  beforeEach(async (): Promise<void> => {
    bridge = new PreviewOrbitBridge();
    TestBed.configureTestingModule({
      providers: [
        // Stand-ins for the pages the menu leads to.
        provideRouter([{ path: '**', children: [] }]),
        { provide: OrbitBridge, useValue: bridge },
      ],
    });
    fixture = TestBed.createComponent(SidebarMenu);
    await fixture.whenStable();
  });

  it('opens the settings when Settings is chosen', async (): Promise<void> => {
    bridge.menuChoice = SidebarMenuItem.Settings;
    const router: Router = TestBed.inject(Router);
    queryByTestId(fixture, 'sidebar-menu')?.click();
    await fixture.whenStable();
    await new Promise<void>((resolve: () => void): void => {
      setTimeout(resolve, 0);
    });
    expect(router.url).toBe('/settings');
  });

  it('does nothing when the menu is dismissed', async (): Promise<void> => {
    const router: Router = TestBed.inject(Router);
    queryByTestId(fixture, 'sidebar-menu')?.click();
    await fixture.whenStable();
    expect(router.url).toBe('/');
  });
});
