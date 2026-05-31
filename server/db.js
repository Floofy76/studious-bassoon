const Database = require('better-sqlite3');
const path = require('path');
const fs = require('fs');

const DB_PATH = path.join(__dirname, '../data/gardenpro.db');
fs.mkdirSync(path.dirname(DB_PATH), { recursive: true });

const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

function initDb() {
  db.exec(`
    CREATE TABLE IF NOT EXISTS settings (
      key TEXT PRIMARY KEY,
      value TEXT
    );

    CREATE TABLE IF NOT EXISTS clients (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      address TEXT,
      notes TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS projects (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
      name TEXT NOT NULL,
      description TEXT,
      status TEXT DEFAULT 'active',
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS files (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
      type TEXT NOT NULL,
      filename TEXT NOT NULL,
      original_name TEXT,
      description TEXT,
      amount REAL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS price_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      category TEXT NOT NULL,
      name TEXT NOT NULL,
      unit TEXT,
      price REAL NOT NULL,
      description TEXT,
      active INTEGER DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS quotes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      client_id INTEGER REFERENCES clients(id) ON DELETE SET NULL,
      project_id INTEGER REFERENCES projects(id) ON DELETE SET NULL,
      quote_number TEXT NOT NULL UNIQUE,
      status TEXT DEFAULT 'draft',
      notes TEXT,
      gst_rate REAL DEFAULT 0.10,
      valid_days INTEGER DEFAULT 30,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    );

    CREATE TABLE IF NOT EXISTS quote_items (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      quote_id INTEGER REFERENCES quotes(id) ON DELETE CASCADE,
      price_item_id INTEGER REFERENCES price_items(id) ON DELETE SET NULL,
      description TEXT NOT NULL,
      quantity REAL NOT NULL DEFAULT 1,
      unit TEXT,
      unit_price REAL NOT NULL
    );
  `);

  // Default settings
  const settingsInsert = db.prepare(`INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)`);
  settingsInsert.run('business_name', 'My Gardening Business');
  settingsInsert.run('business_phone', '');
  settingsInsert.run('business_email', '');
  settingsInsert.run('business_address', '');
  settingsInsert.run('business_abn', '');
  settingsInsert.run('quote_terms', 'Quote valid for 30 days. 50% deposit required to commence work. Final payment due on completion.');

  // Seed price list if empty
  const count = db.prepare('SELECT COUNT(*) as count FROM price_items').get();
  if (count.count === 0) {
    const insert = db.prepare(`
      INSERT INTO price_items (category, name, unit, price, description) VALUES (?, ?, ?, ?, ?)
    `);
    const seed = db.transaction(() => {
      const items = [
        ['Labour', 'General Garden Maintenance', 'per hour', 65, 'General weeding, pruning and tidying'],
        ['Labour', 'Lawn Mowing', 'per visit', 80, 'Standard residential lawn mowing'],
        ['Labour', 'Hedge Trimming', 'per hour', 70, 'Hedge and shrub shaping'],
        ['Labour', 'Garden Design Consultation', 'per hour', 120, 'On-site design consultation and planning'],
        ['Labour', 'Planting & Installation', 'per hour', 65, 'Plant installation and soil preparation'],
        ['Labour', 'Irrigation Installation', 'per hour', 85, 'Drip or spray irrigation setup'],
        ['Labour', 'Tree Stump Grinding', 'each', 250, 'Stump ground to below ground level'],
        ['Labour', 'Rubbish Removal', 'per hour', 75, 'Green waste removal and disposal'],
        ['Materials', 'Garden Soil (30L bag)', 'each', 12, 'Premium garden mix'],
        ['Materials', 'Mulch (30L bag)', 'each', 10, 'Hardwood mulch'],
        ['Materials', 'Compost (25L bag)', 'each', 14, 'Premium compost blend'],
        ['Materials', 'Slow-Release Fertiliser', 'each', 28, 'Granular slow-release fertiliser'],
        ['Materials', 'Groundcover Plant', 'each', 15, 'Small groundcover, tube stock'],
        ['Materials', 'Shrub – Small (up to 30cm)', 'each', 28, ''],
        ['Materials', 'Shrub – Medium (30–60cm)', 'each', 48, ''],
        ['Materials', 'Shrub – Large (60cm+)', 'each', 85, ''],
        ['Materials', 'Tree – Small (up to 1m)', 'each', 95, ''],
        ['Materials', 'Tree – Advanced', 'each', 280, 'Advanced specimen tree'],
        ['Materials', 'Turf Supply & Lay', 'per m²', 38, 'Buffalo turf supplied and laid'],
        ['Materials', 'Pavers (standard)', 'per m²', 65, 'Concrete pavers supplied and laid'],
        ['Equipment', 'Skip Bin – 2m³', 'each', 350, 'Green waste skip bin hire'],
        ['Equipment', 'Skip Bin – 4m³', 'each', 480, 'Large green waste skip bin hire'],
      ];
      for (const item of items) insert.run(item);
    });
    seed();
  }
}

module.exports = { db, initDb };
