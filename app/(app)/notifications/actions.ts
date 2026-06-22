"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export async function markRead(id: string): Promise<void> {
  await requireUser();
  await prisma.notification.update({ where: { id }, data: { read: true } });
  revalidatePath("/notifications");
  revalidatePath("/dashboard");
}

export async function markAllRead(): Promise<void> {
  await requireUser();
  await prisma.notification.updateMany({ where: { read: false }, data: { read: true } });
  revalidatePath("/notifications");
  revalidatePath("/dashboard");
}
