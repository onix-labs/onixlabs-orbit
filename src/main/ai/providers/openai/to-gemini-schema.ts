type JsonObject = Readonly<Record<string, unknown>>;

/**
 * The keywords Gemini's function declarations take: its OpenAPI 3.0 `Schema` subset. Anything
 * else (`additionalProperties`, `$schema`, `const`, `exclusiveMinimum`, `propertyNames`, ...) is
 * refused with 400 INVALID_ARGUMENT or makes the schema too complex to compile.
 */
const keptKeywords: ReadonlySet<string> = new Set<string>([
  'type',
  'format',
  'title',
  'description',
  'nullable',
  'enum',
  'properties',
  'required',
  'items',
  'minItems',
  'maxItems',
  'minimum',
  'maximum',
  'minLength',
  'maxLength',
  'minProperties',
  'maxProperties',
  'anyOf',
]);

/** String formats Gemini accepts; zod's others (email, uuid, ...) only make it refuse the schema. */
const keptFormats: ReadonlySet<string> = new Set<string>(['date-time', 'enum']);

/** zod writes this as the maximum of every integer, which says nothing. */
const largestSafeInteger: number = Number.MAX_SAFE_INTEGER;

function isObject(value: unknown): value is JsonObject {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitise(schema: unknown): unknown {
  if (!isObject(schema)) {
    return schema;
  }
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(schema)) {
    switch (key) {
      case 'properties':
        if (isObject(value)) {
          result['properties'] = Object.fromEntries(
            Object.entries(value).map(([name, property]: [string, unknown]): [string, unknown] => [
              name,
              sanitise(property),
            ]),
          );
        }
        break;
      case 'items':
        result['items'] = sanitise(value);
        break;
      case 'anyOf':
      case 'oneOf':
        if (Array.isArray(value)) {
          result['anyOf'] = value.map(sanitise);
        }
        break;
      case 'const':
        result['enum'] = [value];
        break;
      case 'exclusiveMinimum':
        result['minimum'] = value;
        break;
      case 'exclusiveMaximum':
        result['maximum'] = value;
        break;
      case 'format':
        if (typeof value === 'string' && keptFormats.has(value)) {
          result['format'] = value;
        }
        break;
      case 'maximum':
        if (value !== largestSafeInteger) {
          result['maximum'] = value;
        }
        break;
      case 'minimum':
        if (value !== -largestSafeInteger) {
          result['minimum'] = value;
        }
        break;
      default:
        if (keptKeywords.has(key)) {
          result[key] = value;
        }
    }
  }
  const type: unknown = schema['type'];
  if (Array.isArray(type)) {
    // JSON Schema's ["string", "null"] is OpenAPI's type with nullable.
    const types: ReadonlyArray<unknown> = type.filter((entry: unknown): boolean => entry !== 'null');
    if (types.length !== type.length) {
      result['nullable'] = true;
    }
    if (types.length === 1) {
      result['type'] = types[0];
    } else {
      delete result['type'];
      result['anyOf'] = types.map((entry: unknown): JsonObject => ({ type: entry }));
    }
  }
  return result;
}

/**
 * Turns the JSON Schema zod writes for an action's input into one Gemini's OpenAI-compatible
 * endpoint accepts for a function's parameters (Gemini's function calling guide: "Only a subset
 * of the OpenAPI schema is supported"). Keywords outside the subset are dropped or rewritten to
 * their nearest equivalent; the action still checks its input against the full schema.
 * @param schema The JSON Schema.
 * @returns Returns the schema Gemini takes.
 */
export function toGeminiSchema(schema: JsonObject): JsonObject {
  const result: unknown = sanitise(schema);
  return isObject(result) ? result : {};
}
