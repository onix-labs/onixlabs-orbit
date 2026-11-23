import { MailBodyKind } from '../mail-body-kind';
import type { MailAddress } from '../mail-address';
import { PretendFolderKey } from './pretend-folder-key';
import type { PretendSeedMessage } from './pretend-seed-message';

const senders: ReadonlyArray<MailAddress> = [
  { name: 'Priya Natarajan', address: 'priya@northwind.example' },
  { name: 'Tom Okafor', address: 'tom.okafor@northwind.example' },
  { name: 'The Weekly Digest', address: 'digest@newsletter.example' },
  { name: 'Sam Rivera', address: 'sam.rivera@fastmail.example' },
];

/**
 * Older mail for the pretend inbox, for trying a long mailbox: `count` read messages, a month old
 * and older, three hours apart. "Older message 1" is the newest of them; the last is the oldest.
 * @param count How many.
 * @returns Returns them.
 */
export function pretendFiller(count: number): ReadonlyArray<PretendSeedMessage> {
  return Array.from({ length: count }, (_unused: unknown, index: number): PretendSeedMessage => {
    const from: MailAddress = senders[index % senders.length] ?? { name: 'Orbit', address: 'orbit@orbit.example' };
    return {
      key: `filler-${String(index + 1)}`,
      folder: PretendFolderKey.Inbox,
      thread: `filler-${String(index + 1)}`,
      from,
      to: [{ name: 'You', address: 'you@orbit.example' }],
      cc: [],
      subject: `Older message ${String(index + 1)}`,
      minutesAgo: 60 * 24 * 30 + index * 180,
      isRead: true,
      isFlagged: false,
      body: { kind: MailBodyKind.Text, content: `Message ${String(index + 1)} of a long mailbox.` },
      attachments: [],
    };
  });
}
