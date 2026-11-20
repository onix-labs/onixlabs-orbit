import { describe, expect, it } from 'vitest';

import { iCloudCalDavEndpoint } from './icloud-caldav-endpoint';
import { iCloudEndpointFor } from './icloud-endpoint-for';
import { mayReceiveICloudPassword } from './may-receive-icloud-password';

describe('mayReceiveICloudPassword', (): void => {
  it("sends the password only over HTTPS to iCloud's own hosts", (): void => {
    expect(mayReceiveICloudPassword(iCloudCalDavEndpoint, 'https://caldav.icloud.com/')).toBe(true);
    expect(mayReceiveICloudPassword(iCloudCalDavEndpoint, 'https://p52-caldav.icloud.com:443/1234/calendars/')).toBe(
      true,
    );
    expect(mayReceiveICloudPassword(iCloudCalDavEndpoint, 'http://caldav.icloud.com/')).toBe(false);
    expect(mayReceiveICloudPassword(iCloudCalDavEndpoint, 'https://caldav.icloud.com.attacker.example/')).toBe(false);
    expect(mayReceiveICloudPassword(iCloudCalDavEndpoint, 'https://evilicloud.com/')).toBe(false);
    expect(mayReceiveICloudPassword(iCloudCalDavEndpoint, 'https://caldav.icloud.com:8443/')).toBe(false);
    expect(mayReceiveICloudPassword(iCloudCalDavEndpoint, 'not an address')).toBe(false);
  });

  it('honours a test server only unpackaged, and then only its own origin', (): void => {
    expect(iCloudEndpointFor(true, 'http://127.0.0.1:5555/')).toBe(iCloudCalDavEndpoint);
    expect(iCloudEndpointFor(false, undefined)).toBe(iCloudCalDavEndpoint);
    const test: ReturnType<typeof iCloudEndpointFor> = iCloudEndpointFor(false, 'http://127.0.0.1:5555/');
    expect(test).toEqual({ url: 'http://127.0.0.1:5555/', isTestServer: true });
    expect(mayReceiveICloudPassword(test, 'http://127.0.0.1:5555/1234/principal/')).toBe(true);
    expect(mayReceiveICloudPassword(test, 'http://127.0.0.1:5556/')).toBe(false);
    expect(mayReceiveICloudPassword(test, 'https://caldav.icloud.com/')).toBe(false);
  });
});
