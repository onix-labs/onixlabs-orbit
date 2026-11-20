import type { DockSuggestion } from './dock-suggestion';

/**
 * The sites offered when docking an app: the ones people most often keep open all day.
 */
export const dockSuggestions: ReadonlyArray<DockSuggestion> = [
  { name: 'WhatsApp', homeUrl: 'https://web.whatsapp.com/', icon: 'brand-whatsapp' },
  { name: 'Notion', homeUrl: 'https://www.notion.so/', icon: 'brand-notion' },
  { name: 'Outlook', homeUrl: 'https://outlook.live.com/mail/', icon: 'brand-windows' },
  { name: 'Gmail', homeUrl: 'https://mail.google.com/', icon: 'brand-gmail' },
  { name: 'Slack', homeUrl: 'https://app.slack.com/client', icon: 'brand-slack' },
  { name: 'Teams', homeUrl: 'https://teams.microsoft.com/', icon: 'brand-teams' },
  { name: 'Discord', homeUrl: 'https://discord.com/app', icon: 'brand-discord' },
  { name: 'Messenger', homeUrl: 'https://www.messenger.com/', icon: 'brand-messenger' },
  { name: 'Telegram', homeUrl: 'https://web.telegram.org/', icon: 'brand-telegram' },
  { name: 'Spotify', homeUrl: 'https://open.spotify.com/', icon: 'brand-spotify' },
];
