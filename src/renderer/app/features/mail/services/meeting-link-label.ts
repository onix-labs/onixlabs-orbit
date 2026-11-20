/**
 * Names the service of a meeting link, for its button.
 * @param link The link.
 * @returns Returns "Teams meeting", "Google Meet", "Zoom meeting" or "Online meeting".
 */
export function meetingLinkLabel(link: string): string {
  const host: string = new URL(link).hostname;
  if (host.startsWith('teams.')) {
    return 'Join Teams meeting';
  }
  if (host === 'meet.google.com') {
    return 'Join Google Meet';
  }
  if (host.endsWith('zoom.us')) {
    return 'Join Zoom meeting';
  }
  return 'Join online meeting';
}
