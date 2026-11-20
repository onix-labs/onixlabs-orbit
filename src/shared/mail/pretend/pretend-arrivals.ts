import type { MailAddress } from '../mail-address';
import { MailBodyKind } from '../mail-body-kind';
import { PretendFolderKey } from './pretend-folder-key';
import type { PretendSeedMessage } from './pretend-seed-message';

const you: MailAddress = { name: 'You', address: 'you@orbit.example' };

/**
 * Messages that "arrive" in the pretend inbox one per sync after the first, so new mail can be seen
 * arriving, and agents woken, without a real account.
 */
export const pretendArrivals: ReadonlyArray<PretendSeedMessage> = [
  {
    key: 'arrival-budget',
    folder: PretendFolderKey.Inbox,
    thread: 'budget',
    from: { name: 'Priya Natarajan', address: 'priya@northwind.example' },
    to: [you],
    cc: [],
    subject: 'Quick question about the budget',
    minutesAgo: 0,
    isRead: false,
    isFlagged: false,
    body: {
      kind: MailBodyKind.Text,
      content: 'Do we still have room in the Q4 budget for the user research sessions? Need to know by Friday.',
    },
    attachments: [],
  },
  {
    key: 'arrival-zoom',
    folder: PretendFolderKey.Inbox,
    thread: 'interview',
    from: { name: 'Lena Fischer', address: 'lena@contoso.example' },
    to: [you],
    cc: [],
    subject: 'Interview panel tomorrow',
    minutesAgo: 0,
    isRead: false,
    isFlagged: false,
    body: {
      kind: MailBodyKind.Html,
      content:
        '<p>Can you join the interview panel tomorrow at 11?</p><p>Zoom: <a href="https://contoso.zoom.us/j/93812004417?pwd=dGVzdA">https://contoso.zoom.us/j/93812004417</a></p>',
    },
    attachments: [],
  },
];
