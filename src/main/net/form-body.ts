/**
 * Encodes fields as `application/x-www-form-urlencoded`, as OAuth token endpoints expect.
 * @param fields The fields.
 * @returns Returns the body.
 */
export function formBody(fields: Readonly<Record<string, string>>): string {
  return new URLSearchParams(Object.entries(fields)).toString();
}
