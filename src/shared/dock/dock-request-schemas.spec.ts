import { describe, expect, it } from 'vitest';

import { addDockAppRequestSchema } from './add-dock-app-request-schema';
import { dockIconOptionsSchema } from './dock-icon-options-schema';
import { DockIconSource } from './dock-icon-source';
import { dockIconUrlSchema } from './dock-icon-url-schema';
import { dockSuggestions } from './dock-suggestions';
import type { DockSuggestion } from './dock-suggestion';
import { isDockAppId } from './is-dock-app-id';
import { updateDockAppRequestSchema } from './update-dock-app-request-schema';

describe('the dock request checks', (): void => {
  it('accept a site docked by address', (): void => {
    expect(
      addDockAppRequestSchema.safeParse({
        name: 'WhatsApp',
        homeUrl: 'https://web.whatsapp.com/',
        copyBrowserSignIn: false,
      }).success,
    ).toBe(true);
  });

  it('refuse addresses that are not web pages, and empty names', (): void => {
    for (const homeUrl of ['file:///etc/passwd', 'javascript:alert(1)', 'not a url']) {
      expect(addDockAppRequestSchema.safeParse({ name: 'X', homeUrl, copyBrowserSignIn: false }).success).toBe(false);
    }
    expect(
      addDockAppRequestSchema.safeParse({ name: '  ', homeUrl: 'https://example.com/', copyBrowserSignIn: false })
        .success,
    ).toBe(false);
  });

  it('accept base64 images and https icons, and nothing else', (): void => {
    expect(dockIconUrlSchema.safeParse('data:image/png;base64,AQID').success).toBe(true);
    expect(dockIconUrlSchema.safeParse('https://example.com/favicon.ico').success).toBe(true);
    expect(dockIconUrlSchema.safeParse('data:text/html;base64,AQID').success).toBe(false);
    expect(dockIconUrlSchema.safeParse('http://example.com/favicon.ico').success).toBe(false);
  });

  it('refuse unknown fields and ids that are not docked app ids', (): void => {
    expect(updateDockAppRequestSchema.safeParse({ appId: 'tab-1', name: 'X' }).success).toBe(false);
    expect(
      updateDockAppRequestSchema.safeParse({
        appId: '00000000-0000-4000-8000-000000000001',
        partition: 'persist:browser',
      }).success,
    ).toBe(false);
    expect(isDockAppId('00000000-0000-4000-8000-000000000001')).toBe(true);
  });

  it('take a chosen picture only with the chosen source, and that source only with a picture', (): void => {
    const appId: string = '00000000-0000-4000-8000-000000000001';
    const picture: string = 'data:image/png;base64,AQID';
    expect(updateDockAppRequestSchema.safeParse({ appId, iconSource: DockIconSource.Favicon }).success).toBe(true);
    expect(updateDockAppRequestSchema.safeParse({ appId, iconSource: DockIconSource.AppIcon }).success).toBe(true);
    expect(
      updateDockAppRequestSchema.safeParse({ appId, iconSource: DockIconSource.Chosen, chosenIconUrl: picture })
        .success,
    ).toBe(true);
    expect(updateDockAppRequestSchema.safeParse({ appId, iconSource: DockIconSource.Chosen }).success).toBe(false);
    expect(updateDockAppRequestSchema.safeParse({ appId, chosenIconUrl: picture }).success).toBe(false);
    expect(
      updateDockAppRequestSchema.safeParse({ appId, iconSource: DockIconSource.Favicon, chosenIconUrl: picture })
        .success,
    ).toBe(false);
    expect(updateDockAppRequestSchema.safeParse({ appId, iconSource: 'other' }).success).toBe(false);
    expect(updateDockAppRequestSchema.safeParse({ appId, useSiteIcon: true }).success).toBe(false);
  });

  it('answer the icon options with pictures only', (): void => {
    expect(dockIconOptionsSchema.safeParse({}).success).toBe(true);
    expect(
      dockIconOptionsSchema.safeParse({ appIcon: 'data:image/png;base64,AQID', favicon: 'data:image/png;base64,AQID' })
        .success,
    ).toBe(true);
    expect(dockIconOptionsSchema.safeParse({ appIcon: 'https://example.com/icon.png' }).success).toBe(false);
    expect(dockIconOptionsSchema.safeParse({ favicon: 'data:text/html;base64,AQID' }).success).toBe(false);
  });

  it('offer every suggested site at a valid address', (): void => {
    expect(dockSuggestions.map((suggestion: DockSuggestion): string => suggestion.name)).toEqual([
      'WhatsApp',
      'Notion',
      'Outlook',
      'Gmail',
      'Slack',
      'Teams',
      'Discord',
      'Messenger',
      'Telegram',
      'Spotify',
    ]);
    for (const suggestion of dockSuggestions) {
      expect(
        addDockAppRequestSchema.safeParse({
          name: suggestion.name,
          homeUrl: suggestion.homeUrl,
          copyBrowserSignIn: false,
        }).success,
      ).toBe(true);
    }
  });
});
