/**
 * Reads a member of a string enum from untrusted text, such as a stored value.
 * @param members The enum's members, as `Object.values(TheEnum)` gives them.
 * @param value The text.
 * @returns Returns the member whose value the text is, or `undefined`.
 */
export function enumMemberOf<TMember extends string>(
  members: ReadonlyArray<TMember>,
  value: string,
): TMember | undefined {
  const byValue: ReadonlyMap<string, TMember> = new Map<string, TMember>(
    members.map((member: TMember): [string, TMember] => [member, member]),
  );
  return byValue.get(value);
}
