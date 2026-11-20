import { describe, expect, it } from 'vitest';

import { HttpMethod } from '../../net/http-method';
import type { HttpRequest } from '../../net/http-request';
import { ScriptedHttpClient } from '../../net/scripted-http-client';
import { iCloudCalDavEndpoint } from './icloud-caldav-endpoint';
import { ICloudCheckOutcome } from './icloud-check-outcome';
import { ICloudCredentialCheck } from './icloud-credential-check';

const principal: string =
  '<?xml version="1.0"?><d:multistatus xmlns:d="DAV:"><d:response><d:href>/</d:href><d:propstat><d:prop><d:current-user-principal><d:href>/1234/principal/</d:href></d:current-user-principal></d:prop><d:status>HTTP/1.1 200 OK</d:status></d:propstat></d:response></d:multistatus>';

describe('ICloudCredentialCheck', (): void => {
  it('follows a redirect within iCloud, and finds the calendar home', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient()
      .reply({
        method: HttpMethod.Propfind,
        url: 'https://caldav.icloud.com/',
        status: 301,
        headers: { location: 'https://p52-caldav.icloud.com/' },
      })
      .reply({ method: HttpMethod.Propfind, url: 'https://p52-caldav.icloud.com/', status: 207, body: principal })
      .reply({
        method: HttpMethod.Propfind,
        url: 'https://p52-caldav.icloud.com/1234/principal/',
        status: 207,
        body: '<?xml version="1.0"?><multistatus xmlns="DAV:" xmlns:C="urn:ietf:params:xml:ns:caldav"><response><href>/1234/principal/</href><propstat><prop><C:calendar-home-set><href>/1234/calendars/</href></C:calendar-home-set></prop><status>HTTP/1.1 200 OK</status></propstat><propstat><prop><displayname/></prop><status>HTTP/1.1 404 Not Found</status></propstat></response></multistatus>',
      });
    await expect(
      new ICloudCredentialCheck(http, iCloudCalDavEndpoint).check('a@icloud.com', 'abcd-efgh-ijkl-mnop'),
    ).resolves.toEqual({ outcome: ICloudCheckOutcome.Accepted, displayName: undefined });
    expect(http.sent.every((request: HttpRequest): boolean => request.manualRedirects === true)).toBe(true);
  });

  it('never follows a redirect away from iCloud with the password', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient().reply({
      method: HttpMethod.Propfind,
      url: 'https://caldav.icloud.com/',
      status: 302,
      headers: { location: 'https://attacker.example/' },
    });
    const result: Awaited<ReturnType<ICloudCredentialCheck['check']>> = await new ICloudCredentialCheck(
      http,
      iCloudCalDavEndpoint,
    ).check('a@icloud.com', 'abcd-efgh-ijkl-mnop');
    expect(result.outcome).toBe(ICloudCheckOutcome.Failed);
    expect(http.sent).toHaveLength(1);
  });

  it('says so when iCloud does not name a calendar home', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient()
      .reply({ method: HttpMethod.Propfind, url: 'https://caldav.icloud.com/', status: 207, body: principal })
      .reply({
        method: HttpMethod.Propfind,
        url: 'https://caldav.icloud.com/1234/principal/',
        status: 207,
        body: '<?xml version="1.0"?><multistatus xmlns="DAV:"/>',
      });
    await expect(
      new ICloudCredentialCheck(http, iCloudCalDavEndpoint).check('a@icloud.com', 'abcd-efgh-ijkl-mnop'),
    ).resolves.toMatchObject({ outcome: ICloudCheckOutcome.Failed });
  });

  it('reports a refused password', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient().reply({
      method: HttpMethod.Propfind,
      url: 'https://caldav.icloud.com/',
      status: 401,
    });
    await expect(
      new ICloudCredentialCheck(http, iCloudCalDavEndpoint).check('a@icloud.com', 'abcd-efgh-ijkl-mnop'),
    ).resolves.toEqual({ outcome: ICloudCheckOutcome.Refused });
  });
});
