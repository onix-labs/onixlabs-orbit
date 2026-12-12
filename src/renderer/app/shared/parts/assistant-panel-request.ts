import type { OrbitPartName } from '@shared/actions/orbit-part-name';
import type { AttachedItem } from '@shared/ai/attached-item';

/**
 * A part's Ask button asking for the assistant beside it: the part's agent, and what the user has
 * open to attach to the question.
 */
export interface AssistantPanelRequest {
  readonly part: OrbitPartName;
  readonly item: AttachedItem | undefined;
}
