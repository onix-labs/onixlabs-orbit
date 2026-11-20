import { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { OrbitEvent } from '@shared/events/orbit-event';
import { beforeEach, describe, expect, it } from 'vitest';

import { OrbitEvents } from '../../events/orbit-events';
import { AppLogger } from '../../logging/app-logger';
import { LogLevel } from '../../logging/log-level';
import { ManualClock } from '../testing/manual-clock';
import { waitUntil } from '../testing/wait-until';
import { agentDefinitions } from './agent-definitions';
import { AgentWaker } from './agent-waker';
import { WakeTarget } from './wake-target';

class FakeTarget extends WakeTarget {
  public enabled: boolean = true;
  public readonly known: Set<string> = new Set<string>();
  public readonly wakes: Array<ReadonlyArray<string>> = [];

  public async canWake(): Promise<boolean> {
    return Promise.resolve(this.enabled);
  }

  public async isKnown(subjectKey: string): Promise<boolean> {
    return Promise.resolve(this.known.has(subjectKey));
  }

  public async wake(_part: OrbitPartName, events: ReadonlyArray<OrbitEvent>): Promise<void> {
    this.wakes.push(events.map((event: OrbitEvent): string => event.subjectKey));
    return Promise.resolve();
  }
}

function mail(key: string, kind: string = 'mail.message-received'): OrbitEvent {
  return { part: OrbitPartName.Mail, kind, subjectKey: key, summary: 'Mail', details: {}, occurredAt: '' };
}

describe('AgentWaker', (): void => {
  let clock: ManualClock;
  let target: FakeTarget;
  let events: OrbitEvents;

  beforeEach((): void => {
    clock = new ManualClock();
    target = new FakeTarget();
    events = new OrbitEvents((): void => undefined);
    new AgentWaker(
      target,
      clock,
      { batchDelayMs: 30_000, minIntervalMs: 120_000, maxBatch: 2 },
      new AppLogger([], LogLevel.Error),
    ).listen(events, agentDefinitions);
  });

  async function tick(ms: number): Promise<void> {
    clock.advance(ms);
    await waitUntil((): boolean => true);
    for (let turn: number = 0; turn < 20; turn++) {
      await new Promise<void>((resolve: () => void): void => {
        setImmediate(resolve);
      });
    }
  }

  it('batches events, and spaces wakes of one agent out', async (): Promise<void> => {
    events.post(mail('m1'));
    events.post(mail('m2'));
    events.post(mail('m3'));
    await tick(29_000);
    expect(target.wakes).toEqual([]);
    await tick(1_000);
    expect(target.wakes).toEqual([['m1', 'm2']]);
    await tick(60_000);
    expect(target.wakes).toHaveLength(1);
    await tick(60_000);
    expect(target.wakes).toEqual([['m1', 'm2'], ['m3']]);
  });

  it('wakes only on its own part’s kinds, once per thing', async (): Promise<void> => {
    events.post(mail('m1', 'mail.message-read'));
    events.post({ ...mail('c1'), part: OrbitPartName.Calendar, kind: 'mail.message-received' });
    events.post(mail('m1'));
    events.post(mail('m1'));
    await tick(30_000);
    expect(target.wakes).toEqual([['m1']]);
    events.post(mail('m1'));
    await tick(300_000);
    expect(target.wakes).toHaveLength(1);
  });

  it('spends no tokens on things that already have a suggestion, or for a switched-off agent', async (): Promise<void> => {
    target.known.add('invite-1');
    events.post(mail('invite-1'));
    await tick(30_000);
    expect(target.wakes).toEqual([]);
    target.enabled = false;
    events.post(mail('m9'));
    await tick(300_000);
    expect(target.wakes).toEqual([]);
    expect(clock.pendingTimers).toBe(0);
  });
});
