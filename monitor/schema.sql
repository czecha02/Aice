-- AICE Monitor: Datenbank-Schema für Cloudflare D1 (Binding "DB").
-- Einmalig ausführen:  npx wrangler d1 execute aice-monitor --remote --file=monitor/schema.sql
-- Zeiten sind Unix-Millisekunden.

CREATE TABLE IF NOT EXISTS nutzer (
  id        INTEGER PRIMARY KEY AUTOINCREMENT,
  email     TEXT NOT NULL UNIQUE,
  status    TEXT NOT NULL DEFAULT 'warte',      -- warte | aktiv | gesperrt (Admins kommen aus MONITOR_ADMINS)
  sprache   TEXT NOT NULL DEFAULT 'de',
  erstellt  INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS login_links (
  hash      TEXT PRIMARY KEY,                   -- SHA-256 des Tokens, der Token selbst wird nie gespeichert
  nutzer_id INTEGER NOT NULL REFERENCES nutzer(id) ON DELETE CASCADE,
  ablauf    INTEGER NOT NULL,
  erstellt  INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS login_links_nutzer ON login_links(nutzer_id, erstellt);

CREATE TABLE IF NOT EXISTS sitzungen (
  hash      TEXT PRIMARY KEY,
  nutzer_id INTEGER NOT NULL REFERENCES nutzer(id) ON DELETE CASCADE,
  ablauf    INTEGER NOT NULL
);

CREATE TABLE IF NOT EXISTS projekte (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  nutzer_id       INTEGER NOT NULL REFERENCES nutzer(id) ON DELETE CASCADE,
  name            TEXT NOT NULL,
  url             TEXT NOT NULL,
  domain          TEXT NOT NULL,
  firma           TEXT NOT NULL DEFAULT '',
  sprache         TEXT NOT NULL DEFAULT 'de',
  intervall_tage  INTEGER NOT NULL DEFAULT 30,
  aktiv           INTEGER NOT NULL DEFAULT 1,
  naechster_lauf  INTEGER,
  letzter_start   INTEGER,
  erstellt        INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS projekte_nutzer ON projekte(nutzer_id);
CREATE INDEX IF NOT EXISTS projekte_faellig ON projekte(aktiv, naechster_lauf);

CREATE TABLE IF NOT EXISTS fragen (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  projekt_id INTEGER NOT NULL REFERENCES projekte(id) ON DELETE CASCADE,
  text       TEXT NOT NULL,
  aktiv      INTEGER NOT NULL DEFAULT 1,
  pos        INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS fragen_projekt ON fragen(projekt_id, pos);

CREATE TABLE IF NOT EXISTS laeufe (
  id         INTEGER PRIMARY KEY AUTOINCREMENT,
  projekt_id INTEGER NOT NULL REFERENCES projekte(id) ON DELETE CASCADE,
  start      INTEGER NOT NULL,
  ende       INTEGER,
  status     TEXT NOT NULL DEFAULT 'laeuft',    -- laeuft | fertig
  gesamt     INTEGER NOT NULL DEFAULT 0,        -- auswertbare Ergebnisse (ohne Fehler)
  genannt    INTEGER NOT NULL DEFAULT 0,
  gemailt    INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS laeufe_projekt ON laeufe(projekt_id, start);
CREATE INDEX IF NOT EXISTS laeufe_status ON laeufe(status);

CREATE TABLE IF NOT EXISTS ergebnisse (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  lauf_id     INTEGER NOT NULL REFERENCES laeufe(id) ON DELETE CASCADE,
  frage_id    INTEGER,
  frage_text  TEXT NOT NULL,
  anbieter    TEXT NOT NULL,                    -- openai | claude
  status      TEXT NOT NULL DEFAULT 'offen',    -- offen | arbeit | fertig | fehler
  genannt     INTEGER,
  platz       INTEGER,
  stattdessen TEXT,                             -- JSON [{name, domain}]
  antwort     TEXT,
  quellen     TEXT,                             -- JSON [{url, titel}]
  versuche    INTEGER NOT NULL DEFAULT 0,
  aktualisiert INTEGER
);
CREATE INDEX IF NOT EXISTS ergebnisse_lauf ON ergebnisse(lauf_id, status);
CREATE INDEX IF NOT EXISTS ergebnisse_offen ON ergebnisse(status, aktualisiert);
