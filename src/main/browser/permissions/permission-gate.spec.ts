import { PermissionDecision } from '@shared/browser/permission-decision';
import { SitePermission } from '@shared/browser/site-permission';
import { beforeEach, describe, expect, it } from 'vitest';

import { MemorySitePermissionAnswers } from './memory-site-permission-answers';
import type { PermissionAsk } from './permission-ask';
import { PermissionGate } from './permission-gate';
import { PermissionPrompter } from './permission-prompter';

class ScriptedPrompter extends PermissionPrompter {
  public readonly asked: Array<string> = [];
  public answer: PermissionDecision | undefined = PermissionDecision.Allow;
  private release: (() => void) | undefined = undefined;
  public isHeld: boolean = false;

  public async ask(
    _contentsId: number,
    origin: string,
    permissions: ReadonlyArray<SitePermission>,
  ): Promise<PermissionDecision | undefined> {
    this.asked.push(`${origin} ${permissions.join(',')}`);
    if (this.isHeld) {
      await new Promise<void>((resolve: () => void): void => {
        this.release = resolve;
      });
    }
    return this.answer;
  }

  public answerNow(): void {
    this.release?.();
  }

  public async chooseScreen(): Promise<string | undefined> {
    return Promise.resolve(undefined);
  }

  public async confirmScreenShare(): Promise<boolean> {
    return Promise.resolve(false);
  }
}

describe('PermissionGate', (): void => {
  let answers: MemorySitePermissionAnswers;
  let prompter: ScriptedPrompter;
  let gate: PermissionGate;

  beforeEach((): void => {
    answers = new MemorySitePermissionAnswers();
    prompter = new ScriptedPrompter();
    gate = new PermissionGate(answers, prompter);
  });

  it('asks every time about what it was told never to remember, as a private window’s location', async (): Promise<void> => {
    const forgetful: PermissionGate = new PermissionGate(
      answers,
      prompter,
      new Set<SitePermission>([SitePermission.Location]),
    );
    const ask: PermissionAsk = {
      contentsId: 1,
      url: 'https://maps.example/',
      permission: 'geolocation',
      mediaTypes: [],
    };
    expect(await forgetful.request(ask)).toBe(true);
    expect(await forgetful.request(ask)).toBe(true);
    expect(prompter.asked).toHaveLength(2);
    expect(forgetful.check('https://maps.example/', 'geolocation', undefined)).toBe(false);
  });

  it('asks once per site and remembers the answer', async (): Promise<void> => {
    const ask: PermissionAsk = {
      contentsId: 1,
      url: 'https://meet.example/room',
      permission: 'media',
      mediaTypes: ['video', 'audio'],
    };
    await expect(gate.request(ask)).resolves.toBe(true);
    await expect(gate.request(ask)).resolves.toBe(true);
    expect(prompter.asked).toEqual(['https://meet.example camera,microphone']);
    expect(gate.check('https://meet.example/other', 'media', 'video')).toBe(true);
  });

  it('asks before a site shows notifications, and remembers a refusal', async (): Promise<void> => {
    prompter.answer = PermissionDecision.Block;
    const ask: PermissionAsk = {
      contentsId: 1,
      url: 'https://news.example/',
      permission: 'notifications',
      mediaTypes: [],
    };
    await expect(gate.request(ask)).resolves.toBe(false);
    await expect(gate.request(ask)).resolves.toBe(false);
    expect(prompter.asked).toHaveLength(1);
    expect(answers.decisionFor('https://news.example', SitePermission.Notifications)).toBe(PermissionDecision.Block);
  });

  it('refuses this time, and asks again next time, when the prompt is dismissed', async (): Promise<void> => {
    prompter.answer = undefined;
    const ask: PermissionAsk = {
      contentsId: 1,
      url: 'https://maps.example/',
      permission: 'geolocation',
      mediaTypes: [],
    };
    await expect(gate.request(ask)).resolves.toBe(false);
    await expect(gate.request(ask)).resolves.toBe(false);
    expect(prompter.asked).toHaveLength(2);
  });

  it('shares one prompt between two requests at once', async (): Promise<void> => {
    prompter.isHeld = true;
    const ask: PermissionAsk = {
      contentsId: 1,
      url: 'https://maps.example/',
      permission: 'geolocation',
      mediaTypes: [],
    };
    const first: Promise<boolean> = gate.request(ask);
    const second: Promise<boolean> = gate.request(ask);
    await Promise.resolve();
    prompter.answerNow();
    await expect(Promise.all([first, second])).resolves.toEqual([true, true]);
    expect(prompter.asked).toHaveLength(1);
  });

  it('answers at once what needs no asking', async (): Promise<void> => {
    await expect(
      gate.request({ contentsId: 1, url: 'https://a.example/', permission: 'fullscreen', mediaTypes: [] }),
    ).resolves.toBe(true);
    await expect(
      gate.request({ contentsId: 1, url: 'https://a.example/', permission: 'usb', mediaTypes: [] }),
    ).resolves.toBe(false);
    expect(prompter.asked).toEqual([]);
  });

  it('reads an undecided permission as refused', (): void => {
    expect(gate.check('https://a.example/', 'notifications', undefined)).toBe(false);
  });
});
