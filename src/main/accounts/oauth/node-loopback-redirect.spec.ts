import { describe, expect, it } from 'vitest';

import { LoopbackHost } from './loopback-host';
import { NodeLoopbackRedirect } from './node-loopback-redirect';
import { SignInCancelledError } from './sign-in-cancelled-error';

describe('NodeLoopbackRedirect', (): void => {
  it('receives the browser on a random loopback port, once', async (): Promise<void> => {
    const redirect: NodeLoopbackRedirect = new NodeLoopbackRedirect(LoopbackHost.Ipv4);
    await redirect.listen();
    try {
      expect(redirect.redirectUri).toMatch(/^http:\/\/127\.0\.0\.1:\d+$/);
      const waiting: Promise<URLSearchParams> = redirect.waitForCallback(new AbortController().signal);
      const icon: Response = await fetch(`${redirect.redirectUri}/favicon.ico`);
      expect(icon.status).toBe(404);
      const page: Response = await fetch(`${redirect.redirectUri}/?code=abc&state=xyz`);
      expect(page.status).toBe(200);
      expect(page.headers.get('content-security-policy')).toContain("default-src 'none'");
      expect((await waiting).get('code')).toBe('abc');
      const again: Response = await fetch(`${redirect.redirectUri}/?code=other&state=xyz`);
      expect(again.status).toBe(404);
    } finally {
      await redirect.close();
    }
  });

  it('stops waiting when cancelled', async (): Promise<void> => {
    const redirect: NodeLoopbackRedirect = new NodeLoopbackRedirect(LoopbackHost.Localhost);
    await redirect.listen();
    const controller: AbortController = new AbortController();
    const waiting: Promise<URLSearchParams> = redirect.waitForCallback(controller.signal);
    controller.abort();
    await expect(waiting).rejects.toBeInstanceOf(SignInCancelledError);
    await redirect.close();
  });
});
