"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { parseMoneyToMinor } from "@/lib/money";
import { createLowStockNotifications } from "@/lib/notifications";

export type FormState = { error?: string };

const productSchema = z.object({
  sku: z.string().trim().min(1, "SKU is required."),
  barcode: z.string().trim().optional(),
  name: z.string().trim().min(1, "Name is required."),
  category: z.string().trim().optional(),
  supplierId: z.string().trim().optional(),
  cost: z.string().trim().min(1, "Cost price is required."),
  price: z.string().trim().min(1, "Sale price is required."),
  stockQty: z.coerce.number().int().min(0, "Stock can't be negative."),
  reorderPoint: z.coerce.number().int().min(0, "Reorder point can't be negative."),
});

function parse(formData: FormData) {
  const parsed = productSchema.safeParse({
    sku: formData.get("sku"),
    barcode: formData.get("barcode"),
    name: formData.get("name"),
    category: formData.get("category"),
    supplierId: formData.get("supplierId"),
    cost: formData.get("cost"),
    price: formData.get("price"),
    stockQty: formData.get("stockQty"),
    reorderPoint: formData.get("reorderPoint"),
  });
  return parsed;
}

export async function createProduct(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const d = parsed.data;
  try {
    await prisma.product.create({
      data: {
        sku: d.sku,
        barcode: d.barcode || null,
        name: d.name,
        category: d.category || null,
        supplierId: d.supplierId || null,
        costMinor: parseMoneyToMinor(d.cost),
        priceMinor: parseMoneyToMinor(d.price),
        stockQty: d.stockQty,
        reorderPoint: d.reorderPoint,
      },
    });
  } catch (e) {
    return { error: errToMessage(e) };
  }
  revalidatePath("/inventory");
  redirect("/inventory");
}

export async function updateProduct(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };

  const d = parsed.data;
  try {
    await prisma.$transaction(async (tx) => {
      await tx.product.update({
        where: { id },
        data: {
          sku: d.sku,
          barcode: d.barcode || null,
          name: d.name,
          category: d.category || null,
          supplierId: d.supplierId || null,
          costMinor: parseMoneyToMinor(d.cost),
          priceMinor: parseMoneyToMinor(d.price),
          stockQty: d.stockQty,
          reorderPoint: d.reorderPoint,
        },
      });
      await createLowStockNotifications(tx, [id]);
    });
  } catch (e) {
    return { error: errToMessage(e) };
  }
  revalidatePath("/inventory");
  redirect("/inventory");
}

const adjustSchema = z.object({
  delta: z.coerce.number().int(),
});

export async function adjustStock(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const parsed = adjustSchema.safeParse({ delta: formData.get("delta") });
  if (!parsed.success || parsed.data.delta === 0) {
    return { error: "Enter a non-zero quantity to add or remove." };
  }
  try {
    await prisma.$transaction(async (tx) => {
      const product = await tx.product.findUniqueOrThrow({ where: { id } });
      const next = product.stockQty + parsed.data.delta;
      if (next < 0) throw new Error("That would take stock below zero.");
      await tx.product.update({ where: { id }, data: { stockQty: next } });
      await createLowStockNotifications(tx, [id]);
    });
  } catch (e) {
    return { error: errToMessage(e) };
  }
  revalidatePath("/inventory");
  redirect(`/inventory/${id}`);
}

function errToMessage(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  if (msg.includes("Unique constraint") || msg.includes("unique")) {
    return "That SKU or barcode is already in use.";
  }
  return msg;
}
