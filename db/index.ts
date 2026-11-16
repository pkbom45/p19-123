import { DatabaseSync } from "node:sqlite";
import { existsSync, mkdirSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const DATA_DIR = join(process.cwd(), "data");
const DB_PATH = join(DATA_DIR, "app.db");

let connection: DatabaseSync | null = null;

/** Apply pending drizzle SQL migrations in order (tracked in `_migrations`). */
function migrate(conn: DatabaseSync) {
  conn.exec("CREATE TABLE IF NOT EXISTS _migrations (name TEXT PRIMARY KEY, applied_at TEXT NOT NULL)");
  const applied = new Set(
    (conn.prepare("SELECT name FROM _migrations").all() as { name: string }[]).map((r) => r.name)
  );
  // Databases created before `_migrations` existed already have 0000 applied.
  if (applied.size === 0) {
    const legacy = conn
      .prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name = 'bookings'")
      .get();
    if (legacy) applied.add("0000_brave_blue_marvel.sql");
  }
  const dir = join(process.cwd(), "drizzle");
  if (!existsSync(dir)) return;
  const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = readFileSync(join(dir, file), "utf8");
    conn.exec("BEGIN");
    try {
      for (const statement of sql.split("--> statement-breakpoint")) {
        const trimmed = statement.trim();
        if (trimmed) conn.exec(trimmed);
      }
      conn.prepare("INSERT INTO _migrations (name, applied_at) VALUES (?, ?)").run(file, new Date().toISOString());
      conn.exec("COMMIT");
    } catch (error) {
      conn.exec("ROLLBACK");
      throw error;
    }
  }
}

/** Single shared local SQLite connection (data/app.db). */
export function getDb(): DatabaseSync {
  if (connection) return connection;
  mkdirSync(DATA_DIR, { recursive: true });
  const conn = new DatabaseSync(DB_PATH);
  conn.exec("PRAGMA journal_mode = WAL;");
  migrate(conn);
  connection = conn;
  return conn;
}

/** Run several statements atomically (BEGIN / COMMIT / ROLLBACK). */
export function transaction<T>(run: () => T): T {
  const conn = getDb();
  conn.exec("BEGIN");
  try {
    const result = run();
    conn.exec("COMMIT");
    return result;
  } catch (error) {
    conn.exec("ROLLBACK");
    throw error;
  }
}
