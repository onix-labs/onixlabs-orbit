import type { AttachmentPreviewKind } from './attachment-preview-kind';

/**
 * An attachment ready to preview: a picture as a `data:` address, or text.
 */
export interface AttachmentPreview {
  readonly kind: AttachmentPreviewKind;
  readonly name: string;
  readonly dataUrl?: string | undefined;
  readonly text?: string | undefined;
}
