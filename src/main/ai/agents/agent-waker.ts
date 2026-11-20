import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { OrbitEvent } from '@shared/events/orbit-event';

import type { OrbitEvents } from '../../events/orbit-events';
import type { AppLogger } from '../../logging/app-logger';
import type { CancelTimer } from '../time/cancel-timer';
import type { Clock } from '../time/clock';
import type { AgentDefinition } from './agent-definition';
import type { WakeOptions } from './wake-options';
import type { WakeTarget } from './wake-target';

interface AgentQueue {
  readonly definition: AgentDefinition;
  readonly events: Array<OrbitEvent>;
  cancel: CancelTimer | undefined;
  running: boolean;
  lastWake: number;
}

const rememberedLimit: number = 2000;

/**
 * Wakes agents on events in their own part, and nothing else: each agent listens only to its part,
 * and only to the kinds it handles. Events are batched (several new emails make one digest), wakes
 * of one agent are spaced out, and an event about something that already has a suggestion, or that
 * was already handled, is dropped before any tokens are spent on it.
 */
export class AgentWaker {
  private readonly queues: Map<OrbitPartName, AgentQueue> = new Map<OrbitPartName, AgentQueue>();
  private readonly handled: Set<string> = new Set<string>();
  private stopped: boolean = false;

  public constructor(
    private readonly target: WakeTarget,
    private readonly clock: Clock,
    private readonly options: WakeOptions,
    private readonly logger: AppLogger,
  ) {}

  public listen(events: OrbitEvents, definitions: ReadonlyArray<AgentDefinition>): void {
    for (const definition of definitions) {
      if (definition.wakeKinds.length === 0) {
        continue;
      }
      this.queues.set(definition.part, { definition, events: [], cancel: undefined, running: false, lastWake: 0 });
      events.listen(definition.part, (event: OrbitEvent): void => {
        this.receive(definition.part, event);
      });
    }
  }

  public stop(): void {
    this.stopped = true;
    for (const queue of this.queues.values()) {
      queue.cancel?.();
      queue.cancel = undefined;
      queue.events.length = 0;
    }
  }

  private receive(part: OrbitPartName, event: OrbitEvent): void {
    const queue: AgentQueue | undefined = this.queues.get(part);
    if (queue === undefined || this.stopped || !queue.definition.wakeKinds.includes(event.kind)) {
      return;
    }
    const key: string = this.keyOf(event);
    if (this.handled.has(key) || queue.events.some((queued: OrbitEvent): boolean => this.keyOf(queued) === key)) {
      return;
    }
    queue.events.push(event);
    this.schedule(queue);
  }

  private schedule(queue: AgentQueue): void {
    if (queue.cancel !== undefined || queue.running || queue.events.length === 0 || this.stopped) {
      return;
    }
    const now: number = this.clock.now().getTime();
    const delay: number = Math.max(this.options.batchDelayMs, queue.lastWake + this.options.minIntervalMs - now);
    queue.cancel = this.clock.schedule((): void => {
      queue.cancel = undefined;
      void this.flush(queue);
    }, delay);
  }

  private async flush(queue: AgentQueue): Promise<void> {
    const part: OrbitPartName = queue.definition.part;
    queue.running = true;
    try {
      const taken: ReadonlyArray<OrbitEvent> = queue.events.splice(0, this.options.maxBatch);
      if (!(await this.target.canWake(part))) {
        // A switched-off agent never queues work for later.
        queue.events.length = 0;
        return;
      }
      const fresh: Array<OrbitEvent> = [];
      for (const event of taken) {
        this.remember(this.keyOf(event));
        if (!(await this.target.isKnown(event.subjectKey))) {
          fresh.push(event);
        }
      }
      if (fresh.length > 0) {
        queue.lastWake = this.clock.now().getTime();
        await this.target.wake(part, fresh);
      }
    } catch (error: unknown) {
      this.logger.warn('ai', `The ${part} agent could not be woken.`, error);
    } finally {
      queue.running = false;
      this.schedule(queue);
    }
  }

  private keyOf(event: OrbitEvent): string {
    return `${event.kind}\n${event.subjectKey}`;
  }

  private remember(key: string): void {
    this.handled.add(key);
    if (this.handled.size > rememberedLimit) {
      const oldest: string | undefined = this.handled.values().next().value;
      if (oldest !== undefined) {
        this.handled.delete(oldest);
      }
    }
  }
}
