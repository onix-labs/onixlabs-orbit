/**
 * How an attachment can be previewed inside Orbit.
 */
export enum AttachmentPreviewKind {
  Image = 'image',
  Text = 'text',
  /** Shown in a window of its own, in the PDF viewer. */
  Pdf = 'pdf',
  /** Not a kind Orbit previews; save or open it instead. */
  None = 'none',
}
