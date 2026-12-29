import * as z from 'zod';
import type { ZodType } from 'zod';

import { isAcceptableArtworkUrl } from './is-acceptable-artwork-url';
import { isAcceptablePageIconUrl } from './is-acceptable-page-icon-url';
import { maxMediaTextLength } from './media-text-limits';
import { NowPlayingCommand } from './now-playing-command';
import type { NowPlayingRequest } from './now-playing-request';
import { NowPlayingSourceKind } from './now-playing-source-kind';
import type { NowPlayingState } from './now-playing-state';
import type { NowPlayingTrack } from './now-playing-track';

/** Checks a {@link NowPlayingTrack}. */
export const nowPlayingTrackSchema: ZodType<NowPlayingTrack> = z.strictObject({
  kind: z.enum(NowPlayingSourceKind),
  title: z.string().max(maxMediaTextLength),
  artist: z.string().max(maxMediaTextLength),
  artworkUrl: z.union([z.string().refine(isAcceptableArtworkUrl), z.undefined()]),
  iconUrl: z.union([z.string().refine(isAcceptablePageIconUrl), z.undefined()]),
  isPlaying: z.boolean(),
  isMuted: z.boolean(),
  canGoNext: z.boolean(),
  canGoPrevious: z.boolean(),
});

/** Checks a {@link NowPlayingState}. */
export const nowPlayingStateSchema: ZodType<NowPlayingState> = z.strictObject({
  track: z.union([nowPlayingTrackSchema, z.undefined()]),
});

/** Checks a {@link NowPlayingRequest}. */
export const nowPlayingRequestSchema: ZodType<NowPlayingRequest> = z.strictObject({
  command: z.enum(NowPlayingCommand),
});
