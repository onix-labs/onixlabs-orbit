import type { AttachmentRisk } from '../../files/attachment-risk';

/**
 * An attachment saved to Downloads to be opened, and what its content showed.
 */
export interface SavedForOpening {
  readonly fileName: string;
  readonly risk: AttachmentRisk | undefined;
}
