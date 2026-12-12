import type { CalDavServerSettings } from '@shared/calendar/caldav/caldav-server-settings';
import { describe, expect, it } from 'vitest';

import { mayReceiveCalDavPassword } from './may-receive-caldav-password';

const settings: CalDavServerSettings = {
  url: 'https://cloud.example.com/remote.php/dav/',
  username: 'ada',
  allowsUnencrypted: false,
  trustedOrigins: ['https://caldav.provider.example'],
};

describe('mayReceiveCalDavPassword', (): void => {
  it('sends the password to the server given and the hosts the user confirmed', (): void => {
    expect(mayReceiveCalDavPassword(settings, 'https://cloud.example.com/remote.php/dav/calendars/ada/')).toBe(true);
    expect(mayReceiveCalDavPassword(settings, 'https://caldav.provider.example/dav/')).toBe(true);
  });

  it('never sends it to another host, another port, plain HTTP or an address carrying credentials', (): void => {
    expect(mayReceiveCalDavPassword(settings, 'https://attacker.example/')).toBe(false);
    expect(mayReceiveCalDavPassword(settings, 'https://cloud.example.com:8443/')).toBe(false);
    expect(mayReceiveCalDavPassword(settings, 'http://cloud.example.com/')).toBe(false);
    expect(mayReceiveCalDavPassword(settings, 'https://ada:x@cloud.example.com/')).toBe(false);
    expect(mayReceiveCalDavPassword(settings, 'http://169.254.169.254/')).toBe(false);
    expect(mayReceiveCalDavPassword(settings, 'not an address')).toBe(false);
  });

  it('sends it over plain HTTP only when the user insisted, and lets that server move to HTTPS', (): void => {
    const plain: CalDavServerSettings = { ...settings, url: 'http://nas.local:5000/', allowsUnencrypted: true };
    expect(mayReceiveCalDavPassword(plain, 'http://nas.local:5000/dav/')).toBe(true);
    expect(mayReceiveCalDavPassword(plain, 'https://nas.local/dav/')).toBe(true);
    expect(mayReceiveCalDavPassword(plain, 'http://other.local/')).toBe(false);
  });
});
