const patterns: ReadonlyArray<RegExp> = [
  /https:\/\/teams\.microsoft\.com\/l\/meetup-join\/[^\s"<>]+/i,
  /https:\/\/teams\.live\.com\/meet\/[^\s"<>]+/i,
  /https:\/\/[a-z0-9.-]*zoom\.us\/[jw]\/[^\s"<>]+/i,
  /https:\/\/meet\.google\.com\/[a-z0-9-]+/i,
  /https:\/\/[a-z0-9.-]*webex\.com\/[^\s"<>]+/i,
  /https:\/\/facetime\.apple\.com\/join[^\s"<>]+/i,
];

/**
 * Finds a video meeting link (Teams, Zoom, Meet, Webex, FaceTime) in an event's text, for
 * invitations that carry the link only in their description.
 * @param text The text to search.
 * @returns Returns the first link found, or `undefined`.
 */
export function findMeetingLink(text: string): string | undefined {
  for (const pattern of patterns) {
    const match: RegExpExecArray | null = pattern.exec(text);
    if (match !== null) {
      return match[0].replace(/[).,;>]+$/, '');
    }
  }
  return undefined;
}
