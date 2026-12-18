import { type ComponentFixture, TestBed } from '@angular/core/testing';
import { DockAppCommand } from '@shared/dock/dock-app-command';
import type { DockAppState } from '@shared/dock/dock-app-state';
import { beforeEach, describe, expect, it } from 'vitest';

import { PreviewOrbitBridge } from '../../../../core/platform/preview-orbit-bridge';
import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { DockTitleTab } from './dock-title-tab';

describe('DockTitleTab', (): void => {
  let fixture: ComponentFixture<DockTitleTab>;
  let app: DockAppState;

  beforeEach(async (): Promise<void> => {
    app = await new PreviewOrbitBridge().dock.addApp({
      name: 'WhatsApp',
      homeUrl: 'https://web.whatsapp.com/',
      copyBrowserSignIn: false,
    });
    fixture = TestBed.createComponent(DockTitleTab);
    fixture.componentRef.setInput('app', app);
    await fixture.whenStable();
  });

  it('shows the app as a tab, with no way to close it', (): void => {
    expect(queryByTestId(fixture, 'dock-title-tab')?.textContent).toContain('WhatsApp');
    expect(queryByTestId(fixture, 'dock-title-tab')?.querySelector('[aria-label^="Close"]')).toBeNull();
  });

  it('never shows the app’s unread count, which the side strip does', async (): Promise<void> => {
    fixture.componentRef.setInput('app', { ...app, unreadCount: 250, hasUnread: true });
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'dock-unread')).toBeUndefined();
    expect(queryByTestId(fixture, 'dock-title-tab')?.textContent).not.toContain('99+');
    fixture.componentRef.setInput('app', { ...app, unreadCount: 0, hasUnread: true });
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'dock-unread-dot')).toBeUndefined();
  });

  it('carries the app’s commands where a close button would be', async (): Promise<void> => {
    fixture.componentRef.setInput('app', { ...app, canGoBack: true });
    await fixture.whenStable();
    const seen: Array<DockAppCommand> = [];
    let edits: number = 0;
    fixture.componentInstance.runCommand.subscribe((command: DockAppCommand): void => {
      seen.push(command);
    });
    fixture.componentInstance.edit.subscribe((): void => {
      edits++;
    });
    for (const id of ['dock-back', 'dock-forward', 'dock-reload', 'dock-home', 'dock-edit']) {
      queryByTestId(fixture, id)?.click();
    }
    // Forward is disabled: nothing to go forward to.
    expect(seen).toEqual([DockAppCommand.Back, DockAppCommand.Reload, DockAppCommand.Home]);
    expect(edits).toBe(1);
  });
});
