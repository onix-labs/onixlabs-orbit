import type { Migration } from '../../storage/migration';

/**
 * The browser's migrations, in versions 100 to 149 (the app dock has 150 to 199). A released
 * migration is never edited.
 */
export const browserMigrations: ReadonlyArray<Migration> = [
  {
    version: 100,
    description: 'Browser history',
    statements: [
      'CREATE TABLE history_visits (id INTEGER PRIMARY KEY AUTOINCREMENT, url TEXT NOT NULL, title TEXT NOT NULL, visited_at INTEGER NOT NULL)',
      'CREATE INDEX history_visits_visited_at ON history_visits (visited_at)',
      'CREATE INDEX history_visits_url ON history_visits (url)',
    ],
  },
  {
    version: 101,
    description: 'Bookmarks, with the bookmarks bar and the other bookmarks',
    statements: [
      'CREATE TABLE bookmarks (id TEXT PRIMARY KEY, parent_id TEXT, kind TEXT NOT NULL, title TEXT NOT NULL, url TEXT, position INTEGER NOT NULL, created_at INTEGER NOT NULL)',
      'CREATE INDEX bookmarks_parent ON bookmarks (parent_id, position)',
      "INSERT INTO bookmarks (id, parent_id, kind, title, url, position, created_at) VALUES ('bar', NULL, 'folder', 'Bookmarks Bar', NULL, 0, 0)",
      "INSERT INTO bookmarks (id, parent_id, kind, title, url, position, created_at) VALUES ('other', NULL, 'folder', 'Other Bookmarks', NULL, 1, 0)",
    ],
  },
  {
    version: 102,
    description: 'Answers to sites’ permission requests',
    statements: [
      'CREATE TABLE site_permissions (origin TEXT NOT NULL, permission TEXT NOT NULL, decision TEXT NOT NULL, PRIMARY KEY (origin, permission))',
    ],
  },
  {
    version: 103,
    description: 'Zoom per site',
    statements: ['CREATE TABLE site_zoom (host TEXT PRIMARY KEY, factor REAL NOT NULL)'],
  },
  {
    version: 104,
    description: 'The browser windows and tabs to restore after a restart',
    statements: ['CREATE TABLE browser_session (id INTEGER PRIMARY KEY CHECK (id = 1), state TEXT NOT NULL)'],
  },
  {
    version: 105,
    description: 'How the browser searches: the engine, and whether to ask for suggestions',
    statements: ['CREATE TABLE browser_search_settings (id INTEGER PRIMARY KEY CHECK (id = 1), state TEXT NOT NULL)'],
  },
  {
    version: 106,
    description: 'The sites the user gives another User-Agent, over Orbit’s built-in ones',
    statements: [
      'CREATE TABLE user_agent_rules (host TEXT PRIMARY KEY, preset TEXT NOT NULL, created_at INTEGER NOT NULL)',
    ],
  },
  {
    version: 107,
    description: 'The side panel’s width and folded sections',
    statements: ['CREATE TABLE browser_layout (id INTEGER PRIMARY KEY CHECK (id = 1), state TEXT NOT NULL)'],
  },
  {
    version: 108,
    description: 'Site icons, for bookmarks',
    statements: [
      'CREATE TABLE site_icons (host TEXT PRIMARY KEY, icon_url TEXT NOT NULL, source_url TEXT NOT NULL, updated_at INTEGER NOT NULL)',
    ],
  },
  {
    version: 109,
    description: 'The sites allowed to open links in another app without asking, by scheme',
    statements: [
      'CREATE TABLE browser_app_link_answers (origin TEXT NOT NULL, scheme TEXT NOT NULL, PRIMARY KEY (origin, scheme))',
    ],
  },
  {
    version: 110,
    description: 'The sites that asked for secure connections only (HSTS), as Orbit has seen them',
    statements: [
      'CREATE TABLE browser_hsts_hosts (host TEXT PRIMARY KEY, include_subdomains INTEGER NOT NULL, expires_at INTEGER NOT NULL)',
    ],
  },
  {
    version: 111,
    description: 'The browser’s own preferences, such as what PDF links do',
    statements: ['CREATE TABLE browser_preferences (id INTEGER PRIMARY KEY CHECK (id = 1), state TEXT NOT NULL)'],
  },
  {
    version: 112,
    description: 'The sites the user turned ad and tracker blocking off for',
    statements: ['CREATE TABLE browser_blocking_exceptions (host TEXT PRIMARY KEY)'],
  },
  {
    version: 113,
    description: 'The sites allowed to open pop-ups without a click',
    statements: ['CREATE TABLE browser_popup_sites (host TEXT PRIMARY KEY)'],
  },
  {
    version: 114,
    description: 'The sites where other sites’ cookies are let through while they are blocked',
    statements: ['CREATE TABLE browser_cookie_exceptions (host TEXT PRIMARY KEY)'],
  },
  {
    version: 115,
    description: 'Saved sign-ins for sites (their passwords are secrets), and the sites never to save one for',
    statements: [
      'CREATE TABLE browser_logins (id TEXT PRIMARY KEY, origin TEXT NOT NULL, username TEXT NOT NULL, ' +
        'created_at INTEGER NOT NULL, last_used_at INTEGER, UNIQUE (origin, username))',
      'CREATE INDEX browser_logins_origin ON browser_logins (origin)',
      'CREATE TABLE browser_login_never_sites (origin TEXT PRIMARY KEY)',
    ],
  },
  {
    version: 116,
    description:
      'Bookmarks become one list: what was on the bookmarks bar, then the other bookmarks, move under one root',
    statements: [
      "INSERT OR IGNORE INTO bookmarks (id, parent_id, kind, title, url, position, created_at) VALUES ('root', NULL, 'folder', 'Bookmarks', NULL, 0, 0)",
      // The new places are worked out first, so the update never reads rows it has already moved.
      'CREATE TABLE bookmarks_to_root AS SELECT id, ' +
        "ROW_NUMBER() OVER (ORDER BY CASE parent_id WHEN 'bar' THEN 0 ELSE 1 END, position, rowid) - 1 + " +
        "(SELECT COUNT(*) FROM bookmarks WHERE parent_id = 'root') AS position " +
        "FROM bookmarks WHERE parent_id IN ('bar', 'other')",
      "UPDATE bookmarks SET parent_id = 'root', " +
        'position = (SELECT moved.position FROM bookmarks_to_root moved WHERE moved.id = bookmarks.id) ' +
        'WHERE id IN (SELECT id FROM bookmarks_to_root)',
      'DROP TABLE bookmarks_to_root',
      "DELETE FROM bookmarks WHERE id IN ('bar', 'other')",
    ],
  },
];
