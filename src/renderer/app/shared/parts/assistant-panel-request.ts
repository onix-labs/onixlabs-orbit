import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AttachedItem } from '@shared/ai/attached-item';

/**
 * A part's Ask button asking for the assistant beside it: the part's agent, what the user has open
 * to attach to the question, and sometimes a question written for them (Translate Page's), which
 * they can read and change before sending.
 */
export interface AssistantPanelRequest {
  readonly part: OrbitPartName;
  readonly item: AttachedItem | undefined;
  /** A question to start the question box with; `undefined` leaves the box as it is. */
  readonly question: string | undefined;
}
