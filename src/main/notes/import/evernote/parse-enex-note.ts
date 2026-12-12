import { createHash } from 'node:crypto';

import { parseXml } from '../../../net/xml/parse-xml';
import type { XmlElement } from '../../../net/xml/xml-element';
import type { EnexNote } from './enex-note';
import type { EnexResource } from './enex-resource';

/** A note with its pictures in base64 can be far longer than an ordinary XML answer. */
const largestNote: number = 160_000_000;
/** Evernote writes times as 20231105T141500Z. */
const enexTime: RegExp = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/;

/**
 * Reads one `<note>` element of an Evernote export. Only XML's own entities are expanded and the
 * doctype is never read, so the file cannot pull anything else in. Resources whose bytes are
 * missing are left out; each one's hash is worked out from its bytes, never taken on trust.
 * @param xml The `<note>…</note>` text.
 * @returns Returns the note.
 * @throws XmlParseError when the note is not well-formed XML.
 */
export function parseEnexNote(xml: string): EnexNote {
  const note: XmlElement = parseXml(xml, largestNote);
  const textOf: (name: string) => string | undefined = (name: string): string | undefined =>
    note.child('', name)?.text.trim();
  const attributes: XmlElement | undefined = note.child('', 'note-attributes');
  const source: string | undefined = attributes?.child('', 'source-url')?.text.trim();
  return {
    title: textOf('title') ?? '',
    enml: note.child('', 'content')?.text ?? '',
    tags: note
      .children('', 'tag')
      .map((tag: XmlElement): string => tag.text.trim())
      .filter((tag: string): boolean => tag !== ''),
    createdAt: timeOf(textOf('created')),
    updatedAt: timeOf(textOf('updated')),
    sourceUrl: source !== undefined && /^https?:\/\//i.test(source) ? source : undefined,
    resources: note
      .children('', 'resource')
      .map((resource: XmlElement): EnexResource | undefined => resourceOf(resource))
      .filter((resource: EnexResource | undefined): resource is EnexResource => resource !== undefined),
  };
}

function resourceOf(resource: XmlElement): EnexResource | undefined {
  const data: XmlElement | undefined = resource.child('', 'data');
  if (data === undefined || (data.attributes['encoding'] ?? 'base64') !== 'base64') {
    return undefined;
  }
  const bytes: Uint8Array = new Uint8Array(Buffer.from(data.text, 'base64'));
  if (bytes.byteLength === 0) {
    return undefined;
  }
  return {
    hash: createHash('md5').update(bytes).digest('hex'),
    mediaType: resource.child('', 'mime')?.text.trim().toLowerCase() ?? 'application/octet-stream',
    fileName: resource.child('', 'resource-attributes')?.child('', 'file-name')?.text.trim() ?? '',
    bytes,
  };
}

function timeOf(text: string | undefined): string | undefined {
  const match: RegExpExecArray | null = enexTime.exec(text ?? '');
  if (match === null) {
    return undefined;
  }
  const [, year, month, day, hour, minute, second]: ReadonlyArray<string | undefined> = match;
  const time: number = Date.UTC(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(hour),
    Number(minute),
    Number(second),
  );
  return Number.isFinite(time) ? new Date(time).toISOString() : undefined;
}
