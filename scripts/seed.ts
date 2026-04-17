import { config } from "dotenv";

config({ path: ".env.local" });
config({ path: ".env", override: false });

import bcrypt from "bcryptjs";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { eq } from "drizzle-orm";

import * as schema from "../src/db/schema";

const email = process.env.SEED_ADMIN_EMAIL;
const password = process.env.SEED_ADMIN_PASSWORD;
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) throw new Error("DATABASE_URL is not set.");
if (!email || !password) {
  throw new Error(
    "SEED_ADMIN_EMAIL and SEED_ADMIN_PASSWORD must be set in .env.local to seed the initial admin.",
  );
}

const db = drizzle(neon(databaseUrl), { schema });

async function main() {
  const existing = await db
    .select({ id: schema.admins.id })
    .from(schema.admins)
    .where(eq(schema.admins.email, email!))
    .limit(1);

  if (existing.length > 0) {
    console.log(`Admin ${email} already exists — skipping.`);
    process.exit(0);
  }

  const passwordHash = await bcrypt.hash(password!, 10);

  await db.insert(schema.admins).values({ email: email!, passwordHash });

  console.log(`Seeded admin ${email}.`);
  process.exit(0);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
