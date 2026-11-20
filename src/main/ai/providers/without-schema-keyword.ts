/**
 * Drops the `$schema` keyword from a tool's JSON Schema: zod adds it, and some providers' tool
 * checks (Gemini's) refuse keywords they do not know.
 * @param schema The JSON Schema.
 * @returns Returns the schema without `$schema`.
 */
export function withoutSchemaKeyword(schema: Readonly<Record<string, unknown>>): Readonly<Record<string, unknown>> {
  return Object.fromEntries(Object.entries(schema).filter(([key]: [string, unknown]): boolean => key !== '$schema'));
}
