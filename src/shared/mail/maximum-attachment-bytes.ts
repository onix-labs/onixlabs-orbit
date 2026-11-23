/**
 * The largest file Orbit takes to attach: Outlook's own limit through upload sessions (150 MB).
 * Each service's limit for a whole message is lower or equal; see `attachmentLimitFor`.
 */
export const maximumAttachmentBytes: number = 150 * 1024 * 1024;
