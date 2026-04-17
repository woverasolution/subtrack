import "server-only";

import { cache } from "react";
import { redirect } from "next/navigation";
import { eq } from "drizzle-orm";

import { db } from "@/db";
import { admins } from "@/db/schema";
import { getSession, type SessionPayload } from "./session";

export const verifySession = cache(async (): Promise<SessionPayload> => {
  const session = await getSession();
  if (!session?.adminId) {
    redirect("/login");
  }
  return session;
});

export const getAdmin = cache(async () => {
  const session = await verifySession();
  const rows = await db
    .select({ id: admins.id, email: admins.email })
    .from(admins)
    .where(eq(admins.id, session.adminId))
    .limit(1);
  const admin = rows[0];
  if (!admin) {
    redirect("/login");
  }
  return admin;
});
