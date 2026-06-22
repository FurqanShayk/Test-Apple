"use server";

import { randomUUID } from "crypto";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { computeTotals, type CartLineInput } from "@/lib/cart";
import { getPaymentProvider } from "@/lib/payments";
import { createLowStockNotifications } from "@/lib/notifications";

const lineSchema = z.object({
  type: z.enum(["part", "labor"]),
  productId: z.string().optional(),
  description: z.string().trim().min(1),
  qty: z.number().int().positive(),
  unitPriceMinor: z.number().int().min(0),
  lineDiscountMinor: z.number().int().min(0),
});

const checkoutSchema = z.object({
  customerId: z.string().optional(),
  workOrderId: z.string().optional(),
  method: z.enum(["cash", "card_present", "mobilepay"]),
  orderDiscountMinor: z.number().int().min(0),
  lines: z.array(lineSchema).min(1, "Add at least one line before charging."),
});

export type CheckoutResult =
  | { ok: true; saleId: string }
  | { ok: false; error: string };

export async function checkout(input: unknown): Promise<CheckoutResult> {
  const user = await requireUser();

  const parsed = checkoutSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Invalid cart." };
  }
  const data = parsed.data;
  const lines: CartLineInput[] = data.lines;
  const totals = computeTotals(lines, data.orderDiscountMinor);

  // Quantity required per product (a product may appear on multiple lines).
  const qtyByProduct = new Map<string, number>();
  for (const l of lines) {
    if (l.type === "part" && l.productId) {
      qtyByProduct.set(l.productId, (qtyByProduct.get(l.productId) ?? 0) + l.qty);
    }
  }

  const idempotencyKey = randomUUID();

  // Phase 1: reserve stock and create the sale + payment atomically.
  let saleId: string;
  try {
    saleId = await prisma.$transaction(async (tx) => {
      // Validate stock under the transaction.
      for (const [productId, needed] of qtyByProduct) {
        const product = await tx.product.findUnique({ where: { id: productId } });
        if (!product) throw new Error("A product in the cart no longer exists.");
        if (product.stockQty < needed) {
          throw new Error(`Not enough stock for ${product.name} (have ${product.stockQty}, need ${needed}).`);
        }
      }

      const sale = await tx.sale.create({
        data: {
          customerId: data.customerId || null,
          workOrderId: data.workOrderId || null,
          userId: user.id,
          status: "open",
          subtotalMinor: totals.subtotalMinor,
          discountMinor: data.orderDiscountMinor,
          vatMinor: totals.vatMinor,
          totalMinor: totals.totalMinor,
          lines: {
            create: lines.map((l) => ({
              type: l.type,
              productId: l.type === "part" ? l.productId || null : null,
              description: l.description,
              qty: l.qty,
              unitPriceMinor: l.unitPriceMinor,
              lineDiscountMinor: l.lineDiscountMinor,
            })),
          },
          payments: {
            create: {
              method: data.method,
              provider: getPaymentProvider().name,
              status: "requires_payment",
              amountMinor: totals.totalMinor,
              idempotencyKey,
            },
          },
        },
        include: { payments: true },
      });

      // Decrement stock now (reserved).
      for (const [productId, needed] of qtyByProduct) {
        await tx.product.update({
          where: { id: productId },
          data: { stockQty: { decrement: needed } },
        });
      }
      await createLowStockNotifications(tx, [...qtyByProduct.keys()]);

      return sale.id;
    });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Could not start the sale." };
  }

  // Phase 2: collect payment via the provider (outside the DB transaction).
  const provider = getPaymentProvider();
  let collect;
  try {
    collect = await provider.collect({
      method: data.method,
      amountMinor: totals.totalMinor,
      idempotencyKey,
      description: `WrenchOS sale ${saleId}`,
    });
  } catch (e) {
    await voidSale(saleId, qtyByProduct);
    return { ok: false, error: e instanceof Error ? e.message : "Payment failed." };
  }

  // Phase 3: reflect the outcome.
  if (collect.status === "failed") {
    await voidSale(saleId, qtyByProduct);
    return { ok: false, error: "Payment was declined. The sale was cancelled." };
  }

  const succeeded = collect.status === "succeeded";
  await prisma.$transaction(async (tx) => {
    await tx.payment.updateMany({
      where: { saleId },
      data: {
        status: succeeded ? "succeeded" : "processing",
        providerIntentId: collect.providerIntentId ?? null,
        providerChargeId: collect.providerChargeId ?? null,
      },
    });
    if (succeeded) {
      await tx.sale.update({ where: { id: saleId }, data: { status: "paid" } });
      if (data.workOrderId) {
        await tx.workOrder.update({ where: { id: data.workOrderId }, data: { status: "closed" } });
      }
    }
  });

  return { ok: true, saleId };
}

// Restock and void a sale that failed to collect payment.
async function voidSale(saleId: string, qtyByProduct: Map<string, number>) {
  await prisma.$transaction(async (tx) => {
    for (const [productId, qty] of qtyByProduct) {
      await tx.product.update({ where: { id: productId }, data: { stockQty: { increment: qty } } });
    }
    await tx.payment.updateMany({ where: { saleId }, data: { status: "failed" } });
    await tx.sale.update({ where: { id: saleId }, data: { status: "voided" } });
  });
}

// Full refund: refunds the provider, restocks parts, marks the sale refunded.
export async function refundSale(saleId: string): Promise<CheckoutResult> {
  await requireUser();
  const sale = await prisma.sale.findUnique({
    where: { id: saleId },
    include: { lines: true, payments: true },
  });
  if (!sale) return { ok: false, error: "Sale not found." };
  if (sale.status !== "paid") return { ok: false, error: "Only paid sales can be refunded." };

  const payment = sale.payments.find((p) => p.status === "succeeded");
  const provider = getPaymentProvider();

  try {
    if (payment && payment.method !== "cash") {
      const r = await provider.refund({
        providerIntentId: payment.providerIntentId,
        providerChargeId: payment.providerChargeId,
        amountMinor: payment.amountMinor,
        idempotencyKey: randomUUID(),
        reason: "requested_by_customer",
      });
      await prisma.refund.create({
        data: {
          paymentId: payment.id,
          providerRefundId: r.providerRefundId ?? null,
          amountMinor: payment.amountMinor,
          reason: "Customer return",
        },
      });
    } else if (payment) {
      await prisma.refund.create({
        data: { paymentId: payment.id, amountMinor: payment.amountMinor, reason: "Customer return (cash)" },
      });
    }

    await prisma.$transaction(async (tx) => {
      // Restock parts.
      const productIds: string[] = [];
      for (const line of sale.lines) {
        if (line.type === "part" && line.productId) {
          await tx.product.update({ where: { id: line.productId }, data: { stockQty: { increment: line.qty } } });
          productIds.push(line.productId);
        }
      }
      if (payment) {
        await tx.payment.update({ where: { id: payment.id }, data: { status: "refunded" } });
      }
      await tx.sale.update({ where: { id: saleId }, data: { status: "refunded" } });
    });
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "Refund failed." };
  }

  return { ok: true, saleId };
}
