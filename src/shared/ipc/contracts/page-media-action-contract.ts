import { mediaActionRequestSchema } from '../../browser/media-action-request-schema';
import type { MediaActionRequest } from '../../browser/media-action-request';
import type { PageMessageContract } from '../page-message-contract';
import { PageChannel } from '../page-channel';

/**
 * Asks a page's preload to play, pause, mute, loop or show in picture-in-picture the video or sound
 * last right-clicked in it.
 */
export const pageMediaActionContract: PageMessageContract<MediaActionRequest> = {
  channel: PageChannel.MediaAction,
  payload: mediaActionRequestSchema,
};
