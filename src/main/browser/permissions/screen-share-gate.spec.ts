import type { PermissionDecision } from '@shared/browser/permission-decision';
import { describe, expect, it } from 'vitest';

import { createSilentLogger } from '../../testing/create-silent-logger';
import { PermissionPrompter } from './permission-prompter';
import { ScreenShareGate } from './screen-share-gate';
import type { ScreenSource } from './screen-source';
import { ScreenSources } from './screen-sources';

class ListedSources extends ScreenSources {
  public sources: ReadonlyArray<ScreenSource> = [
    { id: 'screen:0:0', name: 'Entire screen' },
    { id: 'window:42:0', name: 'Notes' },
  ];

  public async list(): Promise<ReadonlyArray<ScreenSource>> {
    return Promise.resolve(this.sources);
  }
}

class ChoosingPrompter extends PermissionPrompter {
  public readonly asked: Array<string> = [];
  public choice: string | undefined = undefined;
  public confirms: boolean = false;

  public async ask(): Promise<PermissionDecision | undefined> {
    return Promise.reject(new Error('Screen sharing never asks for a site permission.'));
  }

  public async chooseScreen(
    contentsId: number,
    site: string,
    sources: ReadonlyArray<ScreenSource>,
  ): Promise<string | undefined> {
    this.asked.push(
      `choose ${String(contentsId)} ${site} ${sources.map((source: ScreenSource): string => source.id).join(',')}`,
    );
    return Promise.resolve(this.choice);
  }

  public async confirmScreenShare(contentsId: number, site: string): Promise<boolean> {
    this.asked.push(`confirm ${String(contentsId)} ${site}`);
    return Promise.resolve(this.confirms);
  }
}

interface Rig {
  readonly sources: ListedSources;
  readonly prompter: ChoosingPrompter;
  readonly gate: ScreenShareGate;
  readonly clock: { now: number };
}

function rig(hasSystemPicker: boolean): Rig {
  const sources: ListedSources = new ListedSources();
  const prompter: ChoosingPrompter = new ChoosingPrompter();
  const clock: { now: number } = { now: 1000 };
  const gate: ScreenShareGate = new ScreenShareGate(
    sources,
    prompter,
    hasSystemPicker,
    createSilentLogger(),
    (): number => clock.now,
  );
  return { sources, prompter, gate, clock };
}

const meet: { contentsId: number; origin: string } = { contentsId: 7, origin: 'https://meet.example' };

describe('ScreenShareGate', (): void => {
  it('asks which screen or window at the permission step, and shares that one', async (): Promise<void> => {
    const { prompter, gate }: Rig = rig(false);
    prompter.choice = 'window:42:0';
    await expect(gate.permit(meet)).resolves.toBe(true);
    await expect(gate.choose(meet)).resolves.toEqual({ id: 'window:42:0', name: 'Notes' });
    expect(prompter.asked).toEqual(['choose 7 meet.example screen:0:0,window:42:0']);
  });

  it('gives no permission, and shares nothing, when the user declines', async (): Promise<void> => {
    const { prompter, gate }: Rig = rig(false);
    await expect(gate.permit(meet)).resolves.toBe(false);
    await expect(gate.choose(meet)).resolves.toBeUndefined();
    expect(prompter.asked).toHaveLength(2);
  });

  it('asks again every time, remembering nothing', async (): Promise<void> => {
    const { prompter, gate }: Rig = rig(false);
    prompter.choice = 'screen:0:0';
    await gate.permit(meet);
    await gate.choose(meet);
    await gate.permit(meet);
    expect(prompter.asked).toHaveLength(2);
  });

  it('never hands an old choice to a later request', async (): Promise<void> => {
    const { prompter, gate, clock }: Rig = rig(false);
    prompter.choice = 'screen:0:0';
    await gate.permit(meet);
    clock.now += 60_000;
    prompter.choice = undefined;
    await expect(gate.choose(meet)).resolves.toBeUndefined();
  });

  it('never shares something that was not offered', async (): Promise<void> => {
    const { prompter, gate }: Rig = rig(false);
    prompter.choice = 'screen:9:0';
    await expect(gate.permit(meet)).resolves.toBe(false);
  });

  it('asks nothing when there is nothing to share, or no site to name', async (): Promise<void> => {
    const { sources, prompter, gate }: Rig = rig(false);
    await expect(gate.permit({ contentsId: 7, origin: 'null' })).resolves.toBe(false);
    sources.sources = [];
    await expect(gate.permit(meet)).resolves.toBe(false);
    expect(prompter.asked).toEqual([]);
  });

  it('only confirms the site where the system’s picker chooses the screen', async (): Promise<void> => {
    const { prompter, gate }: Rig = rig(true);
    await expect(gate.permit(meet)).resolves.toBe(false);
    prompter.confirms = true;
    await expect(gate.permit(meet)).resolves.toBe(true);
    expect(prompter.asked).toEqual(['confirm 7 meet.example', 'confirm 7 meet.example']);
  });
});
