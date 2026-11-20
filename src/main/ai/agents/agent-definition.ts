import type { OrbitPartName } from '@shared/actions/orbit-part-name';

/**
 * One part's agent: its single job, what wakes it, and what it does when woken.
 */
export interface AgentDefinition {
  readonly part: OrbitPartName;
  readonly name: string;
  /** Its one job, in a sentence. */
  readonly job: string;
  /** How it goes about the job, for the system prompt. */
  readonly focus: ReadonlyArray<string>;
  /** The event kinds in its own part that wake it. */
  readonly wakeKinds: ReadonlyArray<string>;
  /** What to do with a batch of those events. */
  readonly wakeInstruction: string;
  /** The title of a conversation started by a wake. */
  readonly wakeTitle: string;
}
