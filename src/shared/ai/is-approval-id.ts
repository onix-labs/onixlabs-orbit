import type { ApprovalId } from './approval-id';

const shape: RegExp = /^appr-[A-Za-z0-9-]{1,64}$/;

/**
 * Checks that a value has the shape of an approval request's id (`appr-` and a unique suffix).
 * @param value The value.
 * @returns Returns `true` when it does.
 */
export function isApprovalId(value: unknown): value is ApprovalId {
  return typeof value === 'string' && shape.test(value);
}
