import { describe, expect, it } from 'vitest';

import { AppLinkKind } from './app-link-kind';
import { classifyAppLink } from './classify-app-link';

describe('classifyAppLink', (): void => {
  it('makes a mailto link a new message', (): void => {
    expect(classifyAppLink('mailto:ada@example.com?subject=Hi')).toBe(AppLinkKind.Mail);
    expect(classifyAppLink('MAILTO:ada@example.com')).toBe(AppLinkKind.Mail);
  });

  it('offers other apps’ links to their apps', (): void => {
    for (const url of ['zoommtg://zoom.us/join?confno=1', 'slack://open', 'tel:+441234567890', 'msteams:/l/meetup']) {
      expect(classifyAppLink(url)).toBe(AppLinkKind.App);
    }
  });

  it('refuses local files, scripts and the browser’s own pages', (): void => {
    for (const url of [
      'file:///etc/passwd',
      'javascript:alert(1)',
      'JavaScript:alert(1)',
      'data:text/html,<script>alert(1)</script>',
      'blob:https://example.com/1',
      'about:blank',
      'chrome://settings',
      'devtools://devtools',
      'orbit://new-tab',
      'view-source:file:///etc/passwd',
    ]) {
      expect(classifyAppLink(url)).toBe(AppLinkKind.Refuse);
    }
  });

  it('refuses network shares, remote logins and installers', (): void => {
    for (const url of ['smb://evil.example/share', 'afp://evil.example', 'ssh://evil.example', 'itms-services://?x']) {
      expect(classifyAppLink(url)).toBe(AppLinkKind.Refuse);
    }
  });

  it('refuses web addresses, which are the tab’s own, and what is not a link', (): void => {
    expect(classifyAppLink('https://example.com/')).toBe(AppLinkKind.Refuse);
    expect(classifyAppLink('not a link')).toBe(AppLinkKind.Refuse);
    expect(classifyAppLink('')).toBe(AppLinkKind.Refuse);
    expect(classifyAppLink(`zoommtg://${'a'.repeat(5000)}`)).toBe(AppLinkKind.Refuse);
  });
});
