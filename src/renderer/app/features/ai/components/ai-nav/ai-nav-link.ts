import type { AiPath } from '../../ai-path';

/**
 * One entry in the assistant's navigation.
 */
export interface AiNavLink {
  readonly path: AiPath;
  readonly label: string;
  readonly icon: string;
}
