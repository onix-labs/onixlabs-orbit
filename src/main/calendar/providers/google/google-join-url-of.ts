import type { GoogleEntryPointDto } from './google-entry-point-dto';
import type { GoogleEventDto } from './google-event-dto';

/**
 * The link to join a Google event's call: its Meet link, or a third-party conference's video entry.
 * @param dto The event, as Google sent it.
 * @returns Returns the link, or `undefined` when it has no call.
 */
export function googleJoinUrlOf(dto: GoogleEventDto): string | undefined {
  const video: string | undefined =
    (dto.conferenceData?.entryPoints ?? []).find(
      (entry: GoogleEntryPointDto): boolean => entry.entryPointType === 'video' && typeof entry.uri === 'string',
    )?.uri ?? undefined;
  return dto.hangoutLink ?? video;
}
