import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AttachedItem } from '@shared/ai/attached-item';

/**
 * What a part hands the assistant: the item the user has open, and sometimes a question written
 * for them (Translate Page's), which they can read and change before sending.
 */
export interface AssistantRequest {
  readonly item: AttachedItem | undefined;
  /** A question to start the composer with; `undefined` leaves it as the user left it. */
  readonly question: string | undefined;
  /** The agent to ask; `undefined` keeps the one showing (or the one in the address). */
  readonly part: OrbitPartName | undefined;
}
