import type { Unsubscribe } from '@shared/ipc/unsubscribe';

/**
 * Listens to one kind of event, receiving only payloads that passed their check.
 */
export type Subscriber<TPayload> = (listener: (payload: TPayload) => void) => Unsubscribe;
