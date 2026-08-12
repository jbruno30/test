import Database from "better-sqlite3";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "..", "data");
fs.mkdirSync(dataDir, { recursive: true });

export const db = new Database(path.join(dataDir, "rfq.sqlite"));
db.pragma("journal_mode = WAL");
db.pragma("foreign_keys = ON");

db.exec(`
CREATE TABLE IF NOT EXISTS products (
  id TEXT PRIMARY KEY,
  sku TEXT NOT NULL UNIQUE,
  name TEXT NOT NULL,
  description TEXT NOT NULL,
  category TEXT NOT NULL,
  unitPrice REAL NOT NULL,
  uom TEXT NOT NULL,
  keywords TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS quotes (
  id TEXT PRIMARY KEY,
  status TEXT NOT NULL DEFAULT 'draft',
  sourceFilename TEXT,
  customerName TEXT,
  createdAt TEXT NOT NULL,
  updatedAt TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS quote_lines (
  id TEXT PRIMARY KEY,
  quoteId TEXT NOT NULL REFERENCES quotes(id) ON DELETE CASCADE,
  lineNumber INTEGER NOT NULL,
  sourceText TEXT NOT NULL,
  sourceQuantity REAL NOT NULL,
  matchedProductId TEXT REFERENCES products(id),
  matchType TEXT NOT NULL,
  confidence INTEGER NOT NULL,
  explanation TEXT NOT NULL DEFAULT '',
  unitPrice REAL NOT NULL DEFAULT 0,
  quantity REAL NOT NULL,
  lineTotal REAL NOT NULL DEFAULT 0,
  notes TEXT NOT NULL DEFAULT ''
);

CREATE TABLE IF NOT EXISTS chat_messages (
  id TEXT PRIMARY KEY,
  role TEXT NOT NULL,
  text TEXT NOT NULL,
  attachmentName TEXT,
  quoteId TEXT REFERENCES quotes(id),
  createdAt TEXT NOT NULL
);
`);
