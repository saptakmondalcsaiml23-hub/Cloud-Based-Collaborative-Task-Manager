import { Pool } from "pg";

import { env } from "../config";

export const pool = new Pool({
  connectionString: env.DATABASE_URL,
  ssl: env.DATABASE_URL.includes("render.com") || env.DATABASE_URL.includes("amazonaws.com")
    ? { rejectUnauthorized: false }
    : undefined
});