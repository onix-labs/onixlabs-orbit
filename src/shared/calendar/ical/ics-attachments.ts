import type { EventAttachment } from '../models/event-attachment';
import type { IcsComponent } from './ics-component';
import type { IcsProperty } from './ics-property';

/** The most an attachment carried inside an event may be, decoded: larger ones are not read. */
export const largestInlineAttachment: number = 25 * 1024 * 1024;

function attachProperties(component: IcsComponent): ReadonlyArray<IcsProperty> {
  return component.properties.filter((property: IcsProperty): boolean => property.name === 'ATTACH');
}

function isBinary(property: IcsProperty): boolean {
  return (
    property.parameters['VALUE']?.toUpperCase() === 'BINARY' ||
    property.parameters['ENCODING']?.toUpperCase() === 'BASE64'
  );
}

function nameOf(property: IcsProperty, index: number): string {
  return (
    property.parameters['FILENAME'] ??
    property.parameters['X-FILENAME'] ??
    property.parameters['X-APPLE-FILENAME'] ??
    `Attachment ${String(index + 1)}`
  );
}

function hasName(property: IcsProperty): boolean {
  return ['FILENAME', 'X-FILENAME', 'X-APPLE-FILENAME'].some(
    (name: string): boolean => property.parameters[name] !== undefined,
  );
}

function lastPart(url: string): string | undefined {
  try {
    const last: string = decodeURIComponent(/[^/]*$/.exec(new URL(url).pathname)?.[0] ?? '');
    return last === '' ? undefined : last;
  } catch {
    return undefined;
  }
}

/**
 * The files an iCalendar event carries (ATTACH): kept inside it as base64, or linked by a web
 * address (iCloud's managed attachments, or any https link). Links that aren't https are left out.
 * @param component The VEVENT.
 * @returns Returns the attachments, or `undefined` for none.
 */
export function icsAttachmentsOf(component: IcsComponent): ReadonlyArray<EventAttachment> | undefined {
  const attachments: ReadonlyArray<EventAttachment> = attachProperties(component).flatMap(
    (property: IcsProperty, index: number): ReadonlyArray<EventAttachment> => {
      const contentType: string = property.parameters['FMTTYPE'] ?? 'application/octet-stream';
      if (isBinary(property)) {
        return [
          {
            id: `ics-${String(index)}`,
            name: nameOf(property, index),
            contentType,
            size: Math.floor((property.value.replace(/[^A-Za-z0-9+/]/g, '').length * 3) / 4),
          },
        ];
      }
      const url: string = property.value.trim();
      if (!/^https:\/\/\S+$/i.test(url)) {
        return [];
      }
      const size: number = Number(property.parameters['SIZE'] ?? 0);
      return [
        {
          id: `ics-${String(index)}`,
          name: hasName(property) ? nameOf(property, index) : (lastPart(url) ?? nameOf(property, index)),
          contentType,
          size: Number.isSafeInteger(size) && size > 0 ? size : 0,
          url,
        },
      ];
    },
  );
  return attachments.length === 0 ? undefined : attachments;
}

/**
 * The content of a file kept inside an iCalendar event.
 * @param component The VEVENT.
 * @param id The attachment's id, as {@link icsAttachmentsOf} gives it.
 * @returns Returns the bytes, or `undefined` when there is no such file inside the event, or it is
 * too large to read.
 */
export function icsAttachmentBytes(component: IcsComponent, id: string): Uint8Array | undefined {
  const index: number = Number(/^ics-(\d+)$/.exec(id)?.[1] ?? Number.NaN);
  const property: IcsProperty | undefined = Number.isInteger(index) ? attachProperties(component)[index] : undefined;
  if (property === undefined || !isBinary(property)) {
    return undefined;
  }
  const base64: string = property.value.replace(/[^A-Za-z0-9+/=]/g, '');
  if ((base64.length * 3) / 4 > largestInlineAttachment) {
    return undefined;
  }
  try {
    return Uint8Array.from(atob(base64), (character: string): number => character.charCodeAt(0));
  } catch {
    return undefined;
  }
}
