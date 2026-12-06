import fs from "node:fs";
import mysql from "mysql2/promise";

const file = process.argv[2];
const sql = fs.readFileSync(file, "utf8");
const statements = sql
  .split("--> statement-breakpoint")
  .map(s => s.trim())
  .filter(Boolean);

const conn = await mysql.createConnection({ uri: process.env.DATABASE_URL });
for (const statement of statements) {
  const label = statement.split("\n")[0].slice(0, 70);
  try {
    await conn.query(statement);
    console.log("OK  ", label);
  } catch (error) {
    console.log("FAIL", label, "=>", error.message);
  }
}
await conn.end();
