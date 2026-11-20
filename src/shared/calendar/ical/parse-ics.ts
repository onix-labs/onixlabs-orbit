import type { IcsComponent } from './ics-component';
import { IcsParseError } from './ics-parse-error';
import type { IcsProperty } from './ics-property';
import { parseIcsContentLine } from './parse-ics-content-line';

interface OpenComponent {
  readonly name: string;
  readonly properties: Array<IcsProperty>;
  readonly components: Array<IcsComponent>;
}

const maximumLength: number = 10_000_000;

/**
 * Reads iCalendar text (RFC 5545) into its components. Lines are unfolded first; lines that are
 * not content lines are skipped, because real feeds carry stray blank and broken lines.
 * @param text The text.
 * @returns Returns the top-level components, usually one VCALENDAR.
 * @throws IcsParseError when the blocks do not nest or the text is too large.
 */
export function parseIcs(text: string): ReadonlyArray<IcsComponent> {
  if (text.length > maximumLength) {
    throw new IcsParseError('The calendar file is too large.');
  }
  const lines: ReadonlyArray<string> = text.replace(/\r?\n[ \t]/g, '').split(/\r?\n|\r/);
  const roots: Array<IcsComponent> = [];
  const stack: Array<OpenComponent> = [];
  for (const line of lines) {
    if (line.trim() === '') {
      continue;
    }
    const property: IcsProperty | undefined = parseIcsContentLine(line);
    if (property === undefined) {
      continue;
    }
    if (property.name === 'BEGIN') {
      stack.push({ name: property.value.trim().toUpperCase(), properties: [], components: [] });
      continue;
    }
    if (property.name === 'END') {
      const open: OpenComponent | undefined = stack.pop();
      if (open?.name !== property.value.trim().toUpperCase()) {
        throw new IcsParseError(`END:${property.value} does not close the open block.`);
      }
      const closed: IcsComponent = { name: open.name, properties: open.properties, components: open.components };
      const parent: OpenComponent | undefined = stack.at(-1);
      if (parent === undefined) {
        roots.push(closed);
      } else {
        parent.components.push(closed);
      }
      continue;
    }
    stack.at(-1)?.properties.push(property);
  }
  if (stack.length > 0) {
    throw new IcsParseError('The calendar file ends inside a block.');
  }
  return roots;
}
