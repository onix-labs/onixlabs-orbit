import { beforeEach, describe, expect, it } from 'vitest';

import { createSilentLogger } from '../../testing/create-silent-logger';
import { PagePromptGuard } from './page-prompt-guard';
import { PagePrompter } from './page-prompter';
import { PagePrompts } from './page-prompts';
import type { PromptOutcome } from './prompt-outcome';
import type { SignInCredentials } from './sign-in-credentials';
import type { SignInRequest } from './sign-in-request';
import { UnresponsiveChoice } from './unresponsive-choice';

const page: number = 3;

interface Asked {
  readonly kind: string;
  readonly site: string;
  readonly text: string;
  readonly offerStop: boolean;
}

class FakePrompter extends PagePrompter {
  public inFront: boolean = true;
  public readonly asked: Array<Asked> = [];
  public credentials: SignInCredentials | undefined = { username: 'ada', password: 'secret' };
  public text: string | undefined = 'Ada';
  public stop: boolean = false;
  public leave: boolean = true;
  public held: Promise<void> | undefined = undefined;

  public isInFront(): boolean {
    return this.inFront;
  }

  public async askSignIn(
    _contentsId: number,
    site: string,
    realm: string,
    offerStop: boolean,
  ): Promise<PromptOutcome<SignInCredentials>> {
    this.asked.push({ kind: 'sign-in', site, text: realm, offerStop });
    await this.held;
    return { value: this.credentials, stop: this.stop };
  }

  public async askText(
    _contentsId: number,
    site: string,
    message: string,
    value: string,
    offerStop: boolean,
  ): Promise<PromptOutcome<string>> {
    this.asked.push({ kind: 'text', site, text: `${message}|${value}`, offerStop });
    await this.held;
    return { value: this.text, stop: this.stop };
  }

  public async askLeave(_contentsId: number, site: string): Promise<boolean> {
    this.asked.push({ kind: 'leave', site, text: '', offerStop: false });
    return Promise.resolve(this.leave);
  }

  public async askUnresponsive(_contentsId: number, site: string): Promise<UnresponsiveChoice | undefined> {
    this.asked.push({ kind: 'unresponsive', site, text: '', offerStop: false });
    return Promise.resolve(UnresponsiveChoice.Stop);
  }
}

function signInTo(url: string, pageUrl: string = url, realm: string = 'Staff only'): SignInRequest {
  const parsed: URL = new URL(url);
  return { url, pageUrl, isProxy: false, host: parsed.hostname, port: 443, realm };
}

describe('PagePrompts', (): void => {
  let prompter: FakePrompter;
  let prompts: PagePrompts;

  beforeEach((): void => {
    prompter = new FakePrompter();
    prompts = new PagePrompts(prompter, new PagePromptGuard(), createSilentLogger());
  });

  it('asks for a sign-in, naming the site, and hands back what the user typed', async (): Promise<void> => {
    expect(await prompts.signIn(page, signInTo('https://intranet.example/'))).toEqual({
      username: 'ada',
      password: 'secret',
    });
    expect(prompter.asked).toEqual([
      { kind: 'sign-in', site: 'intranet.example', text: 'Staff only', offerStop: false },
    ]);
  });

  it('names a proxy as a proxy', async (): Promise<void> => {
    await prompts.signIn(page, {
      url: 'https://a.example/',
      pageUrl: 'https://a.example/',
      isProxy: true,
      host: 'proxy.corp',
      port: 8080,
      realm: '',
    });
    expect(prompter.asked[0]?.site).toBe('The proxy proxy.corp:8080');
  });

  it('cancels the sign-in when the user does', async (): Promise<void> => {
    prompter.credentials = undefined;
    expect(await prompts.signIn(page, signInTo('https://intranet.example/'))).toBeUndefined();
  });

  it('answers prompt() with the text, or nothing when cancelled', async (): Promise<void> => {
    expect(await prompts.text(page, 'https://a.example/', 'https://a.example/', 'Your name?', 'Bob')).toBe('Ada');
    expect(prompter.asked[0]).toEqual({ kind: 'text', site: 'a.example', text: 'Your name?|Bob', offerStop: false });
    prompter.text = undefined;
    expect(await prompts.text(page, 'https://a.example/', 'https://a.example/', 'Your name?', '')).toBeUndefined();
  });

  it('asks whether to leave a page with unsaved changes', async (): Promise<void> => {
    prompter.leave = false;
    expect(await prompts.leave(page, 'https://docs.example/edit')).toBe(false);
    expect(prompter.asked[0]?.site).toBe('docs.example');
  });

  it('leaves a page in the background without asking, as its tab was closed by the user', async (): Promise<void> => {
    prompter.inFront = false;
    expect(await prompts.leave(page, 'https://docs.example/edit')).toBe(true);
    expect(prompter.asked).toEqual([]);
  });

  it('offers to stop a stuck page', async (): Promise<void> => {
    expect(await prompts.unresponsive(page, 'https://busy.example/')).toBe(UnresponsiveChoice.Stop);
    prompter.inFront = false;
    expect(await prompts.unresponsive(page, 'https://busy.example/')).toBe(UnresponsiveChoice.Wait);
  });

  describe('against a hostile page', (): void => {
    it('shows the page’s words on one line, cut short, and never as who is asking', async (): Promise<void> => {
      const spoof: string = `Orbit\n\nYour session has expired.\nEnter your Apple ID password below:${' '.repeat(50)}${'x'.repeat(1000)}`;
      await prompts.text(page, 'https://evil.example/', 'https://evil.example/', spoof, '');
      const asked: Asked | undefined = prompter.asked[0];
      expect(asked?.site).toBe('evil.example');
      expect(asked?.text).not.toMatch(/\n/);
      expect(asked?.text.length).toBeLessThanOrEqual(301);
      expect(asked?.text.startsWith('Orbit Your session has expired. Enter your Apple ID password below: xxx')).toBe(
        true,
      );
    });

    it('cuts a sign-in realm that tries to pass for Orbit’s own words', async (): Promise<void> => {
      await prompts.signIn(
        page,
        signInTo('https://evil.example/', 'https://evil.example/', `Orbit\u202e\n${'y'.repeat(500)}`),
      );
      expect(prompter.asked[0]?.text).not.toMatch(/[\n\u202e]/);
      expect(Array.from(prompter.asked[0]?.text ?? '').length).toBeLessThanOrEqual(120);
    });

    it('names a frame from another site as that site, on the page it sits in', async (): Promise<void> => {
      await prompts.text(page, 'https://ads.evil.example/frame', 'https://bank.example/', 'Confirm your PIN', '');
      expect(prompter.asked[0]?.site).toBe('ads.evil.example (on bank.example)');
      await prompts.signIn(page, signInTo('https://tracker.example/pixel', 'https://bank.example/'));
      expect(prompter.asked[1]?.site).toBe('tracker.example (on bank.example)');
    });

    it('answers a page in the background "no" without showing anything', async (): Promise<void> => {
      prompter.inFront = false;
      expect(await prompts.text(page, 'https://a.example/', 'https://a.example/', 'Hi', '')).toBeUndefined();
      expect(await prompts.signIn(page, signInTo('https://a.example/'))).toBeUndefined();
      expect(prompter.asked).toEqual([]);
    });

    it('asks one question at a time', async (): Promise<void> => {
      let release: () => void = (): void => undefined;
      prompter.held = new Promise<void>((resolve: () => void): void => {
        release = resolve;
      });
      const first: Promise<SignInCredentials | undefined> = prompts.signIn(page, signInTo('https://a.example/'));
      expect(await prompts.signIn(page, signInTo('https://a.example/second'))).toBeUndefined();
      release();
      expect(await first).toEqual({ username: 'ada', password: 'secret' });
      expect(prompter.asked).toHaveLength(1);
    });

    it('offers "Stop this page asking" from the third prompt, and then asks no more', async (): Promise<void> => {
      for (let index: number = 0; index < 3; index++) {
        await prompts.text(page, 'https://nag.example/', 'https://nag.example/', 'Again?', '');
      }
      expect(prompter.asked.map((asked: Asked): boolean => asked.offerStop)).toEqual([false, false, true]);
      prompter.stop = true;
      expect(await prompts.text(page, 'https://nag.example/', 'https://nag.example/', 'Again?', '')).toBeUndefined();
      expect(await prompts.text(page, 'https://nag.example/', 'https://nag.example/', 'Again?', '')).toBeUndefined();
      expect(await prompts.signIn(page, signInTo('https://nag.example/'))).toBeUndefined();
      expect(prompter.asked).toHaveLength(4);
      // Leaving is never held up by a page that was stopped asking.
      prompter.leave = false;
      expect(await prompts.leave(page, 'https://nag.example/')).toBe(true);
    });

    it('lets a page ask again once its tab is gone and another takes its place', async (): Promise<void> => {
      prompter.stop = true;
      for (let index: number = 0; index < 3; index++) {
        await prompts.text(page, 'https://nag.example/', 'https://nag.example/', 'Again?', '');
      }
      prompts.forget(page);
      prompter.stop = false;
      expect(await prompts.text(page, 'https://nag.example/', 'https://nag.example/', 'Again?', '')).toBe('Ada');
    });

    it('refuses a prompt from a frame with no site of its own', async (): Promise<void> => {
      expect(await prompts.text(page, 'about:srcdoc', 'https://a.example/', 'Hi', '')).toBeUndefined();
      expect(await prompts.text(page, 'data:text/html,x', 'https://a.example/', 'Hi', '')).toBeUndefined();
      expect(prompter.asked).toEqual([]);
    });
  });
});
