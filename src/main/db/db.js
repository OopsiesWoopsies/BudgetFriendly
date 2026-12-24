import Database from 'better-sqlite3';
import { app } from 'electron';
import path from 'path';

const isDev = !app.isPackaged && import.meta.env?.DEV;
const dbName = isDev ? 'test-budgets.db' : 'budgets.db';

const dbPath = path.join(app.getPath('userData'), dbName);
const db = new Database(dbPath);

db.pragma('foreign_keys = ON');

// Creates tables and indexes
db.prepare(
  `
    CREATE TABLE IF NOT EXISTS budget_sheets (
        id TEXT PRIMARY KEY,
        title TEXT,
        created_at TEXT NOT NULL,
        period TEXT NOT NULL
    );
`
).run();

db.prepare(
  `
    CREATE TABLE IF NOT EXISTS category (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        budget_sheet_id TEXT NOT NULL,
        FOREIGN KEY (budget_sheet_id) REFERENCES budget_sheets(id) ON DELETE CASCADE
    );
`
).run();

db.prepare(
  `
    CREATE TABLE IF NOT EXISTS entries (
        id TEXT PRIMARY KEY,
        name TEXT,
        category_id TEXT,
        cost INTEGER NOT NULL CHECK (cost >= 0 AND cost <= 9007199254740991),
        date TEXT NOT NULL,
        budget_sheet_id TEXT NOT NULL,
        FOREIGN KEY (category_id) REFERENCES category(id) ON DELETE SET NULL,
        FOREIGN KEY (budget_sheet_id) REFERENCES budget_sheets(id) ON DELETE CASCADE
    );
`
).run();

db.prepare(
  `
    CREATE TABLE IF NOT EXISTS budget_amounts (
      id TEXT PRIMARY KEY,
      amount INTEGER NOT NULL,
      effective_from TEXT NOT NULL,
      effective_to TEXT,
      budget_sheet_id TEXT NOT NULL,
      FOREIGN KEY (budget_sheet_id) REFERENCES budget_sheets(id) ON DELETE CASCADE,
      CHECK (amount >= 0 AND (effective_to IS NULL OR effective_to >= effective_from)),
      UNIQUE(budget_sheet_id, effective_from)
    );
  `
).run();

db.prepare(
  `
    CREATE TABLE IF NOT EXISTS custom_themes (
      id TEXT PRIMARY KEY,
      name TEXT,
      background_hex TEXT,
      primary_hex TEXT,
      secondary_hex TEXT,
      tertiary_hex TEXT
    );
  `
).run();

db.prepare('CREATE INDEX IF NOT EXISTS idx_entries_date ON entries(date);').run();

db.prepare('CREATE INDEX IF NOT EXISTS idx_entries_category ON entries(category_id);').run();

db.prepare(
  'CREATE INDEX IF NOT EXISTS idx_entries_sheet_date ON entries(budget_sheet_id, date);'
).run();

db.prepare(
  'CREATE INDEX IF NOT EXISTS idx_budget_amounts ON budget_amounts(budget_sheet_id, effective_from, effective_to)'
).run();

export default db;

app.on('before-quit', () => {
  db.close();
});
