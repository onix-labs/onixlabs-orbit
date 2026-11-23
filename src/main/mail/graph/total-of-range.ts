/**
 * The whole size a `Content-Range` answer gives, as in `bytes 0-4194303/52428800`.
 * @param header The header, if there was one.
 * @returns Returns the size, or `undefined` when it isn't given.
 */
export function totalOfRange(header: string | undefined): number | undefined {
  const match: RegExpExecArray | null = /\/(\d+)\s*$/.exec(header ?? '');
  return match?.[1] === undefined ? undefined : Number(match[1]);
}
