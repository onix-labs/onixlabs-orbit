import { HttpMethod } from '../../net/http-method';
import type { HttpClient } from '../../net/http-client';
import type { HttpResponse } from '../../net/http-response';
import { NetworkError } from '../../net/network-error';
import { DavNamespace } from '../../net/xml/dav-namespace';
import { parseXml } from '../../net/xml/parse-xml';
import type { XmlElement } from '../../net/xml/xml-element';
import { XmlParseError } from '../../net/xml/xml-parse-error';
import { ICloudCheckOutcome } from './icloud-check-outcome';
import type { CredentialCheckResult } from './credential-check-result';
import { ICloudDiscoveryError } from './icloud-discovery-error';
import { ICloudDiscoveryRequest } from './icloud-discovery-request';
import type { CalDavEndpoint } from './caldav-endpoint';
import { ICloudRefusedError } from './icloud-refused-error';
import { mayReceiveICloudPassword } from './may-receive-icloud-password';

const maximumRedirects: number = 5;

/** The first `<response>`'s properties that the server found (status 200). */
function foundProperties(root: XmlElement): ReadonlyArray<XmlElement> {
  const response: XmlElement | undefined = root.child(DavNamespace.Dav, 'response');
  return (response?.children(DavNamespace.Dav, 'propstat') ?? [])
    .filter((propstat: XmlElement): boolean =>
      ` ${propstat.textOf(DavNamespace.Dav, 'status') ?? ''} `.includes(' 200 '),
    )
    .flatMap((propstat: XmlElement): ReadonlyArray<XmlElement> => propstat.children(DavNamespace.Dav, 'prop'));
}

function propertyOf(root: XmlElement, namespace: DavNamespace, name: string): XmlElement | undefined {
  return foundProperties(root)
    .map((prop: XmlElement): XmlElement | undefined => prop.child(namespace, name))
    .find((property: XmlElement | undefined): boolean => property !== undefined);
}

/**
 * Checks an Apple Account's email and app-specific password before Orbit keeps them, by finding
 * the account's calendars the way the calendar will: the current-user principal, then its calendar
 * home (RFC 6764 and RFC 4791). The password only ever goes where {@link mayReceiveICloudPassword}
 * allows, redirects included.
 */
export class ICloudCredentialCheck {
  public constructor(
    private readonly http: HttpClient,
    private readonly endpoint: CalDavEndpoint,
  ) {}

  /**
   * @param email The Apple Account's email.
   * @param password The app-specific password.
   * @returns Returns whether iCloud accepted them, and the account holder's name when it gave one.
   */
  public async check(email: string, password: string): Promise<CredentialCheckResult> {
    const authorization: string = `Basic ${Buffer.from(`${email}:${password}`, 'utf8').toString('base64')}`;
    try {
      const [root, rootUrl] = await this.propfind(
        this.endpoint.url,
        authorization,
        ICloudDiscoveryRequest.CurrentUserPrincipal,
      );
      const principal: string | undefined = propertyOf(root, DavNamespace.Dav, 'current-user-principal')?.textOf(
        DavNamespace.Dav,
        'href',
      );
      if (principal === undefined || principal === '') {
        throw new ICloudDiscoveryError('iCloud did not say which account that is.');
      }
      const [home] = await this.propfind(
        new URL(principal, rootUrl).toString(),
        authorization,
        ICloudDiscoveryRequest.CalendarHome,
      );
      const calendars: string | undefined = propertyOf(home, DavNamespace.CalDav, 'calendar-home-set')?.textOf(
        DavNamespace.Dav,
        'href',
      );
      if (calendars === undefined || calendars === '') {
        throw new ICloudDiscoveryError('iCloud did not say where the account’s calendars are.');
      }
      const name: string = propertyOf(home, DavNamespace.Dav, 'displayname')?.text.trim() ?? '';
      return { outcome: ICloudCheckOutcome.Accepted, displayName: name === '' ? undefined : name };
    } catch (error: unknown) {
      if (error instanceof ICloudRefusedError) {
        return { outcome: ICloudCheckOutcome.Refused };
      }
      if (error instanceof NetworkError || error instanceof ICloudDiscoveryError) {
        return { outcome: ICloudCheckOutcome.Failed, message: error.message };
      }
      if (error instanceof XmlParseError) {
        return { outcome: ICloudCheckOutcome.Failed, message: 'iCloud sent an answer Orbit could not read.' };
      }
      throw error;
    }
  }

  /**
   * @returns Returns the multistatus, and the address it finally came from, which relative
   * addresses in it are resolved against.
   */
  private async propfind(
    firstUrl: string,
    authorization: string,
    body: ICloudDiscoveryRequest,
  ): Promise<readonly [XmlElement, string]> {
    let url: string = firstUrl;
    for (let redirect: number = 0; redirect <= maximumRedirects; redirect++) {
      if (!mayReceiveICloudPassword(this.endpoint, url)) {
        throw new ICloudDiscoveryError(`iCloud pointed Orbit at ${new URL(url).host}, which Orbit does not trust.`);
      }
      const response: HttpResponse = await this.http.send({
        method: HttpMethod.Propfind,
        url,
        headers: { Authorization: authorization, Depth: '0', 'Content-Type': 'application/xml; charset=utf-8' },
        body,
        manualRedirects: true,
      });
      const location: string | undefined = response.headers.get('location');
      if (response.status >= 300 && response.status < 400 && location !== undefined) {
        url = new URL(location, url).toString();
        continue;
      }
      if (response.status === 401 || response.status === 403) {
        throw new ICloudRefusedError();
      }
      if (response.status !== 207) {
        throw new ICloudDiscoveryError(`iCloud answered ${String(response.status)}. Try again in a few minutes.`);
      }
      return [parseXml(response.body), url];
    }
    throw new ICloudDiscoveryError('iCloud redirected too many times.');
  }
}
