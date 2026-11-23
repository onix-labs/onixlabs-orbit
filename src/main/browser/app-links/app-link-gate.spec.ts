import { beforeEach, describe, expect, it } from 'vitest';

import { createSilentLogger } from '../../testing/create-silent-logger';
import { AppLauncher } from './app-launcher';
import type { AppLinkAnswer } from './app-link-answer';
import { AppLinkGate } from './app-link-gate';
import { AppLinkPrompter } from './app-link-prompter';
import { MemoryAppLinkAnswers } from './memory-app-link-answers';
import { UserActivations } from './user-activations';

const page: number = 7;
const site: string = 'https://meet.example';

class FakeLauncher extends AppLauncher {
  public readonly opened: Array<string> = [];

  public appNameFor(url: string): string | undefined {
    return url.startsWith('zoommtg:') ? 'zoom.us' : url.startsWith('tel:') ? 'FaceTime' : undefined;
  }

  public async open(url: string): Promise<void> {
    this.opened.push(url);
    await Promise.resolve();
  }
}

class FakePrompter extends AppLinkPrompter {
  public inFront: boolean = true;
  public answer: AppLinkAnswer | undefined = { open: true, always: false };
  public readonly asked: Array<{ site: string; appName: string; url: string }> = [];
  public readonly composed: Array<string> = [];
  public held: Promise<void> | undefined = undefined;

  public isInFront(): boolean {
    return this.inFront;
  }

  public async ask(
    _contentsId: number,
    site: string,
    appName: string,
    url: string,
  ): Promise<AppLinkAnswer | undefined> {
    this.asked.push({ site, appName, url });
    await this.held;
    return this.answer;
  }

  public compose(_contentsId: number, mailto: string): void {
    this.composed.push(mailto);
  }
}

describe('AppLinkGate', (): void => {
  let time: number;
  let activations: UserActivations;
  let answers: MemoryAppLinkAnswers;
  let prompter: FakePrompter;
  let launcher: FakeLauncher;
  let gate: AppLinkGate;

  beforeEach((): void => {
    time = 1000;
    activations = new UserActivations((): number => time);
    answers = new MemoryAppLinkAnswers();
    prompter = new FakePrompter();
    launcher = new FakeLauncher();
    gate = new AppLinkGate(activations, answers, prompter, launcher, createSilentLogger());
  });

  it('starts a new message from a mailto link the user clicked', async (): Promise<void> => {
    activations.record(page);
    await gate.handle({ contentsId: page, frameUrl: `${site}/contact`, url: 'mailto:ada@example.com?subject=Hi' });

    expect(prompter.composed).toEqual(['mailto:ada@example.com?subject=Hi']);
    expect(launcher.opened).toEqual([]);
  });

  it('never lets a page add a blind copy, and refuses an email link it can’t read', async (): Promise<void> => {
    activations.record(page);
    const url: string = 'mailto:ada@example.com?%62cc=spy@evil.example&subject=Hi&attach=/etc/passwd';
    await gate.handle({ contentsId: page, frameUrl: site, url });
    expect(prompter.composed).toEqual(['mailto:ada@example.com?subject=Hi']);

    activations.record(page);
    await gate.handle({ contentsId: page, frameUrl: site, url: 'mailto:ada@example.com?subject=%' });
    expect(prompter.composed).toHaveLength(1);
  });

  it('asks once, naming the site and the app, then opens the link in the app', async (): Promise<void> => {
    activations.record(page);
    await gate.handle({ contentsId: page, frameUrl: `${site}/j/1`, url: 'zoommtg://zoom.us/join?confno=1' });

    expect(prompter.asked).toEqual([
      { site: 'meet.example', appName: 'zoom.us', url: 'zoommtg://zoom.us/join?confno=1' },
    ]);
    expect(launcher.opened).toEqual(['zoommtg://zoom.us/join?confno=1']);
  });

  it('opens nothing when the user says no or dismisses the prompt', async (): Promise<void> => {
    prompter.answer = { open: false, always: false };
    activations.record(page);
    await gate.handle({ contentsId: page, frameUrl: site, url: 'zoommtg://zoom.us/join' });
    prompter.answer = undefined;
    activations.record(page);
    await gate.handle({ contentsId: page, frameUrl: site, url: 'zoommtg://zoom.us/join' });

    expect(launcher.opened).toEqual([]);
  });

  it('remembers "always" for that site and that app only', async (): Promise<void> => {
    prompter.answer = { open: true, always: true };
    activations.record(page);
    await gate.handle({ contentsId: page, frameUrl: site, url: 'zoommtg://zoom.us/join' });
    activations.record(page);
    await gate.handle({ contentsId: page, frameUrl: site, url: 'zoommtg://zoom.us/join?again' });
    activations.record(page);
    await gate.handle({ contentsId: page, frameUrl: site, url: 'tel:+441234' });
    activations.record(page);
    await gate.handle({ contentsId: page, frameUrl: 'https://other.example/', url: 'zoommtg://zoom.us/join' });

    expect(
      prompter.asked.map((ask: { site: string; appName: string }): string => `${ask.site} ${ask.appName}`),
    ).toEqual(['meet.example zoom.us', 'meet.example FaceTime', 'other.example zoom.us']);
    expect(launcher.opened).toHaveLength(4);
  });

  describe('against a hostile page', (): void => {
    it('opens nothing for a link the user did not click', async (): Promise<void> => {
      await gate.handle({ contentsId: page, frameUrl: site, url: 'zoommtg://zoom.us/join' });
      await gate.handle({ contentsId: page, frameUrl: site, url: 'mailto:ada@example.com' });

      expect(prompter.asked).toEqual([]);
      expect(prompter.composed).toEqual([]);
      expect(launcher.opened).toEqual([]);
    });

    it('opens nothing for a click long gone', async (): Promise<void> => {
      activations.record(page);
      time += 6000;
      await gate.handle({ contentsId: page, frameUrl: site, url: 'mailto:ada@example.com' });

      expect(prompter.composed).toEqual([]);
    });

    it('lets one click open one link, however many the page fires', async (): Promise<void> => {
      answers = new MemoryAppLinkAnswers();
      await answers.allow(site, 'zoommtg:');
      gate = new AppLinkGate(activations, answers, prompter, launcher, createSilentLogger());
      activations.record(page);
      for (let index: number = 0; index < 50; index++) {
        await gate.handle({ contentsId: page, frameUrl: site, url: 'zoommtg://zoom.us/join' });
        await gate.handle({ contentsId: page, frameUrl: site, url: 'mailto:spam@example.com' });
      }

      expect(launcher.opened).toEqual(['zoommtg://zoom.us/join']);
      expect(prompter.composed).toEqual([]);
    });

    it('asks one question at a time', async (): Promise<void> => {
      let release: () => void = (): void => undefined;
      prompter.held = new Promise<void>((resolve: () => void): void => {
        release = resolve;
      });
      activations.record(page);
      const first: Promise<void> = gate.handle({ contentsId: page, frameUrl: site, url: 'zoommtg://zoom.us/1' });
      activations.record(page);
      await gate.handle({ contentsId: page, frameUrl: site, url: 'zoommtg://zoom.us/2' });
      release();
      await first;

      expect(prompter.asked).toHaveLength(1);
      expect(launcher.opened).toEqual(['zoommtg://zoom.us/1']);
    });

    it('opens nothing from a page in the background', async (): Promise<void> => {
      prompter.inFront = false;
      activations.record(page);
      await gate.handle({ contentsId: page, frameUrl: site, url: 'mailto:ada@example.com' });

      expect(prompter.composed).toEqual([]);
    });

    it('never opens files, scripts, the browser’s own pages or shares, even after a click', async (): Promise<void> => {
      for (const url of [
        'file:///etc/passwd',
        'javascript:alert(1)',
        'data:text/html,hi',
        'chrome://settings',
        'smb://evil.example/share',
      ]) {
        activations.record(page);
        await gate.handle({ contentsId: page, frameUrl: site, url });
      }

      expect(prompter.asked).toEqual([]);
      expect(launcher.opened).toEqual([]);
    });

    it('asks nothing for a link no app takes', async (): Promise<void> => {
      activations.record(page);
      await gate.handle({ contentsId: page, frameUrl: site, url: 'made-up-scheme://x' });

      expect(prompter.asked).toEqual([]);
    });

    it('names the frame’s own site, not the page’s, for a link from another site’s frame', async (): Promise<void> => {
      activations.record(page);
      await gate.handle({ contentsId: page, frameUrl: 'https://ads.evil.example/frame', url: 'zoommtg://zoom.us/j' });

      expect(prompter.asked[0]?.site).toBe('ads.evil.example');
    });

    it('refuses a link from a frame with no site of its own', async (): Promise<void> => {
      activations.record(page);
      await gate.handle({ contentsId: page, frameUrl: 'about:srcdoc', url: 'zoommtg://zoom.us/j' });
      activations.record(page);
      await gate.handle({ contentsId: page, frameUrl: 'data:text/html,x', url: 'mailto:a@example.com' });

      expect(prompter.asked).toEqual([]);
      expect(prompter.composed).toEqual([]);
    });
  });
});
