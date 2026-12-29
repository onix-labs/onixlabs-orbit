import * as z from 'zod';

import { PageMediaAction } from '../../media/page-media-action';
import type { PageMediaCommand } from '../../media/page-media-command';
import type { PageMediaSession } from '../../media/page-media-session';
import { pageMediaSessionSchema } from '../../media/page-media-session-schema';
import type { PageMessageContract } from '../page-message-contract';
import { PageChannel } from '../page-channel';

/**
 * Page to main process: what the page's Media Session says it plays. The page wrote it, so it is
 * checked, cut to length and stripped of artwork Orbit won't show, in the preload and again here.
 */
export const pageMediaSessionContract: PageMessageContract<PageMediaSession> = {
  channel: PageChannel.MediaSession,
  payload: pageMediaSessionSchema,
};

/** Main process to page: the media player's play, pause, next or previous button. */
export const pageMediaCommandContract: PageMessageContract<PageMediaCommand> = {
  channel: PageChannel.MediaCommand,
  payload: z.strictObject({ action: z.enum(PageMediaAction) }),
};
