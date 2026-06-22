"use server";

import { z } from "zod";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export type ActionResult = { ok: true; id: string } | { ok: false; error: string };

const createSchema = z.object({
  supplierId: z.string().min(1, "Choose a supplier."),
  lines: z
    .array(
      z.object({
        productId: z.string().min(1),
        qty: z.number().int().positive(),
        unitCostMinor: z.number().int().min(0),
      }),
    )
    .min(1, "Add at least one line."),
});

export async function createPurchaseOrder(input: unknown): Promise<ActionResult> {
  await requireUser();
  const parsed = createSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;

  const po = await prisma.purchaseOrder.create({
    data: {
      supplierId: d.supplierId,
      status: "draft",
      lines: { create: d.lines.map((l) => ({ productId: l.productId, qty: l.qty, unitCostMinor: l.unitCostMinor })) },
    },
  });
  revalidatePath("/purchasing");
  return { ok: true, id: po.id };
}

export async function markSent(id: string): Promise<void> {
  await requireUser();
  await prisma.purchaseOrder.update({ where: { id }, data: { status: "sent" } });
  revalidatePath(`/purchasing/${id}`);
  revalidatePath("/purchasing");
}

// Receiving: increments stock and updates the cost price for each line, marks
// the PO received, and fires a notification. All atomic.
export async function receivePurchaseOrder(id: string): Promise<void> {
  await requireUser();
  await prisma.$transaction(async (tx) => {
    const po = await tx.purchaseOrder.findUniqueOrThrow({
      where: { id },
      include: { lines: true, supplier: true },
    });
    if (po.status === "received") return;

    for (const line of po.lines) {
      await tx.product.update({
        where: { id: line.productId },
        data: { stockQty: { increment: line.qty }, costMinor: line.unitCostMinor },
      });
      // Receiving stock may clear a low-stock condition; remove stale unread alerts.
      const product = await tx.product.findUniqueOrThrow({ where: { id: line.productId } });
      if (product.stockQty > product.reorderPoint) {
        await tx.notification.updateMany({
          where: { type: "low_stock", relatedEntityId: line.productId, read: false },
          data: { read: true },
        });
      }
    }

    await tx.purchaseOrder.update({ where: { id }, data: { status: "received", receivedAt: new Date() } });

    await tx.notification.create({
      data: {
        type: "po_received",
        message: `Purchase order from ${po.supplier.name} received — stock updated.`,
        relatedEntityId: id,
      },
    });
  });
  revalidatePath(`/purchasing/${id}`);
  revalidatePath("/purchasing");
  revalidatePath("/inventory");
}
