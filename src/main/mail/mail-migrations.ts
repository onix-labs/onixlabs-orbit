import type { Migration } from '../storage/migration';

/**
 * The mail part's migrations (versions 200–299): the accounts it signs in to, its own settings, and
 * the local copy of recent mail. Tokens and passwords are never here; they are in `secrets`.
 */
export const mailMigrations: ReadonlyArray<Migration> = [
  {
    version: 200,
    description: 'Accounts and sign-in settings, with the pretend account',
    statements: [
      `CREATE TABLE mail_accounts (
        id TEXT PRIMARY KEY,
        provider TEXT NOT NULL,
        email TEXT NOT NULL,
        display_name TEXT NOT NULL,
        capabilities TEXT NOT NULL,
        needs_sign_in INTEGER NOT NULL DEFAULT 0,
        added_at INTEGER NOT NULL
      )`,
      'CREATE TABLE mail_settings (key TEXT PRIMARY KEY, value TEXT NOT NULL)',
      `INSERT INTO mail_accounts (id, provider, email, display_name, capabilities, needs_sign_in, added_at)
       VALUES ('account-pretend', 'pretend', 'you@orbit.example', 'Pretend inbox', '["mail"]', 0, 0)`,
    ],
  },
  {
    version: 201,
    description: 'The local copy of recent mail',
    statements: [
      `CREATE TABLE mail_folders (
        account_id TEXT NOT NULL,
        id TEXT NOT NULL,
        name TEXT NOT NULL,
        role TEXT NOT NULL,
        unread_count INTEGER NOT NULL,
        total_count INTEGER NOT NULL,
        position INTEGER NOT NULL,
        sync_cursor TEXT,
        synced_at INTEGER,
        PRIMARY KEY (account_id, id)
      )`,
      `CREATE TABLE mail_messages (
        account_id TEXT NOT NULL,
        id TEXT NOT NULL,
        folder_id TEXT NOT NULL,
        thread_id TEXT NOT NULL,
        from_name TEXT NOT NULL,
        from_address TEXT NOT NULL,
        to_json TEXT NOT NULL,
        subject TEXT NOT NULL,
        preview TEXT NOT NULL,
        received_at TEXT NOT NULL,
        is_read INTEGER NOT NULL,
        is_flagged INTEGER NOT NULL,
        has_attachments INTEGER NOT NULL,
        PRIMARY KEY (account_id, id)
      )`,
      'CREATE INDEX mail_messages_by_folder ON mail_messages (account_id, folder_id, received_at DESC)',
      'CREATE INDEX mail_messages_by_time ON mail_messages (received_at DESC)',
      `CREATE TABLE mail_bodies (
        account_id TEXT NOT NULL,
        message_id TEXT NOT NULL,
        detail_json TEXT NOT NULL,
        body_text TEXT NOT NULL,
        fetched_at INTEGER NOT NULL,
        PRIMARY KEY (account_id, message_id)
      )`,
      'CREATE TABLE mail_trusted_senders (address TEXT PRIMARY KEY, added_at INTEGER NOT NULL)',
    ],
  },
  {
    version: 202,
    description: 'A message in several folders, as Gmail labels are; when each folder first caught up',
    statements: [
      `CREATE TABLE mail_message_folders (
        account_id TEXT NOT NULL,
        message_id TEXT NOT NULL,
        folder_id TEXT NOT NULL,
        PRIMARY KEY (account_id, message_id, folder_id)
      )`,
      'CREATE INDEX mail_message_folders_by_folder ON mail_message_folders (account_id, folder_id)',
      // Every message kept so far is in the one folder it was saved under.
      `INSERT INTO mail_message_folders (account_id, message_id, folder_id)
       SELECT account_id, id, folder_id FROM mail_messages`,
      'ALTER TABLE mail_folders ADD COLUMN caught_up_at INTEGER',
      // A folder synced before had finished its first pass, or new mail in it would never be announced.
      'UPDATE mail_folders SET caught_up_at = synced_at WHERE synced_at IS NOT NULL',
    ],
  },
  {
    version: 203,
    description: 'People the user has written to or heard from, for address suggestions',
    statements: [
      `CREATE TABLE mail_contacts (
        address TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        uses INTEGER NOT NULL,
        last_used_at INTEGER NOT NULL
      )`,
      'CREATE INDEX mail_contacts_by_use ON mail_contacts (uses DESC, last_used_at DESC)',
    ],
  },
  {
    version: 204,
    description: 'Messages being written, kept here as they are typed',
    statements: [
      `CREATE TABLE mail_local_drafts (
        local_id TEXT PRIMARY KEY,
        account_id TEXT NOT NULL,
        mail_json TEXT NOT NULL,
        remote_id TEXT,
        saved_at INTEGER NOT NULL
      )`,
    ],
  },
  {
    version: 205,
    description: 'How far back each folder has been fetched',
    statements: [
      'ALTER TABLE mail_folders ADD COLUMN older_cursor TEXT',
      'ALTER TABLE mail_folders ADD COLUMN older_done INTEGER NOT NULL DEFAULT 0',
    ],
  },
  {
    version: 206,
    description: 'The folder each folder sits in',
    statements: ['ALTER TABLE mail_folders ADD COLUMN parent_id TEXT'],
  },
  {
    version: 207,
    description: 'Changes made offline, waiting to go; when each downloaded message was last read',
    statements: [
      `CREATE TABLE mail_outbox (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        account_id TEXT NOT NULL,
        kind TEXT NOT NULL,
        payload TEXT NOT NULL,
        created_at INTEGER NOT NULL,
        attempts INTEGER NOT NULL DEFAULT 0,
        last_error TEXT
      )`,
      'ALTER TABLE mail_bodies ADD COLUMN used_at INTEGER',
    ],
  },
  {
    version: 208,
    description: 'Messages held for Undo or sent later, and messages snoozed',
    statements: [
      'ALTER TABLE mail_outbox ADD COLUMN not_before INTEGER',
      `CREATE TABLE mail_scheduled (
        schedule_id TEXT PRIMARY KEY,
        account_id TEXT NOT NULL,
        send_at INTEGER NOT NULL,
        mail_json TEXT NOT NULL
      )`,
      `CREATE TABLE mail_snoozes (
        account_id TEXT NOT NULL,
        message_id TEXT NOT NULL,
        until INTEGER NOT NULL,
        subject TEXT NOT NULL,
        sender TEXT NOT NULL,
        PRIMARY KEY (account_id, message_id)
      )`,
    ],
  },
  {
    version: 209,
    description: 'iCloud mail, and the mail servers of other accounts',
    statements: [
      `UPDATE mail_accounts SET capabilities = '["mail","calendar"]' WHERE provider = 'icloud'`,
      `CREATE TABLE mail_servers (
        account_id TEXT PRIMARY KEY,
        settings_json TEXT NOT NULL
      )`,
    ],
  },
  {
    version: 210,
    description: 'The inbox tab each message is in (Focused, Promotions)',
    statements: ['ALTER TABLE mail_messages ADD COLUMN category TEXT'],
  },
  {
    version: 211,
    description: 'The CalDAV servers of other calendar accounts',
    statements: [
      `CREATE TABLE caldav_servers (
        account_id TEXT PRIMARY KEY,
        settings_json TEXT NOT NULL
      )`,
    ],
  },
];
