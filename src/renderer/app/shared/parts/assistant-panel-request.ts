import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AttachedItem } from '@shared/ai/attached-item';

import type { PreparedQuestion } from './prepared-question';

/**
 * A part's Ask button asking for the assistant beside it: the part's agent, what the user has open
 * to attach to the question, and sometimes a question written for them, either sent at once
 * (Translate Page's) or left in the box to read and change before sending.
 */
export interface AssistantPanelRequest {
  readonly part: OrbitPartName;
  readonly item: AttachedItem | undefined;
  /** A question the part wrote; `undefined` leaves the box as it is. */
  readonly question: PreparedQuestion | undefined;
}
