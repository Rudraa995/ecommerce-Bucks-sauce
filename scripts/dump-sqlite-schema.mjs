import Database from "better-sqlite3";
const db = new Database("data/auth.db");
const rows = db.prepare("SELECT name, sql FROM sqlite_master WHERE type='table'").all();
for (const r of rows) {
  console.log("=== " + r.name + " ===");
  console.log(r.sql + ";");
  console.log("");
}
const data = {};
for (const r of rows) {
  data[r.name] = db.prepare(`SELECT * FROM ${r.name}`).all();
  console.log(r.name, "rows:", data[r.name].length);
}
import fs from "node:fs";
fs.writeFileSync("C:/Users/aryan/AppData/Local/Temp/opencode/sqlite-dump.json", JSON.stringify(data, null, 2));
db.close();
console.log("dumped");