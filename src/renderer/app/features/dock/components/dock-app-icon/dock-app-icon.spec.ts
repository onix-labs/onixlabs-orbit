import { type ComponentFixture, TestBed } from '@angular/core/testing';
import type { DockAppState } from '@shared/dock/dock-app-state';
import { DockUserAgent } from '@shared/dock/dock-user-agent';
import { isDockAppId } from '@shared/dock/is-dock-app-id';
import { DockIconSource } from '@shared/dock/dock-icon-source';
import { DockUnreadSource } from '@shared/dock/dock-unread-source';
import { describe, expect, it } from 'vitest';

import { queryByTestId } from '../../../../../../testing/query-by-test-id';
import { DockAppIcon } from './dock-app-icon';

function app(overrides: Partial<DockAppState>): DockAppState {
  const id: string = '00000000-0000-4000-8000-000000000001';
  if (!isDockAppId(id)) {
    throw new Error('Not an app id.');
  }
  return {
    id,
    name: 'WhatsApp',
    homeUrl: 'https://web.whatsapp.com/',
    iconUrl: undefined,
    iconSource: DockIconSource.AppIcon,
    isMuted: false,
    userAgent: DockUserAgent.Orbit,
    unreadSource: DockUnreadSource.Automatic,
    unreadCount: 0,
    hasUnread: false,
    url: 'https://web.whatsapp.com/',
    title: 'WhatsApp',
    isLoading: false,
    canGoBack: false,
    canGoForward: false,
    ...overrides,
  };
}

async function render(state: DockAppState): Promise<ComponentFixture<DockAppIcon>> {
  const fixture: ComponentFixture<DockAppIcon> = TestBed.createComponent(DockAppIcon);
  fixture.componentRef.setInput('app', state);
  await fixture.whenStable();
  return fixture;
}

describe('DockAppIcon', (): void => {
  it('shows the unread count, capped at 99+', async (): Promise<void> => {
    expect(queryByTestId(await render(app({ unreadCount: 3, hasUnread: true })), 'dock-unread')?.textContent).toBe('3');
    expect(queryByTestId(await render(app({ unreadCount: 250, hasUnread: true })), 'dock-unread')?.textContent).toBe(
      '99+',
    );
  });

  it('shows a dot when something is unread without a count', async (): Promise<void> => {
    const fixture: ComponentFixture<DockAppIcon> = await render(app({ hasUnread: true }));
    expect(queryByTestId(fixture, 'dock-unread')).toBeUndefined();
    expect(queryByTestId(fixture, 'dock-unread-dot')).toBeDefined();
  });

  it('leaves the count and the dot off when asked to', async (): Promise<void> => {
    const fixture: ComponentFixture<DockAppIcon> = TestBed.createComponent(DockAppIcon);
    fixture.componentRef.setInput('app', app({ unreadCount: 3, hasUnread: true }));
    fixture.componentRef.setInput('showsUnread', false);
    await fixture.whenStable();
    expect(queryByTestId(fixture, 'dock-unread')).toBeUndefined();
    expect(queryByTestId(fixture, 'dock-unread-dot')).toBeUndefined();
  });

  it('shows nothing when nothing is unread', async (): Promise<void> => {
    const fixture: ComponentFixture<DockAppIcon> = await render(app({}));
    expect(queryByTestId(fixture, 'dock-unread')).toBeUndefined();
    expect(queryByTestId(fixture, 'dock-unread-dot')).toBeUndefined();
  });
});
