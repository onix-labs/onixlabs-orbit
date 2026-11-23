import { pretendAccount } from '@shared/accounts/pretend-account';
import type { MailMessage } from '@shared/mail/mail-message';
import type { MailMessageSummary } from '@shared/mail/mail-message-summary';
import { describe, expect, it } from 'vitest';

import { HttpMethod } from '../../net/http-method';
import { ScriptedHttpClient } from '../../net/scripted-http-client';
import { MailTestRig } from '../../testing/mail-test-rig';
import { HttpOneClickUnsubscriber } from './http-one-click-unsubscriber';

async function messageAbout(rig: MailTestRig, words: string, subject: string): Promise<MailMessageSummary> {
  const found: MailMessageSummary | undefined = (await rig.service.search({ query: words, limit: 10 })).find(
    (message: MailMessageSummary): boolean => message.subject === subject,
  );
  if (found === undefined) {
    throw new Error(`No message ${subject}.`);
  }
  return found;
}

describe('unsubscribing', (): void => {
  it('reads the newsletter’s List-Unsubscribe header, and leaves in one click', async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create();
    await rig.synchronizer.syncAll();
    const newsletter: MailMessageSummary = await messageAbout(rig, 'calm interfaces', 'Issue 142: Calm interfaces');

    const message: MailMessage = await rig.service.getMessage({
      accountId: pretendAccount.id,
      messageId: newsletter.id,
    });

    expect(message.unsubscribe).toEqual({
      web: 'https://weekindesign.example/unsubscribe?u=4471',
      mailto: 'mailto:leave@weekindesign.example?subject=unsubscribe',
      isOneClick: true,
    });
    await expect(rig.service.unsubscribe({ accountId: pretendAccount.id, messageId: newsletter.id })).resolves.toBe(
      true,
    );
  });

  it('refuses one click for a message that offers none', async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create();
    await rig.synchronizer.syncAll();
    const dinner: MailMessageSummary = await messageAbout(rig, 'dinner', 'Dinner on Saturday?');

    await expect(rig.service.unsubscribe({ accountId: pretendAccount.id, messageId: dinner.id })).rejects.toThrow(
      'can’t be unsubscribed from in one click',
    );
  });

  it('posts the one form field RFC 8058 asks for, follows no redirect, and only over HTTPS', async (): Promise<void> => {
    const http: ScriptedHttpClient = new ScriptedHttpClient();
    http.reply({ method: HttpMethod.Post, url: /news\.example\/u$/, status: 200, body: '' });
    const unsubscriber: HttpOneClickUnsubscriber = new HttpOneClickUnsubscriber(http);

    await unsubscriber.post('https://news.example/u');

    expect(http.sent[0]).toMatchObject({
      body: 'List-Unsubscribe=One-Click',
      manualRedirects: true,
      headers: { 'content-type': 'application/x-www-form-urlencoded' },
    });
    expect(http.sent[0]?.headers['cookie']).toBeUndefined();
    await expect(unsubscriber.post('http://news.example/u')).rejects.toThrow();
  });

  it('shows a message’s source, headers first', async (): Promise<void> => {
    const rig: MailTestRig = await MailTestRig.create();
    await rig.synchronizer.syncAll();
    const kickoff: MailMessageSummary = await messageAbout(rig, 'kickoff', 'Project kickoff on Monday');

    const source: string = await rig.service.source({ accountId: pretendAccount.id, messageId: kickoff.id });

    expect(source.startsWith('From: "Priya Natarajan"')).toBe(true);
    expect(source).toContain('Subject: Project kickoff on Monday');
  });
});
