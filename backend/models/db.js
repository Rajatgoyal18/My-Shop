const fs = require('fs');
const path = require('path');
const initSqlJs = require('sql.js');

const DB_FILE = path.join(__dirname, '..', 'database.sqlite');
const WASM_FILE = path.join(__dirname, '..', 'node_modules', 'sql.js', 'dist', 'sql-wasm.wasm');

let databasePromise = initSqlJs({ locateFile: () => WASM_FILE }).then(SQL => {
  const data = fs.existsSync(DB_FILE) ? fs.readFileSync(DB_FILE) : null;
  const db = data ? new SQL.Database(data) : new SQL.Database();

  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      title TEXT,
      description TEXT,
      price REAL,
      category TEXT,
      company TEXT,
      images TEXT,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS admins (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT UNIQUE,
      password_hash TEXT
    )
  `);

  const columns = db.exec("PRAGMA table_info(products);")[0];
  const hasCompany = columns && columns.values.some(col => col[1] === 'company');
  if (!hasCompany) {
    db.run('ALTER TABLE products ADD COLUMN company TEXT');
  }

  save(db);
  return db;
});

function save(db) {
  const data = db.export();
  fs.writeFileSync(DB_FILE, Buffer.from(data));
}

async function run(sql, params = []) {
  const db = await databasePromise;
  const stmt = db.prepare(sql);
  stmt.bind(params);
  stmt.step();
  stmt.free();
  const idResult = db.exec('SELECT last_insert_rowid() AS id');
  save(db);
  return {
    lastID: idResult?.[0]?.values?.[0]?.[0] || null,
    changes: 1,
  };
}

async function get(sql, params = []) {
  const db = await databasePromise;
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const found = stmt.step();
  const row = found ? stmt.getAsObject() : null;
  stmt.free();
  return row;
}

async function all(sql, params = []) {
  const db = await databasePromise;
  const stmt = db.prepare(sql);
  stmt.bind(params);
  const rows = [];
  while (stmt.step()) {
    rows.push(stmt.getAsObject());
  }
  stmt.free();
  return rows;
}

module.exports = { run, get, all, ready: databasePromise };
