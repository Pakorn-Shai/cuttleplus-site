"use server";

import { redirect } from "next/navigation";
import { destroyOwnerSession, requireOwner, revokeAllOwnerSessions } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function revokeAllSessionsAction() {
  const owner = await requireOwner();
  await revokeAllOwnerSessions();
  await prisma.auditLog.create({
    data: { userId: owner.id, action: "SESSIONS_REVOKED", entityType: "User", entityId: owner.id },
  });
  await destroyOwnerSession();
  redirect("/login?revoked=1");
}