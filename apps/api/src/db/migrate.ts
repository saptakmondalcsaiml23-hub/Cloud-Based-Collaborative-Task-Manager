import { readFile } from "node:fs/promises";
import path from "node:path";

import { pool } from "./pool";

async function migrate() {
  const migrationPath = path.resolve(__dirname, "migrations", "001_init.sql");
  const sql = await readFile(migrationPath, "utf8");
  await pool.query(sql);
  await pool.end();
  console.log("Database migration completed.");
}

migrate().catch(async (error) => {
  console.error("Migration failed", error);
  await pool.end();
  process.exit(1);
});