import type { PermissionCheckSource } from './permission-check-source';

/**
 * Says whether a permission is granted already, whatever the gate would answer.
 */
export type PermissionCheckAnswer = (permission: string, source: PermissionCheckSource) => boolean;
