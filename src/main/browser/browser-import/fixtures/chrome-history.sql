-- A Chrome profile's History database, cut down to the tables and columns Orbit reads (Chrome's
-- own schema has more). Times are microseconds since 1601-01-01.
CREATE TABLE urls (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  url LONGVARCHAR,
  title LONGVARCHAR,
  visit_count INTEGER DEFAULT 0 NOT NULL,
  typed_count INTEGER DEFAULT 0 NOT NULL,
  last_visit_time INTEGER NOT NULL,
  hidden INTEGER DEFAULT 0 NOT NULL
);
CREATE TABLE visits (
  id INTEGER PRIMARY KEY,
  url INTEGER NOT NULL,
  visit_time INTEGER NOT NULL,
  from_visit INTEGER,
  transition INTEGER DEFAULT 0 NOT NULL,
  segment_id INTEGER,
  visit_duration INTEGER DEFAULT 0 NOT NULL
);
INSERT INTO urls (id, url, title, visit_count, last_visit_time) VALUES
  (1, 'https://news.example/', 'News', 2, 13411699260000000),
  (2, 'https://shop.example/basket', 'Basket', 1, 13411699200000000),
  (3, 'chrome://settings/', 'Settings', 1, 13411699200000000),
  (4, 'javascript:alert(1)', 'Hostile', 1, 13411699200000000);
-- 2026-01-01T00:00:00Z and a minute later.
INSERT INTO visits (id, url, visit_time) VALUES
  (1, 1, 13411699200000000),
  (2, 1, 13411699260000000),
  (3, 2, 13411699200000000),
  (4, 3, 13411699200000000),
  (5, 4, 13411699200000000);
