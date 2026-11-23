-- A Firefox profile's places.sqlite, cut down to the tables and columns Orbit reads (Firefox's own
-- schema has more). Times are microseconds since 1970.
CREATE TABLE moz_places (
  id INTEGER PRIMARY KEY,
  url LONGVARCHAR,
  title LONGVARCHAR,
  visit_count INTEGER DEFAULT 0,
  hidden INTEGER DEFAULT 0 NOT NULL,
  last_visit_date INTEGER,
  guid TEXT
);
CREATE TABLE moz_historyvisits (
  id INTEGER PRIMARY KEY,
  from_visit INTEGER,
  place_id INTEGER,
  visit_date INTEGER,
  visit_type INTEGER
);
CREATE TABLE moz_bookmarks (
  id INTEGER PRIMARY KEY,
  type INTEGER,
  fk INTEGER DEFAULT NULL,
  parent INTEGER,
  position INTEGER,
  title LONGVARCHAR,
  guid TEXT UNIQUE
);
INSERT INTO moz_places (id, url, title, visit_count, last_visit_date) VALUES
  (1, 'https://mozilla.example/', 'Mozilla', 1, 1767225600000000),
  (2, 'https://docs.example/guide', 'Guide', 1, 1767225660000000),
  (3, 'place:sort=8', 'Most visited', 0, NULL),
  (4, 'file:///etc/passwd', 'A file', 1, 1767225600000000);
INSERT INTO moz_historyvisits (id, place_id, visit_date, visit_type) VALUES
  (1, 1, 1767225600000000, 1),
  (2, 2, 1767225660000000, 1),
  (3, 4, 1767225600000000, 1);
-- The roots, then a toolbar bookmark, a folder in the menu with one inside, a smart query, and a
-- tag (left out).
INSERT INTO moz_bookmarks (id, type, fk, parent, position, title, guid) VALUES
  (1, 2, NULL, 0, 0, '', 'root________'),
  (2, 2, NULL, 1, 0, 'menu', 'menu________'),
  (3, 2, NULL, 1, 1, 'toolbar', 'toolbar_____'),
  (4, 2, NULL, 1, 2, 'tags', 'tags________'),
  (5, 2, NULL, 1, 3, 'unfiled', 'unfiled_____'),
  (6, 2, NULL, 1, 4, 'mobile', 'mobile______'),
  (10, 1, 1, 3, 0, 'Mozilla', 'aaaaaaaaaaaa'),
  (11, 2, NULL, 2, 0, 'Reading', 'bbbbbbbbbbbb'),
  (12, 1, 2, 11, 0, 'The guide', 'cccccccccccc'),
  (13, 1, 3, 3, 1, 'Most visited', 'dddddddddddd'),
  (14, 2, NULL, 4, 0, 'a-tag', 'eeeeeeeeeeee'),
  (15, 1, 1, 14, 0, NULL, 'ffffffffffff');
