"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";

export type FormState = { error?: string };

const customerSchema = z.object({
  name: z.string().trim().min(1, "Name is required."),
  email: z.string().trim().email("Enter a valid email.").optional().or(z.literal("")),
  phone: z.string().trim().optional(),
  notes: z.string().trim().optional(),
});

export async function createCustomer(_prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const parsed = customerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    notes: formData.get("notes"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;
  const customer = await prisma.customer.create({
    data: { name: d.name, email: d.email || null, phone: d.phone || null, notes: d.notes || null },
  });
  revalidatePath("/customers");
  redirect(`/customers/${customer.id}`);
}

export async function updateCustomer(id: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const parsed = customerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    notes: formData.get("notes"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;
  await prisma.customer.update({
    where: { id },
    data: { name: d.name, email: d.email || null, phone: d.phone || null, notes: d.notes || null },
  });
  revalidatePath(`/customers/${id}`);
  redirect(`/customers/${id}`);
}

const bikeSchema = z.object({
  make: z.string().trim().min(1, "Make is required."),
  model: z.string().trim().min(1, "Model is required."),
  year: z.coerce.number().int().min(1900).max(2100).optional().or(z.literal(NaN)),
  notes: z.string().trim().optional(),
});

export async function addBike(customerId: string, _prev: FormState, formData: FormData): Promise<FormState> {
  await requireUser();
  const yearRaw = formData.get("year");
  const parsed = bikeSchema.safeParse({
    make: formData.get("make"),
    model: formData.get("model"),
    year: yearRaw ? Number(yearRaw) : NaN,
    notes: formData.get("notes"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Invalid input." };
  const d = parsed.data;
  await prisma.bike.create({
    data: {
      customerId,
      make: d.make,
      model: d.model,
      year: d.year && !Number.isNaN(d.year) ? d.year : null,
      notes: d.notes || null,
    },
  });
  revalidatePath(`/customers/${customerId}`);
  return {};
}
