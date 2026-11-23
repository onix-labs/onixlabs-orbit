import type { LocalDraftId } from './local-draft-id';

const localDraftIdPattern: RegExp = /^draft-[0-9a-f]{32}$/;

/**
 * Checks that a value has the shape of a {@link LocalDraftId}.
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isLocalDraftId(value: unknown): value is LocalDraftId {
  return typeof value === 'string' && localDraftIdPattern.test(value);
}
