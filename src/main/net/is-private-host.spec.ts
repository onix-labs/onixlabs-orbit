import { describe, expect, it } from 'vitest';

import { isPrivateHost } from './is-private-host';

function hostOf(address: string): string {
  return new URL(address).hostname;
}

describe('isPrivateHost', (): void => {
  it('catches loopback, private, link-local and metadata addresses, however they are written', (): void => {
    const addresses: ReadonlyArray<string> = [
      'http://127.0.0.1/',
      'http://localhost/',
      'http://[::1]/',
      'http://0/',
      'http://2130706433/',
      'http://0x7f.0.0.1/',
      'http://169.254.169.254/latest/meta-data/',
      'http://10.0.0.1/',
      'http://172.20.1.1/',
      'http://192.168.1.10/',
      'http://[::ffff:169.254.169.254]/',
      'http://[fe80::1]/',
      'http://[fd00::5]/',
      'http://nas.local/',
      'http://metadata.google.internal/',
    ];
    for (const address of addresses) {
      expect(isPrivateHost(hostOf(address)), address).toBe(true);
    }
  });

  it('lets public hosts through', (): void => {
    for (const address of ['https://caldav.fastmail.com/', 'https://93.184.216.34/', 'https://[2606:4700::1]/']) {
      expect(isPrivateHost(hostOf(address)), address).toBe(false);
    }
  });
});
