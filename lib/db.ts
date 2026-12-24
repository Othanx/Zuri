import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";

const databaseUrl = process.env.POSTGRES_URL ?? process.env.DATABASE_URL;

if (!databaseUrl) {
  throw new Error("Missing POSTGRES_URL (or DATABASE_URL). Add the Neon connection string to the server environment.");
}

const sql = neon(databaseUrl);
export const db = drizzle(sql);
