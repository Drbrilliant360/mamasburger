import Database from "better-sqlite3";
import { closeSync, mkdirSync, openSync } from "node:fs";
import { dirname, resolve } from "node:path";

export type Db = Database.Database;

/** One entry per schema version, applied in order. Never edit an entry that has shipped: add another. */
const migrations: string[] = [
  `
  CREATE TABLE orders (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    number          TEXT    NOT NULL,
    token_hash      TEXT    NOT NULL UNIQUE,
    token_salt      TEXT    NOT NULL,
    idempotency_hash TEXT   NOT NULL UNIQUE,
    request_hash    TEXT    NOT NULL,
    status          TEXT    NOT NULL DEFAULT 'placed'
      CHECK (status IN ('placed','preparing','ready','out_for_delivery','completed','cancelled')),
    type            TEXT    NOT NULL CHECK (type IN ('delivery','takeaway')),
    payment         TEXT    NOT NULL CHECK (payment IN ('cash')),
    name            TEXT    NOT NULL,
    phone           TEXT    NOT NULL,
    area            TEXT,
    address_details TEXT,
    note            TEXT,
    lines           TEXT    NOT NULL,
    total           INTEGER NOT NULL CHECK (total >= 0),
    created_at      INTEGER NOT NULL,
    updated_at      INTEGER NOT NULL,
    CHECK (type <> 'delivery' OR area IS NOT NULL),
    CHECK (type <> 'takeaway' OR status <> 'out_for_delivery')
  );
  CREATE INDEX orders_status ON orders (status, id);
  CREATE INDEX orders_number ON orders (number);

  CREATE TABLE sold_out_items (
    item_id    TEXT PRIMARY KEY,
    created_at INTEGER NOT NULL
  ) WITHOUT ROWID;

  CREATE TABLE staff_sessions (
    token_hash TEXT PRIMARY KEY,
    expires_at INTEGER NOT NULL
  ) WITHOUT ROWID;
  `,
];

export const SCHEMA_VERSION = migrations.length;

export function openDb(path: string): Db {
  if (path !== ":memory:") {
    mkdirSync(dirname(path), { recursive: true, mode: 0o700 });
    // Names and addresses: a new file is readable only by us, even in a shared folder. SQLite copies this to its other files.
    closeSync(openSync(path, "a", 0o600));
  }
  const db = new Database(path);
  try {
    db.pragma("busy_timeout = 5000");
    db.pragma("journal_mode = WAL");
    // An accepted order must survive a power cut.
    db.pragma("synchronous = FULL");
    db.pragma("foreign_keys = ON");
    // The version is read inside the write lock, so two processes starting together cannot both migrate.
    db.transaction(() => {
      const version = db.pragma("user_version", { simple: true }) as number;
      if (version > SCHEMA_VERSION) {
        throw new Error(`Database schema ${version} is newer than this app supports (${SCHEMA_VERSION}).`);
      }
      for (const sql of migrations.slice(version)) db.exec(sql);
      if (version < SCHEMA_VERSION) db.pragma(`user_version = ${SCHEMA_VERSION}`);
    }).immediate();
    return db;
  } catch (error) {
    db.close();
    throw error;
  }
}

// On globalThis because Next may load this module more than once in one process.
const store = globalThis as typeof globalThis & { __orderDb?: Db };

/** Opens on first use, so importing this file (as `next build` does) never touches the disk. */
export function getDb(): Db {
  return (store.__orderDb ??= openDb(
    resolve(/* turbopackIgnore: true */ process.cwd(), process.env.DATABASE_PATH || "./data/orders.db"),
  ));
}

export function closeDb(): void {
  store.__orderDb?.close();
  store.__orderDb = undefined;
}
