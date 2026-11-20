import type { IcsComponent } from './ics-component';
import type { IcsProperty } from './ics-property';
import { foldIcsLine } from './fold-ics-line';

function parameterValue(value: string): string {
  return /[:;,]/.test(value) ? `"${value.replace(/"/g, '')}"` : value;
}

function contentLine(property: IcsProperty): string {
  const parameters: string = Object.entries(property.parameters)
    .map(([name, value]: [string, string]): string => `;${name}=${parameterValue(value)}`)
    .join('');
  return foldIcsLine(`${property.name}${parameters}:${property.value}`);
}

function lines(component: IcsComponent): ReadonlyArray<string> {
  return [
    `BEGIN:${component.name}`,
    ...component.properties.map(contentLine),
    ...component.components.flatMap(lines),
    `END:${component.name}`,
  ];
}

/**
 * Writes a component as iCalendar text, with CRLF line ends and folded lines.
 * @param component The component, usually a VCALENDAR.
 * @returns Returns the text.
 */
export function serializeIcs(component: IcsComponent): string {
  return `${lines(component).join('\r\n')}\r\n`;
}
