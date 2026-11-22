import type { ZodSafeParseResult } from 'zod';

import type { CalDavResourceDto } from './caldav-resource-dto';
import { calDavResourceDtoSchema } from './caldav-resource-dto-schema';
import { DavNamespace } from '../../../net/xml/dav-namespace';
import { parseXml } from '../../../net/xml/parse-xml';
import type { XmlElement } from '../../../net/xml/xml-element';

function statusOf(text: string | undefined): number {
  const match: RegExpExecArray | null = /\s(\d{3})\s/.exec(` ${text ?? 'HTTP/1.1 200 OK'} `);
  return Number(match?.[1] ?? '200');
}

function resourceOf(response: XmlElement): unknown {
  // Each propstat carries its own status; only the properties the server found (200) count.
  const found: ReadonlyArray<XmlElement> = response
    .children(DavNamespace.Dav, 'propstat')
    .filter((propstat: XmlElement): boolean => statusOf(propstat.textOf(DavNamespace.Dav, 'status')) === 200)
    .flatMap((propstat: XmlElement): ReadonlyArray<XmlElement> => propstat.children(DavNamespace.Dav, 'prop'));
  function property(namespace: DavNamespace, name: string): XmlElement | undefined {
    return found
      .map((prop: XmlElement): XmlElement | undefined => prop.child(namespace, name))
      .find((item: XmlElement | undefined): boolean => item !== undefined);
  }
  const resourceType: XmlElement | undefined = property(DavNamespace.Dav, 'resourcetype');
  const components: XmlElement | undefined = property(DavNamespace.CalDav, 'supported-calendar-component-set');
  const privileges: XmlElement | undefined = property(DavNamespace.Dav, 'current-user-privilege-set');
  function text(namespace: DavNamespace, name: string): string | undefined {
    const value: string | undefined = property(namespace, name)?.text.trim();
    return value === undefined || value === '' ? undefined : value;
  }
  return {
    href: response.textOf(DavNamespace.Dav, 'href') ?? '',
    status: statusOf(response.child(DavNamespace.Dav, 'status')?.text),
    etag: text(DavNamespace.Dav, 'getetag'),
    displayName: text(DavNamespace.Dav, 'displayname'),
    isCalendar: resourceType?.child(DavNamespace.CalDav, 'calendar') !== undefined,
    supportsEvents:
      components === undefined ||
      components
        .children(DavNamespace.CalDav, 'comp')
        .some((comp: XmlElement): boolean => comp.attributes['name'] === 'VEVENT'),
    canWrite:
      privileges === undefined ||
      privileges.descendants(DavNamespace.Dav, 'write').length > 0 ||
      privileges.descendants(DavNamespace.Dav, 'all').length > 0 ||
      privileges.descendants(DavNamespace.Dav, 'write-content').length > 0,
    color: text(DavNamespace.AppleIcal, 'calendar-color'),
    ctag: text(DavNamespace.CalendarServer, 'getctag'),
    syncToken: text(DavNamespace.Dav, 'sync-token'),
    calendarData: property(DavNamespace.CalDav, 'calendar-data')?.text,
    principalHref: property(DavNamespace.Dav, 'current-user-principal')?.textOf(DavNamespace.Dav, 'href'),
    calendarHomeHref: property(DavNamespace.CalDav, 'calendar-home-set')?.textOf(DavNamespace.Dav, 'href'),
  };
}

/**
 * Reads a WebDAV multistatus into its resources, each checked at the boundary. Responses that do
 * not pass are dropped.
 * @param text The XML.
 * @returns Returns the resources.
 * @throws XmlParseError when the XML is not well formed.
 */
export function readMultistatus(text: string): ReadonlyArray<CalDavResourceDto> {
  const root: XmlElement = parseXml(text);
  return root
    .children(DavNamespace.Dav, 'response')
    .flatMap((response: XmlElement): ReadonlyArray<CalDavResourceDto> => {
      const parsed: ZodSafeParseResult<CalDavResourceDto> = calDavResourceDtoSchema.safeParse(resourceOf(response));
      return parsed.success ? [parsed.data] : [];
    });
}
