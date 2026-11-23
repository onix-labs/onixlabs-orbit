import type { StagedAttachmentId } from './staged-attachment-id';

const stagedIdPattern: RegExp = /^staged-[0-9a-f]{32}$/;

/**
 * Checks that a value has the shape of a staged attachment's id: `staged-` and 128 random bits.
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isStagedAttachmentId(value: unknown): value is StagedAttachmentId {
  return typeof value === 'string' && stagedIdPattern.test(value);
}
