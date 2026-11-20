/**
 * The member of a string enum a form value names. Form controls hold plain strings, so their
 * values are turned back into enum members here rather than compared with them.
 * @param members The enum's members (`Object.values(TheEnum)`).
 * @param value The value.
 * @returns Returns the member, or `undefined` when the value names none.
 */
export function enumMemberOf<TEnum extends string>(members: ReadonlyArray<TEnum>, value: string): TEnum | undefined {
  return members.find((member: TEnum): boolean => member.valueOf() === value);
}
