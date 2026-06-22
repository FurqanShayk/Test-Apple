"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { parseMoneyToMinor } from "@/lib/money";

export type FormState = { error?: string };

const WO_STATUSES = ["received", "in_progress", "waiting_for_parts", "ready_for_pickup", "closed"] as const;

const createSchema = z.object({
  customerId: z.string().min(1, "Choose a customer."),
  bikeId: z.string().optional(),
  problemDescription: z.string().trim().min(1, "Describe the problem."),
});

export async function createWorkOrder(_prev: FormState, formData: FormData): Promise<FormState> {
  const user = await requireUser();
  const parsed = createSchema.safeParse({
    customerId: formData.get("customerId"),
    bikeId: formData.get("bikeId"),
    problemDescription: formData.get("problemDescription"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;
  const wo = await prisma.workOrder.create({
    data: {
      customerId: d.customerId,
      bikeId: d.bikeId || null,
      problemDescription: d.problemDescription,
      assignedUserId: user.id,
      status: "received",
    },
  });
  revalidatePath("/work-orders");
  redirect(`/work-orders/${wo.id}`);
}

export async function setStatus(workOrderId: string, status: string): Promise<void> {
  await requireUser();
  const parsed = z.enum(WO_STATUSES).safeParse(status);
  if (!parsed.success) return;

  await prisma.$transaction(async (tx) => {
    const wo = await tx.workOrder.update({
      where: { id: workOrderId },
      data: { status: parsed.data },
      include: { customer: true },
    });
    // Notify when a work order becomes ready for pickup.
    if (parsed.data === "ready_for_pickup") {
      const existing = await tx.notification.findFirst({
        where: { type: "work_order_ready", relatedEntityId: workOrderId, read: false },
      });
      if (!existing) {
        await tx.notification.create({
          data: {
            type: "work_order_ready",
            message: `Work order for ${wo.customer.name} is ready for pickup.`,
            relatedEntityId: workOrderId,
          },
        });
      }
    }
  });
  revalidatePath(`/work-orders/${workOrderId}`);
  revalidatePath("/work-orders");
}

const lineSchema = z.object({
  type: z.enum(["part", "labor"]),
  productId: z.string().optional(),
  description: z.string().trim().min(1, "Description is required."),
  qty: z.coerce.number().int().positive(),
  unitPriceMinor: z.coerce.number().int().min(0),
});

export async function addLine(workOrderId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const type = formData.get("type");
  const productId = (formData.get("productId") as string) || undefined;

  // For a part line, default description/price from the product. Labor lines
  // enter price in DKK.
  let description = formData.get("description") as string;
  let unitPriceMinor = 0;
  if (type === "part" && productId) {
    const product = await prisma.product.findUnique({ where: { id: productId } });
    if (!product) return { error: "Product not found." };
    description = product.name;
    unitPriceMinor = product.priceMinor;
  } else {
    const priceDkk = (formData.get("priceDkk") as string) || "0";
    unitPriceMinor = parseMoneyToMinor(priceDkk);
  }

  const parsed = lineSchema.safeParse({
    type,
    productId: type === "part" ? productId : undefined,
    description,
    qty: formData.get("qty"),
    unitPriceMinor,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;

  await prisma.workOrderLine.create({
    data: {
      workOrderId,
      type: d.type,
      productId: d.type === "part" ? d.productId || null : null,
      description: d.description,
      qty: d.qty,
      unitPriceMinor: d.unitPriceMinor,
    },
  });
  revalidatePath(`/work-orders/${workOrderId}`);
  return {};
}

export async function removeLine(workOrderId: string, lineId: string): Promise<void> {
  await requireUser();
  await prisma.workOrderLine.delete({ where: { id: lineId } });
  revalidatePath(`/work-orders/${workOrderId}`);
}
