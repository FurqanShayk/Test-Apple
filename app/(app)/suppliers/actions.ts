"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export type FormState = { error?: string };

const schema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  email: z.string().trim().email("Enter a valid email.").optional().or(z.literal("")),
  phone: z.string().trim().optional(),
  leadTimeDays: z.coerce.number().int().min(0).max(365),
});

function parse(formData: FormData) {
  return schema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    leadTimeDays: formData.get("leadTimeDays") || 7,
  });
}

export async function createSupplier(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;
  const supplier = await prisma.supplier.create({
    data: { name: d.name, email: d.email || null, phone: d.phone || null, leadTimeDays: d.leadTimeDays },
  });
  revalidatePath("/suppliers");
  redirect(`/suppliers/${supplier.id}`);
}

export async function updateSupplier(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const parsed = parse(formData);
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;
  await prisma.supplier.update({
    where: { id },
    data: { name: d.name, email: d.email || null, phone: d.phone || null, leadTimeDays: d.leadTimeDays },
  });
  revalidatePath(`/suppliers/${id}`);
  redirect(`/suppliers/${id}`);
}
