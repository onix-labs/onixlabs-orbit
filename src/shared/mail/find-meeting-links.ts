// Online meeting addresses. Each pattern stops at whitespace, quotes and angle brackets, which end
// a link in both HTML attributes and plain text.
const meetingPatterns: ReadonlyArray<RegExp> = [
  /https:\/\/teams\.microsoft\.com\/l\/meetup-join\/[^\s"'<>]+/gi,
  /https:\/\/teams\.live\.com\/meet\/[^\s"'<>]+/gi,
  /https:\/\/meet\.google\.com\/[a-z]{3}-[a-z]{4}-[a-z]{3}(?:\?[^\s"'<>]*)?/gi,
  /https:\/\/(?:[a-z0-9-]+\.)?zoom\.us\/(?:j|my|w)\/[^\s"'<>]+/gi,
];

/**
 * Finds the Teams, Google Meet and Zoom links in a message, so an agent can offer to add the meeting
 * to the calendar. HTML entities for `&` are decoded first, as links in HTML bodies carry them.
 * @param content The message's body, HTML or text.
 * @returns Returns each distinct link once, in the order found.
 */
export function findMeetingLinks(content: string): ReadonlyArray<string> {
  const text: string = content.replace(/&amp;/gi, '&');
  const found: Array<string> = [];
  for (const pattern of meetingPatterns) {
    for (const match of text.matchAll(pattern)) {
      const link: string = match[0].replace(/[).,;]+$/, '');
      if (!found.includes(link)) {
        found.push(link);
      }
    }
  }
  // A link's visible text often repeats its address without the query (the passcode); keep the full one.
  return found.filter(
    (link: string): boolean => !found.some((other: string): boolean => other !== link && other.startsWith(link)),
  );
}
