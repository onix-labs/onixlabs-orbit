import type { SelectOption } from '@pebble/components/select/select-option';
import { DockUnreadSource } from '@shared/dock/dock-unread-source';

/**
 * The signals a docked app's unread count can follow.
 */
export const dockUnreadSourceOptions: ReadonlyArray<SelectOption> = [
  { value: DockUnreadSource.Automatic, label: "Automatic (the site's title or badge, else its notifications)" },
  { value: DockUnreadSource.Title, label: 'The page title' },
  { value: DockUnreadSource.Badge, label: "The site's badge" },
  { value: DockUnreadSource.Notifications, label: 'Notifications only' },
  { value: DockUnreadSource.None, label: "Don't show a count" },
];

/**
 * What each choice means, shown under the choice. Some sites count things in their title the user
 * doesn't care about, as YouTube's "(99+)" for new videos.
 */
export const dockUnreadSourceHints: Readonly<Record<DockUnreadSource, string>> = {
  [DockUnreadSource.Automatic]:
    "The larger of the page title's count and the site's badge. A title such as YouTube's \"(99+)\" counts too.",
  [DockUnreadSource.Title]: 'The number in the page title, as "(3) WhatsApp", even when the site shows no badge.',
  [DockUnreadSource.Badge]: 'The count or dot the site sets for its app; the title is ignored, so YouTube shows none.',
  [DockUnreadSource.Notifications]: "The notifications the site sent since you last looked, as YouTube's new videos.",
  [DockUnreadSource.None]: 'No count for this app. Its notifications still show; mute it to stop them.',
};
