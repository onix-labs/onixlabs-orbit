/**
 * What asks Google to make a Meet call for an event (`conferenceData.createRequest`), sent with
 * `conferenceDataVersion=1`. Google makes the call as it saves the event, or soon after.
 * @param requestId A new id for this request: Google ignores a second request with the same one.
 * @returns Returns the event's `conferenceData`.
 */
export function googleVideoCallRequest(requestId: string): Record<string, unknown> {
  return { createRequest: { requestId, conferenceSolutionKey: { type: 'hangoutsMeet' } } };
}
