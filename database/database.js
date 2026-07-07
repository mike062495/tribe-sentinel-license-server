const fs = require("fs");
const path = require("path");
const Database = require("better-sqlite3");

const databaseFolder = __dirname;

if (!fs.existsSync(databaseFolder)) {
    fs.mkdirSync(databaseFolder, { recursive: true });
}

const databasePath = path.join(databaseFolder, "licenses.db");

const db = new Database(databasePath);

db.exec(`
CREATE TABLE IF NOT EXISTS licenses (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    licenseKey TEXT UNIQUE,
    machineId TEXT,
    activated INTEGER DEFAULT 0,
    active INTEGER DEFAULT 1,
    createdAt TEXT
);
`);

module.exports = db;