import type { DeleteEventRequest } from '@shared/calendar/requests/delete-event-request';
import type { RespondRequest } from '@shared/calendar/requests/respond-request';
import type { SaveEventRequest } from '@shared/calendar/requests/save-event-request';

import type { EventDialogAction } from './event-dialog-action';

/**
 * What the user asked for in the event dialog; the page carries it out.
 */
export interface EventDialogResult {
  readonly action: EventDialogAction;
  readonly save?: SaveEventRequest | undefined;
  readonly remove?: DeleteEventRequest | undefined;
  readonly respond?: RespondRequest | undefined;
}
