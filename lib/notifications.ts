import type { Prisma } from "@/lib/generated/prisma/client";

// Minimal transaction-client type so these helpers work inside prisma.$transaction.
type Tx = Prisma.TransactionClient;

/**
 * For each given product, create a low_stock notification if it is now at/below
 * its reorder point and doesn't already have an unread low_stock alert.
 * Safe to call inside a transaction after stock changes.
 */
export async function createLowStockNotifications(
  tx: Tx,
  productIds: string[],
): Promise<void> {
  const ids = [...new Set(productIds)];
  for (const id of ids) {
    const product = await tx.product.findUnique({ where: { id } });
    if (!product || !product.active) continue;
    if (product.stockQty > product.reorderPoint) continue;

    const existing = await tx.notification.findFirst({
      where: { type: "low_stock", relatedEntityId: id, read: false },
    });
    if (existing) continue;

    await tx.notification.create({
      data: {
        type: "low_stock",
        message: `${product.name} is low on stock (${product.stockQty} left, reorder at ${product.reorderPoint}).`,
        relatedEntityId: id,
      },
    });
  }
}
