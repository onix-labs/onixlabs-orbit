import { describe, expect, it } from 'vitest';

import { type ClientCertificate, ClientCertificateChooser } from './client-certificate-chooser';

const work: ClientCertificate = { subjectName: 'Ada', issuerName: 'Work CA', fingerprint: 'sha256/work' };
const bank: ClientCertificate = { subjectName: 'Ada', issuerName: 'Bank CA', fingerprint: 'sha256/bank' };

describe('ClientCertificateChooser', (): void => {
  it('asks before sending a certificate, and remembers the answer for the site', async (): Promise<void> => {
    const asked: Array<string> = [];
    const chooser: ClientCertificateChooser = new ClientCertificateChooser(
      async (host: string): Promise<ClientCertificate | undefined> => {
        asked.push(host);
        return Promise.resolve(bank);
      },
    );
    expect(await chooser.choose('https://portal.example/login', [work, bank])).toEqual(bank);
    expect(await chooser.choose('https://portal.example/other', [work, bank])).toEqual(bank);
    expect(asked).toEqual(['portal.example']);
  });

  it('sends nothing when the user says not to, or the site offers nothing to choose', async (): Promise<void> => {
    let asks: number = 0;
    const chooser: ClientCertificateChooser = new ClientCertificateChooser(async (): Promise<undefined> => {
      asks++;
      return Promise.resolve(undefined);
    });
    expect(await chooser.choose('https://tracker.example/', [work])).toBeUndefined();
    expect(await chooser.choose('https://tracker.example/', [work])).toBeUndefined();
    expect(await chooser.choose('https://empty.example/', [])).toBeUndefined();
    expect(asks).toBe(1);
  });
});
