import type { IcsProperty } from './ics-property';

/**
 * Reads one unfolded content line. Parameter values may be quoted, and quoted values may hold
 * `;`, `:` and `,`, so the line is walked a character at a time rather than split.
 * @param line The line.
 * @returns Returns the property, or `undefined` for a line that is not one.
 */
export function parseIcsContentLine(line: string): IcsProperty | undefined {
  let index: number = 0;
  const nameMatch: RegExpExecArray | null = /^[A-Za-z0-9-]+/.exec(line);
  if (nameMatch === null) {
    return undefined;
  }
  const name: string = nameMatch[0].toUpperCase();
  index = name.length;
  const parameters: Record<string, string> = {};
  while (line[index] === ';') {
    index++;
    const equals: number = line.indexOf('=', index);
    if (equals < 0) {
      return undefined;
    }
    const parameterName: string = line.slice(index, equals).toUpperCase();
    index = equals + 1;
    const values: Array<string> = [];
    for (;;) {
      if (line[index] === '"') {
        const close: number = line.indexOf('"', index + 1);
        if (close < 0) {
          return undefined;
        }
        values.push(line.slice(index + 1, close));
        index = close + 1;
      } else {
        let end: number = index;
        while (end < line.length && line[end] !== ';' && line[end] !== ':' && line[end] !== ',') {
          end++;
        }
        values.push(line.slice(index, end));
        index = end;
      }
      if (line[index] !== ',') {
        break;
      }
      index++;
    }
    parameters[parameterName] = values.join(',');
  }
  if (line[index] !== ':') {
    return undefined;
  }
  return { name, parameters, value: line.slice(index + 1) };
}
