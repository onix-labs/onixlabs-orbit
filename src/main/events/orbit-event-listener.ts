import type { OrbitEvent } from '@shared/events/orbit-event';

/**
 * Receives events.
 */
export type OrbitEventListener = (event: OrbitEvent) => void;
